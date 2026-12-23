import type { Point, Zone, ZoneKind } from '../types';
import { buildSegmentSpatialIndex2D } from './segmentSpatialIndex2D';

const MILLIMETERS_PER_METER = 1_000;
const GEOMETRY_EPSILON = 1e-9;
const MAX_ABSOLUTE_COORDINATE_MM = 10_000 * MILLIMETERS_PER_METER;
const MAX_POINTS_PER_ZONE_RING = 10_000;
const DIRECT_SELF_INTERSECTION_EDGE_LIMIT = 128;

export interface QuantizedPlanPoint2D {
  xMm: number;
  yMm: number;
}

export type PlanBoundaryInteriorSide2D = 'positive-normal' | 'negative-normal';

export interface PlanTopologySpace2D {
  /** Geometry-derived identity. It is independent of Zone.id, ring start, and winding. */
  key: string;
  levelId: string;
  zoneKind: ZoneKind;
  polygonMm: QuantizedPlanPoint2D[];
}

export interface PlanTopologyBoundaryOwner2D {
  spaceKey: string;
  /** Interior side when the boundary is read from start to end. */
  interiorSide: PlanBoundaryInteriorSide2D;
}

export interface PlanTopologyBoundary2D {
  /** Canonical, undirected, geometry-derived identity. */
  key: string;
  levelId: string;
  start: QuantizedPlanPoint2D;
  end: QuantizedPlanPoint2D;
  lengthMm: number;
  owners: PlanTopologyBoundaryOwner2D[];
  negativeSpaceKeys: string[];
  positiveSpaceKeys: string[];
}

export interface PlanTopology2D {
  spaces: PlanTopologySpace2D[];
  boundaries: PlanTopologyBoundary2D[];
  issues: PlanTopologyIssue2D[];
}

export type PlanTopologyIssueCode2D =
  | 'invalid-coordinate'
  | 'self-intersection'
  | 'degenerate-ring'
  | 'complexity-limit';

export interface PlanTopologyIssue2D {
  zoneId: string;
  levelId: string;
  code: PlanTopologyIssueCode2D;
}

/** Ownerless segment used only to atomize zone edges, for example an implicit shell edge. */
export interface PlanTopologyCutter2D {
  levelId: string;
  start: Point;
  end: Point;
}

export interface BuildPlanTopologyOptions2D {
  cutters?: readonly PlanTopologyCutter2D[];
  /** Overrides the fail-closed broadphase budget. Primarily useful for deterministic QA. */
  maxCandidatePairs?: number;
}

/** Geometry-only input accepted by both the synchronous kernel and its Worker transport. */
export type PlanTopologyZoneInput2D = Pick<
  Zone,
  'id' | 'kind' | 'levelId' | 'x' | 'y' | 'width' | 'depth' | 'polygon'
>;

interface DirectedSourceBoundary {
  levelId: string;
  start: QuantizedPlanPoint2D;
  end: QuantizedPlanPoint2D;
  owner?: PlanTopologyBoundaryOwner2D;
  cuts: Map<string, QuantizedPlanPoint2D>;
}

/**
 * Creates a deterministic space-boundary topology from local Zone polygons.
 *
 * The topology kernel deliberately works in integer millimetres. Every boundary is split at
 * collinear overlap endpoints and line intersections before coincident directed claims are
 * folded into one undirected atomic edge. This makes partial shared edges and T-junctions
 * explicit without storing duplicate physical walls.
 */
