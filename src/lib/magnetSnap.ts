import type { Ceiling, Fixture, Obstacle, Opening, StoreProject, Wall, Zone } from '../types';
import { fixtureBounds, polygonBounds, projectFootprintRegions, snapValue, type Rect, zoneBounds } from './geometry';

const MIN_MAGNET_RANGE = 0.08;
const MAX_MAGNET_RANGE = 0.22;

interface ExcludedTarget {
  type: 'zone' | 'fixture' | 'obstacle';
  id: string;
  /** 対象階。旧呼出しは配列内の同一IDから解決する。 */
  levelId?: string;
}

export type SnapTargetType = 'shell' | ExcludedTarget['type'] | 'wall' | 'opening' | 'ceiling';
export type SnapAnchor = 'start' | 'center' | 'end' | 'edge';

export interface SnapGuide {
  axis: 'x' | 'y';
  /** 整列先の図面座標（m）。 */
  value: number;
  delta: number;
  sourceAnchor: SnapAnchor;
  targetAnchor: SnapAnchor;
  targetType: SnapTargetType;
  targetId?: string;
}

export interface SnapPositionResult {
  x: number;
  y: number;
  guides: SnapGuide[];
}

export interface SnapResizeResult {
  rect: Rect;
  guides: SnapGuide[];
}

export interface ArchitecturalSnapTargets {
  walls?: Wall[];
  openings?: Opening[];
  ceilings?: Ceiling[];
}

interface AxisPoint {
  value: number;
  anchor: SnapAnchor;
}

interface AxisTarget extends AxisPoint {
  type: SnapTargetType;
  id?: string;
  priority: number;
}

interface SnapMatch {
  delta: number;
  source: AxisPoint;
  target: AxisTarget;
}

export function snapFixturePosition(
  fixture: Fixture,
  x: number,
  y: number,
  project: StoreProject,
  zones: Zone[],
  fixtures: Fixture[],
  obstacles: Obstacle[],
  gridStep: number,
): { x: number; y: number } {
  const { x: snappedX, y: snappedY } = snapFixturePositionWithGuides(fixture, x, y, project, zones, fixtures, obstacles, gridStep);
  return { x: snappedX, y: snappedY };
}

export function snapFixturePositionWithGuides(
  fixture: Fixture,
  x: number,
  y: number,
  project: StoreProject,
  zones: Zone[],
  fixtures: Fixture[],
  obstacles: Obstacle[],
  gridStep: number,
  rangeOverride?: number,
  architecturalTargets?: ArchitecturalSnapTargets,
): SnapPositionResult {
  const proposed = fixtureBounds({ ...fixture, x, y });
  return snapPosition(
    proposed,
    x,
    y,
    project,
    zones,
    fixtures,
    obstacles,
    gridStep,
    { type: 'fixture', id: fixture.id, levelId: fixture.levelId },
    rangeOverride,
    architecturalTargets,
  );
}

export function snapRectPosition(
  rect: Rect,
  x: number,
  y: number,
  project: StoreProject,
  zones: Zone[],
  fixtures: Fixture[],
  obstacles: Obstacle[],
  gridStep: number,
  exclude: ExcludedTarget,
): { x: number; y: number } {
  const { x: snappedX, y: snappedY } = snapRectPositionWithGuides(rect, x, y, project, zones, fixtures, obstacles, gridStep, exclude);
  return { x: snappedX, y: snappedY };
}

export function snapRectPositionWithGuides(
  rect: Rect,
  x: number,
  y: number,
  project: StoreProject,
  zones: Zone[],
  fixtures: Fixture[],
  obstacles: Obstacle[],
  gridStep: number,
  exclude: ExcludedTarget,
  rangeOverride?: number,
  architecturalTargets?: ArchitecturalSnapTargets,
): SnapPositionResult {
  return snapPosition(
    { ...rect, x, y },
    x,
    y,
    project,
    zones,
    fixtures,
    obstacles,
    gridStep,
    withResolvedLevel(exclude, zones, fixtures, obstacles),
    rangeOverride,
    architecturalTargets,
  );
}

