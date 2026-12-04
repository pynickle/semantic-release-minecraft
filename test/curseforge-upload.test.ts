import { afterEach, describe, expect, spyOn, test } from 'bun:test';
import { mkdtemp, rm, writeFile } from 'fs/promises';
import { tmpdir } from 'os';
import { join } from 'path';

import axios from 'axios';
import type { PublishContext } from 'semantic-release';

import { publishToCurseforge } from '../src/curseforge.js';
import type { PluginConfig } from '../src/definitions/plugin-config.js';

describe('CurseForge upload', () => {
  const directories: string[] = [];
  const axiosPost = spyOn(axios, 'post');

  afterEach(async () => {
    axiosPost.mockReset();
    await Promise.all(directories.splice(0).map((directory) => rm(directory, { recursive: true })));
  });

  test('identifies the client instead of sending the axios user agent', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'curseforge-upload-'));
    directories.push(directory);
    await writeFile(join(directory, 'mod.jar'), 'jar');
    axiosPost.mockResolvedValue({ data: { id: 42 } });
    const pluginConfig: PluginConfig = {
      glob: '*.jar',
      primary_file_glob: '*.jar',
      curseforge: { project_id: '1297244' },
    };
    const context = {
      cwd: directory,
      env: { CURSEFORGE_TOKEN: 'token' },
      logger: { log() {} },
      nextRelease: { name: 'Release 1.0.0', version: '1.0.0', notes: 'notes' },
    } as unknown as PublishContext;

    await expect(publishToCurseforge(pluginConfig, context, {}, [20, 30])).resolves.toBe(42);

    expect(axiosPost).toHaveBeenCalledTimes(1);
    const [url, , request] = axiosPost.mock.calls[0];
    expect(url).toBe('https://minecraft.curseforge.com/api/projects/1297244/upload-file');
    expect(request.headers['User-Agent']).toBe('semantic-release-minecraft');
    expect(request.headers['X-API-TOKEN']).toBe('token');
  });
});