export function buildPlanTopology2D(
  zones: readonly PlanTopologyZoneInput2D[],
  options: BuildPlanTopologyOptions2D = {},
): PlanTopology2D {
  const spacesByKey = new Map<string, PlanTopologySpace2D>();
  const issues: PlanTopologyIssue2D[] = [];
  zones.forEach((zone) => {
    const pointCount = zone.polygon && zone.polygon.length >= 3 ? zone.polygon.length : 4;
    if (pointCount > MAX_POINTS_PER_ZONE_RING) {
      issues.push({ zoneId: zone.id, levelId: zone.levelId, code: 'complexity-limit' });
      return;
    }
    if (!zoneCoordinatesAreQuantizable(zone)) {
      issues.push({ zoneId: zone.id, levelId: zone.levelId, code: 'invalid-coordinate' });
      return;
    }
    const rawPolygonMm = removeClosingDuplicate(quantizeZonePolygonRaw2D(zone));
    if (rawPolygonMm.length < 3 || hasConsecutiveDuplicate(rawPolygonMm)) {
      issues.push({ zoneId: zone.id, levelId: zone.levelId, code: 'degenerate-ring' });
      return;
    }
    const selfIntersection = ringSelfIntersectionResult(rawPolygonMm);
    if (selfIntersection !== 'none') {
      issues.push({ zoneId: zone.id, levelId: zone.levelId, code: selfIntersection });
      return;
    }
    const polygonMm = canonicalRing(removeCollinearVertices(rawPolygonMm));
    if (polygonMm.length < 3 || Math.abs(signedDoubleArea(polygonMm)) < 1) {
      issues.push({ zoneId: zone.id, levelId: zone.levelId, code: 'degenerate-ring' });
      return;
    }
    const key = planTopologySpaceKey(zone, polygonMm);
    if (spacesByKey.has(key)) return;
    spacesByKey.set(key, { key, levelId: zone.levelId, zoneKind: zone.kind, polygonMm });
  });
  const spaces = [...spacesByKey.values()].sort((a, b) => a.key.localeCompare(b.key));
  if (issues.some((issue) => issue.code === 'complexity-limit')) {
    return { spaces, boundaries: [], issues: sortTopologyIssues(issues) };
  }
  const sources = [
    ...spaces.flatMap(sourceBoundariesForSpace),
    ...(options.cutters ?? []).flatMap(sourceBoundaryForCutter),
  ];

  const sourceIndexesByLevel = new Map<string, number[]>();
  sources.forEach((source, index) => {
    const indexes = sourceIndexesByLevel.get(source.levelId) ?? [];
    indexes.push(index);
    sourceIndexesByLevel.set(source.levelId, indexes);
  });
  const candidatePairs: Array<{ firstIndex: number; secondIndex: number }> = [];
  [...sourceIndexesByLevel.entries()]
    .sort(([first], [second]) => first.localeCompare(second))
    .forEach(([levelId, sourceIndexes]) => {
      const defaultCandidateLimit = Math.max(100_000, sourceIndexes.length * 32);
      const candidatePairLimit = typeof options.maxCandidatePairs === 'number'
        && Number.isFinite(options.maxCandidatePairs) && options.maxCandidatePairs >= 0
        ? Math.floor(options.maxCandidatePairs)
        : defaultCandidateLimit;
      const broadphase = buildSegmentSpatialIndex2D(
        sourceIndexes.map((sourceIndex) => {
          const source = sources[sourceIndex];
          return { levelId: source.levelId, start: source.start, end: source.end };
        }),
        { candidatePairLimit },
      );
      if (broadphase.issue) {
        issues.push({ zoneId: '__plan-topology__', levelId, code: 'complexity-limit' });
        return;
      }
      broadphase.pairs.forEach((pair) => candidatePairs.push({
        firstIndex: sourceIndexes[pair.firstIndex],
        secondIndex: sourceIndexes[pair.secondIndex],
      }));
    });
  if (issues.some((issue) => issue.code === 'complexity-limit')) {
    return { spaces, boundaries: [], issues: sortTopologyIssues(issues) };
  }
  candidatePairs.forEach(({ firstIndex, secondIndex }) => {
    const first = sources[firstIndex];
    const second = sources[secondIndex];
    segmentCutPoints(first, second).forEach((point) => {
      registerCut(first, point);
      registerCut(second, point);
    });
  });

  const boundaryClaims = new Map<string, {
    levelId: string;
    start: QuantizedPlanPoint2D;
    end: QuantizedPlanPoint2D;
    owners: PlanTopologyBoundaryOwner2D[];
  }>();
  sources.forEach((source) => {
    if (!source.owner) return;
    const cuts = [...source.cuts.values()]
      .sort((a, b) => parameterAlong(source, a) - parameterAlong(source, b) || comparePoints(a, b));
    for (let index = 0; index < cuts.length - 1; index += 1) {
      const sourceStart = cuts[index];
      const sourceEnd = cuts[index + 1];
      if (samePoint(sourceStart, sourceEnd)) continue;
      const [start, end, reversed] = canonicalEndpoints(sourceStart, sourceEnd);
      const key = boundaryKey(source.levelId, start, end);
      const claim = boundaryClaims.get(key) ?? { levelId: source.levelId, start, end, owners: [] };
      claim.owners.push({
        spaceKey: source.owner.spaceKey,
        interiorSide: reversed ? oppositeSide(source.owner.interiorSide) : source.owner.interiorSide,
      });
      boundaryClaims.set(key, claim);
    }
  });

  const boundaries = [...boundaryClaims.entries()]
    .map(([key, boundary]): PlanTopologyBoundary2D => {
      const owners = dedupeOwners(boundary.owners);
      return {
        key,
        levelId: boundary.levelId,
        start: boundary.start,
        end: boundary.end,
        lengthMm: Math.hypot(boundary.end.xMm - boundary.start.xMm, boundary.end.yMm - boundary.start.yMm),
        owners,
        negativeSpaceKeys: owners.filter((owner) => owner.interiorSide === 'negative-normal').map((owner) => owner.spaceKey),
        positiveSpaceKeys: owners.filter((owner) => owner.interiorSide === 'positive-normal').map((owner) => owner.spaceKey),
      };
    })
    .sort(compareBoundaries);
  return { spaces, boundaries, issues: sortTopologyIssues(issues) };
}

