import type { Point, StoreProject, Zone } from '../types';
import { clamp, polygonArea, polygonInsidePolygon, snapValue, zonePolygon } from './geometry';
import { buildPlanTopology2D } from './planTopology2D';

const MM_PRECISION = 1_000;
const MIN_EDGE_LENGTH_M = 0.01;
const MIN_AREA_M2 = 0.01;
const ANGLE_INCREMENT_RAD = Math.PI / 12;

export type ShellVertexConstraint2D = 'free' | 'orthogonal' | 'parallel' | 'angle-15';

export interface ShellVertexMoveOptions2D {
  frontage: number;
  depth: number;
  gridStep?: number;
  alignmentTolerance?: number;
  constraint?: ShellVertexConstraint2D;
}

export type ShellPolygonInvalidReason2D =
  | 'too-few-vertices'
  | 'non-finite-coordinate'
  | 'outside-project-bounds'
  | 'edge-too-short'
  | 'degenerate-ring'
  | 'self-intersection'
  | 'winding-flip';

export type ShellPolygonValidation2D =
  | { valid: true }
  | { valid: false; reason: ShellPolygonInvalidReason2D };

function roundMillimetres(value: number): number {
  return Math.round(value * MM_PRECISION) / MM_PRECISION;
}

function clonePoints(points: readonly Point[]): Point[] {
  return points.map((point) => ({ x: point.x, y: point.y }));
}

function withinBounds(point: Point, frontage: number, depth: number): boolean {
  return point.x >= 0 && point.x <= frontage && point.y >= 0 && point.y <= depth;
}

function clampToBounds(point: Point, frontage: number, depth: number): Point {
  return {
    x: clamp(point.x, 0, frontage),
    y: clamp(point.y, 0, depth),
  };
}

function distanceSquared(first: Point, second: Point): number {
  const dx = first.x - second.x;
  const dy = first.y - second.y;
  return dx * dx + dy * dy;
}

function closestPoint(candidates: readonly Point[], target: Point, fallback: Point): Point {
  if (candidates.length === 0) return fallback;
  return candidates.slice(1).reduce((best, candidate) => (
    distanceSquared(candidate, target) < distanceSquared(best, target) ? candidate : best
  ), candidates[0]);
}

function projectToLine(target: Point, anchor: Point, direction: Point): Point | null {
  const lengthSquared = direction.x * direction.x + direction.y * direction.y;
  if (lengthSquared < 1e-12) return null;
  const station = ((target.x - anchor.x) * direction.x + (target.y - anchor.y) * direction.y) / lengthSquared;
  return {
    x: anchor.x + direction.x * station,
    y: anchor.y + direction.y * station,
  };
}

function constrainOrthogonal(points: readonly Point[], vertexIndex: number, target: Point): Point {
  const previous = points[(vertexIndex - 1 + points.length) % points.length];
  const next = points[(vertexIndex + 1) % points.length];
  return closestPoint([
    { x: previous.x, y: target.y },
    { x: target.x, y: previous.y },
    { x: next.x, y: target.y },
    { x: target.x, y: next.y },
  ], target, target);
}

function constrainParallel(
  points: readonly Point[],
  vertexIndex: number,
  target: Point,
  frontage: number,
  depth: number,
): Point {
  const previousIndex = (vertexIndex - 1 + points.length) % points.length;
  const nextIndex = (vertexIndex + 1) % points.length;
  const anchors = [points[previousIndex], points[nextIndex]];
  const candidates: Point[] = [];
  points.forEach((start, edgeIndex) => {
    const endIndex = (edgeIndex + 1) % points.length;
    if (edgeIndex === previousIndex || edgeIndex === vertexIndex || endIndex === vertexIndex) return;
    const end = points[endIndex];
    const direction = { x: end.x - start.x, y: end.y - start.y };
    anchors.forEach((anchor) => {
      const projected = projectToLine(target, anchor, direction);
      if (projected && withinBounds(projected, frontage, depth)) candidates.push(projected);
    });
  });
  return candidates.length > 0 ? closestPoint(candidates, target, target) : target;
}

