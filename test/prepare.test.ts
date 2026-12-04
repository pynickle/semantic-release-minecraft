import { afterEach, describe, expect, spyOn, test } from 'bun:test';

import axios from 'axios';
import type { PrepareContext } from 'semantic-release';

import type { CurseForgeGameVersionType } from '../src/definitions/curseforge.js';
import type { PluginConfig } from '../src/definitions/plugin-config.js';
import { getCurseForgeGameVersionIds } from '../src/prepare.js';

const types: CurseForgeGameVersionType[] = [
  { id: 2, name: 'Minecraft', slug: 'minecraft' },
  { id: 3, name: 'Modloader', slug: 'modloader' },
  { id: 4, name: 'Java', slug: 'java' },
  { id: 5, name: 'Add-on', slug: 'addon' },
  { id: 6, name: 'Environment', slug: 'environment' },
  { id: 7, name: 'Server Side', slug: 'server-side' },
  { id: 99, name: 'Fabric', slug: 'fabric' },
];

const versionGroups = [
  { type: 99, versions: [{ id: 999, slug: 'fabric', name: 'Fabric' }] },
  {
    type: 1,
    versions: [
      { id: 12738, slug: '1-21-4', name: '1.21.4' },
      { id: 10, slug: 'paper', name: 'Paper' },
    ],
  },
  { type: 2, versions: [{ id: 20, slug: '1-21-4', name: '1.21.4' }] },
  { type: 3, versions: [{ id: 30, slug: 'fabric', name: 'Fabric' }] },
  { type: 4, versions: [{ id: 40, slug: 'java-21', name: 'Java 21' }] },
  { type: 5, versions: [{ id: 50, slug: 'bedrock', name: 'Bedrock' }] },
  { type: 7, versions: [{ id: 70, slug: 'server', name: 'Server' }] },
  { type: 6, versions: [{ id: 60, slug: 'server', name: 'Server' }] },
];

describe('CurseForge game version preparation', () => {
  const axiosGet = spyOn(axios, 'get');

  afterEach(() => axiosGet.mockReset());

  test('categorizes API versions and preserves configured output order per strategy', async () => {
    axiosGet
      .mockResolvedValueOnce({ data: { data: versionGroups } })
      .mockResolvedValueOnce({ data: { data: [...types] } });
    const pluginConfig: PluginConfig = {
      primary_file_glob: '*.jar',
      game_versions: ['1.21.4'],
      mod_loaders: ['<%= loader %>'],
      strategies: [{ loader: 'fabric' }],
      curseforge: {
        project_id: 'example-project',
        java_versions: 21,
        game_versions_for_plugins: 'paper',
        game_versions_for_addon: 'bedrock',
        environments: 'server',
      },
    };
    const context = {} as PrepareContext;

    await expect(getCurseForgeGameVersionIds('api-token', pluginConfig, context)).resolves.toEqual([
      [20, 30, 40, 10, 50, 60],
    ]);
    expect(axiosGet).toHaveBeenNthCalledWith(
      1,
      'https://api.curseforge.com/v2/games/432/versions',
      { headers: { 'x-api-key': 'api-token' } }
    );
    expect(axiosGet).toHaveBeenNthCalledWith(
      2,
      'https://api.curseforge.com/v1/games/432/version-types',
      { headers: { 'x-api-key': 'api-token' } }
    );
  });
});
