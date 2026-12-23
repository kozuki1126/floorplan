import type { Fixture, Level, Obstacle, Opening, Point, StoreProject, VerticalConnection, Wall, Zone } from '../types';
import {
  fixturePolygon,
  orientedSegmentRect,
  polygonInsideProjectFootprint,
  projectFootprintRegions,
} from './geometry';
import {
  deriveVerticalConnectionDesign,
  resolveVerticalLevelFootprints,
  type VerticalConnectionDesign,
  type VerticalFootprintMm,
} from './verticalCirculationDesign';
import {
  deriveEntranceSightlineOccluderFootprints,
  deriveEntranceSightlineViews,
  scoreEntranceSightlineCandidate,
  type EntranceSightlineOccluderFootprint,
  type EntranceSightlineView,
} from './entranceSightline';

const MM_PER_METRE = 1_000;
const DEFAULT_CLEARANCE_MM = 300;
const DEFAULT_GRID_STEP_MM = 100;
const DEFAULT_MAX_CANDIDATES = 50_000;
const MINIMUM_WALL_CONSTRUCTION_CLEARANCE_MM = 150;
const MAX_ABSOLUTE_MM = 10_000_000;

export interface VerticalConnectionPlacementInput {
  project: Readonly<StoreProject>;
  levels: readonly Level[];
  existingConnections: readonly VerticalConnection[];
  fixtures?: readonly Fixture[];
  obstacles?: readonly Obstacle[];
  walls?: readonly Wall[];
  /** Optional authored plan context used only as a secondary entrance-experience score. */
  zones?: readonly Zone[];
  openings?: readonly Opening[];
  fromLevelId: string;
  toLevelId: string;
  width: number;
  depth: number;
  preferredCenter?: Readonly<Point>;
  clearance?: number;
  gridStep?: number;
  maxCandidates?: number;
  /** Per-side wall construction allowance; values below 150 mm are raised to 150 mm. */
  wallConstructionClearance?: number;
  /** Additional connection occupancy/clearance rectangles relative to preferredCenter, in integer mm. */
  relativeFootprintsMm?: readonly VerticalConnectionPlacementFootprintMm[];
}

export interface VerticalConnectionPlacementFootprintMm {
  id: string;
  /** Omitted/empty means every level served by the candidate connection. */
  levelIds?: readonly string[];
  offsetXmm: number;
  offsetYmm: number;
  widthMm: number;
  depthMm: number;
}

export type VerticalConnectionPlacementReason =
  | 'placed'
  | 'invalid-input'
  | 'no-common-bounds'
  | 'no-valid-grid-candidate';

export interface VerticalConnectionPlacementResult {
  point: Point;
  found: boolean;
  usedFallback: boolean;
  reason: VerticalConnectionPlacementReason;
  inspectedCandidateCount: number;
  clearanceMm: number;
  gridStepMm: number;
}

interface PointMm {
  xMm: number;
  yMm: number;
}

interface RectMm {
  center: PointMm;
  widthMm: number;
  depthMm: number;
}

interface BoundsMm {
  minimumX: number;
  maximumX: number;
  minimumY: number;
  maximumY: number;
}

interface ResolvedLevelMetric {
  id: string;
  elevationMm: number;
}

interface ResolvedRelativeFootprintMm {
  id: string;
  levelId: string;
  offsetXmm: number;
  offsetYmm: number;
  widthMm: number;
  depthMm: number;
}