function constrainAngle15(
  points: readonly Point[],
  vertexIndex: number,
  target: Point,
  frontage: number,
  depth: number,
): Point {
  const anchors = [
    points[(vertexIndex - 1 + points.length) % points.length],
    points[(vertexIndex + 1) % points.length],
  ];
  const candidates = anchors.flatMap((anchor) => {
    const dx = target.x - anchor.x;
    const dy = target.y - anchor.y;
    const length = Math.hypot(dx, dy);
    if (length < MIN_EDGE_LENGTH_M) return [];
    const angle = Math.round(Math.atan2(dy, dx) / ANGLE_INCREMENT_RAD) * ANGLE_INCREMENT_RAD;
    const candidate = {
      x: anchor.x + Math.cos(angle) * length,
      y: anchor.y + Math.sin(angle) * length,
    };
    return withinBounds(candidate, frontage, depth) ? [candidate] : [];
  });
  return candidates.length > 0 ? closestPoint(candidates, target, target) : target;
}

function alignToExistingVertices(
  points: readonly Point[],
  vertexIndex: number,
  target: Point,
  tolerance: number,
): Point {
  let x = target.x;
  let y = target.y;
  let bestDx = tolerance + Number.EPSILON;
  let bestDy = tolerance + Number.EPSILON;
  points.forEach((point, index) => {
    if (index === vertexIndex) return;
    const dx = Math.abs(point.x - target.x);
    const dy = Math.abs(point.y - target.y);
    if (dx < bestDx) {
      x = point.x;
      bestDx = dx;
    }
    if (dy < bestDy) {
      y = point.y;
      bestDy = dy;
    }
  });
  return { x, y };
}

/**
 * Moves a shell vertex without mutating the source ring. Constraint modifiers
 * operate after grid snapping so their architectural relation remains exact.
 */
export function moveShellPolygonVertex2D(
  points: readonly Point[],
  vertexIndex: number,
  rawTarget: Point,
  options: ShellVertexMoveOptions2D,
): Point[] {
  if (points.length < 3 || vertexIndex < 0 || vertexIndex >= points.length) return clonePoints(points);
  const frontage = Math.max(0, Number.isFinite(options.frontage) ? options.frontage : 0);
  const depth = Math.max(0, Number.isFinite(options.depth) ? options.depth : 0);
  const gridStep = Number.isFinite(options.gridStep) && (options.gridStep ?? 0) > 0 ? options.gridStep! : undefined;
  const tolerance = Math.max(0, Number.isFinite(options.alignmentTolerance) ? options.alignmentTolerance! : 0);
  const snappedTarget = clampToBounds({
    x: gridStep ? snapValue(rawTarget.x, gridStep) : rawTarget.x,
    y: gridStep ? snapValue(rawTarget.y, gridStep) : rawTarget.y,
  }, frontage, depth);
  const constraint = options.constraint ?? 'free';
  let target = snappedTarget;
  if (constraint === 'orthogonal') {
    target = constrainOrthogonal(points, vertexIndex, snappedTarget);
  } else if (constraint === 'parallel') {
    target = constrainParallel(points, vertexIndex, snappedTarget, frontage, depth);
  } else if (constraint === 'angle-15') {
    target = constrainAngle15(points, vertexIndex, snappedTarget, frontage, depth);
  } else if (tolerance > 0) {
    target = alignToExistingVertices(points, vertexIndex, snappedTarget, tolerance);
  }
  target = clampToBounds(target, frontage, depth);
  return points.map((point, index) => index === vertexIndex ? {
    x: roundMillimetres(target.x),
    y: roundMillimetres(target.y),
  } : { x: point.x, y: point.y });
}

