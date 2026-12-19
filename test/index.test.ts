import { afterEach, describe, expect, spyOn, test } from 'bun:test';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import axios, { AxiosError, AxiosHeaders } from 'axios';
import type {
  PrepareContext,
  PublishContext,
  VerifyConditionsContext,
  VerifyReleaseContext,
} from 'semantic-release';

import type { PluginConfig } from '../src/definitions/plugin-config.js';
import { PluginError } from '../src/errors.js';
import {
  prepare,
  publish,
  resetPluginState,
  verifyConditions,
  verifyRelease,
} from '../src/index.js';

const cfVersionGroups = [
  { type: 2, versions: [{ id: 26, slug: '26-2', name: '26.2' }] },
  {
    type: 3,
    versions: [
      { id: 30, slug: 'fabric', name: 'Fabric' },
      { id: 31, slug: 'neoforge', name: 'NeoForge' },
    ],
  },
  { type: 4, versions: [{ id: 45, slug: 'java-25', name: 'Java 25' }] },
  { type: 6, versions: [{ id: 60, slug: 'client', name: 'Client' }] },
];

const cfVersionTypes = [
  { id: 2, name: 'Minecraft', slug: 'minecraft' },
  { id: 3, name: 'Modloader', slug: 'modloader' },
  { id: 4, name: 'Java', slug: 'java' },
  { id: 6, name: 'Environment', slug: 'environment' },
];

function mockAllPreflightApis(axiosGet: ReturnType<typeof spyOn>) {
  axiosGet.mockImplementation(async (url: string) => {
    if (url.includes('/v2/games/432/versions')) {
      return { data: { data: cfVersionGroups } };
    }
    if (url.includes('/v1/games/432/version-types')) {
      return { data: { data: cfVersionTypes } };
    }
    if (url.includes('/v1/mods/1250626')) {
      return {
        data: {
          data: {
            id: 1250626,
            slug: 'better-client',
            links: { websiteUrl: 'https://www.curseforge.com/minecraft/mc-mods/better-client' },
          },
        },
      };
    }
    if (url.endsWith('/v2/user')) {
      return { data: { id: 'user-1', username: 'dev' } };
    }
    if (url.endsWith('/v2/project/uWsLN21d')) {
      return { data: { id: 'uWsLN21d', slug: 'better-client-enc', project_type: 'mod' } };
    }
    if (url.endsWith('/v2/project/yacl')) {
      return { data: { id: '1eAoo2KR', slug: 'yacl' } };
    }
    if (url.endsWith('/v2/project/fabric-api')) {
      return { data: { id: 'P7dR8mSH', slug: 'fabric-api' } };
    }
    if (url.endsWith('/v2/tag/game_version')) {
      return { data: [{ version: '26.2' }] };
    }
    if (url.endsWith('/v2/tag/loader')) {
      return { data: [{ name: 'fabric' }, { name: 'neoforge' }] };
    }
    throw new Error(`Unexpected GET URL in test: ${url}`);
  });
}

function createLogger(logs: string[] = [], warns: string[] = [], errors: string[] = []) {
  return {
    log: (msg: string) => logs.push(msg),
    warn: (msg: string) => warns.push(msg),
    error: (msg: string) => errors.push(msg),
  };
}

const fullConfig: PluginConfig = {
  game_versions: ['26.2'],
  mod_loaders: '${loader}',
  display_name: '[${name} 26.2] ${nextRelease.version}',
  glob: 'better_client-${loader}-${nextRelease.version}.jar',
  dependencies: [{ slug: 'yacl', type: 'optional' }],
  strategies: [
    {
      loader: 'fabric',
      name: 'Fabric',
      dependencies: [{ slug: 'fabric-api', type: 'required' }],
    },
    {
      loader: 'neoforge',
      name: 'NeoForge',
    },
  ],
  curseforge: {
    project_id: '1250626',
    java_versions: 25,
    environments: 'client',
  },
  modrinth: {
    project_id: 'uWsLN21d',
    environment: 'client_only',
    version_number: '${nextRelease.version}+${loader}',
  },
};

const fullEnv = {
  CURSEFORGE_API_KEY: 'cf-api-key',
  CURSEFORGE_TOKEN: 'cf-token',
  MODRINTH_TOKEN: 'mr-token',
};

