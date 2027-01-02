import { FIXTURE_KINDS } from '../data/fixtures';
import { resolveAssetRenderProfile } from '../data/fixtureAssets';
import type { Ceiling, Fixture, FixturePlacementMode, Point } from '../types';
import { fixturePolygon, polygonArea, polygonInsidePolygon, polygonIntersectionArea } from './geometry';

export function fixturePlacementMode(fixture: Fixture): FixturePlacementMode {
  return fixture.placementMode ?? resolveAssetRenderProfile(fixture.assetPresetId)?.placementMode ?? (fixture.kind === 'aircon' ? 'ceiling' : 'floor');
}

export function isSurfacePlaceable(fixture: Fixture): boolean {
  return fixturePlacementMode(fixture) === 'surface';
}

export function isSupportFixture(fixture: Fixture): boolean {
  const supportsLoad = ['table2', 'table4', 'counter'].includes(fixture.kind) || fixture.shapeKey === 'worktable-open';
  const placementMode = fixturePlacementMode(fixture);
  return supportsLoad && fixture.phase !== 'demolish' && placementMode !== 'wall' && placementMode !== 'ceiling';
}

export function fixtureHeight(fixture: Fixture): number {
  return fixture.height ?? FIXTURE_KINDS[fixture.kind].height;
}

export function fixtureBaseElevation(fixture: Fixture, fixtures: Fixture[], visited = new Set<string>()): number {
  if (!fixture.supportFixtureId || visited.has(fixture.id)) return 0;
  const support = fixtures.find((item) => item.id === fixture.supportFixtureId);
  if (!support || !isValidFixtureSupport(fixtures, fixture, support)) return 0;
  visited.add(fixture.id);
  return fixtureBaseElevation(support, fixtures, visited) + fixtureHeight(support);
}

/**
 * FL基準の3D・検証共通設置高さを返す。
 * floorはFL、surfaceは有効な支持連鎖の上端、ceiling/wallは階高内の既定クリアランスに配置する。
 */
export function fixturePlacementBaseElevation(fixture: Fixture, fixtures: Fixture[], storeyHeight: number, ceilings: Ceiling[] = []): number {
  const placementMode = fixturePlacementMode(fixture);
  if (placementMode === 'surface') return fixtureBaseElevation(fixture, fixtures);
  if (placementMode === 'floor') return 0;
  const safeStoreyHeight = Number.isFinite(storeyHeight) ? Math.max(0, storeyHeight) : 0;
  const mountingHeight = fixtureMountingHeight(fixture, ceilings, safeStoreyHeight);
  const height = Math.max(0, fixtureHeight(fixture));
  const highestBaseWithTopClearance = Math.max(0, mountingHeight - height - 0.05);
  if (placementMode === 'ceiling') return highestBaseWithTopClearance;
  const nearCeilingBase = Math.max(0, mountingHeight - height - 0.22);
  return Math.min(highestBaseWithTopClearance, Math.max(1.9, nearCeilingBase));
}

/** Lowest authored ceiling underside overlapping the fixture, capped by the level height. */
export function fixtureMountingHeight(fixture: Fixture, ceilings: Ceiling[], storeyHeight: number): number {
  const safeStoreyHeight = Number.isFinite(storeyHeight) ? Math.max(0, storeyHeight) : 0;
  const footprint = fixturePolygon(fixture);
  const local = ceilings
    .filter((ceiling) => ceiling.levelId === fixture.levelId && polygonIntersectionArea(footprint, ceilingFootprint2D(ceiling)) > 0.0001)
    .map((ceiling) => ceiling.elevation)
    .filter((elevation) => Number.isFinite(elevation) && elevation > 0);
  return local.length > 0 ? Math.min(safeStoreyHeight, ...local) : safeStoreyHeight;
}

export function ceilingFootprint2D(ceiling: Ceiling): Point[] {
  if (ceiling.polygon && ceiling.polygon.length >= 3) {
    return ceiling.polygon.map((point) => ({ x: ceiling.x + point.x, y: ceiling.y + point.y }));
  }
  return [
    { x: ceiling.x, y: ceiling.y },
    { x: ceiling.x + ceiling.width, y: ceiling.y },
    { x: ceiling.x + ceiling.width, y: ceiling.y + ceiling.depth },
    { x: ceiling.x, y: ceiling.y + ceiling.depth },
  ];
}

