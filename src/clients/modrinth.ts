import { readFileSync } from 'node:fs';
import { basename } from 'node:path';

import axios from 'axios';
import FormData from 'form-data';
import type { PublishContext } from 'semantic-release';

import type {
  ModrinthDependencyConfig,
  ModrinthEnvironment,
  ModrinthRequestedStatus,
  ModrinthStatus,
  PluginConfig,
  ReleaseType,
  Strategy,
} from '../definitions/plugin-config.js';
import {
  PluginError,
  classifyHttpError,
  formatAxiosErrorDetail,
  formatHttpStatusDetail,
} from '../errors.js';
import { resolveEffectiveStrategyConfig } from '../utils/config.js';
import type { EffectiveStrategyConfig } from '../utils/config.js';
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

const MODRINTH_API_URL = 'https://api.modrinth.com/v2';

interface UploadFile {
  partName: string;
  buffer: Buffer;
  fileName: string;
}

interface PreparedUploadFiles {
  files: UploadFile[];
  primaryFilePartName?: string;
}

export interface ModrinthProjectInfo {
  id: string;
  slug: string;
  projectType?: string;
}

export interface ModrinthTagSets {
  gameVersions: Set<string>;
  loaders: Set<string>;
}

export interface ModrinthVersionData {
  project_id: string;
  file_parts: string[];
  version_type: ReleaseType;
  featured: boolean;
  status: ModrinthStatus;
  requested_status: ModrinthRequestedStatus;
  environment: ModrinthEnvironment | undefined;
  dependencies: ModrinthDependencyConfig[];
  primary_file?: string;
  changelog?: string;
  name: string;
  version_number: string;
  game_versions: string[];
  loaders: string[];
}

interface ModrinthVersionResponse {
  id?: unknown;
  project_id?: unknown;
  error?: unknown;
  description?: unknown;
}

interface ModrinthProjectResponse {
  id?: string;
  slug?: string;
  project_type?: string;
}

interface ModrinthGameVersionTag {
  version: string;
}

interface ModrinthLoaderTag {
  name: string;
}

export interface BuildModrinthVersionOptions {
  pluginConfig: PluginConfig;
  context: PublishContext;
  strategy: Strategy;
  filePartNames: string[];
  primaryFilePartName?: string;
  token: string;
  slugCache: Map<string, string>;
}

export interface PublishModrinthOptions {
  pluginConfig: PluginConfig;
  context: PublishContext;
  strategy: Strategy;
  files: PublishingFiles;
  slugCache: Map<string, string>;
  projectInfo?: ModrinthProjectInfo;
}

export interface ModrinthPublishResult {
  id: string;
  url: string;
}

function getModrinthHeaders(token?: string): Record<string, string> {
  return token ? { 'User-Agent': USER_AGENT, Authorization: token } : { 'User-Agent': USER_AGENT };
}

function isMissingUserReadScopeError(error: unknown): boolean {
  if (!axios.isAxiosError(error) || !error.response) return false;
  const status = error.response.status;
  if (status !== 401 && status !== 403) return false;
  const detail = formatAxiosErrorDetail(error);
  return /scope|USER_READ/i.test(detail);
}

/**
 * Verifies the Modrinth token and checks that the target project exists.
 * Least-privilege PATs without `USER_READ` scope emit a warning instead of failing preflight.
 */
