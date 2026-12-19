import type {
  PrepareContext,
  PublishContext,
  VerifyConditionsContext,
  VerifyReleaseContext,
} from 'semantic-release';

import {
  fetchCurseForgeGameVersionMap,
  publishToCurseforge,
  resolveCurseForgeGameVersionIds,
  verifyCurseForgeProject,
} from './clients/curseforge.js';
import {
  fetchModrinthTags,
  publishToModrinth,
  resolveModrinthProjectIdBySlug,
  validateModrinthVersionFields,
  verifyModrinthAuthAndProject,
} from './clients/modrinth.js';
import type { PluginConfig, PublishingPlatform, Strategy } from './definitions/plugin-config.js';
import { PluginError, throwAggregated } from './errors.js';
import { getPluginState, resetPluginState } from './state.js';
import {
  formatPlatformLabel,
  formatStrategyLabel,
  resolveEffectiveStrategyConfig,
  resolveEnabledPlatforms,
  validatePluginConfig,
} from './utils/config.js';
import type { ResolvedCurseForgeAuth, ResolvedPlatforms } from './utils/config.js';
import { resolveAllPublishFiles } from './utils/files.js';
import {
  createTemplateContext,
  renderTemplate,
  resolveAndRenderTemplate,
  resolveAndRenderTemplates,
} from './utils/template.js';
import { getStrategies } from './utils/utils.js';

export interface PublishResults {
  name: string;
  url: string;
  curseforge: Array<{ url: string }>;
  modrinth: Array<{ url: string }>;
}

function collectModrinthDependencySlugs(pluginConfig: PluginConfig): string[] {
  const slugs = new Set<string>();
  const strategies = getStrategies(pluginConfig.strategies);

  for (const strategy of strategies) {
    const effective = resolveEffectiveStrategyConfig(pluginConfig, strategy);
    if (effective.modrinth?.dependencies) continue;
    for (const dependency of effective.dependencies ?? []) {
      if (!dependency.modrinth_project_id && dependency.slug) {
        slugs.add(dependency.slug);
      }
    }
  }

  return [...slugs];
}

function collectTask<T>(
  promise: Promise<T>,
  onSuccess: (value: T) => void,
  errors: Error[]
): Promise<void> {
  return promise.then(onSuccess).catch((error: unknown) => {
    errors.push(error instanceof Error ? error : new Error(String(error)));
  });
}

async function ensureCatalogsLoaded(
  pluginConfig: PluginConfig,
  platforms: ResolvedPlatforms,
  logger: Pick<VerifyConditionsContext['logger'], 'log' | 'warn'>
): Promise<Error[]> {
  const state = getPluginState();
  const tasks: Array<Promise<void>> = [];
  const errors: Error[] = [];

  if (platforms.curseforge) {
    const { apiKey, projectId } = platforms.curseforge;

    if (!state.curseforgeVersionMap) {
      tasks.push(
        collectTask(
          fetchCurseForgeGameVersionMap(apiKey, logger),
          (map) => {
            state.curseforgeVersionMap = map;
          },
          errors
        )
      );
    }

    if (!state.curseforgeModInfo) {
      tasks.push(
        collectTask(
          verifyCurseForgeProject(apiKey, projectId, logger),
          (info) => {
            state.curseforgeModInfo = info;
          },
          errors
        )
      );
    }
  }

  if (platforms.modrinth) {
    const { token, projectId } = platforms.modrinth;

    if (!state.modrinthProjectInfo) {
      tasks.push(
        collectTask(
          verifyModrinthAuthAndProject(token, projectId, logger),
          (info) => {
            state.modrinthProjectInfo = info;
          },
          errors
        )
      );
    }

    if (!state.modrinthTags) {
      tasks.push(
        collectTask(
          fetchModrinthTags(logger),
          (tags) => {
            state.modrinthTags = tags;
          },
          errors
        )
      );
    }

    for (const slug of collectModrinthDependencySlugs(pluginConfig)) {
      if (!state.modrinthSlugCache.has(slug)) {
        tasks.push(
          collectTask(
            resolveModrinthProjectIdBySlug(slug, token, state.modrinthSlugCache, logger),
            () => undefined,
            errors
          )
        );
      }
    }
  }

  await Promise.all(tasks);
  return errors;
}