export function placeFixtureOnSupport(fixture: Fixture, support: Fixture): Partial<Fixture> {
  if (!isSurfacePlaceable(fixture) || fixture.levelId !== support.levelId || !isSupportFixture(support)) return { supportFixtureId: undefined };
  const placed = {
    x: round3(support.x + support.width / 2 - fixture.width / 2),
    y: round3(support.y + support.depth / 2 - fixture.depth / 2),
    supportFixtureId: support.id,
  };
  const candidate = { ...fixture, ...placed };
  if (isValidFixtureSupport([fixture, support], candidate, support)) return placed;
  const aligned = { ...candidate, rotation: support.rotation };
  return isValidFixtureSupport([fixture, support], aligned, support)
    ? { ...placed, rotation: support.rotation }
    : { supportFixtureId: undefined };
}

export function findSupportFixture(fixtures: Fixture[], fixture: Fixture): Fixture | undefined {
  if (!isSurfacePlaceable(fixture)) return undefined;
  return fixtures
    .filter((candidate) => isValidFixtureSupport(fixtures, fixture, candidate))
    .sort((a, b) => polygonArea(fixturePolygon(a)) - polygonArea(fixturePolygon(b)))[0];
}

/** surface子・支持可能親・同階・実フットプリント包含・DAGを一括検証する。 */
export function isValidFixtureSupport(fixtures: Fixture[], child: Fixture, support: Fixture): boolean {
  if (child.id === support.id) return false;
  if (!isSurfacePlaceable(child) || !isSupportFixture(support) || child.levelId !== support.levelId) return false;
  if (createsSupportCycle(fixtures, child.id, support.id)) return false;
  return polygonInsidePolygon(fixturePolygon(child), fixturePolygon(support), 0.002);
}

/** 保存・import境界で不正な支持参照を安全に解除する。座標は勝手に変更しない。 */
export function normalizeFixtureSupportGraph(fixtures: Fixture[]): Fixture[] {
  let next = fixtures;
  // 参照を順に外すことで、壊れた連鎖や循環を決定論的にDAGへ収束させる。
  for (let pass = 0; pass < fixtures.length + 1; pass += 1) {
    let changed = false;
    const byId = new Map(next.map((fixture) => [fixture.id, fixture]));
    const normalized = next.map((fixture) => {
      if (!fixture.supportFixtureId) return fixture;
      const support = byId.get(fixture.supportFixtureId);
      if (!support || !isValidFixtureSupport(next, fixture, support)) {
        changed = true;
        return { ...fixture, supportFixtureId: undefined };
      }
      return fixture;
    });
    next = normalized;
    if (!changed) break;
  }
  return next;
}

/**
 * 什器更新を一元化する。支持什器の移動追従と、卓上機器の自動載置・解除を同時に処理する。
 */
export function applyFixturePatch(fixtures: Fixture[], id: string, patch: Partial<Fixture>, levelId?: string): Fixture[] {
  const matchesTarget = (fixture: Fixture) => fixture.id === id && (levelId === undefined || fixture.levelId === levelId);
  const previous = fixtures.find(matchesTarget);
  if (!previous) return fixtures;
  const rigidTranslation = tryRigidFloorSupportTranslation(fixtures, previous, patch);
  if (rigidTranslation !== undefined) return rigidTranslation;
  let updated: Fixture = { ...previous, ...patch };
  if (updated.supportFixtureId) {
    const support = fixtures.find((fixture) => fixture.id === updated.supportFixtureId);
    if (!support || !isValidFixtureSupport(fixtures, updated, support)) {
      updated = { ...updated, supportFixtureId: undefined };
    }
  }
  let next = fixtures.map((fixture) => (matchesTarget(fixture) ? updated : fixture));

  const supportGeometryChanged = ['x', 'y', 'width', 'depth', 'rotation', 'levelId', 'kind', 'shapeKey', 'phase', 'placementMode', 'assetPresetId']
    .some((key) => Object.prototype.hasOwnProperty.call(patch, key));
  if (supportGeometryChanged && (isSupportFixture(previous) || isSupportFixture(updated))) {
    next = reconcileSupportedDescendants(next, previous, updated);
  }

  const explicitSupport = Object.prototype.hasOwnProperty.call(patch, 'supportFixtureId');
  const placementChanged = ['x', 'y', 'width', 'depth', 'rotation', 'levelId', 'placementMode', 'kind', 'shapeKey', 'assetPresetId']
    .some((key) => Object.prototype.hasOwnProperty.call(patch, key));
  if (isSurfacePlaceable(updated) && placementChanged && !explicitSupport) {
    const current = next.find(matchesTarget) ?? updated;
    const support = findSupportFixture(next, current);
    next = next.map((fixture) => (matchesTarget(fixture) ? { ...fixture, supportFixtureId: support?.id } : fixture));
  }

  return next;
}

