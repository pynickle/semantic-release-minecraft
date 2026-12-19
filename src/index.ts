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
import type { CurseForgeModInfo } from './clients/curseforge.js';
import {
  fetchModrinthTags,
  publishToModrinth,
  resolveModrinthProjectIdBySlug,
  validateModrinthVersionFields,
  verifyModrinthAuthAndProject,
} from './clients/modrinth.js';
import type { ModrinthProjectInfo, ModrinthTagSets } from './clients/modrinth.js';
import type { CurseForgeGameVersionMap } from './definitions/curseforge.js';
import type { PluginConfig, PublishingPlatform } from './definitions/plugin-config.js';
import { PluginError, throwAggregated } from './errors.js';
import {
  formatStrategyLabel,
  getConfiguredStrategies,
  resolveEffectiveStrategyConfig,
  resolveEnabledPlatforms,
  validatePluginConfig,
} from './utils/config.js';
import type { EnabledPlatforms } from './utils/config.js';
import { resolveAllPublishFiles } from './utils/files.js';
import {
  createTemplateContext,
  renderTemplate,
  resolveAndRenderTemplate,
  resolveAndRenderTemplates,
} from './utils/template.js';

export interface PublishResults {
  name: string;
  url: string;
  curseforge: Array<{ url: string }>;
  modrinth: Array<{ url: string }>;
}

interface PreflightState {
  curseforgeVersionMap?: CurseForgeGameVersionMap;
  curseforgeModInfo?: CurseForgeModInfo;
  curseforgeGameVersionIdsByStrategy?: Array<number[]>;
  modrinthProjectInfo?: ModrinthProjectInfo;
  modrinthTags?: ModrinthTagSets;
  modrinthSlugCache: Map<string, string>;
}

function createPreflightState(): PreflightState {
  return {
    modrinthSlugCache: new Map<string, string>(),
  };
}

let state: PreflightState = createPreflightState();

/**
 * Resets cached per-run state. Primarily intended for test isolation.
 */
export function resetPluginState(): void {
  state = createPreflightState();
}