/** Quantizes a local zone polygon into a canonical global millimetre ring. */
export function quantizeZonePolygon2D(zone: Pick<Zone, 'x' | 'y' | 'width' | 'depth' | 'polygon'>): QuantizedPlanPoint2D[] {
  if (!zoneCoordinatesAreQuantizable(zone)) return [];
  return canonicalRing(removeCollinearVertices(removeConsecutiveDuplicates(quantizeZonePolygonRaw2D(zone))));
}

function quantizeZonePolygonRaw2D(zone: Pick<Zone, 'x' | 'y' | 'width' | 'depth' | 'polygon'>): QuantizedPlanPoint2D[] {
  const localPoints = zone.polygon && zone.polygon.length >= 3
    ? zone.polygon
    : [
      { x: 0, y: 0 },
      { x: zone.width, y: 0 },
      { x: zone.width, y: zone.depth },
      { x: 0, y: zone.depth },
    ];
  return localPoints.map((point) => ({
    xMm: toMillimeters(zone.x + point.x),
    yMm: toMillimeters(zone.y + point.y),
  }));
}

function zoneCoordinatesAreQuantizable(
  zone: Pick<Zone, 'x' | 'y' | 'width' | 'depth' | 'polygon'>,
): boolean {
  const localPoints = zone.polygon && zone.polygon.length >= 3
    ? zone.polygon
    : [
      { x: 0, y: 0 },
      { x: zone.width, y: 0 },
      { x: zone.width, y: zone.depth },
      { x: 0, y: zone.depth },
    ];
  if (!Number.isFinite(zone.x) || !Number.isFinite(zone.y)) return false;
  return localPoints.every((point) => {
    if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) return false;
    const xMm = toMillimeters(zone.x + point.x);
    const yMm = toMillimeters(zone.y + point.y);
    return Number.isSafeInteger(xMm) && Number.isSafeInteger(yMm)
      && Math.abs(xMm) <= MAX_ABSOLUTE_COORDINATE_MM
      && Math.abs(yMm) <= MAX_ABSOLUTE_COORDINATE_MM;
  });
}

/** Stable key used by the architecture adapter and tests. */
export function planTopologySpaceKey(
  zone: Pick<Zone, 'levelId' | 'kind' | 'x' | 'y' | 'width' | 'depth' | 'polygon'>,
  quantizedPolygon = quantizeZonePolygon2D(zone),
): string {
  const levelToken = stableLevelToken(zone.levelId);
  if (!zone.polygon || zone.polygon.length < 3) {
    const x1 = toMillimeters(zone.x);
    const y1 = toMillimeters(zone.y);
    const x2 = toMillimeters(zone.x + zone.width);
    const y2 = toMillimeters(zone.y + zone.depth);
    return `${levelToken}:${zone.kind}:${x1},${y1},${x2},${y2}`;
  }
  return `${levelToken}:${zone.kind}:poly:${quantizedPolygon.map(pointToken).join('|')}`;
}

export function planPointFromMillimeters(point: QuantizedPlanPoint2D): Point {
  return { x: point.xMm / MILLIMETERS_PER_METER, y: point.yMm / MILLIMETERS_PER_METER };
}

function sourceBoundariesForSpace(space: PlanTopologySpace2D): DirectedSourceBoundary[] {
  const area = signedDoubleArea(space.polygonMm);
  const interiorSide: PlanBoundaryInteriorSide2D = area > 0 ? 'positive-normal' : 'negative-normal';
  return space.polygonMm.map((start, index) => {
    const end = space.polygonMm[(index + 1) % space.polygonMm.length];
    const source: DirectedSourceBoundary = {
      levelId: space.levelId,
      start,
      end,
      owner: { spaceKey: space.key, interiorSide },
      cuts: new Map(),
    };
    registerCut(source, start);
    registerCut(source, end);
    return source;
  }).filter((source) => !samePoint(source.start, source.end));
}