export function createsSupportCycle(fixtures: Fixture[], fixtureId: string, supportId: string): boolean {
  const byId = new Map(fixtures.map((fixture) => [fixture.id, fixture]));
  const visited = new Set([fixtureId]);
  let currentId: string | undefined = supportId;
  while (currentId) {
    if (visited.has(currentId)) return true;
    visited.add(currentId);
    currentId = byId.get(currentId)?.supportFixtureId;
  }
  return false;
}

/**
 * A pure XY translation of an independent floor support is rigid: children
 * must retain relative positions and attachment IDs, not be rounded or
 * recentered. Undefined means the historical resize/rotation/placement path
 * owns this operation. A returned original array is a fail-closed rejection.
 */
function tryRigidFloorSupportTranslation(fixtures: Fixture[], root: Fixture, patch: Partial<Fixture>): Fixture[] | undefined {
  const keys = Object.keys(patch);
  if (!keys.length || keys.some(key => key !== 'x' && key !== 'y')
    || root.supportFixtureId || fixturePlacementMode(root) !== 'floor'
    || !isSupportFixture(root) || !fixtures.some(child => child.supportFixtureId === root.id)) return undefined;

  const proposedRoot = { ...root, ...patch };
  const dx = proposedRoot.x - root.x, dy = proposedRoot.y - root.y;
  const validFootprint = (fixture: Fixture) => [fixture.x, fixture.y, fixture.width, fixture.depth, fixture.rotation].every(Number.isFinite) && fixture.width > 0 && fixture.depth > 0;
  if (!validFootprint(root) || !validFootprint(proposedRoot) || ![dx, dy].every(Number.isFinite)) return fixtures;
  if (dx === 0 && dy === 0) return fixtures;
  if (root.locked) return fixtures;
  const updatedRoot = { ...root, x: dx === 0 ? root.x : proposedRoot.x, y: dy === 0 ? root.y : proposedRoot.y };

  const counts = new Map<string, number>();
  const childrenByParent = new Map<string, Fixture[]>();
  for (const fixture of fixtures) {
    counts.set(fixture.id, (counts.get(fixture.id) ?? 0) + 1);
    if (fixture.supportFixtureId) {
      const children = childrenByParent.get(fixture.supportFixtureId) ?? [];
      children.push(fixture);
      childrenByParent.set(fixture.supportFixtureId, children);
    }
  }
  if (counts.get(root.id) !== 1) return fixtures;
  const visited = new Set<string>([root.id]), queue: Fixture[] = [root];
  const links: Array<{ child: Fixture; parent: Fixture }> = [];
  for (let index = 0; index < queue.length; index++) {
    const parent = queue[index];
    for (const child of childrenByParent.get(parent.id) ?? []) {
      // No ambiguous IDs, cyclic, locked or pre-invalid attachment may be
      // silently converted into a centered/detached child.
      if (visited.has(child.id) || counts.get(child.id) !== 1 || child.locked || !validFootprint(child)
        || !isValidFixtureSupport(fixtures, child, parent)) return fixtures;
      visited.add(child.id);
      links.push({ child, parent });
      queue.push(child);
    }
  }
  const moved = new Map<Fixture, Fixture>([[root, updatedRoot]]);
  for (const { child } of links) {
    const x = dx === 0 ? child.x : child.x + dx;
    const y = dy === 0 ? child.y : child.y + dy;
    if (![x, y].every(Number.isFinite)) return fixtures;
    moved.set(child, { ...child, x, y });
  }
  const next = fixtures.map(fixture => moved.get(fixture) ?? fixture);
  for (const { child, parent } of links) {
    if (!isValidFixtureSupport(next, moved.get(child)!, moved.get(parent)!)) return fixtures;
  }
  return next;
}

