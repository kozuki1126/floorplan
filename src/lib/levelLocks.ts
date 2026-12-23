import type { Ceiling, Fixture, Level, Obstacle, Opening, StoreProject, Underlay, VerticalConnection, Wall, Zone } from '../types';

export interface LevelLockState {
  project: StoreProject;
  levels: Level[];
  verticalConnections: VerticalConnection[];
  zones: Zone[];
  walls: Wall[];
  openings: Opening[];
  ceilings: Ceiling[];
  fixtures: Fixture[];
  obstacles: Obstacle[];
  underlays: Underlay[];
}

/**
 * 編集履歴の中央境界でLevel.lockedを強制する。
 * ロック階の要素追加・更新・削除と階属性変更を拒否し、唯一ロック解除だけを許可する。
 */
export function protectLockedLevelEdits<T extends LevelLockState>(previous: T, proposed: T): T {
  const lockedLevelIds = new Set(previous.levels.filter((level) => level.locked).map((level) => level.id));
  const wallOpeningLocks = lockedWallOpeningTransactionIds(previous.walls, proposed.walls, previous.openings);

  const project = protectSharedProjectStructure(previous.project, proposed.project, lockedLevelIds.size > 0);
  const levels = protectLevels(previous.levels, proposed.levels, lockedLevelIds);
  const verticalConnections = protectVerticalConnections(previous.verticalConnections, proposed.verticalConnections, lockedLevelIds);
  const zones = protectSpatial(previous.zones, proposed.zones, lockedLevelIds);
  const walls = protectSpatial(previous.walls, proposed.walls, lockedLevelIds, true, wallOpeningLocks.wallIds);
  const ceilings = protectSpatial(previous.ceilings, proposed.ceilings, lockedLevelIds);
  const fixtures = protectSpatial(
    previous.fixtures,
    proposed.fixtures,
    lockedLevelIds,
    true,
    lockedFixtureTransactionIds(previous.fixtures, proposed.fixtures),
  );
  const obstacles = protectSpatial(previous.obstacles, proposed.obstacles, lockedLevelIds);
  // Underlay.lockedはcanvas上の直接操作だけを止める表示属性。ViewPanelからの数値編集は許可する。
  const underlays = protectSpatial(previous.underlays, proposed.underlays, lockedLevelIds, false);
  const openings = protectOpenings(previous.openings, proposed.openings, previous.walls, proposed.walls, lockedLevelIds, wallOpeningLocks.openingIds);

  const guarded = { ...proposed, project, levels, verticalConnections, zones, walls, openings, ceilings, fixtures, obstacles, underlays };
  return sameStateReferences(previous, guarded) ? previous : guarded;
}

function protectVerticalConnections(
  previous: VerticalConnection[],
  proposed: VerticalConnection[],
  lockedLevelIds: Set<string>,
): VerticalConnection[] {
  const previousById = new Map(previous.map((connection) => [connection.id, connection]));
  const proposedById = new Map(proposed.map((connection) => [connection.id, connection]));
  const levelProtectedIds = new Set(previous.flatMap((connection) => {
    const candidate = proposedById.get(connection.id);
    const touchesLockedLevel = [
      connection.fromLevelId,
      connection.toLevelId,
      candidate?.fromLevelId,
      candidate?.toLevelId,
    ].some((levelId) => levelId !== undefined && lockedLevelIds.has(levelId));
    return touchesLockedLevel ? [connection.id] : [];
  }));
  const itemProtectedIds = new Set(previous.filter((connection) => connection.locked).map((connection) => connection.id));
  const protectedIds = new Set([...levelProtectedIds, ...itemProtectedIds]);
  const unlocks = new Map<string, VerticalConnection>();
  itemProtectedIds.forEach((id) => {
    const old = previousById.get(id);
    const candidate = proposedById.get(id);
    if (old && candidate && !levelProtectedIds.has(id) && isUnlockOnly(old, candidate)) unlocks.set(id, candidate);
  });
  const next = proposed.flatMap((connection): VerticalConnection[] => {
    const old = previousById.get(connection.id);
    if (old && protectedIds.has(old.id)) return [];
    if (!old && (lockedLevelIds.has(connection.fromLevelId) || lockedLevelIds.has(connection.toLevelId))) return [];
    return [connection];
  });
  previous.forEach((connection, index) => {
    if (protectedIds.has(connection.id)) next.splice(Math.min(index, next.length), 0, unlocks.get(connection.id) ?? connection);
  });
  return sameArray(previous, next) ? previous : next;
}

const LOCKED_SHARED_PROJECT_KEYS = ['frontage', 'depth', 'shellPolygon', 'ceilingHeight', 'floorFinish', 'facade'] as const;

/**
 * StoreProjectの外形・仕上は全階共有なので、1階でもロックされていれば通常履歴では変更しない。
 * 判定はprevious lock基準とし、unlockと共有構造変更を同一transactionへ密輸できないようにする。
 */