/** Converts resolver geometry into the relative occupancy contract consumed by placement. */
export function verticalConnectionPlacementFootprintsFromDesign(
  design: Readonly<VerticalConnectionDesign>,
): VerticalConnectionPlacementFootprintMm[] {
  const origin = design.shaft.requiredFootprint.center;
  const servedLevelIds = design.servedLevels.map((level) => level.levelId).sort();
  const fromFootprint = (
    id: string,
    footprint: Readonly<VerticalFootprintMm>,
    levelIds: readonly string[],
  ): VerticalConnectionPlacementFootprintMm | undefined => {
    const rect = verticalDesignFootprintRectMm(footprint);
    if (!rect) return undefined;
    return {
      id,
      levelIds: [...levelIds].sort(),
      offsetXmm: rect.center.xMm - origin.xMm,
      offsetYmm: rect.center.yMm - origin.yMm,
      widthMm: rect.widthMm,
      depthMm: rect.depthMm,
    };
  };
  const shaft = fromFootprint('shaft-required', design.shaft.requiredFootprint, servedLevelIds);
  const landings = design.landings.flatMap((landing) => {
    const footprint = fromFootprint(
      landing.id,
      landing.footprint,
      landing.levelId ? [landing.levelId] : servedLevelIds,
    );
    return footprint ? [footprint] : [];
  });
  return [shaft, ...landings]
    .filter((footprint): footprint is VerticalConnectionPlacementFootprintMm => footprint !== undefined)
    .sort((first, second) => first.id.localeCompare(second.id));
}

/**
 * Finds the centre of a connector envelope shared by every served floor. Candidate coordinates,
 * dimensions, ordering and collision comparisons are quantized once to integer millimetres.
 */
export function findVerticalConnectionPlacement(
  input: Readonly<VerticalConnectionPlacementInput>,
): VerticalConnectionPlacementResult {
  const widthMm = positiveMm(input.width);
  const depthMm = positiveMm(input.depth);
  const clearanceMm = positiveOrZeroMm(input.clearance ?? DEFAULT_CLEARANCE_MM / MM_PER_METRE)
    ?? DEFAULT_CLEARANCE_MM;
  const requestedGridStepMm = positiveMm(input.gridStep ?? DEFAULT_GRID_STEP_MM / MM_PER_METRE)
    ?? DEFAULT_GRID_STEP_MM;
  const maxCandidates = Number.isFinite(input.maxCandidates)
    ? Math.max(1, Math.round(input.maxCandidates ?? DEFAULT_MAX_CANDIDATES))
    : DEFAULT_MAX_CANDIDATES;
  const wallConstructionClearanceMm = Math.max(
    MINIMUM_WALL_CONSTRUCTION_CLEARANCE_MM,
    positiveOrZeroMm(input.wallConstructionClearance ?? MINIMUM_WALL_CONSTRUCTION_CLEARANCE_MM / MM_PER_METRE)
      ?? MINIMUM_WALL_CONSTRUCTION_CLEARANCE_MM,
  );
  const fallback = fallbackPoint(input.project, input.preferredCenter, widthMm, depthMm);
  if (widthMm === undefined || depthMm === undefined || input.fromLevelId === input.toLevelId) {
    return failedPlacement(fallback, 'invalid-input', clearanceMm, requestedGridStepMm);
  }

  const servedLevels = servedLevelMetrics(input.levels, input.fromLevelId, input.toLevelId);
  if (!servedLevels || servedLevels.length < 2) {
    return failedPlacement(fallback, 'invalid-input', clearanceMm, requestedGridStepMm);
  }
  const relativeFootprints = resolveCandidateRelativeFootprints(
    servedLevels,
    widthMm,
    depthMm,
    input.relativeFootprintsMm,
  );
  if (!relativeFootprints) {
    return failedPlacement(fallback, 'invalid-input', clearanceMm, requestedGridStepMm);
  }
  const commonBounds = intersectPlacementFootprintBounds(input.project, relativeFootprints);
  if (!commonBounds) {
    return failedPlacement(fallback, 'no-common-bounds', clearanceMm, requestedGridStepMm);
  }

  const preferred = quantizePreferredCenter(input.project, input.preferredCenter);
  const xSpan = Math.max(0, commonBounds.maximumX - commonBounds.minimumX);
  const ySpan = Math.max(0, commonBounds.maximumY - commonBounds.minimumY);
  const adaptiveStepMm = Math.max(
    requestedGridStepMm,
    Math.ceil(Math.sqrt(Math.max(1, xSpan) * Math.max(1, ySpan) / maxCandidates)),
  );
  const gridStepMm = Math.max(1, Math.ceil(adaptiveStepMm / 10) * 10);
  const xValues = candidateAxisValues(commonBounds.minimumX, commonBounds.maximumX, preferred.xMm, gridStepMm);
  const yValues = candidateAxisValues(commonBounds.minimumY, commonBounds.maximumY, preferred.yMm, gridStepMm);
  const candidateCenters = orderedCandidateCenters(xValues, yValues, preferred, maxCandidates);
  const existing = resolveExistingEnvelopeRects(input.existingConnections, input.levels);
  const physicalBlockers = resolvePhysicalBlockerRects(
    input.fixtures ?? [],
    input.obstacles ?? [],
    input.walls ?? [],
    wallConstructionClearanceMm,
  );
  const entranceSightlineViews = input.zones
    ? deriveEntranceSightlineViews({
      project: input.project,
      zones: input.zones,
      walls: input.walls,
      openings: input.openings,
    })
    : [];
  const entranceSightlineOccluders = input.zones
    ? deriveEntranceSightlineOccluderFootprints({
      project: input.project,
      zones: input.zones,
      walls: input.walls,
      openings: input.openings,
      obstacles: input.obstacles,
      levels: input.levels,
      verticalConnections: input.existingConnections,
    })
    : [];
  let nearestBlockedCandidate: PointMm | undefined;
  let inspectedCandidateCount = 0;

  for (const candidate of candidateCenters) {
    inspectedCandidateCount += 1;
    if (!candidateFitsEveryFootprint(candidate, relativeFootprints, input.project)) continue;
    if (candidateCollides(candidate, relativeFootprints, existing, clearanceMm)) continue;
    if (candidateCollides(candidate, relativeFootprints, physicalBlockers, 0)) continue;
    const sightlineBlocked = candidateBlocksEntranceSightline(
      candidate,
      relativeFootprints,
      entranceSightlineViews,
      entranceSightlineOccluders,
    );
    if (sightlineBlocked) {
      nearestBlockedCandidate ??= candidate;
      continue;
    }
    // Candidates are already ordered by proximity and deterministic plan coordinates. The first
    // safe candidate is therefore the global optimum; do not score the remaining tens of
    // thousands of grid points on the UI thread.
    return {
      point: pointFromMm(candidate),
      found: true,
      usedFallback: false,
      reason: 'placed',
      inspectedCandidateCount,
      clearanceMm,
      gridStepMm,
    };
  }

  if (!nearestBlockedCandidate) {
    return {
      ...failedPlacement(fallback, 'no-valid-grid-candidate', clearanceMm, gridStepMm),
      inspectedCandidateCount,
    };
  }
  return {
    point: pointFromMm(nearestBlockedCandidate),
    found: true,
    usedFallback: false,
    reason: 'placed',
    inspectedCandidateCount,
    clearanceMm,
    gridStepMm,
  };
}