export async function verifyModrinthAuthAndProject(
  token: string,
  projectId: string,
  logger?: RetryLogger
): Promise<ModrinthProjectInfo> {
  const headers = getModrinthHeaders(token);

  const [userResult, projectResult] = await Promise.allSettled([
    requestWithRetry(
      () =>
        axios.get(`${MODRINTH_API_URL}/user`, {
          headers,
          timeout: DEFAULT_METADATA_TIMEOUT_MS,
        }),
      { label: 'Modrinth token verification', logger }
    ),
    requestWithRetry(
      () =>
        axios.get<ModrinthProjectResponse>(
          `${MODRINTH_API_URL}/project/${encodeURIComponent(projectId)}`,
          {
            headers,
            timeout: DEFAULT_METADATA_TIMEOUT_MS,
          }
        ),
      { label: `Modrinth project verification (${projectId})`, logger }
    ),
  ]);

  if (userResult.status === 'rejected') {
    if (isMissingUserReadScopeError(userResult.reason)) {
      const warnMessage =
        'Modrinth token lacks USER_READ scope; skipping /v2/user check (VERSION_CREATE will be verified during upload).';
      if (logger?.warn) {
        logger.warn(warnMessage);
      } else {
        logger?.log?.(warnMessage);
      }
    } else {
      throw classifyHttpError(userResult.reason, {
        authCode: 'EMODRINTHAUTH',
        authMessage: 'Modrinth authentication failed. Verify MODRINTH_TOKEN.',
        fallbackCode: 'EMODRINTHPROJECT',
        fallbackMessage: 'Failed to reach Modrinth API during token verification.',
      });
    }
  }

  if (projectResult.status === 'rejected') {
    throw classifyHttpError(projectResult.reason, {
      authCode: 'EMODRINTHAUTH',
      authMessage: `Modrinth token does not have access to project "${projectId}".`,
      notFoundCode: 'EMODRINTHPROJECT',
      notFoundMessage: `Modrinth project "${projectId}" was not found.`,
      fallbackCode: 'EMODRINTHPROJECT',
      fallbackMessage: `Modrinth project "${projectId}" could not be verified.`,
    });
  }

  const data = projectResult.value.data;
  if (!data?.id || !data?.slug) {
    throw new PluginError(
      'EMODRINTHPROJECT',
      `Modrinth API returned an unexpected project payload for "${projectId}".`,
      JSON.stringify(data)
    );
  }

  return {
    id: data.id,
    slug: data.slug,
    projectType: data.project_type,
  };
}

/**
 * Fetches Modrinth's official game version and loader tag lists in parallel.
 */
export async function fetchModrinthTags(logger?: RetryLogger): Promise<ModrinthTagSets> {
  const headers = getModrinthHeaders();

  try {
    const [gameVersionsRes, loadersRes] = await Promise.all([
      requestWithRetry(
        () =>
          axios.get<ModrinthGameVersionTag[]>(`${MODRINTH_API_URL}/tag/game_version`, {
            headers,
            timeout: DEFAULT_METADATA_TIMEOUT_MS,
          }),
        { label: 'Modrinth game version tags request', logger }
      ),
      requestWithRetry(
        () =>
          axios.get<ModrinthLoaderTag[]>(`${MODRINTH_API_URL}/tag/loader`, {
            headers,
            timeout: DEFAULT_METADATA_TIMEOUT_MS,
          }),
        { label: 'Modrinth loader tags request', logger }
      ),
    ]);

    return {
      gameVersions: new Set(gameVersionsRes.data.map((entry) => entry.version)),
      loaders: new Set(loadersRes.data.map((entry) => entry.name.toLowerCase())),
    };
  } catch (error) {
    throw new PluginError(
      'EMODRINTHVERSION',
      'Failed to fetch Modrinth game version and loader tags.',
      formatAxiosErrorDetail(error),
      { cause: error }
    );
  }
}

export function normalizeModrinthLoader(loader: string): string {
  return loader.trim().toLowerCase();
}

/**
 * Validates rendered game versions and loaders against Modrinth's tag catalog.
 */
export function validateModrinthVersionFields(
  tags: ModrinthTagSets,
  gameVersions: string[],
  loaders: string[],
  strategyLabel?: string
): void {
  const issues: string[] = [];

  const invalidVersions = gameVersions.filter((version) => !tags.gameVersions.has(version.trim()));
  if (invalidVersions.length > 0) {
    issues.push(`game_versions: ${invalidVersions.map((v) => `"${v}"`).join(', ')}`);
  }

  const invalidLoaders = loaders.filter(
    (loader) => !tags.loaders.has(normalizeModrinthLoader(loader))
  );
  if (invalidLoaders.length > 0) {
    issues.push(`mod_loaders: ${invalidLoaders.map((l) => `"${l}"`).join(', ')}`);
  }

  if (issues.length > 0) {
    const prefix = strategyLabel ? `[Modrinth / ${strategyLabel}] ` : '[Modrinth] ';
    throw new PluginError(
      'EMODRINTHVERSION',
      `${prefix}Unrecognized Modrinth game versions or loaders.`,
      `The following values were not found in Modrinth's tag API:\n- ${issues.join('\n- ')}`
    );
  }
}

