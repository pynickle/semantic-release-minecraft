import type { CurseForgeModInfo } from './clients/curseforge.js';
import type { ModrinthProjectInfo, ModrinthTagSets } from './clients/modrinth.js';
import type { CurseForgeGameVersionMap } from './definitions/curseforge.js';

export interface PreflightState {
  curseforgeVersionMap?: CurseForgeGameVersionMap;
  curseforgeModInfo?: CurseForgeModInfo;
  curseforgeGameVersionIdsByStrategy?: Array<number[]>;
  modrinthProjectInfo?: ModrinthProjectInfo;
  modrinthTags?: ModrinthTagSets;
  modrinthSlugCache: Map<string, string>;
}

function createPreflightState(): PreflightState {
  return {
    modrinthSlugCache: new Map<string, string>(),
  };
}

let state: PreflightState = createPreflightState();

export function getPluginState(): PreflightState {
  return state;
}

export function resetPluginState(): void {
  state = createPreflightState();
}