export function snapRectResize(
  rect: Rect,
  handle: string,
  project: StoreProject,
  zones: Zone[],
  fixtures: Fixture[],
  obstacles: Obstacle[],
  gridStep: number,
  exclude: ExcludedTarget,
  minSize: number,
): Rect {
  return snapRectResizeWithGuides(rect, handle, project, zones, fixtures, obstacles, gridStep, exclude, minSize).rect;
}

export function snapRectResizeWithGuides(
  rect: Rect,
  handle: string,
  project: StoreProject,
  zones: Zone[],
  fixtures: Fixture[],
  obstacles: Obstacle[],
  gridStep: number,
  exclude: ExcludedTarget,
  minSize: number,
  rangeOverride?: number,
  architecturalTargets?: ArchitecturalSnapTargets,
): SnapResizeResult {
  const resolvedExclude = withResolvedLevel(exclude, zones, fixtures, obstacles);
  const targets = collectTargets(project, zones, fixtures, obstacles, resolvedExclude, architecturalTargets);
  const range = magnetRange(gridStep, rangeOverride);
  let left = rect.x;
  let right = rect.x + rect.width;
  let top = rect.y;
  let bottom = rect.y + rect.depth;
  let xMatch: SnapMatch | null = null;
  let yMatch: SnapMatch | null = null;

  if (handle.includes('w')) ({ value: left, match: xMatch } = snapEdge(left, targets.x, range, gridStep));
  if (handle.includes('e')) ({ value: right, match: xMatch } = snapEdge(right, targets.x, range, gridStep));
  if (handle.includes('n')) ({ value: top, match: yMatch } = snapEdge(top, targets.y, range, gridStep));
  if (handle.includes('s')) ({ value: bottom, match: yMatch } = snapEdge(bottom, targets.y, range, gridStep));

  if (right - left < minSize) {
    if (handle.includes('w')) left = right - minSize;
    else right = left + minSize;
    xMatch = null;
  }
  if (bottom - top < minSize) {
    if (handle.includes('n')) top = bottom - minSize;
    else bottom = top + minSize;
    yMatch = null;
  }
  const guides = [xMatch ? guideFromMatch('x', xMatch) : null, yMatch ? guideFromMatch('y', yMatch) : null].filter(isSnapGuide);
  return {
    rect: { x: round3(left), y: round3(top), width: round3(right - left), depth: round3(bottom - top) },
    guides,
  };
}

function snapPosition(
  proposed: Rect,
  x: number,
  y: number,
  project: StoreProject,
  zones: Zone[],
  fixtures: Fixture[],
  obstacles: Obstacle[],
  gridStep: number,
  exclude: ExcludedTarget,
  rangeOverride?: number,
  architecturalTargets?: ArchitecturalSnapTargets,
): SnapPositionResult {
  const targets = collectTargets(project, zones, fixtures, obstacles, exclude, architecturalTargets);
  const range = magnetRange(gridStep, rangeOverride);
  const xMatch = nearestAlignment(axisPoints(proposed, 'x'), targets.x, range);
  const yMatch = nearestAlignment(axisPoints(proposed, 'y'), targets.y, range);
  return {
    x: round3(xMatch ? x + xMatch.delta : snapValue(x, gridStep)),
    y: round3(yMatch ? y + yMatch.delta : snapValue(y, gridStep)),
    guides: [xMatch ? guideFromMatch('x', xMatch) : null, yMatch ? guideFromMatch('y', yMatch) : null].filter(isSnapGuide),
  };
}