function resolvePhysicalBlockerRects(
  fixtures: readonly Fixture[],
  obstacles: readonly Obstacle[],
  walls: readonly Wall[],
  wallConstructionClearanceMm: number,
): ReadonlyMap<string, readonly RectMm[]> {
  const result = new Map<string, RectMm[]>();
  const add = (levelId: string, rect: RectMm | undefined): void => {
    if (!rect) return;
    const entries = result.get(levelId) ?? [];
    entries.push(rect);
    result.set(levelId, entries);
  };
  [...fixtures]
    .filter((fixture) => fixture.phase !== 'demolish')
    .sort((first, second) => first.id.localeCompare(second.id))
    .forEach((fixture) => add(fixture.levelId, polygonEnvelopeMm(fixturePolygon(fixture))));
  [...obstacles]
    .sort((first, second) => first.id.localeCompare(second.id))
    .forEach((obstacle) => add(obstacle.levelId, polygonEnvelopeMm([
      { x: obstacle.x, y: obstacle.y },
      { x: obstacle.x + obstacle.width, y: obstacle.y },
      { x: obstacle.x + obstacle.width, y: obstacle.y + obstacle.depth },
      { x: obstacle.x, y: obstacle.y + obstacle.depth },
    ])));
  [...walls]
    .filter((wall) => wall.phase !== 'demolish')
    .sort((first, second) => first.id.localeCompare(second.id))
    .forEach((wall) => {
      const wallThicknessMm = positiveMm(wall.thickness);
      if (wallThicknessMm === undefined) return;
      const protectedThickness = (wallThicknessMm + wallConstructionClearanceMm * 2) / MM_PER_METRE;
      add(wall.levelId, polygonEnvelopeMm(orientedSegmentRect(wall.start, wall.end, protectedThickness)));
    });
  return result;
}

