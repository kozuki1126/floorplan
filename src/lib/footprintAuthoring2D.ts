import type {
  FootprintRegionV4,
  FootprintSetV4,
  Point,
  ProjectFootprintV4,
  StoreProject,
} from '../types';
import {
  normalizeFootprintModelV4,
  normalizeProjectFootprintV4,
  type FootprintValidationIssueV4,
} from './projectFootprintV4';

const MILLIMETERS_PER_METER = 1_000;
const MAX_ABSOLUTE_COORDINATE_M = 10_000;

export type FootprintDraftMode2D = 'outer' | 'hole';

export type AuthorFootprintRingResult2D =
  | {
    ok: true;
    model: ProjectFootprintV4;
    levelId: string;
    mode: FootprintDraftMode2D;
  }
  | {
    ok: false;
    reason: 'invalid-project' | 'too-few-vertices' | 'no-containing-region' | 'invalid-ring';
    issues: FootprintValidationIssueV4[];
  };

export interface AuthorFootprintRingOptions2D {
  knownLevelIds?: readonly string[];
}

interface RawRingV4 {
  id?: string;
  points: Point[];
}

interface RawRegionV4 {
  id?: string;
  sourceRegionId?: string;
  outer: RawRingV4;
  holes: RawRingV4[];
}

interface RawSetV4 {
  id?: string;
  regions: RawRegionV4[];
}

interface RawLevelOverrideV4 {
  id?: string;
  levelId: string;
  footprint: RawSetV4;
}

interface RawProjectFootprintV4 {
  schemaVersion: 4;
  coordinateUnit: 'm';
  base: RawSetV4;
  levelOverrides: RawLevelOverrideV4[];
}

/**
 * Converts pointer-authored coordinates into the persisted 1 mm footprint grid.
 * A closing duplicate and consecutive duplicate clicks are removed, while a
 * non-consecutive duplicate remains visible to the topology validator.
 */
export function normalizeFootprintDraftPoints2D(points: readonly Point[]): Point[] {
  const quantized = points.map((point) => ({
    x: Math.round(point.x * MILLIMETERS_PER_METER) / MILLIMETERS_PER_METER,
    y: Math.round(point.y * MILLIMETERS_PER_METER) / MILLIMETERS_PER_METER,
  }));
  const consecutiveDeduped = quantized.filter((point, index) => (
    index === 0 || !samePointMm(point, quantized[index - 1])
  ));
  if (consecutiveDeduped.length > 1
    && samePointMm(consecutiveDeduped[0], consecutiveDeduped[consecutiveDeduped.length - 1])) {
    consecutiveDeduped.pop();
  }
  return consecutiveDeduped;
}

/**
 * Adds a new building outer or courtyard/void hole to the active level only.
 * When the level inherits the base footprint, it first receives a copy-on-write
 * override; the base and every other level therefore remain byte-for-byte intact.
 * The shared v4 normalizer is the single fail-closed topology authority.
 */