function sourceBoundaryForCutter(cutter: PlanTopologyCutter2D): DirectedSourceBoundary[] {
  if (![cutter.start.x, cutter.start.y, cutter.end.x, cutter.end.y].every(Number.isFinite)) return [];
  const source: DirectedSourceBoundary = {
    levelId: cutter.levelId,
    start: { xMm: toMillimeters(cutter.start.x), yMm: toMillimeters(cutter.start.y) },
    end: { xMm: toMillimeters(cutter.end.x), yMm: toMillimeters(cutter.end.y) },
    cuts: new Map(),
  };
  if (samePoint(source.start, source.end)) return [];
  registerCut(source, source.start);
  registerCut(source, source.end);
  return [source];
}

function ringSelfIntersectionResult(
  points: readonly QuantizedPlanPoint2D[],
): 'none' | 'self-intersection' | 'complexity-limit' {
  if (points.length < 3) return 'none';
  if (points.length > DIRECT_SELF_INTERSECTION_EDGE_LIMIT) {
    const broadphase = buildSegmentSpatialIndex2D(points.map((start, index) => ({
      levelId: '__ring__',
      start,
      end: points[(index + 1) % points.length],
    })), {
      minCellSizeMm: 1,
      candidatePairLimit: Math.max(100_000, points.length * 32),
    });
    if (broadphase.issue) return 'complexity-limit';
    const intersects = broadphase.pairs.some(({ firstIndex, secondIndex }) => {
      const adjacent = secondIndex === firstIndex + 1
        || (firstIndex === 0 && secondIndex === points.length - 1);
      return !adjacent && segmentsTouchOrOverlap(
        points[firstIndex],
        points[(firstIndex + 1) % points.length],
        points[secondIndex],
        points[(secondIndex + 1) % points.length],
      );
    });
    return intersects ? 'self-intersection' : 'none';
  }
  for (let firstIndex = 0; firstIndex < points.length; firstIndex += 1) {
    const firstStart = points[firstIndex];
    const firstEnd = points[(firstIndex + 1) % points.length];
    if (samePoint(firstStart, firstEnd)) return 'self-intersection';
    for (let secondIndex = firstIndex + 1; secondIndex < points.length; secondIndex += 1) {
      const adjacent = secondIndex === firstIndex + 1
        || (firstIndex === 0 && secondIndex === points.length - 1);
      if (adjacent) continue;
      const secondStart = points[secondIndex];
      const secondEnd = points[(secondIndex + 1) % points.length];
      if (segmentsTouchOrOverlap(firstStart, firstEnd, secondStart, secondEnd)) return 'self-intersection';
    }
  }
  return 'none';
}

function segmentsTouchOrOverlap(
  firstStart: QuantizedPlanPoint2D,
  firstEnd: QuantizedPlanPoint2D,
  secondStart: QuantizedPlanPoint2D,
  secondEnd: QuantizedPlanPoint2D,
): boolean {
  const firstDirection = subtract(firstEnd, firstStart);
  const secondDirection = subtract(secondEnd, secondStart);
  const firstToSecondStart = subtract(secondStart, firstStart);
  const firstToSecondEnd = subtract(secondEnd, firstStart);
  const secondToFirstStart = subtract(firstStart, secondStart);
  const secondToFirstEnd = subtract(firstEnd, secondStart);
  const firstSideStart = cross(firstDirection, firstToSecondStart);
  const firstSideEnd = cross(firstDirection, firstToSecondEnd);
  const secondSideStart = cross(secondDirection, secondToFirstStart);
  const secondSideEnd = cross(secondDirection, secondToFirstEnd);
  if (firstSideStart === 0 && pointOnSegment(secondStart, firstStart, firstEnd)) return true;
  if (firstSideEnd === 0 && pointOnSegment(secondEnd, firstStart, firstEnd)) return true;
  if (secondSideStart === 0 && pointOnSegment(firstStart, secondStart, secondEnd)) return true;
  if (secondSideEnd === 0 && pointOnSegment(firstEnd, secondStart, secondEnd)) return true;
  return (firstSideStart < 0) !== (firstSideEnd < 0) && (secondSideStart < 0) !== (secondSideEnd < 0);
}