/**
 * Resolves a Modrinth project slug to its ID with per-run caching.
 */
export async function resolveModrinthProjectIdBySlug(
  slug: string,
  token: string,
  cache: Map<string, string>,
  logger?: RetryLogger
): Promise<string> {
  const cached = cache.get(slug);
  if (cached) return cached;

  try {
    const response = await requestWithRetry(
      () =>
        axios.get<ModrinthProjectResponse>(
          `${MODRINTH_API_URL}/project/${encodeURIComponent(slug)}`,
          {
            headers: getModrinthHeaders(token),
            timeout: DEFAULT_METADATA_TIMEOUT_MS,
          }
        ),
      { label: `Modrinth dependency lookup (${slug})`, logger }
    );

    const projectId = response.data?.id;
    if (!projectId) {
      throw new PluginError(
        'EMODRINTHDEPENDENCY',
        `Modrinth dependency "${slug}" returned no project ID.`,
        JSON.stringify(response.data)
      );
    }

    cache.set(slug, projectId);
    return projectId;
  } catch (error) {
    if (error instanceof PluginError) throw error;
    throw new PluginError(
      'EMODRINTHDEPENDENCY',
      `Failed to resolve Modrinth dependency slug "${slug}".`,
      formatAxiosErrorDetail(error),
      { cause: error }
    );
  }
}

function prepareUploadFiles(files: string[], primaryFile: string): PreparedUploadFiles {
  const uploadFiles: UploadFile[] = [];
  let primaryFilePartName: string | undefined;

  for (const [index, filePath] of files.entries()) {
    const partName = `file-${index}`;
    uploadFiles.push({
      partName,
      buffer: readFileSync(filePath),
      fileName: basename(filePath),
    });

    if (filePath === primaryFile) primaryFilePartName = partName;
  }

  return { files: uploadFiles, primaryFilePartName };
}

async function resolveDependencies(
  effective: EffectiveStrategyConfig,
  token: string,
  slugCache: Map<string, string>,
  logger?: RetryLogger
): Promise<ModrinthDependencyConfig[]> {
  if (effective.modrinth?.dependencies) {
    return effective.modrinth.dependencies;
  }

  const dependencies: ModrinthDependencyConfig[] = [];
  for (const dependency of effective.dependencies ?? []) {
    const projectId =
      dependency.modrinth_project_id ??
      (await resolveModrinthProjectIdBySlug(dependency.slug, token, slugCache, logger));
    dependencies.push({
      project_id: projectId,
      dependency_type: dependency.type,
    });
  }
  return dependencies;
}

/**
 * Builds the version payload sent with a Modrinth upload without templating nextRelease.notes.
 */
export async function buildModrinthVersionData(
  options: BuildModrinthVersionOptions
): Promise<ModrinthVersionData> {
  const { pluginConfig, context, strategy, filePartNames, primaryFilePartName, token, slugCache } =
    options;
  const effective = resolveEffectiveStrategyConfig(pluginConfig, strategy);
  const { modrinth } = effective;
  if (!modrinth?.project_id) {
    throw new PluginError('EMISSINGPROJECTID', 'Modrinth project ID is required.');
  }

  const { nextRelease, logger } = context;
  const templateContext = createTemplateContext(context, strategy);

  const rawGameVersions =
    resolveAndRenderTemplates(
      [modrinth.game_versions, pluginConfig.game_versions],
      templateContext,
      'modrinth.game_versions'
    ) ?? [];
  const rawLoaders =
    resolveAndRenderTemplates(
      [modrinth.mod_loaders, pluginConfig.mod_loaders],
      templateContext,
      'modrinth.mod_loaders'
    ) ?? [];

  const versionData: ModrinthVersionData = {
    project_id: modrinth.project_id,
    file_parts: filePartNames,
    version_type: pluginConfig.release_type ?? 'release',
    featured: modrinth.featured ?? false,
    status: modrinth.status ?? 'listed',
    requested_status: modrinth.requested_status ?? 'listed',
    environment: modrinth.environment,
    dependencies: await resolveDependencies(effective, token, slugCache, logger),
    name:
      resolveAndRenderTemplate(
        [modrinth.display_name, pluginConfig.display_name],
        templateContext,
        'modrinth.display_name'
      ) ?? nextRelease.name,
    version_number:
      resolveAndRenderTemplate(
        [modrinth.version_number],
        templateContext,
        'modrinth.version_number'
      ) ?? nextRelease.version,
    game_versions: rawGameVersions.map((version) => version.trim()),
    loaders: rawLoaders.map(normalizeModrinthLoader),
  };

  if (primaryFilePartName) versionData.primary_file = primaryFilePartName;

  const changelog = modrinth.changelog
    ? renderTemplate(modrinth.changelog, templateContext, 'modrinth.changelog')
    : nextRelease.notes;
  if (changelog) versionData.changelog = changelog;

  return versionData;
}