function polygonEnvelopeMm(points: readonly Point[]): RectMm | undefined {
  const quantized = points.flatMap((point) => {
    const value = quantizePoint(point);
    return value ? [value] : [];
  });
  if (quantized.length !== points.length || quantized.length < 3) return undefined;
  const minimumX = Math.min(...quantized.map((point) => point.xMm));
  const maximumX = Math.max(...quantized.map((point) => point.xMm));
  const minimumY = Math.min(...quantized.map((point) => point.yMm));
  const maximumY = Math.max(...quantized.map((point) => point.yMm));
  const rawWidth = maximumX - minimumX;
  const rawDepth = maximumY - minimumY;
  if (rawWidth <= 0 || rawDepth <= 0) return undefined;
  const centerX = Math.round((minimumX + maximumX) / 2);
  const centerY = Math.round((minimumY + maximumY) / 2);
  const widthMm = Math.max(rawWidth, (centerX - minimumX) * 2, (maximumX - centerX) * 2);
  const depthMm = Math.max(rawDepth, (centerY - minimumY) * 2, (maximumY - centerY) * 2);
  return { center: { xMm: centerX, yMm: centerY }, widthMm, depthMm };
}

function verticalDesignFootprintRectMm(footprint: Readonly<VerticalFootprintMm>): RectMm | undefined {
  const points = footprint.polygon;
  if (points.length < 3 || points.some((point) => (
    !Number.isInteger(point.xMm)
    || !Number.isInteger(point.yMm)
    || Math.abs(point.xMm) > MAX_ABSOLUTE_MM
    || Math.abs(point.yMm) > MAX_ABSOLUTE_MM
  ))) return undefined;
  const minimumX = Math.min(...points.map((point) => point.xMm));
  const maximumX = Math.max(...points.map((point) => point.xMm));
  const minimumY = Math.min(...points.map((point) => point.yMm));
  const maximumY = Math.max(...points.map((point) => point.yMm));
  const centerX = Math.round((minimumX + maximumX) / 2);
  const centerY = Math.round((minimumY + maximumY) / 2);
  const widthMm = Math.max(maximumX - minimumX, (centerX - minimumX) * 2, (maximumX - centerX) * 2);
  const depthMm = Math.max(maximumY - minimumY, (centerY - minimumY) * 2, (maximumY - centerY) * 2);
  return widthMm > 0 && depthMm > 0
    ? { center: { xMm: centerX, yMm: centerY }, widthMm, depthMm }
    : undefined;
}

function candidateFitsEveryFootprint(
  center: PointMm,
  relativeFootprints: readonly ResolvedRelativeFootprintMm[],
  project: Readonly<StoreProject>,
): boolean {
  return relativeFootprints.every((footprint) => {
    const rect = positionRelativeFootprint(center, footprint);
    return polygonInsideProjectFootprint(rectPolygonMetres(rect), project as StoreProject, footprint.levelId, 0.001);
  });
}

function candidateCollides(
  center: PointMm,
  relativeFootprints: readonly ResolvedRelativeFootprintMm[],
  existing: ReadonlyMap<string, readonly RectMm[]>,
  clearanceMm: number,
): boolean {
  return relativeFootprints.some((footprint) => {
    const candidate = positionRelativeFootprint(center, footprint);
    return (existing.get(footprint.levelId) ?? [])
      .some((rect) => rectsViolateClearance(candidate, rect, clearanceMm));
  });
}

