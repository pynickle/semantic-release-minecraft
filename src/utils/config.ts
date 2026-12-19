import {
  CURSEFORGE_CHANGELOG_TYPES,
  CURSEFORGE_RELATION_TYPES,
  GLOBAL_DEPENDENCY_TYPES,
  MODRINTH_ENVIRONMENTS,
  MODRINTH_REQUESTED_STATUSES,
  MODRINTH_STATUSES,
  RELEASE_TYPES,
} from '../definitions/plugin-config.js';
import type {
  CurseForgeConfig,
  DependencyConfig,
  ModrinthConfig,
  ModrinthDependencyConfig,
  PluginConfig,
  PublishingPlatform,
  Strategy,
  StrategyCurseForgeOverride,
  StrategyModrinthOverride,
} from '../definitions/plugin-config.js';
import { PluginError, throwAggregated } from '../errors.js';
import { validateTemplateSyntax } from './template.js';

export interface ResolvedCurseForgeAuth {
  projectId: string;
  apiKey: string;
  token: string;
}

export interface ResolvedModrinthAuth {
  projectId: string;
  token: string;
}

export interface ResolvedPlatforms {
  curseforge?: ResolvedCurseForgeAuth;
  modrinth?: ResolvedModrinthAuth;
}

export interface EffectiveStrategyConfig {
  dependencies?: DependencyConfig[];
  curseforge?: CurseForgeConfig;
  modrinth?: ModrinthConfig;
}

const PLATFORM_LABELS: Record<PublishingPlatform, string> = {
  curseforge: 'CurseForge',
  modrinth: 'Modrinth',
};