function wrapStrategyError(
  error: unknown,
  platform: PublishingPlatform,
  strategyLabel: string,
  fallbackCode: 'EPUBLISHFAILED' | 'EINVALIDTEMPLATE' = 'EPUBLISHFAILED'
): PluginError {
  const prefix = `[${formatPlatformLabel(platform)} / ${strategyLabel}] `;
  if (error instanceof PluginError) {
    const message = error.message.startsWith('[') ? error.message : `${prefix}${error.message}`;
    return new PluginError(error.code, message, error.details, { cause: error });
  }
  const message = error instanceof Error ? error.message : String(error);
  return new PluginError(fallbackCode, `${prefix}${message}`, undefined, { cause: error });
}

function runFieldCheck<T>(
  fn: () => T,
  platform: PublishingPlatform,
  strategyLabel: string,
  errors: Error[]
): T | undefined {
  try {
    return fn();
  } catch (error) {
    errors.push(wrapStrategyError(error, platform, strategyLabel, 'EINVALIDTEMPLATE'));
    return undefined;
  }
}

function validateStrategyForRelease(
  pluginConfig: PluginConfig,
  context: VerifyReleaseContext,
  strategy: Strategy,
  strategyLabel: string,
  platforms: ResolvedPlatforms,
  errors: Error[]
): { curseforgeIds?: number[]; modrinthVersionNumber?: string } {
  const state = getPluginState();
  const effective = resolveEffectiveStrategyConfig(pluginConfig, strategy);
  const templateContext = createTemplateContext(context, strategy);
  let curseforgeIds: number[] | undefined;
  let modrinthVersionNumber: string | undefined;

  if (platforms.curseforge && effective.curseforge) {
    const cf = effective.curseforge;
    runFieldCheck(
      () =>
        resolveAndRenderTemplate(
          [cf.display_name, pluginConfig.display_name],
          templateContext,
          'curseforge.display_name'
        ),
      'curseforge',
      strategyLabel,
      errors
    );
    runFieldCheck(
      () =>
        resolveAndRenderTemplates([cf.glob, pluginConfig.glob], templateContext, 'curseforge.glob'),
      'curseforge',
      strategyLabel,
      errors
    );
    runFieldCheck(
      () =>
        resolveAndRenderTemplates(
          [cf.primary_file_glob, pluginConfig.primary_file_glob],
          templateContext,
          'curseforge.primary_file_glob'
        ),
      'curseforge',
      strategyLabel,
      errors
    );
    if (cf.changelog) {
      runFieldCheck(
        () => renderTemplate(cf.changelog!, templateContext, 'curseforge.changelog'),
        'curseforge',
        strategyLabel,
        errors
      );
    }

    if (state.curseforgeVersionMap) {
      const versionMap = state.curseforgeVersionMap;
      curseforgeIds = runFieldCheck(
        () =>
          resolveCurseForgeGameVersionIds(
            versionMap,
            pluginConfig,
            context,
            strategy,
            strategyLabel
          ),
        'curseforge',
        strategyLabel,
        errors
      );
    }
  }

  if (platforms.modrinth && effective.modrinth) {
    const mr = effective.modrinth;
    runFieldCheck(
      () =>
        resolveAndRenderTemplate(
          [mr.display_name, pluginConfig.display_name],
          templateContext,
          'modrinth.display_name'
        ),
      'modrinth',
      strategyLabel,
      errors
    );
    runFieldCheck(
      () =>
        resolveAndRenderTemplates([mr.glob, pluginConfig.glob], templateContext, 'modrinth.glob'),
      'modrinth',
      strategyLabel,
      errors
    );
    runFieldCheck(
      () =>
        resolveAndRenderTemplates(
          [mr.primary_file_glob, pluginConfig.primary_file_glob],
          templateContext,
          'modrinth.primary_file_glob'
        ),
      'modrinth',
      strategyLabel,
      errors
    );
    if (mr.changelog) {
      runFieldCheck(
        () => renderTemplate(mr.changelog!, templateContext, 'modrinth.changelog'),
        'modrinth',
        strategyLabel,
        errors
      );
    }

    modrinthVersionNumber = runFieldCheck(
      () =>
        resolveAndRenderTemplate([mr.version_number], templateContext, 'modrinth.version_number') ??
        context.nextRelease.version,
      'modrinth',
      strategyLabel,
      errors
    );

    const modrinthGameVersions = runFieldCheck(
      () =>
        resolveAndRenderTemplates(
          [mr.game_versions, pluginConfig.game_versions],
          templateContext,
          'modrinth.game_versions'
        ) ?? [],
      'modrinth',
      strategyLabel,
      errors
    );
    const modrinthLoaders = runFieldCheck(
      () =>
        resolveAndRenderTemplates(
          [mr.mod_loaders, pluginConfig.mod_loaders],
          templateContext,
          'modrinth.mod_loaders'
        ) ?? [],
      'modrinth',
      strategyLabel,
      errors
    );

    if (state.modrinthTags && modrinthGameVersions && modrinthLoaders) {
      const tags = state.modrinthTags;
      runFieldCheck(
        () =>
          validateModrinthVersionFields(tags, modrinthGameVersions, modrinthLoaders, strategyLabel),
        'modrinth',
        strategyLabel,
        errors
      );
    }
  }

  return { curseforgeIds, modrinthVersionNumber };
}