function resolveExistingEnvelopeRects(
  connections: readonly VerticalConnection[],
  levels: readonly Level[],
): ReadonlyMap<string, readonly RectMm[]> {
  const result = new Map<string, RectMm[]>();
  const add = (levelId: string, rect: RectMm | undefined): void => {
    if (!rect) return;
    const rects = result.get(levelId) ?? [];
    rects.push(rect);
    result.set(levelId, rects);
  };
  [...connections]
    .sort((first, second) => first.id.localeCompare(second.id))
    .forEach((connection) => {
      const served = servedLevelMetrics(levels, connection.fromLevelId, connection.toLevelId);
      if (!served) return;
      const derived = deriveVerticalConnectionDesign(connection, levels);
      if (derived.ok) {
        resolveVerticalLevelFootprints([derived.design]).forEach((footprint) => {
          add(footprint.levelId, verticalDesignFootprintRectMm(footprint.footprint));
        });
        return;
      }
      const dimensions = existingEnvelopeDimensions(connection, levels, derived);
      if (!dimensions) return;
      served.forEach((level) => {
        const center = interpolateConnectionPoint(connection, levels, level.elevationMm);
        if (!center) return;
        add(level.id, { center, ...dimensions });
      });
    });
  return result;
}

function existingEnvelopeDimensions(
  connection: Readonly<VerticalConnection>,
  levels: readonly Level[],
  precomputed = deriveVerticalConnectionDesign(connection, levels),
): { widthMm: number; depthMm: number } | undefined {
  const explicitWidthMm = positiveMm(connection.width);
  const explicitDepthMm = positiveMm(connection.depth);
  if (explicitWidthMm !== undefined && explicitDepthMm !== undefined) {
    return { widthMm: explicitWidthMm, depthMm: explicitDepthMm };
  }
  const derivedWidthMm = precomputed.ok
    ? precomputed.design.shaft.envelopeFootprint.widthMm
    : precomputed.proposal?.widthMm;
  const derivedDepthMm = precomputed.ok
    ? precomputed.design.shaft.envelopeFootprint.depthMm
    : precomputed.proposal?.depthMm;
  const widthMm = explicitWidthMm ?? derivedWidthMm;
  const depthMm = explicitDepthMm ?? derivedDepthMm;
  return widthMm !== undefined && depthMm !== undefined ? { widthMm, depthMm } : undefined;
}

function interpolateConnectionPoint(
  connection: Readonly<VerticalConnection>,
  levels: readonly Level[],
  elevationMm: number,
): PointMm | undefined {
  const fromLevel = levels.find((level) => level.id === connection.fromLevelId);
  const toLevel = levels.find((level) => level.id === connection.toLevelId);
  const fromElevationMm = metricMm(fromLevel?.elevation);
  const toElevationMm = metricMm(toLevel?.elevation);
  const from = quantizePoint(connection.from);
  const to = quantizePoint(connection.to);
  if (fromElevationMm === undefined || toElevationMm === undefined || fromElevationMm === toElevationMm || !from || !to) return undefined;
  const ratio = (elevationMm - fromElevationMm) / (toElevationMm - fromElevationMm);
  return {
    xMm: Math.round(from.xMm + (to.xMm - from.xMm) * ratio),
    yMm: Math.round(from.yMm + (to.yMm - from.yMm) * ratio),
  };
}

function servedLevelMetrics(
  levels: readonly Level[],
  fromLevelId: string,
  toLevelId: string,
): ResolvedLevelMetric[] | undefined {
  const from = levels.find((level) => level.id === fromLevelId);
  const to = levels.find((level) => level.id === toLevelId);
  const fromElevationMm = metricMm(from?.elevation);
  const toElevationMm = metricMm(to?.elevation);
  if (!from || !to || from.id === to.id || fromElevationMm === undefined || toElevationMm === undefined || fromElevationMm === toElevationMm) return undefined;
  const minimum = Math.min(fromElevationMm, toElevationMm);
  const maximum = Math.max(fromElevationMm, toElevationMm);
  const served = levels.flatMap((level): ResolvedLevelMetric[] => {
    const elevationMm = metricMm(level.elevation);
    return elevationMm !== undefined && elevationMm >= minimum && elevationMm <= maximum
      ? [{ id: level.id, elevationMm }]
      : [];
  });
  served.sort((first, second) => first.elevationMm - second.elevationMm || first.id.localeCompare(second.id));
  if (served.some((level, index) => index > 0 && level.elevationMm === served[index - 1].elevationMm)) return undefined;
  return served;
}