function protectSharedProjectStructure(previous: StoreProject, proposed: StoreProject, hasLockedLevel: boolean): StoreProject {
  if (!hasLockedLevel) return proposed;
  const changed = LOCKED_SHARED_PROJECT_KEYS.some((key) => !Object.is(previous[key], proposed[key]));
  if (!changed) return proposed;
  const guarded: StoreProject = {
    ...proposed,
    frontage: previous.frontage,
    depth: previous.depth,
    shellPolygon: previous.shellPolygon,
    ceilingHeight: previous.ceilingHeight,
    floorFinish: previous.floorFinish,
  };
  return sameEntityValues(previous, guarded) ? previous : guarded;
}

function protectLevels(previous: Level[], proposed: Level[], lockedIds: Set<string>): Level[] {
  const previousById = new Map(previous.map((level) => [level.id, level]));
  const protectedIds = new Set(previous.filter((level) => lockedIds.has(level.id)).map((level) => level.id));
  const unlockedById = new Map<string, Level>();
  const next = proposed.flatMap((level): Level[] => {
    const old = previousById.get(level.id);
    if (!old || !lockedIds.has(old.id)) return [level];
    if (level.locked === false) unlockedById.set(old.id, { ...old, locked: false });
    return [];
  });
  previous.forEach((level, index) => {
    if (protectedIds.has(level.id)) next.splice(Math.min(index, next.length), 0, unlockedById.get(level.id) ?? level);
  });
  return sameArray(previous, next) ? previous : next;
}

function protectSpatial<T extends { id: string; levelId: string; locked?: boolean }>(
  previous: T[],
  proposed: T[],
  lockedIds: Set<string>,
  protectItemLocks = true,
  additionalProtectedIds: Set<string> = new Set(),
): T[] {
  const previousById = new Map(previous.map((item) => [item.id, item]));
  const proposedById = new Map(proposed.map((item) => [item.id, item]));
  const levelProtectedIds = new Set(previous
    .filter((item) => lockedIds.has(item.levelId) || lockedIds.has(proposedById.get(item.id)?.levelId ?? ''))
    .map((item) => item.id));
  const itemProtectedIds = new Set(protectItemLocks ? previous.filter((item) => item.locked === true).map((item) => item.id) : []);
  const protectedIds = new Set([...levelProtectedIds, ...itemProtectedIds, ...additionalProtectedIds]);
  const unlocks = new Map<string, T>();
  itemProtectedIds.forEach((id) => {
    const old = previousById.get(id);
    const candidate = proposedById.get(id);
    if (old && candidate && !levelProtectedIds.has(id) && isUnlockOnly(old, candidate)) unlocks.set(id, candidate);
  });
  const next = proposed.flatMap((item): T[] => {
    const old = previousById.get(item.id);
    if (old && protectedIds.has(old.id)) return [];
    if (!old && lockedIds.has(item.levelId)) return [];
    return [item];
  });
  previous.forEach((item, index) => {
    if (protectedIds.has(item.id)) next.splice(Math.min(index, next.length), 0, unlocks.get(item.id) ?? item);
  });
  return sameArray(previous, next) ? previous : next;
}

/**
 * A support chain is transactional around locked nodes: rejecting a locked parent
 * transform must also reject generated child-follow updates, and a locked child
 * prevents an ancestor deletion/transform from leaving a dangling support edge.
 */
function lockedFixtureTransactionIds(previous: Fixture[], proposed: Fixture[]): Set<string> {
  const proposedById = new Map(proposed.map((fixture) => [fixture.id, fixture]));
  const childrenByParent = new Map<string, string[]>();
  previous.forEach((fixture) => {
    if (!fixture.supportFixtureId) return;
    const children = childrenByParent.get(fixture.supportFixtureId) ?? [];
    children.push(fixture.id);
    childrenByParent.set(fixture.supportFixtureId, children);
  });
  const lockedIds = new Set(previous.filter((fixture) => fixture.locked).map((fixture) => fixture.id));
  if (lockedIds.size === 0) return new Set();

  const hasLockedDescendant = (rootId: string): boolean => {
    const queue = [...(childrenByParent.get(rootId) ?? [])];
    const visited = new Set<string>();
    while (queue.length > 0) {
      const id = queue.shift()!;
      if (visited.has(id)) continue;
      visited.add(id);
      if (lockedIds.has(id)) return true;
      queue.push(...(childrenByParent.get(id) ?? []));
    }
    return false;
  };
  const roots = previous.filter((fixture) => {
    const candidate = proposedById.get(fixture.id);
    const changed = !candidate || !sameEntityValues(fixture, candidate);
    if (!changed || (candidate && isUnlockOnly(fixture, candidate))) return false;
    return fixture.locked === true || hasLockedDescendant(fixture.id);
  }).map((fixture) => fixture.id);

  const protectedIds = new Set<string>();
  const queue = [...roots];
  while (queue.length > 0) {
    const id = queue.shift()!;
    if (protectedIds.has(id)) continue;
    protectedIds.add(id);
    queue.push(...(childrenByParent.get(id) ?? []));
  }
  return protectedIds;
}

