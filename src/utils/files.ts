import { resolve } from 'node:path';

import { glob } from 'glob';
import type { PrepareContext, PublishContext } from 'semantic-release';

import type { PluginConfig, PublishingPlatform, Strategy } from '../definitions/plugin-config.js';
import { PluginError, throwAggregated } from '../errors.js';
import {
  formatPlatformLabel,
  formatStrategyLabel,
  resolveEffectiveStrategyConfig,
} from './config.js';
import type { ResolvedPlatforms } from './config.js';
import { createTemplateContext, resolveAndRenderTemplates } from './template.js';
import { getStrategies } from './utils.js';

export const DEFAULT_FILE_PATTERNS = [
  'build/libs/!(*-@(dev|sources|javadoc)).jar',
  'build/libs/*-@(dev|sources|javadoc).jar',
];

export type FileResolutionContext = Pick<PublishContext, 'cwd' | 'logger'> &
  Partial<Pick<PrepareContext, 'nextRelease'>>;

export interface PublishingFiles {
  files: string[];
  primaryFile: string;
}

export interface StrategyPublishFiles {
  curseforge?: PublishingFiles;
  modrinth?: PublishingFiles;
}

/**
 * Collects unique absolute file paths for the provided glob patterns in discovery order.
 */
export async function findGlobMatches(
  patterns: string[],
  context: FileResolutionContext,
  logPrefix = 'Searching for files with pattern'
): Promise<string[]> {
  const { logger, cwd = process.cwd() } = context;
  const seen = new Set<string>();
  const matches: string[] = [];

  for (const pattern of patterns) {
    logger.log(`${logPrefix}: ${pattern}`);
    const found = await glob(pattern, {
      cwd,
      nodir: true,
    });
    for (const file of found) {
      const absolutePath = resolve(cwd, file);
      if (!seen.has(absolutePath)) {
        seen.add(absolutePath);
        matches.push(absolutePath);
      }
    }
  }

  return matches;
}

/**
 * Finds files matching the provided glob patterns, throwing a PluginError if none match.
 */
export async function findFilesByGlob(
  patterns: string[] = DEFAULT_FILE_PATTERNS,
  context: FileResolutionContext
): Promise<string[]> {
  const effectivePatterns = patterns.length > 0 ? patterns : DEFAULT_FILE_PATTERNS;
  const files = await findGlobMatches(effectivePatterns, context);

  if (files.length === 0) {
    throw new PluginError(
      'ENOFILES',
      `No files found matching patterns: ${effectivePatterns.join(', ')}`,
      `Working directory: ${context.cwd ?? process.cwd()}`
    );
  }

  return files;
}

async function selectPrimaryFile(
  files: string[],
  primaryPatterns: string[] | undefined,
  context: FileResolutionContext
): Promise<string> {
  const { logger } = context;

  if (!primaryPatterns || primaryPatterns.length === 0) {
    if (files.length > 1) {
      throw new PluginError(
        'EMULTIPLEFILESNOPRIMARY',
        'Multiple files found but no "primary_file_glob" specified.',
        `Matched files:\n${files.map((f) => `- ${f}`).join('\n')}\nSpecify "primary_file_glob" to choose which file is primary.`
      );
    }
    return files[0];
  }

  const primaryCandidates = (
    await findGlobMatches(primaryPatterns, context, 'Searching for primary file with pattern')
  ).filter((file) => files.includes(file));

  if (primaryCandidates.length > 1) {
    throw new PluginError(
      'EMULTIPLEPRIMARYFILES',
      `Multiple files matched "primary_file_glob": ${primaryCandidates.join(', ')}`,
      `Patterns: ${primaryPatterns.join(', ')}\nSpecify a more specific "primary_file_glob" matching exactly one file.`
    );
  }
  if (primaryCandidates.length === 0) {
    throw new PluginError(
      'ENOPRIMARYFILE',
      'No files matched "primary_file_glob" that were also in the matched file list.',
      `Primary patterns: ${primaryPatterns.join(', ')}\nMatched files: ${files.join(', ')}`
    );
  }

  const primaryFile = primaryCandidates[0];
  logger.log(`Selected primary file: ${primaryFile}`);
  return primaryFile;
}

/**
 * Finds files and primary file for a single strategy and platform.
 */
export async function findFilesAndPrimaryFile(
  pluginConfig: PluginConfig,
  context: FileResolutionContext,
  strategy: Strategy,
  platform: PublishingPlatform
): Promise<PublishingFiles> {
  const { logger } = context;
  const effective = resolveEffectiveStrategyConfig(pluginConfig, strategy);
  const platformConfig = effective[platform];
  const templateContext = createTemplateContext(context, strategy);

  const filesGlob = resolveAndRenderTemplates(
    [platformConfig?.glob, pluginConfig.glob],
    templateContext,
    `${platform}.glob`
  );

  const files = await findFilesByGlob(filesGlob, context);
  logger.log(
    `Found ${files.length} file(s) for ${formatPlatformLabel(platform)} publishing: ${files.join(', ')}`
  );

  const primaryPatterns = resolveAndRenderTemplates(
    [platformConfig?.primary_file_glob, pluginConfig.primary_file_glob],
    templateContext,
    `${platform}.primary_file_glob`
  );
  const primaryFile = await selectPrimaryFile(files, primaryPatterns, context);

  return { files, primaryFile };
}

/**
 * Upfront file resolution for every enabled (strategy, platform) pair.
 * Fails fast with all missing/ambiguous file errors before any network upload begins.
 */
export async function resolveAllPublishFiles(
  pluginConfig: PluginConfig,
  context: FileResolutionContext,
  resolvedPlatforms: ResolvedPlatforms
): Promise<StrategyPublishFiles[]> {
  const strategies = getStrategies(pluginConfig.strategies);
  const results: StrategyPublishFiles[] = [];
  const errors: Error[] = [];

  for (const [index, strategy] of strategies.entries()) {
    const label = formatStrategyLabel(strategy, index);
    const entry: StrategyPublishFiles = {};

    for (const platform of ['curseforge', 'modrinth'] as const) {
      if (!resolvedPlatforms[platform]) continue;
      try {
        entry[platform] = await findFilesAndPrimaryFile(pluginConfig, context, strategy, platform);
      } catch (error) {
        const platformLabel = formatPlatformLabel(platform);
        if (error instanceof PluginError) {
          errors.push(
            new PluginError(
              error.code,
              `[${platformLabel} / ${label}] ${error.message}`,
              error.details,
              { cause: error }
            )
          );
        } else {
          errors.push(error instanceof Error ? error : new Error(String(error)));
        }
      }
    }

    results.push(entry);
  }

  if (errors.length > 0) {
    throwAggregated(errors, 'Failed to resolve publishable files for one or more strategies');
  }

  return results;
}
