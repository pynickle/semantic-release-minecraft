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
  CurseForgeRelationConfig,
  DependencyConfig,
  ModrinthConfig,
  ModrinthDependencyConfig,
  PluginConfig,
  Strategy,
  StrategyCurseForgeOverride,
  StrategyModrinthOverride,
  TemplateValue,
} from '../definitions/plugin-config.js';
import { PluginError, throwAggregated } from '../errors.js';
import { validateTemplateSyntax } from './template.js';
import { getStrategies, toArray } from './utils.js';

export interface EnabledPlatforms {
  curseforge: boolean;
  modrinth: boolean;
}

export interface EffectiveStrategyConfig {
  dependencies?: DependencyConfig[];
  curseforge?: CurseForgeConfig;
  modrinth?: ModrinthConfig;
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

function validateTemplateValueField(
  value: unknown,
  fieldName: string,
  errors: PluginError[]
): void {
  if (value === undefined) return;

  if (typeof value === 'string') {
    try {
      validateTemplateSyntax(value, fieldName);
    } catch (error) {
      if (error instanceof PluginError) errors.push(error);
    }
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
      try {
        validateTemplateSyntax(entry, `${fieldName}[${index}]`);
      } catch (error) {
        if (error instanceof PluginError) errors.push(error);
      }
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

  try {
    validateTemplateSyntax(value, fieldName);
  } catch (error) {
    if (error instanceof PluginError) errors.push(error);
  }
}

function validateJavaVersions(value: unknown, fieldName: string, errors: PluginError[]): void {
  if (value === undefined) return;
  const items = toArray(value as number | number[]);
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

function validateGlobalDependencies(
  dependencies: unknown,
  fieldName: string,
  errors: PluginError[]
): void {
  if (dependencies === undefined) return;
  if (!Array.isArray(dependencies)) {
    errors.push(new PluginError('EINVALIDCONFIG', `Invalid "${fieldName}": expected an array.`));
    return;
  }

  for (const [index, dep] of dependencies.entries()) {
    const itemPath = `${fieldName}[${index}]`;
    if (!isPlainObject(dep)) {
      errors.push(new PluginError('EINVALIDCONFIG', `Invalid "${itemPath}": expected an object.`));
      continue;
    }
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
  }
}

function validateCurseForgeRelations(
  relations: unknown,
  fieldName: string,
  errors: PluginError[]
): void {
  if (relations === undefined) return;
  if (!Array.isArray(relations)) {
    errors.push(new PluginError('EINVALIDCONFIG', `Invalid "${fieldName}": expected an array.`));
    return;
  }

  for (const [index, relation] of relations.entries()) {
    const itemPath = `${fieldName}[${index}]`;
    if (!isPlainObject(relation)) {
      errors.push(new PluginError('EINVALIDCONFIG', `Invalid "${itemPath}": expected an object.`));
      continue;
    }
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
  }
}

function validateModrinthDependencies(
  dependencies: unknown,
  fieldName: string,
  errors: PluginError[]
): void {
  if (dependencies === undefined) return;
  if (!Array.isArray(dependencies)) {
    errors.push(new PluginError('EINVALIDCONFIG', `Invalid "${fieldName}": expected an array.`));
    return;
  }

  for (const [index, dep] of dependencies.entries()) {
    const itemPath = `${fieldName}[${index}]`;
    if (!isPlainObject(dep)) {
      errors.push(new PluginError('EINVALIDCONFIG', `Invalid "${itemPath}": expected an object.`));
      continue;
    }
    const typedDep = dep as Partial<ModrinthDependencyConfig>;
    if (!typedDep.project_id && !typedDep.version_id && !typedDep.file_name) {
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
  }
}

function validateCurseForgeBlock(
  block: StrategyCurseForgeOverride | CurseForgeConfig | undefined,
  prefix: string,
  errors: PluginError[]
): void {
  if (block === undefined) return;
  if (!isPlainObject(block)) {
    errors.push(new PluginError('EINVALIDCONFIG', `Invalid "${prefix}": expected an object.`));
    return;
  }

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
  errors: PluginError[]
): void {
  if (block === undefined) return;
  if (!isPlainObject(block)) {
    errors.push(new PluginError('EINVALIDCONFIG', `Invalid "${prefix}": expected an object.`));
    return;
  }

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
): EnabledPlatforms {
  const skipMissingToken = Boolean(pluginConfig.skip_missing_token);
  const hasCurseForgeConfig = isNonEmptyString(pluginConfig.curseforge?.project_id);
  const hasCurseForgeApiKey = isNonEmptyString(env.CURSEFORGE_API_KEY);
  const hasCurseForgeToken = isNonEmptyString(env.CURSEFORGE_TOKEN);

  let curseforgeEnabled = false;
  if (hasCurseForgeApiKey || hasCurseForgeToken) {
    if (!hasCurseForgeConfig) {
      errors.push(
        new PluginError(
          'EMISSINGPROJECTID',
          'CurseForge project ID is required when CURSEFORGE_API_KEY or CURSEFORGE_TOKEN is set.',
          'Set "curseforge.project_id" in your semantic-release-minecraft plugin configuration.'
        )
      );
    }
    if (!hasCurseForgeApiKey) {
      errors.push(
        new PluginError(
          'EMISSINGTOKEN',
          'CURSEFORGE_API_KEY is required for CurseForge publishing.',
          'Provide CURSEFORGE_API_KEY (CurseForge Core API key) alongside CURSEFORGE_TOKEN.'
        )
      );
    }
    if (!hasCurseForgeToken) {
      errors.push(
        new PluginError(
          'EMISSINGTOKEN',
          'CURSEFORGE_TOKEN is required for CurseForge publishing.',
          'Provide CURSEFORGE_TOKEN (CurseForge upload API token) alongside CURSEFORGE_API_KEY.'
        )
      );
    }
    curseforgeEnabled = hasCurseForgeConfig && hasCurseForgeApiKey && hasCurseForgeToken;
  } else if (hasCurseForgeConfig && !skipMissingToken) {
    errors.push(
      new PluginError(
        'EMISSINGTOKEN',
        'CurseForge is configured ("curseforge.project_id") but CURSEFORGE_API_KEY and CURSEFORGE_TOKEN are missing.',
        'Set both CURSEFORGE_API_KEY and CURSEFORGE_TOKEN in your environment, or set "skip_missing_token": true to skip publishing when tokens are absent.'
      )
    );
  }

  const hasModrinthConfig = isNonEmptyString(pluginConfig.modrinth?.project_id);
  const hasModrinthToken = isNonEmptyString(env.MODRINTH_TOKEN);

  let modrinthEnabled = false;
  if (hasModrinthToken) {
    if (!hasModrinthConfig) {
      errors.push(
        new PluginError(
          'EMISSINGPROJECTID',
          'Modrinth project ID is required when MODRINTH_TOKEN is set.',
          'Set "modrinth.project_id" in your semantic-release-minecraft plugin configuration.'
        )
      );
    }
    modrinthEnabled = hasModrinthConfig;
  } else if (hasModrinthConfig && !skipMissingToken) {
    errors.push(
      new PluginError(
        'EMISSINGTOKEN',
        'Modrinth is configured ("modrinth.project_id") but MODRINTH_TOKEN is missing.',
        'Set MODRINTH_TOKEN in your environment, or set "skip_missing_token": true to skip publishing when tokens are absent.'
      )
    );
  }

  return {
    curseforge: curseforgeEnabled,
    modrinth: modrinthEnabled,
  };
}

export function resolveEnabledPlatforms(
  pluginConfig: PluginConfig,
  env: Record<string, string | undefined>
): EnabledPlatforms {
  const hasCurseForgeConfig = isNonEmptyString(pluginConfig.curseforge?.project_id);
  const hasCurseForgeSecrets =
    isNonEmptyString(env.CURSEFORGE_API_KEY) && isNonEmptyString(env.CURSEFORGE_TOKEN);
  const hasModrinthConfig = isNonEmptyString(pluginConfig.modrinth?.project_id);
  const hasModrinthSecret = isNonEmptyString(env.MODRINTH_TOKEN);

  return {
    curseforge: hasCurseForgeConfig && hasCurseForgeSecrets,
    modrinth: hasModrinthConfig && hasModrinthSecret,
  };
}

/**
 * Validates static plugin configuration and environment variables, aggregating all errors.
 */
export function validatePluginConfig(
  pluginConfig: PluginConfig,
  env: Record<string, string | undefined>
): EnabledPlatforms {
  const errors: PluginError[] = [];

  const enabledPlatforms = collectPlatformAuthErrors(pluginConfig, env, errors);

  validateEnum(pluginConfig.release_type, RELEASE_TYPES, 'release_type', errors);
  validateTemplateValueField(pluginConfig.game_versions, 'game_versions', errors);
  validateTemplateValueField(pluginConfig.mod_loaders, 'mod_loaders', errors);
  validateSingleTemplateField(pluginConfig.display_name, 'display_name', errors);
  validateTemplateValueField(pluginConfig.glob, 'glob', errors);
  validateTemplateValueField(pluginConfig.primary_file_glob, 'primary_file_glob', errors);
  validateGlobalDependencies(pluginConfig.dependencies, 'dependencies', errors);

  validateCurseForgeBlock(pluginConfig.curseforge, 'curseforge', errors);
  validateModrinthBlock(pluginConfig.modrinth, 'modrinth', errors);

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
        validateCurseForgeBlock(strategy.curseforge, `${prefix}.curseforge`, errors);
        validateModrinthBlock(strategy.modrinth, `${prefix}.modrinth`, errors);
      }
    }
  }

  if (errors.length > 0) {
    throwAggregated(errors, 'Invalid semantic-release-minecraft configuration');
  }

  return enabledPlatforms;
}

/**
 * Merges global configuration with strategy-level dependencies and platform overrides.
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
      }
    : undefined;

  const modrinth = pluginConfig.modrinth
    ? {
        ...pluginConfig.modrinth,
        ...strategy.modrinth,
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

export function getConfiguredStrategies(pluginConfig: PluginConfig): Strategy[] {
  return getStrategies(pluginConfig.strategies);
}

export type { CurseForgeRelationConfig, TemplateValue };
