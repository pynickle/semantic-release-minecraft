import { afterEach, beforeEach, describe, expect, spyOn, test } from 'bun:test';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import axios, { AxiosError, AxiosHeaders } from 'axios';
import type { PublishContext } from 'semantic-release';

import {
  buildCurseForgeMetadata,
  fetchCurseForgeGameVersionMap,
  publishToCurseforge,
  resolveCurseForgeGameVersionIds,
  verifyCurseForgeProject,
} from '../src/clients/curseforge.js';
import {
  buildModrinthVersionData,
  fetchModrinthTags,
  publishToModrinth,
  resolveModrinthProjectIdBySlug,
  validateModrinthVersionFields,
  verifyModrinthAuthAndProject,
} from '../src/clients/modrinth.js';
import type { CurseForgeGameVersionType } from '../src/definitions/curseforge.js';
import type { PluginConfig } from '../src/definitions/plugin-config.js';
import { PluginError } from '../src/errors.js';
import { USER_AGENT } from '../src/utils/http.js';

const versionTypes: CurseForgeGameVersionType[] = [
  { id: 2, name: 'Minecraft', slug: 'minecraft' },
  { id: 3, name: 'Modloader', slug: 'modloader' },
  { id: 4, name: 'Java', slug: 'java' },
  { id: 5, name: 'Add-on', slug: 'addon' },
  { id: 6, name: 'Environment', slug: 'environment' },
];

const versionGroups = [
  { type: 1, versions: [{ id: 10, slug: 'paper', name: 'Paper' }] },
  {
    type: 2,
    versions: [
      { id: 20, slug: '1-21-4', name: '1.21.4' },
      { id: 26, slug: '26-2', name: '26.2' },
    ],
  },
  {
    type: 3,
    versions: [
      { id: 30, slug: 'fabric', name: 'Fabric' },
      { id: 31, slug: 'neoforge', name: 'NeoForge' },
    ],
  },
  { type: 4, versions: [{ id: 40, slug: 'java-21', name: 'Java 21' }] },
  { type: 5, versions: [{ id: 50, slug: 'bedrock', name: 'Bedrock' }] },
  { type: 6, versions: [{ id: 60, slug: 'client', name: 'Client' }] },
];

function makePublishContext(
  notes = 'Release notes with literal ${notAVar} and <% raw %>'
): PublishContext {
  return {
    cwd: process.cwd(),
    env: {
      CURSEFORGE_API_KEY: 'cf-api-key',
      CURSEFORGE_TOKEN: 'cf-upload-token',
      MODRINTH_TOKEN: 'mr-token',
    },
    logger: {
      log: () => undefined,
      warn: () => undefined,
      error: () => undefined,
    },
    nextRelease: {
      name: 'v1.2.3',
      version: '1.2.3',
      notes,
    },
  } as unknown as PublishContext;
}