async function ensureCurseForgeVersionIds(
  pluginConfig: PluginConfig,
  context: PrepareContext | PublishContext,
  curseforgeAuth: ResolvedCurseForgeAuth,
  stepName: string
): Promise<Array<number[]>> {
  const state = getPluginState();
  if (state.curseforgeGameVersionIdsByStrategy) {
    return state.curseforgeGameVersionIdsByStrategy;
  }

  const catalogErrors = await ensureCatalogsLoaded(
    pluginConfig,
    { curseforge: curseforgeAuth },
    context.logger
  );
  if (catalogErrors.length > 0) {
    throwAggregated(catalogErrors, `Failed to load CurseForge metadata during ${stepName}`);
  }

  const versionMap = state.curseforgeVersionMap;
  if (!versionMap) {
    throw new PluginError('ECURSEFORGEVERSION', 'CurseForge game version catalog is unavailable.');
  }

  const strategies = getStrategies(pluginConfig.strategies);
  const errors: Error[] = [];
  const idsByStrategy: Array<number[]> = [];

  for (const [index, strategy] of strategies.entries()) {
    const label = formatStrategyLabel(strategy, index);
    const ids = runFieldCheck(
      () => resolveCurseForgeGameVersionIds(versionMap, pluginConfig, context, strategy, label),
      'curseforge',
      label,
      errors
    );
    if (ids) idsByStrategy.push(ids);
  }

  if (errors.length > 0) {
    throwAggregated(errors, `Failed to resolve CurseForge game versions during ${stepName}`);
  }

  state.curseforgeGameVersionIdsByStrategy = idsByStrategy;
  return idsByStrategy;
}

/**
 * Validates configuration, CI secrets, platform credentials, target projects, and dependency slugs.
 * Runs in `--dry-run` mode before any commits, builds, or Git tags are created.
 */