describe('semantic-release lifecycle hooks', () => {
  const axiosGet = spyOn(axios, 'get');
  const axiosPost = spyOn(axios, 'post');
  const tempDirs: string[] = [];

  afterEach(async () => {
    resetPluginState();
    axiosGet.mockReset();
    axiosPost.mockReset();
    await Promise.all(tempDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
  });

  test('verifyConditions fails fast on missing tokens, invalid projects, and bad dependency slugs', async () => {
    await expect(
      verifyConditions(fullConfig, {
        env: {},
        logger: createLogger(),
      } as unknown as VerifyConditionsContext)
    ).rejects.toThrow(AggregateError);

    axiosGet.mockImplementation(async (url: string) => {
      if (url.includes('/v2/games/432/versions')) return { data: { data: cfVersionGroups } };
      if (url.includes('/v1/games/432/version-types')) return { data: { data: cfVersionTypes } };
      if (url.includes('/v1/mods/1250626')) {
        throw new AxiosError('Not Found', 'ERR_BAD_REQUEST', undefined, undefined, {
          status: 404,
          statusText: 'Not Found',
          headers: {},
          config: { headers: new AxiosHeaders() },
          data: { error: 'not found' },
        });
      }
      if (url.endsWith('/v2/user')) return { data: { id: 'user-1' } };
      if (url.endsWith('/v2/project/uWsLN21d')) return { data: { id: 'uWsLN21d', slug: 'bc' } };
      if (url.endsWith('/v2/tag/game_version')) return { data: [{ version: '26.2' }] };
      if (url.endsWith('/v2/tag/loader')) return { data: [{ name: 'fabric' }] };
      throw new AxiosError('Not Found', 'ERR_BAD_REQUEST', undefined, undefined, {
        status: 404,
        statusText: 'Not Found',
        headers: {},
        config: { headers: new AxiosHeaders() },
        data: { error: 'not_found', description: 'Dependency missing' },
      });
    });

    await expect(
      verifyConditions(fullConfig, {
        env: fullEnv,
        logger: createLogger(),
      } as unknown as VerifyConditionsContext)
    ).rejects.toThrow(AggregateError);
  });

  test('verifyRelease catches missing template variables and unsupported versions before build/tag (dry-run safe)', async () => {
    mockAllPreflightApis(axiosGet);

    const brokenConfig: PluginConfig = {
      ...fullConfig,
      game_versions: ['99.9'],
      display_name: '[${missingVar}] ${nextRelease.version}',
    };

    await verifyConditions(brokenConfig, {
      env: fullEnv,
      logger: createLogger(),
    } as unknown as VerifyConditionsContext);

    await expect(
      verifyRelease(brokenConfig, {
        env: fullEnv,
        logger: createLogger(),
        nextRelease: { version: '1.0.0', name: 'v1.0.0', notes: '' },
      } as unknown as VerifyReleaseContext)
    ).rejects.toThrow(AggregateError);
  });

  test('prepare validates built files before git push when verify_files_in_prepare is enabled', async () => {
    mockAllPreflightApis(axiosGet);
    const dir = await mkdtemp(join(tmpdir(), 'srm-prepare-'));
    tempDirs.push(dir);
    await writeFile(join(dir, 'better_client-fabric-1.0.0.jar'), 'fabric-only');

    const configWithPrepareCheck: PluginConfig = {
      ...fullConfig,
      verify_files_in_prepare: true,
    };

    await verifyConditions(configWithPrepareCheck, {
      env: fullEnv,
      logger: createLogger(),
    } as unknown as VerifyConditionsContext);

    await verifyRelease(configWithPrepareCheck, {
      env: fullEnv,
      logger: createLogger(),
      nextRelease: { version: '1.0.0', name: 'v1.0.0', notes: '' },
    } as unknown as VerifyReleaseContext);

    await expect(
      prepare(configWithPrepareCheck, {
        cwd: dir,
        env: fullEnv,
        logger: createLogger(),
        nextRelease: { version: '1.0.0', name: 'v1.0.0', notes: '' },
      } as unknown as PrepareContext)
    ).rejects.toThrow(AggregateError);
  });

  test('full happy-path lifecycle publishes all strategies and returns semantic-release compatible result', async () => {
    mockAllPreflightApis(axiosGet);
    const dir = await mkdtemp(join(tmpdir(), 'srm-full-'));
    tempDirs.push(dir);
    await writeFile(join(dir, 'better_client-fabric-10.8.0.jar'), 'fabric-jar');
    await writeFile(join(dir, 'better_client-neoforge-10.8.0.jar'), 'neoforge-jar');

    let cfId = 100;
    let mrIdx = 0;
    axiosPost.mockImplementation(async (url: string) => {
      if (url.includes('curseforge.com')) {
        cfId += 1;
        return { status: 200, data: { id: cfId } };
      }
      mrIdx += 1;
      return { status: 200, data: { id: `mr-ver-${mrIdx}`, project_id: 'uWsLN21d' } };
    });

    const logger = createLogger();
    const nextRelease = {
      version: '10.8.0',
      name: 'v10.8.0',
      notes: 'fix: support ${literal} safely',
    };

    await verifyConditions(fullConfig, {
      env: fullEnv,
      logger,
    } as unknown as VerifyConditionsContext);

    await verifyRelease(fullConfig, {
      env: fullEnv,
      logger,
      nextRelease,
    } as unknown as VerifyReleaseContext);

    await prepare(fullConfig, {
      cwd: dir,
      env: fullEnv,
      logger,
      nextRelease,
    } as unknown as PrepareContext);

    const published = await publish(fullConfig, {
      cwd: dir,
      env: fullEnv,
      logger,
      nextRelease,
    } as unknown as PublishContext);

    expect(published).toEqual({
      name: 'CurseForge & Modrinth',
      url: 'https://modrinth.com/project/better-client-enc/version/mr-ver-1',
      curseforge: [
        { url: 'https://www.curseforge.com/minecraft/mc-mods/better-client/files/101' },
        { url: 'https://www.curseforge.com/minecraft/mc-mods/better-client/files/102' },
      ],
      modrinth: [
        { url: 'https://modrinth.com/project/better-client-enc/version/mr-ver-1' },
        { url: 'https://modrinth.com/project/better-client-enc/version/mr-ver-2' },
      ],
    });
  });

  test('publish validates all strategy files upfront so missing neoforge jar prevents fabric upload', async () => {
    mockAllPreflightApis(axiosGet);
    const dir = await mkdtemp(join(tmpdir(), 'srm-upfront-'));
    tempDirs.push(dir);
    await writeFile(join(dir, 'better_client-fabric-1.0.0.jar'), 'fabric-jar');

    const logger = createLogger();
    const nextRelease = { version: '1.0.0', name: 'v1.0.0', notes: 'notes' };

    await verifyConditions(fullConfig, {
      env: fullEnv,
      logger,
    } as unknown as VerifyConditionsContext);
    await verifyRelease(fullConfig, {
      env: fullEnv,
      logger,
      nextRelease,
    } as unknown as VerifyReleaseContext);

    await expect(
      publish(fullConfig, {
        cwd: dir,
        env: fullEnv,
        logger,
        nextRelease,
      } as unknown as PublishContext)
    ).rejects.toThrow(AggregateError);

    expect(axiosPost).toHaveBeenCalledTimes(0);
  });

  test('publish isolates CurseForge failures so Modrinth still publishes and reports recovery summary', async () => {
    mockAllPreflightApis(axiosGet);
    const dir = await mkdtemp(join(tmpdir(), 'srm-isolate-'));
    tempDirs.push(dir);
    await writeFile(join(dir, 'better_client-fabric-1.0.0.jar'), 'fabric-jar');
    await writeFile(join(dir, 'better_client-neoforge-1.0.0.jar'), 'neoforge-jar');

    let mrIdx = 0;
    axiosPost.mockImplementation(async (url: string) => {
      if (url.includes('curseforge.com')) {
        throw new AxiosError('Bad Request', 'ERR_BAD_REQUEST', undefined, undefined, {
          status: 400,
          statusText: 'Bad Request',
          headers: {},
          config: { headers: new AxiosHeaders() },
          data: { errorMessage: 'CurseForge rejected file' },
        });
      }
      mrIdx += 1;
      return { status: 200, data: { id: `mr-${mrIdx}`, project_id: 'uWsLN21d' } };
    });

    const errors: string[] = [];
    const logs: string[] = [];
    const logger = createLogger(logs, [], errors);
    const nextRelease = { version: '1.0.0', name: 'v1.0.0', notes: 'notes' };

    await verifyConditions(fullConfig, {
      env: fullEnv,
      logger,
    } as unknown as VerifyConditionsContext);
    await verifyRelease(fullConfig, {
      env: fullEnv,
      logger,
      nextRelease,
    } as unknown as VerifyReleaseContext);

    try {
      await publish(fullConfig, {
        cwd: dir,
        env: fullEnv,
        logger,
        nextRelease,
      } as unknown as PublishContext);
      expect.unreachable('Expected publish to fail with CurseForge errors');
    } catch (caught) {
      expect(caught).toBeInstanceOf(AggregateError);
      const thrown = (caught as AggregateError).errors as PluginError[];
      expect(thrown).toHaveLength(2);
      expect(thrown.every((e) => e instanceof PluginError && e.semanticRelease)).toBe(true);
    }

    // Modrinth still succeeded for BOTH strategies despite CurseForge failing!
    expect(mrIdx).toBe(2);
    expect(errors.join('\n')).toContain('Succeeded uploads');
    expect(errors.join('\n')).toContain('mr-1');
    expect(errors.join('\n')).toContain('mr-2');
  });

  test('returns false when no platforms are enabled (skip_missing_token: true)', async () => {
    const skippedConfig: PluginConfig = {
      ...fullConfig,
      skip_missing_token: true,
    };
    const logger = createLogger();

    await verifyConditions(skippedConfig, {
      env: {},
      logger,
    } as unknown as VerifyConditionsContext);

    const result = await publish(skippedConfig, {
      cwd: process.cwd(),
      env: {},
      logger,
      nextRelease: { version: '1.0.0', name: 'v1.0.0', notes: '' },
    } as unknown as PublishContext);

    expect(result).toBe(false);
  });
});