function createUploadForm(versionData: ModrinthVersionData, files: UploadFile[]): FormData {
  const form = new FormData();
  form.append('data', JSON.stringify(versionData), {
    contentType: 'application/json',
  });

  for (const file of files) {
    form.append(file.partName, file.buffer, { filename: file.fileName });
  }

  return form;
}

/**
 * Publishes pre-resolved files to Modrinth.
 */
export async function publishToModrinth(
  options: PublishModrinthOptions
): Promise<ModrinthPublishResult> {
  const { pluginConfig, context, strategy, files, slugCache, projectInfo } = options;
  const { env, logger } = context;
  const token = env.MODRINTH_TOKEN;
  const projectId = pluginConfig.modrinth?.project_id;

  if (!projectId) {
    throw new PluginError('EMISSINGPROJECTID', 'Modrinth project ID is required.');
  }
  if (!token) {
    throw new PluginError('EMISSINGTOKEN', 'MODRINTH_TOKEN is required.');
  }

  logger.log(`Publishing ${files.files.length} file(s) to Modrinth project ${projectId}...`);

  const preparedFiles = prepareUploadFiles(files.files, files.primaryFile);
  const versionData = await buildModrinthVersionData({
    pluginConfig,
    context,
    strategy,
    filePartNames: preparedFiles.files.map((file) => file.partName),
    primaryFilePartName: preparedFiles.primaryFilePartName,
    token,
    slugCache,
  });

  try {
    const response = await requestWithRetry(
      () => {
        const form = createUploadForm(versionData, preparedFiles.files);
        const headers = form.getHeaders();
        headers['Content-Length'] = form.getLengthSync();

        return axios.post<ModrinthVersionResponse>(`${MODRINTH_API_URL}/version`, form, {
          headers: {
            ...headers,
            ...getModrinthHeaders(token),
          },
          timeout: DEFAULT_UPLOAD_TIMEOUT_MS,
        });
      },
      { label: `Modrinth version upload (${versionData.version_number})`, logger }
    );

    const responseData = response.data;
    if (response.status >= 200 && response.status < 300 && typeof responseData?.id === 'string') {
      logger.log(
        `Successfully published to Modrinth: ${responseData.project_id} (Version ID: ${responseData.id})`
      );
      const slugOrId = projectInfo?.slug ?? projectId;
      return {
        id: responseData.id,
        url: `https://modrinth.com/project/${slugOrId}/version/${responseData.id}`,
      };
    }

    throw new PluginError(
      'EMODRINTHUPLOAD',
      'Modrinth API returned an unexpected response after upload.',
      formatHttpStatusDetail(response.status, response.statusText, responseData)
    );
  } catch (error) {
    throw classifyHttpError(error, {
      authCode: 'EMODRINTHAUTH',
      authMessage: `Modrinth upload authentication/authorization failed for version "${versionData.version_number}".`,
      fallbackCode: 'EMODRINTHUPLOAD',
      fallbackMessage: `Failed to publish version "${versionData.version_number}" to Modrinth project ${projectId}.`,
    });
  }
}