export async function verifyConditions(
  pluginConfig: PluginConfig,
  context: VerifyConditionsContext
): Promise<void> {
  resetPluginState();
  const { env, logger } = context;

  const platforms = validatePluginConfig(pluginConfig, env);
  if (!platforms.curseforge && !platforms.modrinth) {
    logger.log('No Minecraft publishing platforms are enabled; skipping platform verification.');
    return;
  }

  logger.log('Verifying Minecraft publishing platform credentials, projects, and metadata...');
  const remoteErrors = await ensureCatalogsLoaded(pluginConfig, platforms, logger);
  if (remoteErrors.length > 0) {
    throwAggregated(remoteErrors, 'Platform preflight verification failed');
  }
}

/**
 * Validates all strategy templates and platform game versions/loaders against the computed release.
 * Runs in `--dry-run` mode before `prepare` (builds / Git commits) and before Git tag creation.
 */
export async function verifyRelease(
  pluginConfig: PluginConfig,
  context: VerifyReleaseContext
): Promise<void> {
  const { env, logger } = context;
  const platforms = validatePluginConfig(pluginConfig, env);

  if (!platforms.curseforge && !platforms.modrinth) {
    return;
  }

  const catalogErrors = await ensureCatalogsLoaded(pluginConfig, platforms, logger);
  if (catalogErrors.length > 0) {
    throwAggregated(catalogErrors, 'Platform metadata loading failed during verifyRelease');
  }

  const strategies = getStrategies(pluginConfig.strategies);
  const errors: Error[] = [];
  const resolvedCurseForgeIds: Array<number[]> = [];
  const seenModrinthVersions = new Set<string>();

  for (const [index, strategy] of strategies.entries()) {
    const label = formatStrategyLabel(strategy, index);
    const validated = validateStrategyForRelease(
      pluginConfig,
      context,
      strategy,
      label,
      platforms,
      errors
    );

    if (validated.curseforgeIds) {
      resolvedCurseForgeIds.push(validated.curseforgeIds);
    }

    if (validated.modrinthVersionNumber) {
      if (seenModrinthVersions.has(validated.modrinthVersionNumber)) {
        logger.warn(
          `Duplicate Modrinth version_number "${validated.modrinthVersionNumber}" across strategies (${label}). Consider distinguishing strategies with e.g. "\${nextRelease.version}+\${loader}".`
        );
      }
      seenModrinthVersions.add(validated.modrinthVersionNumber);
    }
  }

  if (errors.length > 0) {
    throwAggregated(errors, 'Release verification failed for one or more strategies');
  }

  if (platforms.curseforge) {
    getPluginState().curseforgeGameVersionIdsByStrategy = resolvedCurseForgeIds;
    const summary = resolvedCurseForgeIds
      .map((ids, idx) => `${formatStrategyLabel(strategies[idx], idx)}: ${ids.length} tag(s)`)
      .join(', ');
    logger.log(`Verified CurseForge version IDs (${summary}).`);
  }
}

/**
 * Ensures CurseForge version IDs are ready and optionally verifies built artifacts before Git commit/tag.
 */
export async function prepare(pluginConfig: PluginConfig, context: PrepareContext): Promise<void> {
  const { env, logger } = context;
  const platforms = resolveEnabledPlatforms(pluginConfig, env);

  if (!platforms.curseforge && !platforms.modrinth) {
    return;
  }

  if (platforms.curseforge) {
    await ensureCurseForgeVersionIds(pluginConfig, context, platforms.curseforge, 'prepare');
  }

  if (pluginConfig.verify_files_in_prepare) {
    logger.log('Verifying publishable files during prepare...');
    await resolveAllPublishFiles(pluginConfig, context, platforms);
  }
}

interface PublishFailure {
  platform: PublishingPlatform;
  strategyLabel: string;
  error: PluginError;
}

function buildReleaseName(results: Pick<PublishResults, 'curseforge' | 'modrinth'>): string {
  const names: string[] = [];
  if (results.curseforge.length > 0) names.push('CurseForge');
  if (results.modrinth.length > 0) names.push('Modrinth');
  return names.join(' & ');
}