describe('CurseForge client', () => {
  let axiosGet: ReturnType<typeof spyOn>;
  let axiosPost: ReturnType<typeof spyOn>;
  const tempDirs: string[] = [];

  beforeEach(() => {
    axiosGet = spyOn(axios, 'get');
    axiosPost = spyOn(axios, 'post');
  });

  afterEach(async () => {
    axiosGet.mockRestore();
    axiosPost.mockRestore();
    await Promise.all(tempDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
  });

  test('renders templates for all CurseForge version categories and fails strictly on unmatched values', async () => {
    axiosGet
      .mockResolvedValueOnce({ data: { data: versionGroups } })
      .mockResolvedValueOnce({ data: { data: versionTypes } });

    const map = await fetchCurseForgeGameVersionMap('cf-api-key');
    const context = makePublishContext();

    const validConfig: PluginConfig = {
      game_versions: ['${mc}'],
      mod_loaders: ['${loader}'],
      curseforge: {
        project_id: '1250626',
        java_versions: 21,
        environments: '${envSide}',
      },
    };

    expect(
      resolveCurseForgeGameVersionIds(map, validConfig, context, {
        mc: '26.2',
        loader: 'fabric',
        envSide: 'client',
      })
    ).toEqual([26, 30, 40, 60]);

    const invalidConfig: PluginConfig = {
      game_versions: ['99.9'],
      mod_loaders: ['fabric'],
      curseforge: {
        project_id: '1250626',
        java_versions: 25,
      },
    };

    try {
      resolveCurseForgeGameVersionIds(map, invalidConfig, context, {}, 'strategy #1');
      expect.unreachable('Expected ECURSEFORGEVERSION error');
    } catch (error) {
      expect(error).toBeInstanceOf(PluginError);
      expect((error as PluginError).code).toBe('ECURSEFORGEVERSION');
      expect((error as PluginError).details).toContain('99.9');
      expect((error as PluginError).details).toContain('Java 25');
    }
  });

  test('does NOT evaluate nextRelease.notes as a template and merges strategy dependencies', () => {
    const context = makePublishContext('fix: handle ${version} and <% foo %> safely');
    const config: PluginConfig = {
      display_name: '[${name}] ${nextRelease.version}',
      mod_loaders: '${loader}',
      dependencies: [{ slug: 'yacl', type: 'optional' }],
      curseforge: { project_id: '1250626' },
    };

    const metadata = buildCurseForgeMetadata(
      config,
      context,
      {
        name: 'Fabric',
        loader: 'fabric',
        dependencies: [{ slug: 'fabric-api', type: 'required' }],
      },
      [26, 30]
    );

    expect(metadata.changelog).toBe('fix: handle ${version} and <% foo %> safely');
    expect(metadata.displayName).toBe('[Fabric] 1.2.3');
    expect(metadata.relations).toEqual({
      projects: [
        { slug: 'yacl', projectId: undefined, type: 'optionalDependency' },
        { slug: 'fabric-api', projectId: undefined, type: 'requiredDependency' },
      ],
    });
  });

  test('uploads primary and additional files with accurate logs, User-Agent, and real website URL', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'cf-client-'));
    tempDirs.push(dir);
    const primary = join(dir, 'mod.jar');
    const sources = join(dir, 'mod-sources.jar');
    await writeFile(primary, 'main-jar');
    await writeFile(sources, 'sources-jar');

    const logs: string[] = [];
    const context = makePublishContext();
    context.logger.log = (msg: string) => logs.push(msg);

    axiosPost
      .mockResolvedValueOnce({ data: { id: 1001 } })
      .mockResolvedValueOnce({ data: { id: 1002 } });

    const config: PluginConfig = {
      curseforge: { project_id: '1250626' },
    };

    const result = await publishToCurseforge({
      pluginConfig: config,
      context,
      strategy: {},
      files: { files: [primary, sources], primaryFile: primary },
      gameVersionIds: [26, 30],
      modInfo: {
        id: 1250626,
        slug: 'better-client',
        websiteUrl: 'https://www.curseforge.com/minecraft/mc-mods/better-client',
      },
    });

    expect(result).toEqual({
      id: 1001,
      url: 'https://www.curseforge.com/minecraft/mc-mods/better-client/files/1001',
    });
    expect(axiosPost).toHaveBeenCalledTimes(2);
    expect(axiosPost.mock.calls[0][2]?.headers?.['User-Agent']).toBe(USER_AGENT);
    expect(logs.some((line) => line.includes('primary file') && line.includes('1001'))).toBe(true);
    expect(logs.some((line) => line.includes('additional file') && line.includes('1002'))).toBe(
      true
    );
  });

  test('verifies CurseForge project and reports 404/403 cleanly', async () => {
    axiosGet.mockRejectedValueOnce(
      new AxiosError('Not Found', 'ERR_BAD_REQUEST', undefined, undefined, {
        status: 404,
        statusText: 'Not Found',
        headers: {},
        config: { headers: new AxiosHeaders() },
        data: { error: 'Project not found' },
      })
    );

    await expect(verifyCurseForgeProject('cf-api-key', '999999')).rejects.toMatchObject({
      code: 'ECURSEFORGEPROJECT',
      semanticRelease: true,
    });
  });

  test('formats unexpected CurseForge upload responses as JSON instead of [object Object]', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'cf-bad-resp-'));
    tempDirs.push(dir);
    const primary = join(dir, 'mod.jar');
    await writeFile(primary, 'main-jar');

    axiosPost.mockResolvedValueOnce({ data: { errorCode: 1001, errorMessage: 'Invalid file' } });

    await expect(
      publishToCurseforge({
        pluginConfig: { curseforge: { project_id: '1250626' } },
        context: makePublishContext(),
        strategy: {},
        files: { files: [primary], primaryFile: primary },
        gameVersionIds: [26],
      })
    ).rejects.toMatchObject({
      code: 'ECURSEFORGEUPLOAD',
      semanticRelease: true,
      details: expect.stringContaining('Invalid file'),
    });
  });
});

