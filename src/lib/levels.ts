import type { Ceiling, EntitySelection, Fixture, Level, Obstacle, Opening, Selection, Wall, Zone } from '../types';

export const MIN_LEVEL_HEIGHT = 1.8;
export const MAX_LEVEL_HEIGHT = 30;
export const MIN_LEVEL_ELEVATION = -50;
export const MAX_LEVEL_ELEVATION = 500;

export function normalizeLevelPatch(patch: Partial<Level>): Partial<Level> {
  return {
    ...patch,
    ...(patch.height === undefined ? {} : {
      height: Math.min(MAX_LEVEL_HEIGHT, Math.max(MIN_LEVEL_HEIGHT, Number.isFinite(patch.height) ? patch.height : MIN_LEVEL_HEIGHT)),
    }),
    ...(patch.elevation === undefined ? {} : {
      elevation: Math.min(MAX_LEVEL_ELEVATION, Math.max(MIN_LEVEL_ELEVATION, Number.isFinite(patch.elevation) ? patch.elevation : 0)),
    }),
  };
}

export interface LevelEntityCollections {
  zones: Zone[];
  fixtures: Fixture[];
  obstacles: Obstacle[];
  walls: Wall[];
  openings: Opening[];
  ceilings: Ceiling[];
}

export function resolveLevel(levels: Level[], levelId: string | undefined): Level | undefined {
  return levels.find((level) => level.id === levelId) ?? levels[0];
}

export function levelElevation(levels: Level[], levelId: string | undefined): number {
  return resolveLevel(levels, levelId)?.elevation ?? 0;
}

export function levelWorldY(levels: Level[], levelId: string | undefined, localY = 0): number {
  return levelElevation(levels, levelId) + localY;
}

export function levelHeight(levels: Level[], levelId: string | undefined, fallback: number): number {
  return resolveLevel(levels, levelId)?.height ?? fallback;
}

export function sameLevel(a: { levelId: string }, b: { levelId: string }): boolean {
  return a.levelId === b.levelId;
}

export function selectionLevelId(selection: Selection, entities: LevelEntityCollections): string | undefined {
  if (!selection) return undefined;
  if (selection.type === 'zone') return entities.zones.find((item) => item.id === selection.id)?.levelId;
  if (selection.type === 'fixture') return entities.fixtures.find((item) => item.id === selection.id)?.levelId;
  if (selection.type === 'obstacle') return entities.obstacles.find((item) => item.id === selection.id)?.levelId;
  if (selection.type === 'wall') return entities.walls.find((item) => item.id === selection.id)?.levelId;
  if (selection.type === 'ceiling') return entities.ceilings.find((item) => item.id === selection.id)?.levelId;
  const hostWallId = entities.openings.find((item) => item.id === selection.id)?.hostWallId;
  return hostWallId ? entities.walls.find((item) => item.id === hostWallId)?.levelId : undefined;
}

export function filterSelectionsForLevel(
  selections: EntitySelection[],
  levelId: string,
  entities: LevelEntityCollections,
): EntitySelection[] {
  return selections.filter((selection) => selectionLevelId(selection, entities) === levelId);
}