function segmentCutPoints(first: DirectedSourceBoundary, second: DirectedSourceBoundary): QuantizedPlanPoint2D[] {
  const p = first.start;
  const q = second.start;
  const r = subtract(first.end, first.start);
  const s = subtract(second.end, second.start);
  const crossRS = cross(r, s);
  const qMinusP = subtract(q, p);
  if (Math.abs(crossRS) <= GEOMETRY_EPSILON) {
    if (Math.abs(cross(qMinusP, r)) > GEOMETRY_EPSILON) return [];
    return dedupePoints([first.start, first.end, second.start, second.end]
      .filter((point) => pointOnSegment(point, first.start, first.end) && pointOnSegment(point, second.start, second.end)));
  }
  const t = cross(qMinusP, s) / crossRS;
  const u = cross(qMinusP, r) / crossRS;
  if (t < -GEOMETRY_EPSILON || t > 1 + GEOMETRY_EPSILON || u < -GEOMETRY_EPSILON || u > 1 + GEOMETRY_EPSILON) return [];
  return [{ xMm: Math.round(p.xMm + t * r.xMm), yMm: Math.round(p.yMm + t * r.yMm) }];
}

function registerCut(source: DirectedSourceBoundary, point: QuantizedPlanPoint2D): void {
  // Intersections are quantized once for both participating segments. The loose one-millimetre
  // bound keeps a rounded rational intersection attached to its source line.
  const minX = Math.min(source.start.xMm, source.end.xMm) - 1;
  const maxX = Math.max(source.start.xMm, source.end.xMm) + 1;
  const minY = Math.min(source.start.yMm, source.end.yMm) - 1;
  const maxY = Math.max(source.start.yMm, source.end.yMm) + 1;
  if (point.xMm < minX || point.xMm > maxX || point.yMm < minY || point.yMm > maxY) return;
  source.cuts.set(pointToken(point), point);
}

function parameterAlong(source: DirectedSourceBoundary, point: QuantizedPlanPoint2D): number {
  const direction = subtract(source.end, source.start);
  const lengthSquared = direction.xMm ** 2 + direction.yMm ** 2;
  if (lengthSquared <= 0) return 0;
  return ((point.xMm - source.start.xMm) * direction.xMm + (point.yMm - source.start.yMm) * direction.yMm) / lengthSquared;
}

function canonicalRing(points: readonly QuantizedPlanPoint2D[]): QuantizedPlanPoint2D[] {
  if (points.length < 2) return [...points];
  const forward = minimumRotation(points);
  const reverse = minimumRotation([...points].reverse());
  return comparePointSequences(forward, reverse) <= 0 ? forward : reverse;
}

function minimumRotation(points: readonly QuantizedPlanPoint2D[]): QuantizedPlanPoint2D[] {
  let best = [...points];
  for (let offset = 1; offset < points.length; offset += 1) {
    const candidate = [...points.slice(offset), ...points.slice(0, offset)];
    if (comparePointSequences(candidate, best) < 0) best = candidate;
  }
  return best;
}

function removeConsecutiveDuplicates(points: readonly QuantizedPlanPoint2D[]): QuantizedPlanPoint2D[] {
  const result: QuantizedPlanPoint2D[] = [];
  points.forEach((point) => {
    if (!result.some((existing, index) => index === result.length - 1 && samePoint(existing, point))) result.push(point);
  });
  if (result.length > 1 && samePoint(result[0], result[result.length - 1])) result.pop();
  return result;
}

function removeClosingDuplicate(points: readonly QuantizedPlanPoint2D[]): QuantizedPlanPoint2D[] {
  return points.length > 1 && samePoint(points[0], points[points.length - 1])
    ? points.slice(0, -1)
    : [...points];
}

function hasConsecutiveDuplicate(points: readonly QuantizedPlanPoint2D[]): boolean {
  return points.some((point, index) => samePoint(point, points[(index + 1) % points.length]));
}

function removeCollinearVertices(points: readonly QuantizedPlanPoint2D[]): QuantizedPlanPoint2D[] {
  let result = [...points];
  let changed = true;
  while (changed && result.length >= 3) {
    changed = false;
    result = result.filter((point, index, current) => {
      const previous = current[(index + current.length - 1) % current.length];
      const next = current[(index + 1) % current.length];
      const removable = cross(subtract(point, previous), subtract(next, point)) === 0
        && pointOnSegment(point, previous, next);
      if (removable) changed = true;
      return !removable;
    });
  }
  return result;
}