export function authorFootprintRingForLevelV4(
  project: Pick<StoreProject, 'frontage' | 'depth' | 'shellPolygon' | 'footprint'>,
  levelId: string,
  mode: FootprintDraftMode2D,
  rawPoints: readonly Point[],
  options: AuthorFootprintRingOptions2D = {},
): AuthorFootprintRingResult2D {
  const current = normalizeProjectFootprintV4(project, options);
  if (!current.ok) return { ok: false, reason: 'invalid-project', issues: current.issues };

  const points = normalizeFootprintDraftPoints2D(rawPoints);
  const invalidCoordinateIndex = points.findIndex((point) => !Number.isFinite(point.x) || !Number.isFinite(point.y));
  if (invalidCoordinateIndex >= 0) {
    return {
      ok: false,
      reason: 'invalid-ring',
      issues: [{
        code: 'non-finite-coordinate',
        path: `draft.points[${invalidCoordinateIndex}]`,
        message: 'A footprint draft coordinate must be finite.',
      }],
    };
  }
  const outOfRangeIndex = points.findIndex((point) => (
    Math.abs(point.x) > MAX_ABSOLUTE_COORDINATE_M || Math.abs(point.y) > MAX_ABSOLUTE_COORDINATE_M
  ));
  if (outOfRangeIndex >= 0) {
    return {
      ok: false,
      reason: 'invalid-ring',
      issues: [{
        code: 'coordinate-out-of-range',
        path: `draft.points[${outOfRangeIndex}]`,
        message: 'A footprint draft coordinate must remain within ±10 km.',
      }],
    };
  }
  if (points.length < 3) {
    return {
      ok: false,
      reason: 'too-few-vertices',
      issues: [{
        code: 'too-few-vertices',
        path: 'draft.points',
        message: 'A footprint draft must contain at least three distinct vertices.',
      }],
    };
  }

  const candidate = cloneAsRawModel(current.model);
  let levelOverride = candidate.levelOverrides.find((item) => item.levelId === levelId);
  if (!levelOverride) {
    levelOverride = {
      levelId,
      footprint: copyBaseAsLevelOverride(current.model.base),
    };
    candidate.levelOverrides.push(levelOverride);
  }

  if (mode === 'outer') {
    levelOverride.footprint.regions.push({ outer: { points }, holes: [] });
  } else {
    const containingRegions = levelOverride.footprint.regions.filter((region) => (
      pointInRing2D(points[0], region.outer.points)
      && region.holes.every((hole) => !pointInRing2D(points[0], hole.points))
    ));
    if (containingRegions.length !== 1) {
      return {
        ok: false,
        reason: 'no-containing-region',
        issues: [{
          code: 'hole-outside-outer',
          path: 'draft.points',
          message: 'A hole must start inside exactly one building outer and outside every existing hole.',
        }],
      };
    }
    containingRegions[0].holes.push({ points });
  }

  const normalized = normalizeFootprintModelV4(candidate, {
    knownLevelIds: options.knownLevelIds,
  });
  return normalized.ok
    ? { ok: true, model: normalized.model, levelId, mode }
    : { ok: false, reason: 'invalid-ring', issues: normalized.issues };
}

function copyBaseAsLevelOverride(base: FootprintSetV4): RawSetV4 {
  return {
    regions: base.regions.map((region) => ({
      sourceRegionId: region.id,
      outer: { points: clonePoints(region.outer.points) },
      holes: region.holes.map((hole) => ({ points: clonePoints(hole.points) })),
    })),
  };
}

function cloneAsRawModel(model: ProjectFootprintV4): RawProjectFootprintV4 {
  return {
    schemaVersion: 4,
    coordinateUnit: 'm',
    base: cloneSet(model.base),
    levelOverrides: model.levelOverrides.map((override) => ({
      id: override.id,
      levelId: override.levelId,
      footprint: cloneSet(override.footprint),
    })),
  };
}

function cloneSet(set: FootprintSetV4): RawSetV4 {
  return {
    id: set.id,
    regions: set.regions.map(cloneRegion),
  };
}

function cloneRegion(region: FootprintRegionV4): RawRegionV4 {
  return {
    id: region.id,
    sourceRegionId: region.sourceRegionId,
    outer: { id: region.outer.id, points: clonePoints(region.outer.points) },
    holes: region.holes.map((hole) => ({ id: hole.id, points: clonePoints(hole.points) })),
  };
}

function clonePoints(points: readonly Point[]): Point[] {
  return points.map((point) => ({ ...point }));
}

function samePointMm(first: Point, second: Point): boolean {
  return Math.round(first.x * MILLIMETERS_PER_METER) === Math.round(second.x * MILLIMETERS_PER_METER)
    && Math.round(first.y * MILLIMETERS_PER_METER) === Math.round(second.y * MILLIMETERS_PER_METER);
}

function pointInRing2D(point: Point, ring: readonly Point[]): boolean {
  let inside = false;
  for (let index = 0, previous = ring.length - 1; index < ring.length; previous = index, index += 1) {
    const first = ring[index];
    const second = ring[previous];
    if (pointOnSegment2D(point, first, second)) return true;
    const crosses = (first.y > point.y) !== (second.y > point.y)
      && point.x < ((second.x - first.x) * (point.y - first.y)) / (second.y - first.y) + first.x;
    if (crosses) inside = !inside;
  }
  return inside;
}

function pointOnSegment2D(point: Point, start: Point, end: Point): boolean {
  const cross = (point.x - start.x) * (end.y - start.y) - (point.y - start.y) * (end.x - start.x);
  if (Math.abs(cross) > 1e-9) return false;
  return point.x >= Math.min(start.x, end.x) - 1e-9
    && point.x <= Math.max(start.x, end.x) + 1e-9
    && point.y >= Math.min(start.y, end.y) - 1e-9
    && point.y <= Math.max(start.y, end.y) + 1e-9;
}
