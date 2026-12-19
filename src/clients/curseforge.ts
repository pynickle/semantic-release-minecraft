import { readFileSync } from 'node:fs';
import { basename } from 'node:path';

import axios from 'axios';
import FormData from 'form-data';
import type { PrepareContext, PublishContext } from 'semantic-release';

import { BUKKIT_GAME_VERSION_TYPE, DependencyTypeMap } from '../definitions/curseforge.js';
import type {
  CurseForgeGameVersion,
  CurseForgeGameVersionMap,
  CurseForgeGameVersionType,
} from '../definitions/curseforge.js';
import type {
  CurseForgeChangelogType,
  CurseForgeRelationConfig,
  PluginConfig,
  ReleaseType,
  Strategy,
} from '../definitions/plugin-config.js';
import { PluginError, formatAxiosErrorDetail } from '../errors.js';
import { resolveEffectiveStrategyConfig } from '../utils/config.js';
import type { PublishingFiles } from '../utils/files.js';
import {
  DEFAULT_METADATA_TIMEOUT_MS,
  DEFAULT_UPLOAD_TIMEOUT_MS,
  USER_AGENT,
  requestWithRetry,
} from '../utils/http.js';
import type { RetryLogger } from '../utils/http.js';
import {
  createTemplateContext,
  renderTemplate,
  resolveAndRenderTemplate,
  resolveAndRenderTemplates,
} from '../utils/template.js';
import { toArray } from '../utils/utils.js';

const CURSEFORGE_CORE_API_URL = 'https://api.curseforge.com';
const CURSEFORGE_UPLOAD_URL = 'https://minecraft.curseforge.com';
const MINECRAFT_GAME_ID = 432;

const GAME_VERSION_TYPE_PREFIXES = {
  game_versions: 'minecraft',
  game_versions_for_plugins: 'bukkit',
  game_versions_for_addons: 'addon',
  loaders: 'modloader',
  java_versions: 'java',
  environments: 'environment',
} as const satisfies Record<keyof CurseForgeGameVersionMap, string>;

interface CurseForgeGameVersionGroup {
  type: number;
  versions: CurseForgeGameVersion[];
}

interface CurseForgeCoreListResponse<T> {
  data: T;
}

interface CurseForgeModResponse {
  data?: {
    id?: number;
    slug?: string;
    links?: {
      websiteUrl?: string;
    };
  };
}

interface CurseForgeRelation {
  slug: string;
  projectId?: string;
  type: CurseForgeRelationConfig['type'];
}

export interface CurseForgeModInfo {
  id: number;
  slug: string;
  websiteUrl?: string;
}

export interface CurseForgeMetadata {
  gameVersions: number[];
  releaseType: ReleaseType;
  changelog: string;
  changelogType: CurseForgeChangelogType;
  isMarkedForManualRelease: boolean;
  relations?: { projects: CurseForgeRelation[] };
  displayName: string;
  modLoaders: string[];
  parentFileID?: number;
}

interface CurseForgeUploadResponse {
  id?: unknown;
}

export interface PublishCurseForgeOptions {
  pluginConfig: PluginConfig;
  context: PublishContext;
  strategy: Strategy;
  files: PublishingFiles;
  gameVersionIds: number[];
  modInfo?: CurseForgeModInfo;
}

export interface CurseForgePublishResult {
  id: number;
  url: string;
}

function filterGameVersionsByTypeName(
  groups: CurseForgeGameVersionGroup[],
  types: CurseForgeGameVersionType[],
  typeName: string
): CurseForgeGameVersion[] {
  const matchingTypeIds = new Set(
    types.filter((type) => type.slug.startsWith(typeName)).map((type) => type.id)
  );
  return groups
    .filter((group) => matchingTypeIds.has(group.type))
    .flatMap((group) => group.versions);
}

/**
 * Fetches CurseForge game versions and types in parallel and categorizes them.
 */