function protectOpenings(
  previous: Opening[],
  proposed: Opening[],
  previousWalls: Wall[],
  proposedWalls: Wall[],
  lockedIds: Set<string>,
  additionalProtectedIds: Set<string> = new Set(),
): Opening[] {
  const previousById = new Map(previous.map((opening) => [opening.id, opening]));
  const previousWallLevels = new Map(previousWalls.map((wall) => [wall.id, wall.levelId]));
  const proposedWallLevels = new Map(proposedWalls.map((wall) => [wall.id, wall.levelId]));
  const lockedWallIds = new Set([
    ...previousWalls.filter((wall) => wall.locked).map((wall) => wall.id),
    ...proposedWalls.filter((wall) => wall.locked).map((wall) => wall.id),
  ]);
  const proposedById = new Map(proposed.map((opening) => [opening.id, opening]));
  const levelProtectedIds = new Set(previous.flatMap((opening) => {
    const proposedOpening = proposedById.get(opening.id);
    const oldLevelId = previousWallLevels.get(opening.hostWallId);
    const nextLevelId = proposedOpening ? proposedWallLevels.get(proposedOpening.hostWallId) ?? previousWallLevels.get(proposedOpening.hostWallId) : undefined;
    return (oldLevelId && lockedIds.has(oldLevelId)) || (nextLevelId && lockedIds.has(nextLevelId)) ? [opening.id] : [];
  }));
  const itemProtectedIds = new Set(previous.filter((opening) => opening.locked).map((opening) => opening.id));
  const hostProtectedIds = new Set(previous.flatMap((opening) => {
    const candidate = proposedById.get(opening.id);
    return lockedWallIds.has(opening.hostWallId) || (candidate && lockedWallIds.has(candidate.hostWallId)) ? [opening.id] : [];
  }));
  const protectedIds = new Set([...levelProtectedIds, ...itemProtectedIds, ...hostProtectedIds, ...additionalProtectedIds]);
  const unlocks = new Map<string, Opening>();
  itemProtectedIds.forEach((id) => {
    const old = previousById.get(id);
    const candidate = proposedById.get(id);
    if (old && candidate && !levelProtectedIds.has(id) && isUnlockOnly(old, candidate)) unlocks.set(id, candidate);
  });
  const next = proposed.flatMap((opening): Opening[] => {
    const old = previousById.get(opening.id);
    const nextLevelId = proposedWallLevels.get(opening.hostWallId) ?? previousWallLevels.get(opening.hostWallId);
    if (old && protectedIds.has(old.id)) return [];
    if (!old && ((nextLevelId && lockedIds.has(nextLevelId)) || lockedWallIds.has(opening.hostWallId))) return [];
    return [opening];
  });
  previous.forEach((opening, index) => {
    if (protectedIds.has(opening.id)) next.splice(Math.min(index, next.length), 0, unlocks.get(opening.id) ?? opening);
  });
  return sameArray(previous, next) ? previous : next;
}

function lockedWallOpeningTransactionIds(
  previousWalls: Wall[],
  proposedWalls: Wall[],
  previousOpenings: Opening[],
): { wallIds: Set<string>; openingIds: Set<string> } {
  const proposedById = new Map(proposedWalls.map((wall) => [wall.id, wall]));
  const openingsByHost = new Map<string, Opening[]>();
  previousOpenings.forEach((opening) => {
    const hosted = openingsByHost.get(opening.hostWallId) ?? [];
    hosted.push(opening);
    openingsByHost.set(opening.hostWallId, hosted);
  });
  const wallIds = new Set<string>();
  const openingIds = new Set<string>();
  previousWalls.forEach((wall) => {
    const hosted = openingsByHost.get(wall.id) ?? [];
    if (wall.locked) hosted.forEach((opening) => openingIds.add(opening.id));
    const candidate = proposedById.get(wall.id);
    const changed = !candidate || !sameEntityValues(wall, candidate);
    if (!changed || (candidate && isUnlockOnly(wall, candidate))) return;
    if (wall.locked || hosted.some((opening) => opening.locked)) {
      wallIds.add(wall.id);
      hosted.forEach((opening) => openingIds.add(opening.id));
    }
  });
  return { wallIds, openingIds };
}

function isUnlockOnly<T extends { locked?: boolean }>(previous: T, proposed: T): boolean {
  if (previous.locked !== true || proposed.locked !== false) return false;
  const keys = new Set([...Object.keys(previous), ...Object.keys(proposed)]);
  for (const key of keys) {
    if (key === 'locked') continue;
    if (!Object.is((previous as Record<string, unknown>)[key], (proposed as Record<string, unknown>)[key])) return false;
  }
  return true;
}

function sameEntityValues(left: object, right: object): boolean {
  const keys = new Set([...Object.keys(left), ...Object.keys(right)]);
  for (const key of keys) {
    if (!Object.is((left as Record<string, unknown>)[key], (right as Record<string, unknown>)[key])) return false;
  }
  return true;
}

function sameArray<T>(left: T[], right: T[]): boolean {
  return left.length === right.length && left.every((item, index) => item === right[index]);
}

function sameStateReferences<T extends LevelLockState>(left: T, right: T): boolean {
  return (Object.keys(left) as Array<keyof T>).every((key) => left[key] === right[key]);
}