function resolveCandidateRelativeFootprints(
  servedLevels: readonly ResolvedLevelMetric[],
  widthMm: number,
  depthMm: number,
  supplied: readonly VerticalConnectionPlacementFootprintMm[] | undefined,
): ResolvedRelativeFootprintMm[] | undefined {
  const servedLevelIds = new Set(servedLevels.map((level) => level.id));
  const base: VerticalConnectionPlacementFootprintMm = {
    id: 'base-envelope',
    levelIds: [...servedLevelIds].sort(),
    offsetXmm: 0,
    offsetYmm: 0,
    widthMm,
    depthMm,
  };
  const source = [base, ...(supplied ?? [])];
  const resolved: ResolvedRelativeFootprintMm[] = [];
  for (const footprint of source) {
    if (!validRelativeFootprint(footprint)) return undefined;
    const requestedLevelIds = footprint.levelIds && footprint.levelIds.length > 0
      ? [...new Set(footprint.levelIds)].filter((levelId) => servedLevelIds.has(levelId)).sort()
      : [...servedLevelIds].sort();
    requestedLevelIds.forEach((levelId) => resolved.push({
      id: footprint.id,
      levelId,
      offsetXmm: footprint.offsetXmm,
      offsetYmm: footprint.offsetYmm,
      widthMm: footprint.widthMm,
      depthMm: footprint.depthMm,
    }));
  }
  const deduplicated = new Map<string, ResolvedRelativeFootprintMm>();
  resolved.forEach((footprint) => {
    const token = [
      footprint.levelId,
      footprint.offsetXmm,
      footprint.offsetYmm,
      footprint.widthMm,
      footprint.depthMm,
    ].join('|');
    if (!deduplicated.has(token)) deduplicated.set(token, footprint);
  });
  return [...deduplicated.values()].sort((first, second) => (
    first.levelId.localeCompare(second.levelId)
    || first.id.localeCompare(second.id)
    || first.offsetYmm - second.offsetYmm
    || first.offsetXmm - second.offsetXmm
  ));
}

function validRelativeFootprint(footprint: Readonly<VerticalConnectionPlacementFootprintMm>): boolean {
  return typeof footprint.id === 'string'
    && Number.isInteger(footprint.offsetXmm)
    && Number.isInteger(footprint.offsetYmm)
    && Number.isInteger(footprint.widthMm)
    && Number.isInteger(footprint.depthMm)
    && Math.abs(footprint.offsetXmm) <= MAX_ABSOLUTE_MM
    && Math.abs(footprint.offsetYmm) <= MAX_ABSOLUTE_MM
    && footprint.widthMm > 0
    && footprint.depthMm > 0
    && footprint.widthMm <= MAX_ABSOLUTE_MM
    && footprint.depthMm <= MAX_ABSOLUTE_MM;
}

function intersectPlacementFootprintBounds(
  project: Readonly<StoreProject>,
  relativeFootprints: readonly ResolvedRelativeFootprintMm[],
): BoundsMm | undefined {
  let result: BoundsMm | undefined;
  const pointCache = new Map<string, PointMm[]>();
  for (const footprint of relativeFootprints) {
    let points = pointCache.get(footprint.levelId);
    if (!points) {
      points = projectFootprintRegions(project as StoreProject, footprint.levelId)
      .flatMap((region) => region.outer)
      .flatMap((point) => {
        const quantized = quantizePoint(point);
        return quantized ? [quantized] : [];
      });
      pointCache.set(footprint.levelId, points);
    }
    if (points.length < 3) return undefined;
    const halfWidth = footprint.widthMm / 2;
    const halfDepth = footprint.depthMm / 2;
    const bounds: BoundsMm = {
      minimumX: Math.ceil(Math.min(...points.map((point) => point.xMm)) + halfWidth - footprint.offsetXmm),
      maximumX: Math.floor(Math.max(...points.map((point) => point.xMm)) - halfWidth - footprint.offsetXmm),
      minimumY: Math.ceil(Math.min(...points.map((point) => point.yMm)) + halfDepth - footprint.offsetYmm),
      maximumY: Math.floor(Math.max(...points.map((point) => point.yMm)) - halfDepth - footprint.offsetYmm),
    };
    result = result ? {
      minimumX: Math.max(result.minimumX, bounds.minimumX),
      maximumX: Math.min(result.maximumX, bounds.maximumX),
      minimumY: Math.max(result.minimumY, bounds.minimumY),
      maximumY: Math.min(result.maximumY, bounds.maximumY),
    } : bounds;
  }
  if (!result || result.minimumX > result.maximumX || result.minimumY > result.maximumY) return undefined;
  return result;
}