export async function fetchCurseForgeGameVersionMap(
  apiKey: string,
  logger?: RetryLogger
): Promise<CurseForgeGameVersionMap> {
  const headers = {
    'x-api-key': apiKey,
    'User-Agent': USER_AGENT,
  };

  try {
    const [gameVersionsResponse, gameVersionTypesResponse] = await Promise.all([
      requestWithRetry(
        () =>
          axios.get<CurseForgeCoreListResponse<CurseForgeGameVersionGroup[]>>(
            `${CURSEFORGE_CORE_API_URL}/v2/games/${MINECRAFT_GAME_ID}/versions`,
            { headers, timeout: DEFAULT_METADATA_TIMEOUT_MS }
          ),
        { label: 'CurseForge game versions request', logger }
      ),
      requestWithRetry(
        () =>
          axios.get<CurseForgeCoreListResponse<CurseForgeGameVersionType[]>>(
            `${CURSEFORGE_CORE_API_URL}/v1/games/${MINECRAFT_GAME_ID}/version-types`,
            { headers, timeout: DEFAULT_METADATA_TIMEOUT_MS }
          ),
        { label: 'CurseForge version types request', logger }
      ),
    ]);

    const groups = gameVersionsResponse.data.data;
    const types = [...gameVersionTypesResponse.data.data];

    if (!types.some((type) => type.id === BUKKIT_GAME_VERSION_TYPE.id)) {
      types.push(BUKKIT_GAME_VERSION_TYPE);
    }

    return {
      game_versions: filterGameVersionsByTypeName(
        groups,
        types,
        GAME_VERSION_TYPE_PREFIXES.game_versions
      ),
      game_versions_for_plugins: filterGameVersionsByTypeName(
        groups,
        types,
        GAME_VERSION_TYPE_PREFIXES.game_versions_for_plugins
      ),
      game_versions_for_addons: filterGameVersionsByTypeName(
        groups,
        types,
        GAME_VERSION_TYPE_PREFIXES.game_versions_for_addons
      ),
      loaders: filterGameVersionsByTypeName(groups, types, GAME_VERSION_TYPE_PREFIXES.loaders),
      java_versions: filterGameVersionsByTypeName(
        groups,
        types,
        GAME_VERSION_TYPE_PREFIXES.java_versions
      ),
      environments: filterGameVersionsByTypeName(
        groups,
        types,
        GAME_VERSION_TYPE_PREFIXES.environments
      ),
    };
  } catch (error) {
    const status = axios.isAxiosError(error) ? error.response?.status : undefined;
    const detail = formatAxiosErrorDetail(error);
    if (status === 401 || status === 403) {
      throw new PluginError(
        'ECURSEFORGEAUTH',
        'CurseForge Core API authentication failed. Verify CURSEFORGE_API_KEY.',
        detail,
        { cause: error }
      );
    }
    throw new PluginError(
      'ECURSEFORGEVERSION',
      'Failed to fetch CurseForge game versions.',
      detail,
      { cause: error }
    );
  }
}

/**
 * Verifies the CurseForge project exists and returns its canonical slug/website URL.
 */
export async function verifyCurseForgeProject(
  apiKey: string,
  projectId: string,
  logger?: RetryLogger
): Promise<CurseForgeModInfo> {
  try {
    const response = await requestWithRetry(
      () =>
        axios.get<CurseForgeModResponse>(
          `${CURSEFORGE_CORE_API_URL}/v1/mods/${encodeURIComponent(projectId)}`,
          {
            headers: {
              'x-api-key': apiKey,
              'User-Agent': USER_AGENT,
            },
            timeout: DEFAULT_METADATA_TIMEOUT_MS,
          }
        ),
      { label: `CurseForge project verification (${projectId})`, logger }
    );

    const mod = response.data?.data;
    if (!mod || typeof mod.id !== 'number' || typeof mod.slug !== 'string') {
      throw new PluginError(
        'ECURSEFORGEPROJECT',
        `CurseForge API returned an unexpected payload while verifying project "${projectId}".`,
        JSON.stringify(response.data)
      );
    }

    return {
      id: mod.id,
      slug: mod.slug,
      websiteUrl: mod.links?.websiteUrl,
    };
  } catch (error) {
    if (error instanceof PluginError) throw error;
    const status = axios.isAxiosError(error) ? error.response?.status : undefined;
    const detail = formatAxiosErrorDetail(error);
    if (status === 401 || status === 403) {
      throw new PluginError(
        'ECURSEFORGEAUTH',
        'CurseForge Core API authentication failed while verifying project. Check CURSEFORGE_API_KEY.',
        detail,
        { cause: error }
      );
    }
    if (status === 404) {
      throw new PluginError(
        'ECURSEFORGEPROJECT',
        `CurseForge project "${projectId}" was not found.`,
        detail,
        { cause: error }
      );
    }
    throw new PluginError(
      'ECURSEFORGEPROJECT',
      `Failed to verify CurseForge project "${projectId}".`,
      detail,
      { cause: error }
    );
  }
}

interface VersionCategorySelection {
  category: string;
  available: Array<{ id: number; name: string }>;
  requested: string[];
}

/**
 * Resolves CurseForge game version IDs for a single strategy, throwing strictly on any unmatched value.
 */