describe('Modrinth client', () => {
  let axiosGet: ReturnType<typeof spyOn>;
  let axiosPost: ReturnType<typeof spyOn>;
  const tempDirs: string[] = [];

  beforeEach(() => {
    axiosGet = spyOn(axios, 'get');
    axiosPost = spyOn(axios, 'post');
  });

  afterEach(async () => {
    axiosGet.mockRestore();
    axiosPost.mockRestore();
    await Promise.all(tempDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
  });

  test('verifies auth/project and tags via Modrinth v2 API', async () => {
    axiosGet
      .mockResolvedValueOnce({
        data: { id: 'user-1', username: 'mod-author' },
      })
      .mockResolvedValueOnce({
        data: { id: 'uWsLN21d', slug: 'better-client-enc', project_type: 'mod' },
      });

    const info = await verifyModrinthAuthAndProject('mr-token', 'uWsLN21d');
    expect(info).toEqual({ id: 'uWsLN21d', slug: 'better-client-enc', projectType: 'mod' });
    expect(axiosGet.mock.calls[0][1]?.headers?.['User-Agent']).toBe(USER_AGENT);

    axiosGet
      .mockResolvedValueOnce({ data: [{ version: '26.2' }, { version: '1.21.4' }] })
      .mockResolvedValueOnce({ data: [{ name: 'fabric' }, { name: 'neoforge' }] });

    const tags = await fetchModrinthTags();
    expect(() => validateModrinthVersionFields(tags, ['26.2'], ['Fabric'])).not.toThrow();
    expect(() => validateModrinthVersionFields(tags, ['99.9'], ['unknown-loader'])).toThrow(
      PluginError
    );
  });

  test('fails fast with EMODRINTHAUTH on 401 invalid_credentials (invalid token or missing USER_READ) and hints PROJECT_READ on 404 project', async () => {
    axiosGet
      .mockRejectedValueOnce(
        new AxiosError('Unauthorized', 'ERR_BAD_REQUEST', undefined, undefined, {
          status: 401,
          statusText: 'Unauthorized',
          headers: {},
          config: { headers: new AxiosHeaders() },
          data: {
            error: 'invalid_credentials',
            description: 'Invalid Authentication Credentials',
            details: ['authenticating API request', 'Invalid Authentication Credentials'],
          },
        })
      )
      .mockResolvedValueOnce({
        data: { id: 'uWsLN21d', slug: 'better-client-enc', project_type: 'mod' },
      });

    await expect(verifyModrinthAuthAndProject('mr-token', 'uWsLN21d')).rejects.toMatchObject({
      code: 'EMODRINTHAUTH',
      semanticRelease: true,
      message: expect.stringMatching(/USER_READ.*VERSION_CREATE/),
      details: expect.stringContaining('invalid_credentials'),
    });

    axiosGet
      .mockResolvedValueOnce({
        data: { id: 'user-1', username: 'mod-author' },
      })
      .mockRejectedValueOnce(
        new AxiosError('Not Found', 'ERR_BAD_REQUEST', undefined, undefined, {
          status: 404,
          statusText: 'Not Found',
          headers: {},
          config: { headers: new AxiosHeaders() },
          data: { error: 'not_found', description: 'Project not found' },
        })
      );

    await expect(verifyModrinthAuthAndProject('mr-token', 'private-mod')).rejects.toMatchObject({
      code: 'EMODRINTHPROJECT',
      semanticRelease: true,
      message: expect.stringContaining('PROJECT_READ'),
    });
  });

  test('caches slug resolution and throws PluginError when dependency slug cannot be resolved', async () => {
    const cache = new Map<string, string>();
    axiosGet.mockResolvedValueOnce({ status: 200, data: { id: '1eAoo2KR' } });

    expect(await resolveModrinthProjectIdBySlug('yacl', 'mr-token', cache)).toBe('1eAoo2KR');
    expect(await resolveModrinthProjectIdBySlug('yacl', 'mr-token', cache)).toBe('1eAoo2KR');
    expect(axiosGet).toHaveBeenCalledTimes(1);

    axiosGet.mockRejectedValueOnce(
      new AxiosError('Not Found', 'ERR_BAD_REQUEST', undefined, undefined, {
        status: 404,
        statusText: 'Not Found',
        headers: {},
        config: { headers: new AxiosHeaders() },
        data: { error: 'not_found', description: 'Project missing' },
      })
    );

    await expect(
      resolveModrinthProjectIdBySlug('bad-slug', 'mr-token', cache)
    ).rejects.toMatchObject({
      code: 'EMODRINTHDEPENDENCY',
      semanticRelease: true,
    });
  });

  test('normalizes loader casing, preserves nextRelease.notes verbatim, and publishes multi-file versions', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'mr-client-'));
    tempDirs.push(dir);
    const primary = join(dir, 'mod.jar');
    const sources = join(dir, 'mod-sources.jar');
    await writeFile(primary, 'jar-data');
    await writeFile(sources, 'sources-data');

    const context = makePublishContext('chore: keep ${literal} untouched');
    const config: PluginConfig = {
      game_versions: ['26.2'],
      mod_loaders: '${loader}',
      modrinth: {
        project_id: 'uWsLN21d',
        version_number: '${nextRelease.version}+${loader}',
      },
    };

    const payload = await buildModrinthVersionData({
      pluginConfig: config,
      context,
      strategy: { loader: 'Fabric' },
      filePartNames: ['file-0', 'file-1'],
      primaryFilePartName: 'file-0',
      token: 'mr-token',
      slugCache: new Map(),
    });
    expect(payload.changelog).toBe('chore: keep ${literal} untouched');
    expect(payload.loaders).toEqual(['fabric']);
    expect(payload.primary_file).toBe('file-0');
    expect(payload.file_parts).toEqual(['file-0', 'file-1']);

    axiosPost.mockResolvedValueOnce({
      status: 200,
      data: { id: 'ver-99', project_id: 'uWsLN21d' },
    });

    const published = await publishToModrinth({
      pluginConfig: config,
      context,
      strategy: { loader: 'Fabric' },
      files: { files: [primary, sources], primaryFile: primary },
      slugCache: new Map(),
      projectInfo: { id: 'uWsLN21d', slug: 'better-client-enc', projectType: 'mod' },
    });

    expect(published).toEqual({
      id: 'ver-99',
      url: 'https://modrinth.com/project/better-client-enc/version/ver-99',
    });
    expect(axiosPost.mock.calls[0][2]?.headers?.['User-Agent']).toBe(USER_AGENT);

    axiosPost.mockRejectedValueOnce(
      new AxiosError('Unauthorized', 'ERR_BAD_REQUEST', undefined, undefined, {
        status: 401,
        statusText: 'Unauthorized',
        headers: {},
        config: { headers: new AxiosHeaders() },
        data: {
          error: 'invalid_credentials',
          description: 'Invalid Authentication Credentials',
          details: ['authenticating API request', 'Invalid Authentication Credentials'],
        },
      })
    );

    await expect(
      publishToModrinth({
        pluginConfig: config,
        context,
        strategy: { loader: 'fabric' },
        files: { files: [primary], primaryFile: primary },
        slugCache: new Map(),
      })
    ).rejects.toMatchObject({
      code: 'EMODRINTHAUTH',
      message: expect.stringContaining('VERSION_CREATE'),
      details: expect.stringContaining('invalid_credentials'),
    });
  });
});