function logPartialFailureSummary(
  logger: PublishContext['logger'],
  results: Pick<PublishResults, 'curseforge' | 'modrinth'>,
  failures: PublishFailure[]
): void {
  const succeededLines = [
    ...results.curseforge.map((item) => `  - CurseForge: ${item.url}`),
    ...results.modrinth.map((item) => `  - Modrinth: ${item.url}`),
  ];
  const failedLines = failures.map(
    (failure) =>
      `  - ${formatPlatformLabel(failure.platform)} (${failure.strategyLabel}): ${failure.error.message}`
  );

  const summary = [
    'Publishing completed with errors.',
    succeededLines.length > 0
      ? `Succeeded uploads:\n${succeededLines.join('\n')}`
      : 'Succeeded uploads: none',
    `Failed uploads (manual recovery may be required since the Git tag was already pushed):\n${failedLines.join('\n')}`,
  ].join('\n');

  logger.error(summary);
}

/**
 * Resolves all files upfront, publishes across all enabled platforms and strategies with error isolation,
 * and returns a semantic-release compatible release summary.
 */
export async function publish(
  pluginConfig: PluginConfig,
  context: PublishContext
): Promise<PublishResults | false> {
  const { env, logger } = context;
  const platforms = resolveEnabledPlatforms(pluginConfig, env);

  if (!platforms.curseforge && !platforms.modrinth) {
    logger.log(
      'Skipping Minecraft publishing: no platforms have both project configuration and CI tokens.'
    );
    return false;
  }

  const state = getPluginState();
  const strategies = getStrategies(pluginConfig.strategies);

  const curseforgeIdsByStrategy = platforms.curseforge
    ? await ensureCurseForgeVersionIds(pluginConfig, context, platforms.curseforge, 'publish')
    : undefined;

  // Validate ALL files across ALL strategies and platforms BEFORE uploading a single byte.
  const filesByStrategy = await resolveAllPublishFiles(pluginConfig, context, platforms);

  const results: Pick<PublishResults, 'curseforge' | 'modrinth'> = {
    curseforge: [],
    modrinth: [],
  };
  const failures: PublishFailure[] = [];

  for (const [index, strategy] of strategies.entries()) {
    const strategyLabel = formatStrategyLabel(strategy, index);
    const strategyFiles = filesByStrategy[index];

    if (platforms.curseforge && strategyFiles.curseforge && curseforgeIdsByStrategy) {
      let recordedPrimary = false;
      try {
        const published = await publishToCurseforge({
          pluginConfig,
          context,
          strategy,
          files: strategyFiles.curseforge,
          gameVersionIds: curseforgeIdsByStrategy[index],
          modInfo: state.curseforgeModInfo,
          onPrimaryUploaded: (primary) => {
            recordedPrimary = true;
            results.curseforge.push({ url: primary.url });
          },
        });
        if (!recordedPrimary) {
          results.curseforge.push({ url: published.url });
        }
      } catch (error) {
        failures.push({
          platform: 'curseforge',
          strategyLabel,
          error: wrapStrategyError(error, 'curseforge', strategyLabel),
        });
      }
    }

    if (platforms.modrinth && strategyFiles.modrinth) {
      try {
        const published = await publishToModrinth({
          pluginConfig,
          context,
          strategy,
          files: strategyFiles.modrinth,
          slugCache: state.modrinthSlugCache,
          projectInfo: state.modrinthProjectInfo,
        });
        results.modrinth.push({ url: published.url });
      } catch (error) {
        failures.push({
          platform: 'modrinth',
          strategyLabel,
          error: wrapStrategyError(error, 'modrinth', strategyLabel),
        });
      }
    }
  }

  if (failures.length > 0) {
    logPartialFailureSummary(logger, results, failures);
    throwAggregated(
      failures.map((failure) => failure.error),
      `${failures.length} upload(s) failed during semantic-release-minecraft publish`
    );
  }

  return {
    name: buildReleaseName(results),
    url: results.modrinth[0]?.url ?? results.curseforge[0]?.url ?? '',
    curseforge: results.curseforge,
    modrinth: results.modrinth,
  };
}