function collectTargets(
  project: StoreProject,
  zones: Zone[],
  fixtures: Fixture[],
  obstacles: Obstacle[],
  exclude?: ExcludedTarget,
  architecturalTargets?: ArchitecturalSnapTargets,
): { x: AxisTarget[]; y: AxisTarget[] } {
  const x: AxisTarget[] = [];
  const y: AxisTarget[] = [];
  const activeLevelId = exclude?.levelId;
  projectFootprintRegions(project, activeLevelId).forEach((region) => {
    [region.outer, ...region.holes].forEach((ring) => addShellRingTargets(ring, x, y));
  });

  zones
    .filter((item) => !activeLevelId || item.levelId === activeLevelId)
    .filter((item) => exclude?.type !== 'zone' || item.id !== exclude.id)
    .forEach((item) => addRectTargets(zoneBounds(item), 'zone', item.id, x, y));
  fixtures
    .filter((item) => !activeLevelId || item.levelId === activeLevelId)
    .filter((item) => exclude?.type !== 'fixture' || item.id !== exclude.id)
    .forEach((item) => addRectTargets(fixtureBounds(item), 'fixture', item.id, x, y));
  obstacles
    .filter((item) => !activeLevelId || item.levelId === activeLevelId)
    .filter((item) => exclude?.type !== 'obstacle' || item.id !== exclude.id)
    .forEach((item) => addRectTargets(item, 'obstacle', item.id, x, y));
  architecturalTargets?.walls?.filter((wall) => !activeLevelId || wall.levelId === activeLevelId).forEach((wall) => {
    addPointTarget(wall.start.x, wall.start.y, 'wall', wall.id, 'edge', x, y);
    addPointTarget(wall.end.x, wall.end.y, 'wall', wall.id, 'edge', x, y);
    addPointTarget((wall.start.x + wall.end.x) / 2, (wall.start.y + wall.end.y) / 2, 'wall', wall.id, 'center', x, y);
  });
  const wallsById = new Map(
    architecturalTargets?.walls
      ?.filter((wall) => !activeLevelId || wall.levelId === activeLevelId)
      .map((wall) => [wall.id, wall]) ?? [],
  );
  architecturalTargets?.openings?.forEach((opening) => {
    const wall = wallsById.get(opening.hostWallId);
    if (!wall) return;
    const length = Math.hypot(wall.end.x - wall.start.x, wall.end.y - wall.start.y);
    if (length <= 1e-9) return;
    const ux = (wall.end.x - wall.start.x) / length;
    const uy = (wall.end.y - wall.start.y) / length;
    const cx = wall.start.x + ux * opening.offset;
    const cy = wall.start.y + uy * opening.offset;
    addPointTarget(cx, cy, 'opening', opening.id, 'center', x, y);
    addPointTarget(cx - ux * opening.width / 2, cy - uy * opening.width / 2, 'opening', opening.id, 'edge', x, y);
    addPointTarget(cx + ux * opening.width / 2, cy + uy * opening.width / 2, 'opening', opening.id, 'edge', x, y);
  });
  architecturalTargets?.ceilings?.filter((ceiling) => !activeLevelId || ceiling.levelId === activeLevelId).forEach((ceiling) => {
    const local = ceiling.polygon && ceiling.polygon.length >= 3
      ? ceiling.polygon
      : [{ x: 0, y: 0 }, { x: ceiling.width, y: 0 }, { x: ceiling.width, y: ceiling.depth }, { x: 0, y: ceiling.depth }];
    addRectTargets(polygonBounds(local.map((point) => ({ x: ceiling.x + point.x, y: ceiling.y + point.y }))), 'ceiling', ceiling.id, x, y);
  });
  return { x: deduplicateTargets(x), y: deduplicateTargets(y) };
}

function addShellRingTargets(ring: readonly { x: number; y: number }[], x: AxisTarget[], y: AxisTarget[]): void {
  if (ring.length === 0) return;
  ring.forEach((point) => {
    x.push({ value: point.x, anchor: 'edge', type: 'shell', priority: 0 });
    y.push({ value: point.y, anchor: 'edge', type: 'shell', priority: 0 });
  });
  const bounds = polygonBounds([...ring]);
  x.push({ value: bounds.x + bounds.width / 2, anchor: 'center', type: 'shell', priority: 0 });
  y.push({ value: bounds.y + bounds.depth / 2, anchor: 'center', type: 'shell', priority: 0 });
}

function withResolvedLevel(
  exclude: ExcludedTarget,
  zones: readonly Zone[],
  fixtures: readonly Fixture[],
  obstacles: readonly Obstacle[],
): ExcludedTarget {
  if (exclude.levelId) return exclude;
  const levelId = exclude.type === 'zone'
    ? zones.find((item) => item.id === exclude.id)?.levelId
    : exclude.type === 'fixture'
      ? fixtures.find((item) => item.id === exclude.id)?.levelId
      : obstacles.find((item) => item.id === exclude.id)?.levelId;
  return levelId ? { ...exclude, levelId } : exclude;
}