function positionRelativeFootprint(center: PointMm, footprint: ResolvedRelativeFootprintMm): RectMm {
  return {
    center: {
      xMm: center.xMm + footprint.offsetXmm,
      yMm: center.yMm + footprint.offsetYmm,
    },
    widthMm: footprint.widthMm,
    depthMm: footprint.depthMm,
  };
}

function candidateAxisValues(minimum: number, maximum: number, preferred: number, step: number): number[] {
  const values = new Set<number>([
    Math.min(maximum, Math.max(minimum, preferred)),
    minimum,
    maximum,
  ]);
  const firstGridValue = Math.ceil(minimum / step) * step;
  for (let value = firstGridValue; value <= maximum; value += step) values.add(value);
  return [...values].sort((first, second) => first - second);
}

function orderedCandidateCenters(
  xValues: readonly number[],
  yValues: readonly number[],
  preferred: Readonly<PointMm>,
  maximumCount: number,
): PointMm[] {
  const candidates = yValues.flatMap((yMm) => xValues.map((xMm) => ({ xMm, yMm })));
  candidates.sort((first, second) => {
    const firstDx = first.xMm - preferred.xMm;
    const firstDy = first.yMm - preferred.yMm;
    const secondDx = second.xMm - preferred.xMm;
    const secondDy = second.yMm - preferred.yMm;
    return (firstDx * firstDx + firstDy * firstDy) - (secondDx * secondDx + secondDy * secondDy)
      || first.yMm - second.yMm
      || first.xMm - second.xMm;
  });
  return candidates.slice(0, maximumCount);
}

function candidateBlocksEntranceSightline(
  center: PointMm,
  relativeFootprints: readonly ResolvedRelativeFootprintMm[],
  views: readonly EntranceSightlineView[],
  foregroundOccluders: readonly EntranceSightlineOccluderFootprint[],
): boolean {
  if (views.length === 0) return false;
  return scoreEntranceSightlineCandidate(
    views,
    relativeFootprints.map((footprint) => {
      const positioned = positionRelativeFootprint(center, footprint);
      const halfWidth = positioned.widthMm / 2;
      const halfDepth = positioned.depthMm / 2;
      return {
        id: footprint.id,
        levelId: footprint.levelId,
        polygon: [
          { xMm: Math.round(positioned.center.xMm - halfWidth), yMm: Math.round(positioned.center.yMm - halfDepth) },
          { xMm: Math.round(positioned.center.xMm + halfWidth), yMm: Math.round(positioned.center.yMm - halfDepth) },
          { xMm: Math.round(positioned.center.xMm + halfWidth), yMm: Math.round(positioned.center.yMm + halfDepth) },
          { xMm: Math.round(positioned.center.xMm - halfWidth), yMm: Math.round(positioned.center.yMm + halfDepth) },
        ],
      };
    }),
    foregroundOccluders,
  ).blocked;
}

function rectsViolateClearance(first: RectMm, second: RectMm, clearanceMm: number): boolean {
  const separatedX = Math.abs(first.center.xMm - second.center.xMm) * 2
    >= first.widthMm + second.widthMm + clearanceMm * 2;
  const separatedY = Math.abs(first.center.yMm - second.center.yMm) * 2
    >= first.depthMm + second.depthMm + clearanceMm * 2;
  return !separatedX && !separatedY;
}

