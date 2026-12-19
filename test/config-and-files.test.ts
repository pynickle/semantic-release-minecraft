import { afterEach, describe, expect, test } from 'bun:test';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import type { PublishContext } from 'semantic-release';

import type { PluginConfig } from '../src/definitions/plugin-config.js';
import { PluginError } from '../src/errors.js';
import {
  resolveEffectiveStrategyConfig,
  resolveEnabledPlatforms,
  validatePluginConfig,
} from '../src/utils/config.js';
import {
  findFilesAndPrimaryFile,
  findGlobMatches,
  resolveAllPublishFiles,
} from '../src/utils/files.js';

describe('plugin config validation', () => {
  test('fails fast when a configured platform is missing its CI token unless skip_missing_token is true', () => {
    const config: PluginConfig = {
      curseforge: { project_id: '1250626' },
      modrinth: { project_id: 'uWsLN21d' },
    };

    try {
      validatePluginConfig(config, {});
      expect.unreachable('Expected validation to fail for missing tokens');
    } catch (caught) {
      expect(caught).toBeInstanceOf(AggregateError);
      const errors = (caught as AggregateError).errors as PluginError[];
      expect(errors.every((e) => e instanceof PluginError && e.semanticRelease)).toBe(true);
      expect(errors.map((e) => e.message).join('\n')).toContain('CURSEFORGE_API_KEY');
      expect(errors.map((e) => e.message).join('\n')).toContain('CURSEFORGE_TOKEN');
      expect(errors.map((e) => e.message).join('\n')).toContain('MODRINTH_TOKEN');
    }

    const skippedConfig: PluginConfig = {
      ...config,
      skip_missing_token: true,
    };
    expect(() => validatePluginConfig(skippedConfig, {})).not.toThrow();
    expect(resolveEnabledPlatforms(skippedConfig, {})).toEqual({
      curseforge: undefined,
      modrinth: undefined,
    });
  });

  test('validates token-without-project_id, partial CurseForge secrets, numeric project_id, and strategy project_id overrides', () => {
    expect(() =>
      validatePluginConfig({}, { CURSEFORGE_API_KEY: 'key', CURSEFORGE_TOKEN: 'token' })
    ).toThrow(/project ID is required/);

    expect(() => validatePluginConfig({}, { MODRINTH_TOKEN: 'mr-token' })).toThrow(
      /Modrinth project ID is required/
    );

    expect(() =>
      validatePluginConfig({ curseforge: { project_id: '123' } }, { CURSEFORGE_TOKEN: 'token' })
    ).toThrow(/CURSEFORGE_API_KEY is required/);

    expect(() =>
      validatePluginConfig({ curseforge: { project_id: '123' } }, { CURSEFORGE_API_KEY: 'key' })
    ).toThrow(/CURSEFORGE_TOKEN is required/);

    const malformedIds = {
      skip_missing_token: true,
      curseforge: { project_id: 1250626, java_versions: null },
      modrinth: {
        project_id: 'uWsLN21d',
        dependencies: [{ project_id: '   ', dependency_type: 'required' }],
      },
      strategies: [
        {
          loader: 'fabric',
          modrinth: { project_id: 'other-id' },
        },
      ],
    } as unknown as PluginConfig;

    try {
      validatePluginConfig(malformedIds, {});
      expect.unreachable('Expected validation error for malformed IDs and null java_versions');
    } catch (caught) {
      expect(caught).toBeInstanceOf(AggregateError);
      const messages = ((caught as AggregateError).errors as PluginError[])
        .map((e) => e.message)
        .join('\n');
      expect(messages).toContain('curseforge.project_id');
      expect(messages).toContain('java_versions');
      expect(messages).toContain('modrinth.dependencies[0]');
      expect(messages).toContain('strategies[0].modrinth.project_id');
    }
  });

  test('rejects empty strategies array, invalid enums, bad java_versions, and malformed templates in one aggregate error', () => {
    const config = {
      release_type: 'rc',
      strategies: [],
      display_name: '${ unclosed',
      dependencies: [{ slug: '', type: 'unknown' }],
      curseforge: {
        project_id: '123',
        java_versions: -1,
        changelog_type: 'rst',
        relations: [{ slug: 'yacl', dependency_type: 'requiredDependency' }],
      },
      modrinth: {
        project_id: 'abc',
        environment: 'bad_env',
        status: 'bad_status',
      },
    } as unknown as PluginConfig;

    try {
      validatePluginConfig(config, {
        CURSEFORGE_API_KEY: 'key',
        CURSEFORGE_TOKEN: 'token',
        MODRINTH_TOKEN: 'mr-token',
      });
      expect.unreachable('Expected aggregate validation error');
    } catch (caught) {
      expect(caught).toBeInstanceOf(AggregateError);
      const messages = ((caught as AggregateError).errors as PluginError[])
        .map((e) => `${e.code}: ${e.message} ${e.details ?? ''}`)
        .join('\n');
      expect(messages).toContain('strategies');
      expect(messages).toContain('release_type');
      expect(messages).toContain('display_name');
      expect(messages).toContain('java_versions');
      expect(messages).toContain('changelog_type');
      expect(messages).toContain('dependency_type');
      expect(messages).toContain('environment');
      expect(messages).toContain('status');
    }
  });

  test('merges strategy-level dependencies and platform overrides while keeping top-level project_id immutable', () => {
    const config: PluginConfig = {
      game_versions: ['26.2'],
      dependencies: [{ slug: 'yacl', type: 'optional' }],
      curseforge: {
        project_id: '1250626',
        java_versions: 25,
        environments: 'client',
      },
      modrinth: {
        project_id: 'uWsLN21d',
        environment: 'client_only',
      },
      strategies: [
        {
          loader: 'fabric',
          dependencies: [{ slug: 'fabric-api', type: 'required' }],
          modrinth: { featured: true },
        },
        {
          loader: 'neoforge',
        },
      ],
    };

    const fabricResolved = resolveEffectiveStrategyConfig(config, config.strategies![0]);
    const neoforgeResolved = resolveEffectiveStrategyConfig(config, config.strategies![1]);

    expect(fabricResolved.dependencies).toEqual([
      { slug: 'yacl', type: 'optional' },
      { slug: 'fabric-api', type: 'required' },
    ]);
    expect(fabricResolved.modrinth?.featured).toBe(true);
    expect(fabricResolved.modrinth?.project_id).toBe('uWsLN21d');

    expect(neoforgeResolved.dependencies).toEqual([{ slug: 'yacl', type: 'optional' }]);
    expect(neoforgeResolved.modrinth?.featured).toBeUndefined();
  });
});