export function resolveCurseForgeGameVersionIds(
  map: CurseForgeGameVersionMap,
  pluginConfig: PluginConfig,
  context: Pick<PrepareContext, 'nextRelease'> | Record<string, unknown>,
  strategy: Strategy,
  strategyLabel?: string
): number[] {
  const effective = resolveEffectiveStrategyConfig(pluginConfig, strategy);
  const curseforgeConfig = effective.curseforge;
  if (!curseforgeConfig) {
    throw new PluginError(
      'EMISSINGPROJECTID',
      'CurseForge configuration is required to resolve game version IDs.'
    );
  }

  const templateContext = createTemplateContext(context, strategy);
  const gameVersions =
    resolveAndRenderTemplates(
      [curseforgeConfig.game_versions, pluginConfig.game_versions],
      templateContext,
      'curseforge.game_versions'
    ) ?? [];
  const modLoaders =
    resolveAndRenderTemplates(
      [curseforgeConfig.mod_loaders, pluginConfig.mod_loaders],
      templateContext,
      'curseforge.mod_loaders'
    ) ?? [];
  const environments =
    resolveAndRenderTemplates(
      [curseforgeConfig.environments],
      templateContext,
      'curseforge.environments'
    ) ?? [];
  const pluginVersions =
    resolveAndRenderTemplates(
      [curseforgeConfig.game_versions_for_plugins],
      templateContext,
      'curseforge.game_versions_for_plugins'
    ) ?? [];
  const addonVersions =
    resolveAndRenderTemplates(
      [curseforgeConfig.game_versions_for_addon],
      templateContext,
      'curseforge.game_versions_for_addon'
    ) ?? [];
  const javaVersions = toArray(curseforgeConfig.java_versions).map(
    (javaVersion) => `Java ${javaVersion}`
  );

  const selections: VersionCategorySelection[] = [
    { category: 'game_versions', available: map.game_versions, requested: gameVersions },
    { category: 'mod_loaders', available: map.loaders, requested: modLoaders },
    { category: 'java_versions', available: map.java_versions, requested: javaVersions },
    {
      category: 'game_versions_for_plugins',
      available: map.game_versions_for_plugins,
      requested: pluginVersions,
    },
    {
      category: 'game_versions_for_addon',
      available: map.game_versions_for_addons,
      requested: addonVersions,
    },
    { category: 'environments', available: map.environments, requested: environments },
  ];

  const matchedIds = new Set<number>();
  const unmatchedByCategory: string[] = [];

  for (const { category, available, requested } of selections) {
    const missing: string[] = [];
    for (const name of requested) {
      const normalized = name.trim().toLowerCase();
      const found = available.find((candidate) => candidate.name.toLowerCase() === normalized);
      if (found) {
        matchedIds.add(found.id);
      } else {
        missing.push(name);
      }
    }
    if (missing.length > 0) {
      unmatchedByCategory.push(`${category}: ${missing.map((v) => `"${v}"`).join(', ')}`);
    }
  }

  if (unmatchedByCategory.length > 0) {
    const prefix = strategyLabel ? `[CurseForge / ${strategyLabel}] ` : '[CurseForge] ';
    throw new PluginError(
      'ECURSEFORGEVERSION',
      `${prefix}Unrecognized CurseForge version/tag values.`,
      `The following configured values were not found in CurseForge's API:\n- ${unmatchedByCategory.join('\n- ')}\nCheck spelling or verify that CurseForge supports these versions/tags.`
    );
  }

  return [...matchedIds];
}

function getCurseForgeRelations(
  pluginConfig: PluginConfig,
  strategy: Strategy
): CurseForgeRelation[] | undefined {
  const effective = resolveEffectiveStrategyConfig(pluginConfig, strategy);
  const configuredRelations = effective.curseforge?.relations;
  if (configuredRelations) {
    return configuredRelations.map((relation) => ({
      slug: relation.slug,
      projectId: relation.project_id,
      type: relation.type,
    }));
  }

  if (!effective.dependencies) return undefined;

  return effective.dependencies.map((dependency) => ({
    slug: dependency.slug,
    projectId: dependency.curseforge_project_id,
    type: DependencyTypeMap[dependency.type],
  }));
}

/**
 * Builds CurseForge upload metadata without evaluating auto-generated release notes as templates.
 */
export function buildCurseForgeMetadata(
  pluginConfig: PluginConfig,
  context: PublishContext,
  strategy: Strategy,
  curseforgeGameVersionIds: number[]
): CurseForgeMetadata {
  const effective = resolveEffectiveStrategyConfig(pluginConfig, strategy);
  const { curseforge } = effective;
  const templateContext = createTemplateContext(context, strategy);

  const changelog = curseforge?.changelog
    ? renderTemplate(curseforge.changelog, templateContext, 'curseforge.changelog')
    : (context.nextRelease.notes ?? '');

  const metadata: CurseForgeMetadata = {
    gameVersions: curseforgeGameVersionIds,
    releaseType: pluginConfig.release_type ?? 'release',
    changelog,
    changelogType: curseforge?.changelog_type ?? 'markdown',
    isMarkedForManualRelease: curseforge?.is_marked_for_manual_release ?? false,
    displayName:
      resolveAndRenderTemplate(
        [curseforge?.display_name, pluginConfig.display_name],
        templateContext,
        'curseforge.display_name'
      ) ?? context.nextRelease.name,
    modLoaders:
      resolveAndRenderTemplates(
        [curseforge?.mod_loaders, pluginConfig.mod_loaders],
        templateContext,
        'curseforge.mod_loaders'
      ) ?? [],
  };

  const projects = getCurseForgeRelations(pluginConfig, strategy);
  if (projects) metadata.relations = { projects };

  return metadata;
}

