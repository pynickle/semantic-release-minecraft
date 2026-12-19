import type { GlobalDependencyType } from './curseforge.js';

export const RELEASE_TYPES = ['alpha', 'beta', 'release'] as const;
export type ReleaseType = (typeof RELEASE_TYPES)[number];

export const CURSEFORGE_CHANGELOG_TYPES = ['text', 'html', 'markdown'] as const;
export type CurseForgeChangelogType = (typeof CURSEFORGE_CHANGELOG_TYPES)[number];

export const CURSEFORGE_RELATION_TYPES = [
  'embeddedLibrary',
  'incompatible',
  'optionalDependency',
  'requiredDependency',
  'tool',
] as const;
export type CurseForgeRelationType = (typeof CURSEFORGE_RELATION_TYPES)[number];

export const GLOBAL_DEPENDENCY_TYPES = [
  'required',
  'optional',
  'incompatible',
  'embedded',
] as const satisfies readonly GlobalDependencyType[];

export const MODRINTH_ENVIRONMENTS = [
  'client_only',
  'server_only',
  'dedicated_server_only',
  'client_and_server',
  'server_only_client_optional',
  'client_only_server_optional',
  'client_or_server_prefers_both',
  'client_or_server',
  'singleplayer_only',
] as const;
export type ModrinthEnvironment = (typeof MODRINTH_ENVIRONMENTS)[number];

export const MODRINTH_STATUSES = [
  'listed',
  'archived',
  'draft',
  'unlisted',
  'scheduled',
  'unknown',
] as const;
export type ModrinthStatus = (typeof MODRINTH_STATUSES)[number];

export const MODRINTH_REQUESTED_STATUSES = ['listed', 'archived', 'draft', 'unlisted'] as const;
export type ModrinthRequestedStatus = (typeof MODRINTH_REQUESTED_STATUSES)[number];

export type TemplateValue = string | string[];
export type PublishingPlatform = 'curseforge' | 'modrinth';

export interface DependencyConfig {
  slug: string;
  curseforge_project_id?: string;
  modrinth_project_id?: string;
  type: GlobalDependencyType;
}

export interface PlatformFileConfig {
  glob?: TemplateValue;
  primary_file_glob?: TemplateValue;
}

export interface CurseForgeRelationConfig {
  slug: string;
  project_id?: string;
  type: CurseForgeRelationType;
}

export interface CurseForgeConfig extends PlatformFileConfig {
  project_id: string;
  game_versions?: TemplateValue;
  java_versions?: number | number[];
  environments?: TemplateValue;
  game_versions_for_plugins?: TemplateValue;
  game_versions_for_addon?: TemplateValue;
  mod_loaders?: TemplateValue;
  changelog?: string;
  changelog_type?: CurseForgeChangelogType;
  display_name?: string;
  is_marked_for_manual_release?: boolean;
  relations?: CurseForgeRelationConfig[];
}

export interface ModrinthDependencyConfig {
  version_id?: string;
  project_id?: string;
  file_name?: string;
  dependency_type: GlobalDependencyType;
}

export interface ModrinthConfig extends PlatformFileConfig {
  project_id: string;
  version_number?: string;
  display_name?: string;
  game_versions?: TemplateValue;
  mod_loaders?: TemplateValue;
  environment?: ModrinthEnvironment;
  changelog?: string;
  dependencies?: ModrinthDependencyConfig[];
  featured?: boolean;
  status?: ModrinthStatus;
  requested_status?: ModrinthRequestedStatus;
}

export type StrategyCurseForgeOverride = Partial<Omit<CurseForgeConfig, 'project_id'>>;
export type StrategyModrinthOverride = Partial<Omit<ModrinthConfig, 'project_id'>>;

export interface Strategy extends Record<string, unknown> {
  dependencies?: DependencyConfig[];
  curseforge?: StrategyCurseForgeOverride;
  modrinth?: StrategyModrinthOverride;
}

export interface PluginConfig {
  release_type?: ReleaseType;
  game_versions?: TemplateValue;
  mod_loaders?: TemplateValue;
  display_name?: string;
  dependencies?: DependencyConfig[];

  // Global release strategy configuration for multiple publish operations
  strategies?: Strategy[];

  glob?: TemplateValue;
  primary_file_glob?: TemplateValue;

  /**
   * When true, platforms configured with a project_id but without CI secrets are skipped
   * instead of failing verification. Defaults to false (fail-fast).
   */
  skip_missing_token?: boolean;

  /**
   * When true, validates that all publishable files exist during the `prepare` step
   * (useful when this plugin is placed after build and before `@semantic-release/git`).
   */
  verify_files_in_prepare?: boolean;

  curseforge?: CurseForgeConfig;
  modrinth?: ModrinthConfig;
}