function addRectTargets(rect: Rect, type: SnapTargetType, id: string, x: AxisTarget[], y: AxisTarget[]): void {
  axisPoints(rect, 'x').forEach((point) => x.push({ ...point, type, id, priority: 1 }));
  axisPoints(rect, 'y').forEach((point) => y.push({ ...point, type, id, priority: 1 }));
}

function addPointTarget(px: number, py: number, type: SnapTargetType, id: string, anchor: SnapAnchor, x: AxisTarget[], y: AxisTarget[]): void {
  x.push({ value: px, anchor, type, id, priority: 1 });
  y.push({ value: py, anchor, type, id, priority: 1 });
}

function deduplicateTargets(targets: AxisTarget[]): AxisTarget[] {
  const seen = new Set<string>();
  return targets.filter((target) => {
    const key = `${round3(target.value)}:${target.type}:${target.id ?? ''}:${target.anchor}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function snapEdge(value: number, targets: AxisTarget[], range: number, gridStep: number): { value: number; match: SnapMatch | null } {
  const match = nearestAlignment([{ value, anchor: 'edge' }], targets, range);
  return { value: match ? value + match.delta : snapValue(value, gridStep), match };
}

function magnetRange(gridStep: number, rangeOverride?: number): number {
  if (Number.isFinite(rangeOverride) && (rangeOverride ?? 0) > 0) return Math.max(0.015, Math.min(5, rangeOverride as number));
  const safeStep = Number.isFinite(gridStep) ? gridStep : MIN_MAGNET_RANGE;
  return Math.max(MIN_MAGNET_RANGE, Math.min(MAX_MAGNET_RANGE, safeStep * 0.8));
}

/** ポインター磁着半径を画面ピクセルから図面メートルへ変換する。 */
export function magnetRangeForScale(scale: number, pixelRange = 9): number {
  const safeScale = Math.max(2, Number.isFinite(scale) ? scale : 2);
  const safePixels = Math.max(2, Number.isFinite(pixelRange) ? pixelRange : 9);
  return Math.max(0.015, Math.min(5, safePixels / safeScale));
}

function axisPoints(rect: Rect, axis: 'x' | 'y'): AxisPoint[] {
  const start = rect[axis];
  const size = axis === 'x' ? rect.width : rect.depth;
  return [
    { value: start, anchor: 'start' },
    { value: start + size / 2, anchor: 'center' },
    { value: start + size, anchor: 'end' },
  ];
}

function nearestAlignment(points: AxisPoint[], targets: AxisTarget[], range: number): SnapMatch | null {
  let best: SnapMatch | null = null;
  points.forEach((source) => {
    targets.forEach((target) => {
      const delta = target.value - source.value;
      if (Math.abs(delta) > range) return;
      const candidate = { delta, source, target };
      if (!best || compareSnapMatches(candidate, best) < 0) best = candidate;
    });
  });
  return best;
}

/** Candidate ordering is independent of source array order, preserving deterministic edits/imports. */
function compareSnapMatches(first: SnapMatch, second: SnapMatch): number {
  const distanceDifference = Math.abs(first.delta) - Math.abs(second.delta);
  if (Math.abs(distanceDifference) > 1e-9) return distanceDifference;
  return first.target.priority - second.target.priority
    || Number(first.source.anchor !== first.target.anchor) - Number(second.source.anchor !== second.target.anchor)
    || first.target.value - second.target.value
    || compareText(first.target.type, second.target.type)
    || compareText(first.target.id ?? '', second.target.id ?? '')
    || compareText(first.target.anchor, second.target.anchor)
    || compareText(first.source.anchor, second.source.anchor)
    || first.delta - second.delta;
}

function compareText(first: string, second: string): number {
  return first < second ? -1 : first > second ? 1 : 0;
}

function guideFromMatch(axis: 'x' | 'y', match: SnapMatch): SnapGuide {
  return {
    axis,
    value: round3(match.target.value),
    delta: round3(match.delta),
    sourceAnchor: match.source.anchor,
    targetAnchor: match.target.anchor,
    targetType: match.target.type,
    targetId: match.target.id,
  };
}

function isSnapGuide(guide: SnapGuide | null): guide is SnapGuide {
  return guide !== null;
}

function round3(value: number): number {
  return Math.round(value * 1000) / 1000;
}