/** Inserts a new shell vertex at an authored edge midpoint. */
export function insertShellPolygonVertex2D(
  points: readonly Point[],
  edgeIndex: number,
): { points: Point[]; vertexIndex: number } | null {
  if (points.length < 3 || edgeIndex < 0 || edgeIndex >= points.length) return null;
  const nextIndex = (edgeIndex + 1) % points.length;
  const start = points[edgeIndex];
  const end = points[nextIndex];
  const midpoint = {
    x: roundMillimetres((start.x + end.x) / 2),
    y: roundMillimetres((start.y + end.y) / 2),
  };
  const inserted = clonePoints(points);
  const vertexIndex = nextIndex === 0 ? inserted.length : nextIndex;
  inserted.splice(vertexIndex, 0, midpoint);
  return { points: inserted, vertexIndex };
}

/** Removes one vertex while retaining a three-vertex minimum. */
export function removeShellPolygonVertex2D(points: readonly Point[], vertexIndex: number): Point[] | null {
  if (points.length <= 3 || vertexIndex < 0 || vertexIndex >= points.length) return null;
  return points.filter((_, index) => index !== vertexIndex).map((point) => ({ ...point }));
}

function signedDoubleArea(points: readonly Point[]): number {
  return points.reduce((sum, point, index) => {
    const next = points[(index + 1) % points.length];
    return sum + point.x * next.y - next.x * point.y;
  }, 0);
}

/**
 * Validates the direct-edit candidate before it reaches project state. The
 * topology kernel is shared with wall generation, so canvas and generation
 * cannot disagree about self intersections.
 */
export function validateShellPolygonEdit2D(
  points: readonly Point[],
  project: Pick<StoreProject, 'frontage' | 'depth'>,
  baseline?: readonly Point[],
): ShellPolygonValidation2D {
  if (points.length < 3) return { valid: false, reason: 'too-few-vertices' };
  if (points.some((point) => !Number.isFinite(point.x) || !Number.isFinite(point.y))) {
    return { valid: false, reason: 'non-finite-coordinate' };
  }
  if (points.some((point) => !withinBounds(point, project.frontage, project.depth))) {
    return { valid: false, reason: 'outside-project-bounds' };
  }
  if (points.some((point, index) => {
    const next = points[(index + 1) % points.length];
    return Math.hypot(next.x - point.x, next.y - point.y) < MIN_EDGE_LENGTH_M;
  })) return { valid: false, reason: 'edge-too-short' };
  const topologyZone: Zone = {
    id: '__shell-edit__', name: 'Shell edit candidate', kind: 'custom', levelId: '__building__',
    x: 0, y: 0, width: project.frontage, depth: project.depth,
    polygon: clonePoints(points), color: '#000000', locked: false, required: false, notes: '',
  };
  const issue = buildPlanTopology2D([topologyZone]).issues[0];
  if (issue?.code === 'self-intersection') return { valid: false, reason: 'self-intersection' };
  if (issue) return { valid: false, reason: 'degenerate-ring' };
  if (polygonArea([...points]) < MIN_AREA_M2) return { valid: false, reason: 'degenerate-ring' };
  if (baseline && baseline.length >= 3) {
    const originalArea = signedDoubleArea(baseline);
    const nextArea = signedDoubleArea(points);
    if (Math.abs(originalArea) > 1e-9 && Math.sign(originalArea) !== Math.sign(nextArea)) {
      return { valid: false, reason: 'winding-flip' };
    }
  }
  return { valid: true };
}

/** Returns zones whose complete polygon is no longer contained by the edited shell. */
export function findZonesOutsideShell2D(shell: readonly Point[], zones: readonly Zone[]): string[] {
  if (shell.length < 3) return zones.map((zone) => zone.id).sort();
  return zones
    .filter((zone) => !polygonInsidePolygon(zonePolygon(zone), [...shell], 0.001))
    .map((zone) => zone.id)
    .sort();
}