function rectPolygonMetres(rect: RectMm): Point[] {
  const halfWidth = rect.widthMm / 2;
  const halfDepth = rect.depthMm / 2;
  return [
    pointFromMm({ xMm: rect.center.xMm - halfWidth, yMm: rect.center.yMm - halfDepth }),
    pointFromMm({ xMm: rect.center.xMm + halfWidth, yMm: rect.center.yMm - halfDepth }),
    pointFromMm({ xMm: rect.center.xMm + halfWidth, yMm: rect.center.yMm + halfDepth }),
    pointFromMm({ xMm: rect.center.xMm - halfWidth, yMm: rect.center.yMm + halfDepth }),
  ];
}

function fallbackPoint(
  project: Readonly<StoreProject>,
  preferred: Readonly<Point> | undefined,
  widthMm: number | undefined,
  depthMm: number | undefined,
): Point {
  const projectWidthMm = positiveMm(project.frontage) ?? 0;
  const projectDepthMm = positiveMm(project.depth) ?? 0;
  const preferredPoint = quantizePoint(preferred) ?? {
    xMm: Math.round(projectWidthMm / 2),
    yMm: Math.round(projectDepthMm / 2),
  };
  const halfWidth = Math.min((widthMm ?? 0) / 2, projectWidthMm / 2);
  const halfDepth = Math.min((depthMm ?? 0) / 2, projectDepthMm / 2);
  return pointFromMm({
    xMm: Math.round(Math.min(projectWidthMm - halfWidth, Math.max(halfWidth, preferredPoint.xMm))),
    yMm: Math.round(Math.min(projectDepthMm - halfDepth, Math.max(halfDepth, preferredPoint.yMm))),
  });
}

function quantizePreferredCenter(project: Readonly<StoreProject>, preferred: Readonly<Point> | undefined): PointMm {
  return quantizePoint(preferred) ?? {
    xMm: Math.round((positiveMm(project.frontage) ?? 0) / 2),
    yMm: Math.round((positiveMm(project.depth) ?? 0) / 2),
  };
}

function quantizePoint(point: Readonly<Point> | undefined): PointMm | undefined {
  const xMm = metricMm(point?.x);
  const yMm = metricMm(point?.y);
  return xMm === undefined || yMm === undefined ? undefined : { xMm, yMm };
}

function metricMm(value: number | undefined): number | undefined {
  if (value === undefined || !Number.isFinite(value)) return undefined;
  const result = Math.round(value * MM_PER_METRE);
  return Math.abs(result) <= MAX_ABSOLUTE_MM ? result : undefined;
}

function positiveMm(value: number | undefined): number | undefined {
  const result = metricMm(value);
  return result !== undefined && result > 0 ? result : undefined;
}

function positiveOrZeroMm(value: number | undefined): number | undefined {
  const result = metricMm(value);
  return result !== undefined && result >= 0 ? result : undefined;
}

function pointFromMm(point: { xMm: number; yMm: number }): Point {
  return { x: point.xMm / MM_PER_METRE, y: point.yMm / MM_PER_METRE };
}

function failedPlacement(
  point: Point,
  reason: Exclude<VerticalConnectionPlacementReason, 'placed'>,
  clearanceMm: number,
  gridStepMm: number,
): VerticalConnectionPlacementResult {
  return {
    point,
    found: false,
    usedFallback: true,
    reason,
    inspectedCandidateCount: 0,
    clearanceMm,
    gridStepMm,
  };
}

/**
 * Plan occupancy (metres) of existing stairs/elevators per served level, using the same envelope
 * resolution as connection placement. Used to keep newly placed fixtures off circulation cores.
 */
export function verticalConnectionOccupancyPolygons(
  connections: readonly VerticalConnection[],
  levels: readonly Level[],
): ReadonlyMap<string, readonly Point[][]> {
  const result = new Map<string, Point[][]>();
  resolveExistingEnvelopeRects(connections, levels).forEach((rects, levelId) => {
    result.set(levelId, rects.map(rectPolygonMetres));
  });
  return result;
}