function collectModrinthDependencySlugs(pluginConfig: PluginConfig): string[] {
  const slugs = new Set<string>();
  const strategies = getConfiguredStrategies(pluginConfig);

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

async function ensureCatalogsLoaded(
  pluginConfig: PluginConfig,
  enabledPlatforms: EnabledPlatforms,
  env: Record<string, string | undefined>,
  logger: Pick<VerifyConditionsContext['logger'], 'log' | 'warn'>
): Promise<Error[]> {
  const tasks: Array<Promise<void>> = [];
  const errors: Error[] = [];

  if (enabledPlatforms.curseforge) {
    const apiKey = env.CURSEFORGE_API_KEY!;
    const projectId = pluginConfig.curseforge!.project_id;

    if (!state.curseforgeVersionMap) {
      tasks.push(
        fetchCurseForgeGameVersionMap(apiKey, logger)
          .then((map) => {
            state.curseforgeVersionMap = map;
          })
          .catch((error: unknown) => {
            errors.push(error instanceof Error ? error : new Error(String(error)));
          })
      );
    }

    if (!state.curseforgeModInfo) {
      tasks.push(
        verifyCurseForgeProject(apiKey, projectId, logger)
          .then((info) => {
            state.curseforgeModInfo = info;
          })
          .catch((error: unknown) => {
            errors.push(error instanceof Error ? error : new Error(String(error)));
          })
      );
    }
  }

  if (enabledPlatforms.modrinth) {
    const token = env.MODRINTH_TOKEN!;
    const projectId = pluginConfig.modrinth!.project_id;

    if (!state.modrinthProjectInfo) {
      tasks.push(
        verifyModrinthAuthAndProject(token, projectId, logger)
          .then((info) => {
            state.modrinthProjectInfo = info;
          })
          .catch((error: unknown) => {
            errors.push(error instanceof Error ? error : new Error(String(error)));
          })
      );
    }

    if (!state.modrinthTags) {
      tasks.push(
        fetchModrinthTags(logger)
          .then((tags) => {
            state.modrinthTags = tags;
          })
          .catch((error: unknown) => {
            errors.push(error instanceof Error ? error : new Error(String(error)));
          })
      );
    }

    for (const slug of collectModrinthDependencySlugs(pluginConfig)) {
      if (!state.modrinthSlugCache.has(slug)) {
        tasks.push(
          resolveModrinthProjectIdBySlug(slug, token, state.modrinthSlugCache, logger)
            .then(() => undefined)
            .catch((error: unknown) => {
              errors.push(error instanceof Error ? error : new Error(String(error)));
            })
        );
      }
    }
  }

  await Promise.all(tasks);
  return errors;
}

function validateStrategyTemplates(
  pluginConfig: PluginConfig,
  context: VerifyReleaseContext,
  strategyIndex: number,
  enabledPlatforms: EnabledPlatforms
): { modrinthVersionNumber?: string; modrinthGameVersions: string[]; modrinthLoaders: string[] } {
  const strategy = getConfiguredStrategies(pluginConfig)[strategyIndex];
  const effective = resolveEffectiveStrategyConfig(pluginConfig, strategy);
  const templateContext = createTemplateContext(context, strategy);

  let modrinthVersionNumber: string | undefined;
  let modrinthGameVersions: string[] = [];
  let modrinthLoaders: string[] = [];

  if (enabledPlatforms.curseforge && effective.curseforge) {
    resolveAndRenderTemplate(
      [effective.curseforge.display_name, pluginConfig.display_name],
      templateContext,
      'curseforge.display_name'
    );
    resolveAndRenderTemplates(
      [effective.curseforge.glob, pluginConfig.glob],
      templateContext,
      'curseforge.glob'
    );
    resolveAndRenderTemplates(
      [effective.curseforge.primary_file_glob, pluginConfig.primary_file_glob],
      templateContext,
      'curseforge.primary_file_glob'
    );
    if (effective.curseforge.changelog) {
      renderTemplate(effective.curseforge.changelog, templateContext, 'curseforge.changelog');
    }
  }

  if (enabledPlatforms.modrinth && effective.modrinth) {
    resolveAndRenderTemplate(
      [effective.modrinth.display_name, pluginConfig.display_name],
      templateContext,
      'modrinth.display_name'
    );
    resolveAndRenderTemplates(
      [effective.modrinth.glob, pluginConfig.glob],
      templateContext,
      'modrinth.glob'
    );
    resolveAndRenderTemplates(
      [effective.modrinth.primary_file_glob, pluginConfig.primary_file_glob],
      templateContext,
      'modrinth.primary_file_glob'
    );
    if (effective.modrinth.changelog) {
      renderTemplate(effective.modrinth.changelog, templateContext, 'modrinth.changelog');
    }
    modrinthVersionNumber =
      resolveAndRenderTemplate(
        [effective.modrinth.version_number],
        templateContext,
        'modrinth.version_number'
      ) ?? context.nextRelease.version;
    modrinthGameVersions =
      resolveAndRenderTemplates(
        [effective.modrinth.game_versions, pluginConfig.game_versions],
        templateContext,
        'modrinth.game_versions'
      ) ?? [];
    modrinthLoaders =
      resolveAndRenderTemplates(
        [effective.modrinth.mod_loaders, pluginConfig.mod_loaders],
        templateContext,
        'modrinth.mod_loaders'
      ) ?? [];
  }

  return { modrinthVersionNumber, modrinthGameVersions, modrinthLoaders };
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

  const enabledPlatforms = validatePluginConfig(pluginConfig, env);
  if (!enabledPlatforms.curseforge && !enabledPlatforms.modrinth) {
    logger.log('No Minecraft publishing platforms are enabled; skipping platform verification.');
    return;
  }

  logger.log('Verifying Minecraft publishing platform credentials, projects, and metadata...');
  const remoteErrors = await ensureCatalogsLoaded(pluginConfig, enabledPlatforms, env, logger);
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
  const enabledPlatforms = validatePluginConfig(pluginConfig, env);

  if (!enabledPlatforms.curseforge && !enabledPlatforms.modrinth) {
    return;
  }

  const catalogErrors = await ensureCatalogsLoaded(pluginConfig, enabledPlatforms, env, logger);
  if (catalogErrors.length > 0) {
    throwAggregated(catalogErrors, 'Platform metadata loading failed during verifyRelease');
  }

  const strategies = getConfiguredStrategies(pluginConfig);
  const errors: Error[] = [];
  const resolvedCurseForgeIds: Array<number[]> = [];
  const seenModrinthVersions = new Set<string>();

  for (const [index, strategy] of strategies.entries()) {
    const label = formatStrategyLabel(strategy, index);
    try {
      const rendered = validateStrategyTemplates(pluginConfig, context, index, enabledPlatforms);

      if (enabledPlatforms.curseforge && state.curseforgeVersionMap) {
        const versionIds = resolveCurseForgeGameVersionIds(
          state.curseforgeVersionMap,
          pluginConfig,
          context,
          strategy,
          label
        );
        resolvedCurseForgeIds.push(versionIds);
      }

      if (enabledPlatforms.modrinth && state.modrinthTags) {
        validateModrinthVersionFields(
          state.modrinthTags,
          rendered.modrinthGameVersions,
          rendered.modrinthLoaders,
          label
        );

        if (rendered.modrinthVersionNumber) {
          if (seenModrinthVersions.has(rendered.modrinthVersionNumber)) {
            logger.warn(
              `Duplicate Modrinth version_number "${rendered.modrinthVersionNumber}" across strategies (${label}). Consider distinguishing strategies with e.g. "\${nextRelease.version}+\${loader}".`
            );
          }
          seenModrinthVersions.add(rendered.modrinthVersionNumber);
        }
      }
    } catch (error) {
      errors.push(error instanceof Error ? error : new Error(String(error)));
    }
  }

  if (errors.length > 0) {
    throwAggregated(errors, 'Release verification failed for one or more strategies');
  }

  if (enabledPlatforms.curseforge) {
    state.curseforgeGameVersionIdsByStrategy = resolvedCurseForgeIds;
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
  const enabledPlatforms = resolveEnabledPlatforms(pluginConfig, env);

  if (!enabledPlatforms.curseforge && !enabledPlatforms.modrinth) {
    return;
  }

  if (enabledPlatforms.curseforge && !state.curseforgeGameVersionIdsByStrategy) {
    const catalogErrors = await ensureCatalogsLoaded(pluginConfig, enabledPlatforms, env, logger);
    if (catalogErrors.length > 0) {
      throwAggregated(catalogErrors, 'Failed to fetch CurseForge metadata during prepare');
    }

    const strategies = getConfiguredStrategies(pluginConfig);
    state.curseforgeGameVersionIdsByStrategy = strategies.map((strategy, index) =>
      resolveCurseForgeGameVersionIds(
        state.curseforgeVersionMap!,
        pluginConfig,
        context,
        strategy,
        formatStrategyLabel(strategy, index)
      )
    );
  }

  if (pluginConfig.verify_files_in_prepare) {
    logger.log('Verifying publishable files during prepare...');
    await resolveAllPublishFiles(pluginConfig, context, enabledPlatforms);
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

function toPluginError(
  error: unknown,
  platform: PublishingPlatform,
  strategyLabel: string
): PluginError {
  if (error instanceof PluginError) {
    return new PluginError(
      error.code,
      `[${platform} / ${strategyLabel}] ${error.message}`,
      error.details,
      { cause: error }
    );
  }
  const message = error instanceof Error ? error.message : String(error);
  return new PluginError(
    'EPUBLISHFAILED',
    `[${platform} / ${strategyLabel}] ${message}`,
    undefined,
    {
      cause: error,
    }
  );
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
    (failure) => `  - ${failure.platform} (${failure.strategyLabel}): ${failure.error.message}`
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
  const enabledPlatforms = resolveEnabledPlatforms(pluginConfig, env);

  if (!enabledPlatforms.curseforge && !enabledPlatforms.modrinth) {
    logger.log(
      'Skipping Minecraft publishing: no platforms have both project configuration and CI tokens.'
    );
    return false;
  }

  const strategies = getConfiguredStrategies(pluginConfig);

  // Support standalone publish() invocations where verifyConditions/verifyRelease were not run.
  if (enabledPlatforms.curseforge && !state.curseforgeGameVersionIdsByStrategy) {
    const catalogErrors = await ensureCatalogsLoaded(
      pluginConfig,
      { curseforge: true, modrinth: false },
      env,
      logger
    );
    if (catalogErrors.length > 0) {
      throwAggregated(catalogErrors, 'Failed to load CurseForge metadata before publish');
    }
    state.curseforgeGameVersionIdsByStrategy = strategies.map((strategy, index) =>
      resolveCurseForgeGameVersionIds(
        state.curseforgeVersionMap!,
        pluginConfig,
        context,
        strategy,
        formatStrategyLabel(strategy, index)
      )
    );
  }

  // Validate ALL files across ALL strategies and platforms BEFORE uploading a single byte.
  const filesByStrategy = await resolveAllPublishFiles(pluginConfig, context, enabledPlatforms);

  const results: Pick<PublishResults, 'curseforge' | 'modrinth'> = {
    curseforge: [],
    modrinth: [],
  };
  const failures: PublishFailure[] = [];

  for (const [index, strategy] of strategies.entries()) {
    const strategyLabel = formatStrategyLabel(strategy, index);
    const strategyFiles = filesByStrategy[index];

    if (enabledPlatforms.curseforge && strategyFiles.curseforge) {
      try {
        const published = await publishToCurseforge({
          pluginConfig,
          context,
          strategy,
          files: strategyFiles.curseforge,
          gameVersionIds: state.curseforgeGameVersionIdsByStrategy![index],
          modInfo: state.curseforgeModInfo,
        });
        results.curseforge.push({ url: published.url });
      } catch (error) {
        failures.push({
          platform: 'curseforge',
          strategyLabel,
          error: toPluginError(error, 'curseforge', strategyLabel),
        });
      }
    }

    if (enabledPlatforms.modrinth && strategyFiles.modrinth) {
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
          error: toPluginError(error, 'modrinth', strategyLabel),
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