export function formatPlatformLabel(platform: PublishingPlatform): string {
  return PLATFORM_LABELS[platform];
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function validateEnum<T extends string>(
  value: unknown,
  allowed: readonly T[],
  fieldName: string,
  errors: PluginError[]
): void {
  if (value === undefined) return;
  if (typeof value !== 'string' || !allowed.includes(value as T)) {
    errors.push(
      new PluginError(
        'EINVALIDCONFIG',
        `Invalid "${fieldName}": ${JSON.stringify(value)}.`,
        `Expected one of: ${allowed.join(', ')}.`
      )
    );
  }
}

function collectTemplateSyntaxError(
  template: string,
  fieldName: string,
  errors: PluginError[]
): void {
  try {
    validateTemplateSyntax(template, fieldName);
  } catch (error) {
    if (error instanceof PluginError) {
      errors.push(error);
      return;
    }
    throw error;
  }
}

function validateTemplateValueField(
  value: unknown,
  fieldName: string,
  errors: PluginError[]
): void {
  if (value === undefined) return;

  if (typeof value === 'string') {
    collectTemplateSyntaxError(value, fieldName, errors);
    return;
  }

  if (Array.isArray(value)) {
    for (const [index, entry] of value.entries()) {
      if (typeof entry !== 'string') {
        errors.push(
          new PluginError(
            'EINVALIDCONFIG',
            `Invalid "${fieldName}[${index}]": expected a string, got ${typeof entry}.`
          )
        );
        continue;
      }
      collectTemplateSyntaxError(entry, `${fieldName}[${index}]`, errors);
    }
    return;
  }

  errors.push(
    new PluginError(
      'EINVALIDCONFIG',
      `Invalid "${fieldName}": expected a string or string array, got ${typeof value}.`
    )
  );
}

function validateSingleTemplateField(
  value: unknown,
  fieldName: string,
  errors: PluginError[]
): void {
  if (value === undefined) return;
  if (typeof value !== 'string') {
    errors.push(
      new PluginError(
        'EINVALIDCONFIG',
        `Invalid "${fieldName}": expected a string, got ${typeof value}.`
      )
    );
    return;
  }

  collectTemplateSyntaxError(value, fieldName, errors);
}

function validateJavaVersions(value: unknown, fieldName: string, errors: PluginError[]): void {
  if (value === undefined) return;
  if (value === null) {
    errors.push(
      new PluginError(
        'EINVALIDCONFIG',
        `Invalid "${fieldName}": null.`,
        'Expected a positive integer Java version or array of positive integers (e.g. 17, 21, 25).'
      )
    );
    return;
  }

  const items = Array.isArray(value) ? value : [value];
  for (const [index, version] of items.entries()) {
    if (typeof version !== 'number' || !Number.isInteger(version) || version <= 0) {
      errors.push(
        new PluginError(
          'EINVALIDCONFIG',
          `Invalid "${fieldName}[${index}]": ${JSON.stringify(version)}.`,
          'Expected a positive integer Java version (e.g. 17, 21, 25).'
        )
      );
    }
  }
}

function validateObjectArray(
  items: unknown,
  fieldName: string,
  errors: PluginError[],
  validateItem: (item: Record<string, unknown>, itemPath: string) => void
): void {
  if (items === undefined) return;
  if (!Array.isArray(items)) {
    errors.push(new PluginError('EINVALIDCONFIG', `Invalid "${fieldName}": expected an array.`));
    return;
  }

  for (const [index, entry] of items.entries()) {
    const itemPath = `${fieldName}[${index}]`;
    if (!isPlainObject(entry)) {
      errors.push(new PluginError('EINVALIDCONFIG', `Invalid "${itemPath}": expected an object.`));
      continue;
    }
    validateItem(entry, itemPath);
  }
}

function validateGlobalDependencies(
  dependencies: unknown,
  fieldName: string,
  errors: PluginError[]
): void {
  validateObjectArray(dependencies, fieldName, errors, (dep, itemPath) => {
    if (!isNonEmptyString(dep.slug)) {
      errors.push(
        new PluginError(
          'EINVALIDCONFIG',
          `Invalid "${itemPath}.slug": expected a non-empty string.`
        )
      );
    }
    if (dep.type === undefined) {
      errors.push(
        new PluginError(
          'EINVALIDCONFIG',
          `Missing "${itemPath}.type".`,
          `Expected one of: ${GLOBAL_DEPENDENCY_TYPES.join(', ')}.`
        )
      );
    } else {
      validateEnum(dep.type, GLOBAL_DEPENDENCY_TYPES, `${itemPath}.type`, errors);
    }
  });
}

function validateCurseForgeRelations(
  relations: unknown,
  fieldName: string,
  errors: PluginError[]
): void {
  validateObjectArray(relations, fieldName, errors, (relation, itemPath) => {
    if (!isNonEmptyString(relation.slug)) {
      errors.push(
        new PluginError(
          'EINVALIDCONFIG',
          `Invalid "${itemPath}.slug": expected a non-empty string.`
        )
      );
    }
    if (relation.type === undefined && 'dependency_type' in relation) {
      errors.push(
        new PluginError(
          'EINVALIDCONFIG',
          `Invalid "${itemPath}": found "dependency_type" instead of "type".`,
          `CurseForge relations use the "type" field (${CURSEFORGE_RELATION_TYPES.join(', ')}).`
        )
      );
    } else if (relation.type === undefined) {
      errors.push(
        new PluginError(
          'EINVALIDCONFIG',
          `Missing "${itemPath}.type".`,
          `Expected one of: ${CURSEFORGE_RELATION_TYPES.join(', ')}.`
        )
      );
    } else {
      validateEnum(relation.type, CURSEFORGE_RELATION_TYPES, `${itemPath}.type`, errors);
    }
  });
}

function validateModrinthDependencies(
  dependencies: unknown,
  fieldName: string,
  errors: PluginError[]
): void {
  validateObjectArray(dependencies, fieldName, errors, (dep, itemPath) => {
    const typedDep = dep as Partial<ModrinthDependencyConfig>;
    const identifierFields = ['project_id', 'version_id', 'file_name'] as const;

    for (const field of identifierFields) {
      if (dep[field] !== undefined && !isNonEmptyString(dep[field])) {
        errors.push(
          new PluginError(
            'EINVALIDCONFIG',
            `Invalid "${itemPath}.${field}": expected a non-empty string.`
          )
        );
      }
    }

    if (
      !isNonEmptyString(typedDep.project_id) &&
      !isNonEmptyString(typedDep.version_id) &&
      !isNonEmptyString(typedDep.file_name)
    ) {
      errors.push(
        new PluginError(
          'EINVALIDCONFIG',
          `Invalid "${itemPath}": must specify at least one of "project_id", "version_id", or "file_name".`
        )
      );
    }

    if (dep.dependency_type === undefined) {
      errors.push(
        new PluginError(
          'EINVALIDCONFIG',
          `Missing "${itemPath}.dependency_type".`,
          `Expected one of: ${GLOBAL_DEPENDENCY_TYPES.join(', ')}.`
        )
      );
    } else {
      validateEnum(
        dep.dependency_type,
        GLOBAL_DEPENDENCY_TYPES,
        `${itemPath}.dependency_type`,
        errors
      );
    }
  });
}

function validatePlatformProjectId(
  block: Record<string, unknown>,
  prefix: string,
  isStrategyOverride: boolean,
  errors: PluginError[]
): void {
  if (isStrategyOverride) {
    if ('project_id' in block && block.project_id !== undefined) {
      errors.push(
        new PluginError(
          'EINVALIDCONFIG',
          `"${prefix}.project_id" cannot be overridden inside a strategy.`,
          'Configure "project_id" at the top-level platform block instead.'
        )
      );
    }
    return;
  }

  if (!isNonEmptyString(block.project_id)) {
    errors.push(
      new PluginError(
        'EINVALIDCONFIG',
        `Invalid "${prefix}.project_id": expected a non-empty string, got ${JSON.stringify(block.project_id)}.`,
        'Wrap numeric CurseForge project IDs in quotes (e.g. "1250626").'
      )
    );
  }
}

function validateCurseForgeBlock(
  block: StrategyCurseForgeOverride | CurseForgeConfig | undefined,
  prefix: string,
  isStrategyOverride: boolean,
  errors: PluginError[]
): void {
  if (block === undefined) return;
  if (!isPlainObject(block)) {
    errors.push(new PluginError('EINVALIDCONFIG', `Invalid "${prefix}": expected an object.`));
    return;
  }

  validatePlatformProjectId(block, prefix, isStrategyOverride, errors);
  validateTemplateValueField(block.game_versions, `${prefix}.game_versions`, errors);
  validateTemplateValueField(block.mod_loaders, `${prefix}.mod_loaders`, errors);
  validateTemplateValueField(block.environments, `${prefix}.environments`, errors);
  validateTemplateValueField(
    block.game_versions_for_plugins,
    `${prefix}.game_versions_for_plugins`,
    errors
  );
  validateTemplateValueField(
    block.game_versions_for_addon,
    `${prefix}.game_versions_for_addon`,
    errors
  );
  validateTemplateValueField(block.glob, `${prefix}.glob`, errors);
  validateTemplateValueField(block.primary_file_glob, `${prefix}.primary_file_glob`, errors);
  validateSingleTemplateField(block.display_name, `${prefix}.display_name`, errors);
  validateSingleTemplateField(block.changelog, `${prefix}.changelog`, errors);
  validateEnum(
    block.changelog_type,
    CURSEFORGE_CHANGELOG_TYPES,
    `${prefix}.changelog_type`,
    errors
  );
  validateJavaVersions(block.java_versions, `${prefix}.java_versions`, errors);
  validateCurseForgeRelations(block.relations, `${prefix}.relations`, errors);
}

function validateModrinthBlock(
  block: StrategyModrinthOverride | ModrinthConfig | undefined,
  prefix: string,
  isStrategyOverride: boolean,
  errors: PluginError[]
): void {
  if (block === undefined) return;
  if (!isPlainObject(block)) {
    errors.push(new PluginError('EINVALIDCONFIG', `Invalid "${prefix}": expected an object.`));
    return;
  }

  validatePlatformProjectId(block, prefix, isStrategyOverride, errors);
  validateTemplateValueField(block.game_versions, `${prefix}.game_versions`, errors);
  validateTemplateValueField(block.mod_loaders, `${prefix}.mod_loaders`, errors);
  validateTemplateValueField(block.glob, `${prefix}.glob`, errors);
  validateTemplateValueField(block.primary_file_glob, `${prefix}.primary_file_glob`, errors);
  validateSingleTemplateField(block.display_name, `${prefix}.display_name`, errors);
  validateSingleTemplateField(block.version_number, `${prefix}.version_number`, errors);
  validateSingleTemplateField(block.changelog, `${prefix}.changelog`, errors);
  validateEnum(block.environment, MODRINTH_ENVIRONMENTS, `${prefix}.environment`, errors);
  validateEnum(block.status, MODRINTH_STATUSES, `${prefix}.status`, errors);
  validateEnum(
    block.requested_status,
    MODRINTH_REQUESTED_STATUSES,
    `${prefix}.requested_status`,
    errors
  );
  validateModrinthDependencies(block.dependencies, `${prefix}.dependencies`, errors);
}

function collectPlatformAuthErrors(
  pluginConfig: PluginConfig,
  env: Record<string, string | undefined>,
  errors: PluginError[]
): ResolvedPlatforms {
  const skipMissingToken = Boolean(pluginConfig.skip_missing_token);
  const curseforgeProjectId = isNonEmptyString(pluginConfig.curseforge?.project_id)
    ? pluginConfig.curseforge!.project_id.trim()
    : undefined;
  const curseforgeApiKey = isNonEmptyString(env.CURSEFORGE_API_KEY)
    ? env.CURSEFORGE_API_KEY
    : undefined;
  const curseforgeToken = isNonEmptyString(env.CURSEFORGE_TOKEN) ? env.CURSEFORGE_TOKEN : undefined;

  let curseforge: ResolvedCurseForgeAuth | undefined;
  if (curseforgeApiKey || curseforgeToken) {
    if (!curseforgeProjectId && pluginConfig.curseforge === undefined) {
      errors.push(
        new PluginError(
          'EMISSINGPROJECTID',
          'CurseForge project ID is required when CURSEFORGE_API_KEY or CURSEFORGE_TOKEN is set.',
          'Set "curseforge.project_id" in your semantic-release-minecraft plugin configuration.'
        )
      );
    }
    if (!curseforgeApiKey) {
      errors.push(
        new PluginError(
          'EMISSINGTOKEN',
          'CURSEFORGE_API_KEY is required for CurseForge publishing.',
          'Provide CURSEFORGE_API_KEY (CurseForge Core API key) alongside CURSEFORGE_TOKEN.'
        )
      );
    }
    if (!curseforgeToken) {
      errors.push(
        new PluginError(
          'EMISSINGTOKEN',
          'CURSEFORGE_TOKEN is required for CurseForge publishing.',
          'Provide CURSEFORGE_TOKEN (CurseForge upload API token) alongside CURSEFORGE_API_KEY.'
        )
      );
    }
    if (curseforgeProjectId && curseforgeApiKey && curseforgeToken) {
      curseforge = {
        projectId: curseforgeProjectId,
        apiKey: curseforgeApiKey,
        token: curseforgeToken,
      };
    }
  } else if (curseforgeProjectId && !skipMissingToken) {
    errors.push(
      new PluginError(
        'EMISSINGTOKEN',
        'CurseForge is configured ("curseforge.project_id") but CURSEFORGE_API_KEY and CURSEFORGE_TOKEN are missing.',
        'Set both CURSEFORGE_API_KEY and CURSEFORGE_TOKEN in your environment, or set "skip_missing_token": true to skip publishing when tokens are absent.'
      )
    );
  }

  const modrinthProjectId = isNonEmptyString(pluginConfig.modrinth?.project_id)
    ? pluginConfig.modrinth!.project_id.trim()
    : undefined;
  const modrinthToken = isNonEmptyString(env.MODRINTH_TOKEN) ? env.MODRINTH_TOKEN : undefined;

  let modrinth: ResolvedModrinthAuth | undefined;
  if (modrinthToken) {
    if (!modrinthProjectId && pluginConfig.modrinth === undefined) {
      errors.push(
        new PluginError(
          'EMISSINGPROJECTID',
          'Modrinth project ID is required when MODRINTH_TOKEN is set.',
          'Set "modrinth.project_id" in your semantic-release-minecraft plugin configuration.'
        )
      );
    }
    if (modrinthProjectId) {
      modrinth = {
        projectId: modrinthProjectId,
        token: modrinthToken,
      };
    }
  } else if (modrinthProjectId && !skipMissingToken) {
    errors.push(
      new PluginError(
        'EMISSINGTOKEN',
        'Modrinth is configured ("modrinth.project_id") but MODRINTH_TOKEN is missing.',
        'Set MODRINTH_TOKEN in your environment, or set "skip_missing_token": true to skip publishing when tokens are absent.'
      )
    );
  }

  return { curseforge, modrinth };
}

export function resolveEnabledPlatforms(
  pluginConfig: PluginConfig,
  env: Record<string, string | undefined>
): ResolvedPlatforms {
  const curseforgeProjectId = isNonEmptyString(pluginConfig.curseforge?.project_id)
    ? pluginConfig.curseforge!.project_id.trim()
    : undefined;
  const curseforgeApiKey = isNonEmptyString(env.CURSEFORGE_API_KEY)
    ? env.CURSEFORGE_API_KEY
    : undefined;
  const curseforgeToken = isNonEmptyString(env.CURSEFORGE_TOKEN) ? env.CURSEFORGE_TOKEN : undefined;

  const modrinthProjectId = isNonEmptyString(pluginConfig.modrinth?.project_id)
    ? pluginConfig.modrinth!.project_id.trim()
    : undefined;
  const modrinthToken = isNonEmptyString(env.MODRINTH_TOKEN) ? env.MODRINTH_TOKEN : undefined;

  return {
    curseforge:
      curseforgeProjectId && curseforgeApiKey && curseforgeToken
        ? { projectId: curseforgeProjectId, apiKey: curseforgeApiKey, token: curseforgeToken }
        : undefined,
    modrinth:
      modrinthProjectId && modrinthToken
        ? { projectId: modrinthProjectId, token: modrinthToken }
        : undefined,
  };
}

/**
 * Validates static plugin configuration and environment variables, aggregating all errors.
 */
export function validatePluginConfig(
  pluginConfig: PluginConfig,
  env: Record<string, string | undefined>
): ResolvedPlatforms {
  const errors: PluginError[] = [];

  const resolvedPlatforms = collectPlatformAuthErrors(pluginConfig, env, errors);

  validateEnum(pluginConfig.release_type, RELEASE_TYPES, 'release_type', errors);
  validateTemplateValueField(pluginConfig.game_versions, 'game_versions', errors);
  validateTemplateValueField(pluginConfig.mod_loaders, 'mod_loaders', errors);
  validateSingleTemplateField(pluginConfig.display_name, 'display_name', errors);
  validateTemplateValueField(pluginConfig.glob, 'glob', errors);
  validateTemplateValueField(pluginConfig.primary_file_glob, 'primary_file_glob', errors);
  validateGlobalDependencies(pluginConfig.dependencies, 'dependencies', errors);

  validateCurseForgeBlock(pluginConfig.curseforge, 'curseforge', false, errors);
  validateModrinthBlock(pluginConfig.modrinth, 'modrinth', false, errors);

  if (pluginConfig.strategies !== undefined) {
    if (!Array.isArray(pluginConfig.strategies) || pluginConfig.strategies.length === 0) {
      errors.push(
        new PluginError(
          'EINVALIDCONFIG',
          'Invalid "strategies": expected a non-empty array of strategy objects.',
          'Remove "strategies" to use a single default strategy, or provide at least one strategy object.'
        )
      );
    } else {
      for (const [index, strategy] of pluginConfig.strategies.entries()) {
        const prefix = `strategies[${index}]`;
        if (!isPlainObject(strategy)) {
          errors.push(
            new PluginError('EINVALIDCONFIG', `Invalid "${prefix}": expected a plain object.`)
          );
          continue;
        }
        validateGlobalDependencies(strategy.dependencies, `${prefix}.dependencies`, errors);
        validateCurseForgeBlock(strategy.curseforge, `${prefix}.curseforge`, true, errors);
        validateModrinthBlock(strategy.modrinth, `${prefix}.modrinth`, true, errors);
      }
    }
  }

  if (errors.length > 0) {
    throwAggregated(errors, 'Invalid semantic-release-minecraft configuration');
  }

  return resolvedPlatforms;
}

/**
 * Merges global configuration with strategy-level dependencies and platform overrides,
 * preserving top-level `project_id` so strategies cannot diverge it.
 */
export function resolveEffectiveStrategyConfig(
  pluginConfig: PluginConfig,
  strategy: Strategy
): EffectiveStrategyConfig {
  const hasGlobalDeps = pluginConfig.dependencies !== undefined;
  const hasStrategyDeps = strategy.dependencies !== undefined;
  const dependencies =
    hasGlobalDeps || hasStrategyDeps
      ? [...(pluginConfig.dependencies ?? []), ...(strategy.dependencies ?? [])]
      : undefined;

  const curseforge = pluginConfig.curseforge
    ? {
        ...pluginConfig.curseforge,
        ...strategy.curseforge,
        project_id: pluginConfig.curseforge.project_id,
      }
    : undefined;

  const modrinth = pluginConfig.modrinth
    ? {
        ...pluginConfig.modrinth,
        ...strategy.modrinth,
        project_id: pluginConfig.modrinth.project_id,
      }
    : undefined;

  return { dependencies, curseforge, modrinth };
}

export function formatStrategyLabel(strategy: Strategy, index: number): string {
  const keys = Object.entries(strategy)
    .filter(([key, value]) => {
      if (key === 'dependencies' || key === 'curseforge' || key === 'modrinth') return false;
      return typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean';
    })
    .map(([key, value]) => `${key}=${String(value)}`);

  return keys.length > 0 ? `strategy #${index + 1} (${keys.join(', ')})` : `strategy #${index + 1}`;
}