function buildCurseForgeFileUrl(
  projectId: string,
  fileId: number,
  modInfo?: CurseForgeModInfo
): string {
  if (modInfo?.websiteUrl) {
    return `${modInfo.websiteUrl.replace(/\/+$/, '')}/files/${fileId}`;
  }
  return `https://www.curseforge.com/projects/${projectId}/files/${fileId}`;
}

async function uploadCurseForgeFile(options: {
  apiToken: string;
  projectId: string;
  logger: PublishContext['logger'];
  metadata: CurseForgeMetadata;
  filePath: string;
  parentFileId?: number;
}): Promise<number> {
  const { apiToken, filePath, logger, metadata, parentFileId, projectId } = options;
  const fileBuffer = readFileSync(filePath);
  const fileName = basename(filePath);
  const uploadMetadata = parentFileId ? { ...metadata, parentFileID: parentFileId } : metadata;

  try {
    const response = await requestWithRetry(
      () => {
        const form = new FormData();
        form.append('file', fileBuffer, { filename: fileName });
        form.append('metadata', JSON.stringify(uploadMetadata));

        return axios.post<CurseForgeUploadResponse>(
          `${CURSEFORGE_UPLOAD_URL}/api/projects/${encodeURIComponent(projectId)}/upload-file`,
          form,
          {
            headers: {
              ...form.getHeaders(),
              'User-Agent': USER_AGENT,
              'X-API-TOKEN': apiToken,
            },
            timeout: DEFAULT_UPLOAD_TIMEOUT_MS,
          }
        );
      },
      { label: `CurseForge upload (${fileName})`, logger }
    );

    const responseData = response.data;
    if (responseData && typeof responseData.id === 'number') {
      if (parentFileId) {
        logger.log(
          `Successfully published additional file "${fileName}" to CurseForge (File ID: ${responseData.id}, Parent File ID: ${parentFileId})`
        );
      } else {
        logger.log(
          `Successfully published primary file "${fileName}" to CurseForge (File ID: ${responseData.id})`
        );
      }
      return responseData.id;
    }

    throw new PluginError(
      'ECURSEFORGEUPLOAD',
      `CurseForge API returned an unexpected response while uploading "${fileName}".`,
      JSON.stringify(responseData)
    );
  } catch (error) {
    if (error instanceof PluginError) throw error;
    const status = axios.isAxiosError(error) ? error.response?.status : undefined;
    const detail = formatAxiosErrorDetail(error);
    if (status === 401 || status === 403) {
      throw new PluginError(
        'ECURSEFORGEAUTH',
        `CurseForge upload authentication failed for "${fileName}". Check CURSEFORGE_TOKEN.`,
        detail,
        { cause: error }
      );
    }
    throw new PluginError(
      'ECURSEFORGEUPLOAD',
      `Failed to upload "${fileName}" to CurseForge project ${projectId}.`,
      detail,
      { cause: error }
    );
  }
}

/**
 * Publishes pre-resolved primary and additional files to CurseForge.
 */
export async function publishToCurseforge(
  options: PublishCurseForgeOptions
): Promise<CurseForgePublishResult> {
  const { pluginConfig, context, strategy, files, gameVersionIds, modInfo } = options;
  const { env, logger } = context;
  const projectId = pluginConfig.curseforge?.project_id;
  const apiToken = env.CURSEFORGE_TOKEN;

  if (!projectId) {
    throw new PluginError('EMISSINGPROJECTID', 'CurseForge project ID is required.');
  }
  if (!apiToken) {
    throw new PluginError('EMISSINGTOKEN', 'CURSEFORGE_TOKEN is required.');
  }

  logger.log(`Publishing ${files.files.length} file(s) to CurseForge project ${projectId}...`);

  const metadata = buildCurseForgeMetadata(pluginConfig, context, strategy, gameVersionIds);
  const primaryFileId = await uploadCurseForgeFile({
    apiToken,
    projectId,
    logger,
    metadata,
    filePath: files.primaryFile,
  });

  for (const filePath of files.files) {
    if (filePath === files.primaryFile) continue;

    await uploadCurseForgeFile({
      apiToken,
      projectId,
      logger,
      metadata,
      filePath,
      parentFileId: primaryFileId,
    });
  }

  return {
    id: primaryFileId,
    url: buildCurseForgeFileUrl(projectId, primaryFileId, modInfo),
  };
}