function reconcileSupportedDescendants(fixtures: Fixture[], previousSupport: Fixture, updatedSupport: Fixture): Fixture[] {
  let next = fixtures;
  const queue: Array<{ previous: Fixture; updated: Fixture }> = [{ previous: previousSupport, updated: updatedSupport }];
  const visited = new Set<string>();
  while (queue.length > 0) {
    const pair = queue.shift()!;
    if (visited.has(pair.previous.id)) continue;
    visited.add(pair.previous.id);
    const children = next.filter((fixture) => fixture.supportFixtureId === pair.previous.id);
    children.forEach((child) => {
      const previousChild = child;
      let candidate = transformSupportedFixture(previousChild, pair.previous, pair.updated);
      if (!isSupportFixture(pair.updated) || !isValidFixtureSupport(next, candidate, pair.updated)) {
        const centeredPatch = placeFixtureOnSupport(previousChild, pair.updated);
        candidate = { ...previousChild, ...centeredPatch };
      }
      if (!candidate.supportFixtureId || !isValidFixtureSupport(next, candidate, pair.updated)) {
        candidate = { ...previousChild, supportFixtureId: undefined };
      }
      next = next.map((fixture) => fixture === previousChild ? candidate : fixture);
      if (isSupportFixture(previousChild) || isSupportFixture(candidate)) queue.push({ previous: previousChild, updated: candidate });
    });
  }
  return normalizeFixtureSupportGraph(next);
}

function transformSupportedFixture(child: Fixture, previousSupport: Fixture, updatedSupport: Fixture): Fixture {
  if (previousSupport.levelId !== updatedSupport.levelId) return { ...child, supportFixtureId: undefined };
  const previousCenter = { x: previousSupport.x + previousSupport.width / 2, y: previousSupport.y + previousSupport.depth / 2 };
  const updatedCenter = { x: updatedSupport.x + updatedSupport.width / 2, y: updatedSupport.y + updatedSupport.depth / 2 };
  const childCenter = { x: child.x + child.width / 2, y: child.y + child.depth / 2 };
  const scaleX = previousSupport.width > 0 ? updatedSupport.width / previousSupport.width : 1;
  const scaleY = previousSupport.depth > 0 ? updatedSupport.depth / previousSupport.depth : 1;
  const previousRadians = -previousSupport.rotation * Math.PI / 180;
  const offsetX = childCenter.x - previousCenter.x;
  const offsetY = childCenter.y - previousCenter.y;
  const localX = (offsetX * Math.cos(previousRadians) - offsetY * Math.sin(previousRadians)) * scaleX;
  const localY = (offsetX * Math.sin(previousRadians) + offsetY * Math.cos(previousRadians)) * scaleY;
  const deltaDegrees = updatedSupport.rotation - previousSupport.rotation;
  const radians = updatedSupport.rotation * Math.PI / 180;
  const rotatedX = localX * Math.cos(radians) - localY * Math.sin(radians);
  const rotatedY = localX * Math.sin(radians) + localY * Math.cos(radians);
  return {
    ...child,
    levelId: updatedSupport.levelId,
    x: round3(updatedCenter.x + rotatedX - child.width / 2),
    y: round3(updatedCenter.y + rotatedY - child.depth / 2),
    rotation: round3((child.rotation + deltaDegrees + 360) % 360),
    supportFixtureId: updatedSupport.id,
  };
}

export function detachChildren(fixtures: Fixture[], supportId: string, levelId?: string): Fixture[] {
  return fixtures.map((fixture) => (
    fixture.supportFixtureId === supportId && (levelId === undefined || fixture.levelId === levelId)
      ? { ...fixture, supportFixtureId: undefined }
      : fixture
  ));
}

function round3(value: number): number {
  return Math.round(value * 1000) / 1000;
}