function canonicalEndpoints(
  first: QuantizedPlanPoint2D,
  second: QuantizedPlanPoint2D,
): [QuantizedPlanPoint2D, QuantizedPlanPoint2D, boolean] {
  return comparePoints(first, second) <= 0 ? [first, second, false] : [second, first, true];
}

function boundaryKey(levelId: string, start: QuantizedPlanPoint2D, end: QuantizedPlanPoint2D): string {
  return `${stableLevelToken(levelId)}|${pointToken(start)}|${pointToken(end)}`;
}

function dedupeOwners(owners: readonly PlanTopologyBoundaryOwner2D[]): PlanTopologyBoundaryOwner2D[] {
  return [...new Map(owners.map((owner) => [`${owner.spaceKey}|${owner.interiorSide}`, owner])).values()]
    .sort((a, b) => a.spaceKey.localeCompare(b.spaceKey) || a.interiorSide.localeCompare(b.interiorSide));
}

function dedupePoints(points: readonly QuantizedPlanPoint2D[]): QuantizedPlanPoint2D[] {
  return [...new Map(points.map((point) => [pointToken(point), point])).values()].sort(comparePoints);
}

function pointOnSegment(point: QuantizedPlanPoint2D, start: QuantizedPlanPoint2D, end: QuantizedPlanPoint2D): boolean {
  if (cross(subtract(point, start), subtract(end, start)) !== 0) return false;
  return point.xMm >= Math.min(start.xMm, end.xMm) && point.xMm <= Math.max(start.xMm, end.xMm)
    && point.yMm >= Math.min(start.yMm, end.yMm) && point.yMm <= Math.max(start.yMm, end.yMm);
}

function signedDoubleArea(points: readonly QuantizedPlanPoint2D[]): number {
  return points.reduce((sum, point, index) => {
    const next = points[(index + 1) % points.length];
    return sum + point.xMm * next.yMm - next.xMm * point.yMm;
  }, 0);
}

function subtract(first: QuantizedPlanPoint2D, second: QuantizedPlanPoint2D): QuantizedPlanPoint2D {
  return { xMm: first.xMm - second.xMm, yMm: first.yMm - second.yMm };
}

function cross(first: QuantizedPlanPoint2D, second: QuantizedPlanPoint2D): number {
  return first.xMm * second.yMm - first.yMm * second.xMm;
}

function oppositeSide(side: PlanBoundaryInteriorSide2D): PlanBoundaryInteriorSide2D {
  return side === 'positive-normal' ? 'negative-normal' : 'positive-normal';
}

function samePoint(first: QuantizedPlanPoint2D, second: QuantizedPlanPoint2D): boolean {
  return first.xMm === second.xMm && first.yMm === second.yMm;
}

function comparePoints(first: QuantizedPlanPoint2D, second: QuantizedPlanPoint2D): number {
  return first.xMm - second.xMm || first.yMm - second.yMm;
}

function comparePointSequences(first: readonly QuantizedPlanPoint2D[], second: readonly QuantizedPlanPoint2D[]): number {
  for (let index = 0; index < Math.min(first.length, second.length); index += 1) {
    const comparison = comparePoints(first[index], second[index]);
    if (comparison) return comparison;
  }
  return first.length - second.length;
}

function compareBoundaries(first: PlanTopologyBoundary2D, second: PlanTopologyBoundary2D): number {
  return first.levelId.localeCompare(second.levelId)
    || comparePoints(first.start, second.start)
    || comparePoints(first.end, second.end)
    || first.key.localeCompare(second.key);
}

function sortTopologyIssues(issues: readonly PlanTopologyIssue2D[]): PlanTopologyIssue2D[] {
  return [...issues].sort((a, b) => a.levelId.localeCompare(b.levelId)
    || a.zoneId.localeCompare(b.zoneId) || a.code.localeCompare(b.code));
}

function pointToken(point: QuantizedPlanPoint2D): string {
  return `${point.xMm},${point.yMm}`;
}

function stableHash(value: string): string {
  let hash = 0x811c9dc5;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(36).padStart(7, '0');
}

function safeToken(value: string): string {
  return value.replace(/[^a-zA-Z0-9_-]/g, '_') || 'level';
}

function stableLevelToken(value: string): string {
  return `${safeToken(value)}-${stableHash(value)}`;
}

function toMillimeters(value: number): number {
  return Math.round(value * MILLIMETERS_PER_METER);
}