describe('file resolution and deduplication', () => {
  const tempDirs: string[] = [];

  afterEach(async () => {
    await Promise.all(tempDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
  });

  test('deduplicates files matched by overlapping glob patterns', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'srm-files-'));
    tempDirs.push(dir);
    await writeFile(join(dir, 'mod.jar'), 'jar');

    const context = {
      cwd: dir,
      logger: { log: () => undefined },
    } as unknown as PublishContext;

    const matched = await findGlobMatches(['*.jar', 'mod.jar'], context);
    expect(matched).toEqual([resolve(dir, 'mod.jar')]);
  });

  test('selects primary file and throws PluginError for ambiguous, multiple-primary, or missing cases', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'srm-primary-'));
    tempDirs.push(dir);
    await writeFile(join(dir, 'mod-1.0.0.jar'), 'main');
    await writeFile(join(dir, 'mod-1.0.0-sources.jar'), 'sources');

    const context = {
      cwd: dir,
      logger: { log: () => undefined },
      nextRelease: { version: '1.0.0', name: 'v1.0.0', notes: '' },
    } as unknown as PublishContext;

    const multiWithoutPrimary: PluginConfig = {
      glob: '*.jar',
      curseforge: { project_id: '123' },
    };
    await expect(
      findFilesAndPrimaryFile(multiWithoutPrimary, context, {}, 'curseforge')
    ).rejects.toMatchObject({ code: 'EMULTIPLEFILESNOPRIMARY', semanticRelease: true });

    const ambiguousPrimary: PluginConfig = {
      glob: '*.jar',
      primary_file_glob: 'mod-*.jar',
      curseforge: { project_id: '123' },
    };
    await expect(
      findFilesAndPrimaryFile(ambiguousPrimary, context, {}, 'curseforge')
    ).rejects.toMatchObject({ code: 'EMULTIPLEPRIMARYFILES', semanticRelease: true });

    const withPrimary: PluginConfig = {
      glob: '*.jar',
      primary_file_glob: 'mod-${nextRelease.version}.jar',
      curseforge: { project_id: '123' },
    };
    const resolved = await findFilesAndPrimaryFile(withPrimary, context, {}, 'curseforge');
    expect(resolved.primaryFile).toBe(resolve(dir, 'mod-1.0.0.jar'));
    expect(resolved.files).toHaveLength(2);

    const unmatchedPrimary: PluginConfig = {
      glob: '*.jar',
      primary_file_glob: 'nonexistent.jar',
      curseforge: { project_id: '123' },
    };
    await expect(
      findFilesAndPrimaryFile(unmatchedPrimary, context, {}, 'curseforge')
    ).rejects.toMatchObject({ code: 'ENOPRIMARYFILE', semanticRelease: true });
  });

  test('resolveAllPublishFiles catches missing files across all strategies before any upload begins', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'srm-all-files-'));
    tempDirs.push(dir);
    await writeFile(join(dir, 'mod-fabric.jar'), 'fabric');

    const context = {
      cwd: dir,
      logger: { log: () => undefined },
      nextRelease: { version: '1.0.0', name: 'v1.0.0', notes: '' },
    } as unknown as PublishContext;

    const config: PluginConfig = {
      glob: 'mod-${loader}.jar',
      strategies: [{ loader: 'fabric' }, { loader: 'neoforge' }],
      curseforge: { project_id: '123' },
      modrinth: { project_id: 'abc' },
    };

    await expect(
      resolveAllPublishFiles(config, context, {
        curseforge: { projectId: '123', apiKey: 'key', token: 'token' },
        modrinth: { projectId: 'abc', token: 'mr-token' },
      })
    ).rejects.toThrow(AggregateError);
  });
});
