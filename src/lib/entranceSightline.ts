import type {
  Level,
  Obstacle,
  Opening,
  Point,
  StoreProject,
  VerticalConnection,
  Wall,
  Zone,
  ZoneKind,
} from '../types';
import {
  orientedSegmentRect,
  pointInPolygon,
  pointInProjectFootprint,
  polygonIntersectionArea,
  zoneCentroid,
  zonePolygon,
} from './geometry';
import { deriveExteriorOpeningPlans2D, type ExteriorOpeningPlan2D } from './storefrontPlan2D';
import { deriveVerticalConnectionDesign, resolveVerticalLevelFootprints } from './verticalCirculationDesign';

const MM_PER_METRE = 1_000;
const FULL_TURN_MILLIDEGREES = 360_000;
const MAX_ABSOLUTE_MM = 10_000_000;
const POSITIVE_AREA_MM2 = 1;
const RAY_SAMPLE_STEP_MILLIDEGREES = 500;

export const ENTRANCE_SIGHTLINE_POLICY = {
  viewpointHeightMm: 1_600,
  rangeMm: 5_000,
  halfAngleMilliDegrees: 22_500,
  ruleId: 'entrance.sightline.service-core',
  positiveEvidenceRuleId: 'entrance.sightline.focus-zone',
} as const;

export interface EntranceSightlinePointMm {
  xMm: number;
  yMm: number;
}

export interface EntranceSightlineView {
  id: string;
  levelId: string;
  entranceZoneId: string;
  entranceOpeningId: string;
  entranceMark: string;
  entranceSource: ExteriorOpeningPlan2D['source'];
  principal: boolean;
  origin: EntranceSightlinePointMm;
  directionMilliDegrees: number;
  viewpointHeightMm: number;
  rangeMm: number;
  halfAngleMilliDegrees: number;
  cone: readonly [EntranceSightlinePointMm, EntranceSightlinePointMm, EntranceSightlinePointMm];
}

export type EntranceSightlineBlockerType = 'vertical-connection' | 'wall' | 'obstacle' | 'zone';

export interface EntranceSightlineSourceSelection {
  type: EntranceSightlineBlockerType;
  id: string;
  relatedIds?: string[];
}

export interface EntranceSightlineDiagnostic {
  id: string;
  severity: 'warning';
  category: 'experience';
  ruleId: typeof ENTRANCE_SIGHTLINE_POLICY.ruleId;
  levelId: string;
  entranceSightlineId: string;
  entranceZoneId: string;
  entranceOpeningId: string;
  blocker: {
    type: EntranceSightlineBlockerType;
    id: string;
    role: 'elevator-core' | 'solid-wall' | 'physical-obstacle' | 'opaque-service-zone';
    name: string;
  };
  sourceSelection: EntranceSightlineSourceSelection;
  /** First obstruction along the primary ray or the nearest sampled ray, in integer mm. */
  occlusionDistanceMm: number;
  /** Signed angle from the entrance primary axis, in integer millidegrees. */
  occlusionAngleMilliDegrees: number;
  occludedAreaMm2: number;
  intersectsPrimaryAxis: boolean;
}

export interface EntranceSightlinePositiveEvidence {
  id: string;
  ruleId: typeof ENTRANCE_SIGHTLINE_POLICY.positiveEvidenceRuleId;
  levelId: string;
  entranceSightlineId: string;
  entranceZoneId: string;
  focusZoneId: string;
  focusZoneKind: ZoneKind;
  focusZoneName: string;
  distanceMm: number;
  angleMilliDegrees: number;
  visibleAreaMm2: number;
}

export interface EntranceSightlineAnalysis {
  views: EntranceSightlineView[];
  diagnostics: EntranceSightlineDiagnostic[];
  positiveEvidence: EntranceSightlinePositiveEvidence[];
}

export interface EntranceSightlineInput {
  project: Readonly<StoreProject>;
  zones: readonly Zone[];
  walls?: readonly Wall[];
  openings?: readonly Opening[];
  obstacles?: readonly Obstacle[];
  levels?: readonly Level[];
  verticalConnections?: readonly VerticalConnection[];
  levelId?: string;
}

interface SightlineBlocker {
  type: EntranceSightlineBlockerType;
  id: string;
  role: EntranceSightlineDiagnostic['blocker']['role'];
  name: string;
  levelId: string;
  polygons: EntranceSightlinePointMm[][];
}

interface PolygonOcclusion {
  occludedAreaMm2: number;
  intersectsPrimaryAxis: boolean;
  distanceMm: number;
  angleMilliDegrees: number;
}

interface SightlineRayHit {
  angleMilliDegrees: number;
  distanceMm: number;
}

interface BlockerVisibilityProfile {
  blocker: SightlineBlocker;
  rawOcclusion: PolygonOcclusion;
  sampledHits: SightlineRayHit[];
  visibleHits: SightlineRayHit[];
}

export interface EntranceSightlineCandidateFootprint {
  id: string;
  levelId: string;
  polygon: readonly EntranceSightlinePointMm[];
}

/** Existing opaque geometry used to decide whether a candidate is actually visible from an entrance. */
export interface EntranceSightlineOccluderFootprint extends EntranceSightlineCandidateFootprint {
  /** Deterministic tie-break identity when two surfaces quantize to the same ray distance. */
  occluderKey: string;
}

export interface EntranceSightlineCandidateScore {
  blocked: boolean;
  entranceSightlineIds: string[];
  occludedAreaMm2: number;
  intersectsPrimaryAxis: boolean;
}

const OPAQUE_SERVICE_KINDS = new Set<ZoneKind>([
  'service',
  'storage',
  'staff',
  'office',
  'receiving',
  'restroom',
  'kitchen',
]);

const FOCUS_ZONE_KINDS = new Set<ZoneKind>([
  'sales',
  'display',
  'dining',
  'checkout',
  'produce',
  'deli',
  'dairy',
  'frozen',
]);

/**
 * Resolves every authored or zone-derived customer entrance into a stable integer-mm view cone.
 * The opening centre remains the canonical eye position; the inward normal is selected from the
 * entrance zone first and the level footprint second, so oblique facades and courtyards do not
 * depend on a global +Y/-Y convention.
 */
export function deriveEntranceSightlineViews(input: EntranceSightlineInput): EntranceSightlineView[] {
  const plans = deriveExteriorOpeningPlans2D({
    project: input.project as StoreProject,
    zones: input.zones,
    walls: input.walls,
    openings: input.openings,
    levelId: input.levelId,
  }).filter((plan) => plan.role === 'entrance');
  const zoneById = new Map(input.zones.map((zone) => [zone.id, zone]));
  const ordered = [...plans].sort((first, second) => compareEntrancePlans(first, second, zoneById));
  const principalByLevel = new Set<string>();
  const markCounterByLevel = new Map<string, number>();
  return ordered.flatMap((plan): EntranceSightlineView[] => {
    const zone = zoneById.get(plan.zoneId);
    if (!zone) return [];
    const origin = midpointMm(plan.gap.start, plan.gap.end);
    const directionMilliDegrees = resolveInwardDirectionMilliDegrees(input.project, zone, plan, origin);
    const cone = coneFor(origin, directionMilliDegrees);
    const principal = !principalByLevel.has(zone.levelId);
    principalByLevel.add(zone.levelId);
    const markIndex = (markCounterByLevel.get(zone.levelId) ?? 0) + 1;
    markCounterByLevel.set(zone.levelId, markIndex);
    return [{
      id: `esv_${fnv1a(`${zone.levelId}|${zone.id}|${plan.opening.id}|${origin.xMm}|${origin.yMm}|${directionMilliDegrees}`)}`,
      levelId: zone.levelId,
      entranceZoneId: zone.id,
      entranceOpeningId: plan.opening.id,
      entranceMark: `E${String(markIndex).padStart(2, '0')}`,
      entranceSource: plan.source,
      principal,
      origin,
      directionMilliDegrees,
      viewpointHeightMm: ENTRANCE_SIGHTLINE_POLICY.viewpointHeightMm,
      rangeMm: ENTRANCE_SIGHTLINE_POLICY.rangeMm,
      halfAngleMilliDegrees: ENTRANCE_SIGHTLINE_POLICY.halfAngleMilliDegrees,
      cone,
    }];
  });
}

/** Pure, deterministic entrance-experience audit. Inputs are never mutated. */
export function analyzeEntranceSightlines(input: EntranceSightlineInput): EntranceSightlineAnalysis {
  const views = deriveEntranceSightlineViews(input);
  const blockers = resolveBlockers(input);
  const diagnostics = views.flatMap((view) => {
    const visibility = resolveFrontmostBlockerVisibility(
      view,
      blockers.filter((blocker) => blocker.levelId === view.levelId),
    );
    return visibility.flatMap((profile): EntranceSightlineDiagnostic[] => {
      const occlusion = visibleOcclusion(profile);
      if (!occlusion) return [];
      const blocker = profile.blocker;
      return [{
        id: `esd_${fnv1a(`${ENTRANCE_SIGHTLINE_POLICY.ruleId}|${view.id}|${blocker.type}|${blocker.id}`)}`,
        severity: 'warning',
        category: 'experience',
        ruleId: ENTRANCE_SIGHTLINE_POLICY.ruleId,
        levelId: view.levelId,
        entranceSightlineId: view.id,
        entranceZoneId: view.entranceZoneId,
        entranceOpeningId: view.entranceOpeningId,
        blocker: {
          type: blocker.type,
          id: blocker.id,
          role: blocker.role,
          name: blocker.name,
        },
        sourceSelection: { type: blocker.type, id: blocker.id },
        occlusionDistanceMm: occlusion.distanceMm,
        occlusionAngleMilliDegrees: occlusion.angleMilliDegrees,
        occludedAreaMm2: occlusion.occludedAreaMm2,
        intersectsPrimaryAxis: occlusion.intersectsPrimaryAxis,
      }];
    });
  });
  const positiveEvidence = views.flatMap((view) => input.zones
    .filter((zone) => zone.levelId === view.levelId && FOCUS_ZONE_KINDS.has(zone.kind))
    .flatMap((zone): EntranceSightlinePositiveEvidence[] => {
      const polygon = quantizePolygon(zonePolygon(zone));
      if (!polygon) return [];
      const occlusion = polygonOcclusion(view, polygon);
      if (!occlusion) return [];
      return [{
        id: `ese_${fnv1a(`${ENTRANCE_SIGHTLINE_POLICY.positiveEvidenceRuleId}|${view.id}|${zone.id}`)}`,
        ruleId: ENTRANCE_SIGHTLINE_POLICY.positiveEvidenceRuleId,
        levelId: view.levelId,
        entranceSightlineId: view.id,
        entranceZoneId: view.entranceZoneId,
        focusZoneId: zone.id,
        focusZoneKind: zone.kind,
        focusZoneName: zone.name,
        distanceMm: occlusion.distanceMm,
        angleMilliDegrees: occlusion.angleMilliDegrees,
        visibleAreaMm2: occlusion.occludedAreaMm2,
      }];
    }));
  return {
    views,
    diagnostics: diagnostics.sort((first, second) => first.id.localeCompare(second.id)),
    positiveEvidence: positiveEvidence.sort((first, second) => first.id.localeCompare(second.id)),
  };
}

/**
 * Scores already-safe connector candidates. A zero-obstruction candidate always wins over an
 * obstructing one; callers retain their existing safety and proximity order when every candidate
 * blocks an entrance cone.
 */
export function scoreEntranceSightlineCandidate(
  views: readonly EntranceSightlineView[],
  footprints: readonly EntranceSightlineCandidateFootprint[],
  foregroundOccluders: readonly EntranceSightlineOccluderFootprint[] = [],
): EntranceSightlineCandidateScore {
  const entranceIds = new Set<string>();
  let occludedAreaMm2 = 0;
  let intersectsPrimaryAxis = false;
  views.forEach((view) => {
    const candidates = footprints.filter((footprint) => footprint.levelId === view.levelId);
    const foreground = foregroundOccluders.filter((footprint) => footprint.levelId === view.levelId);
    const angles = sampledRayAngles(view);
    const candidateHits = angles.flatMap((angleMilliDegrees): SightlineRayHit[] => {
      const distanceMm = nearestFootprintRayDistance(view, angleMilliDegrees, candidates);
      const foregroundDistanceMm = nearestFootprintRayDistance(view, angleMilliDegrees, foreground);
      if (distanceMm === undefined || (foregroundDistanceMm !== undefined && foregroundDistanceMm <= distanceMm)) return [];
      return [{ angleMilliDegrees, distanceMm }];
    });
    const viewBlocked = candidateHits.length > 0;
    if (viewBlocked) {
      const rawAreaMm2 = candidates.reduce((sum, footprint) => sum + Math.max(0, Math.round(polygonIntersectionArea(
        view.cone.map(mmPointToMetres),
        footprint.polygon.map(mmPointToMetres),
      ) * 1_000_000)), 0);
      const allCandidateHitCount = angles.filter((angle) => nearestFootprintRayDistance(view, angle, candidates) !== undefined).length;
      occludedAreaMm2 += visibleAreaShare(rawAreaMm2, candidateHits.length, allCandidateHitCount);
      intersectsPrimaryAxis ||= candidateHits.some((hit) => hit.angleMilliDegrees === 0);
    }
    if (viewBlocked) entranceIds.add(view.id);
  });
  return {
    blocked: entranceIds.size > 0,
    entranceSightlineIds: [...entranceIds].sort(),
    occludedAreaMm2,
    intersectsPrimaryAxis,
  };
}

/**
 * Converts the same blocker source-truth used by analysis into placement foreground masks. The
 * output remains integer-mm and does not expose analysis-only roles or mutable source entities.
 */
export function deriveEntranceSightlineOccluderFootprints(
  input: EntranceSightlineInput,
): EntranceSightlineOccluderFootprint[] {
  return resolveBlockers(input).flatMap((blocker) => blocker.polygons.map((polygon, polygonIndex) => ({
    id: `${blocker.type}:${blocker.id}:${polygonIndex}`,
    occluderKey: blockerStableKey(blocker),
    levelId: blocker.levelId,
    polygon: polygon.map((point) => ({ ...point })),
  }))).sort((first, second) => (
    first.levelId.localeCompare(second.levelId)
    || first.occluderKey.localeCompare(second.occluderKey)
    || first.id.localeCompare(second.id)
  ));
}

function compareEntrancePlans(
  first: ExteriorOpeningPlan2D,
  second: ExteriorOpeningPlan2D,
  zoneById: ReadonlyMap<string, Zone>,
): number {
  const firstZone = zoneById.get(first.zoneId);
  const secondZone = zoneById.get(second.zoneId);
  return (firstZone?.levelId ?? '').localeCompare(secondZone?.levelId ?? '')
    || (first.source === 'authored' ? 0 : 1) - (second.source === 'authored' ? 0 : 1)
    || Number(Boolean(secondZone?.required)) - Number(Boolean(firstZone?.required))
    || second.gap.width - first.gap.width
    || first.zoneId.localeCompare(second.zoneId)
    || first.opening.id.localeCompare(second.opening.id);
}

function resolveInwardDirectionMilliDegrees(
  project: Readonly<StoreProject>,
  zone: Zone,
  plan: ExteriorOpeningPlan2D,
  origin: EntranceSightlinePointMm,
): number {
  const dx = plan.gap.end.x - plan.gap.start.x;
  const dy = plan.gap.end.y - plan.gap.start.y;
  const length = Math.hypot(dx, dy);
  const zoneShape = zonePolygon(zone);
  const centroid = zoneCentroid(zone);
  if (length <= 0.001) return angleMilliDegrees(centroid.x * MM_PER_METRE - origin.xMm, centroid.y * MM_PER_METRE - origin.yMm);
  const normals = [
    { x: -dy / length, y: dx / length },
    { x: dy / length, y: -dx / length },
  ];
  const originMetres = mmPointToMetres(origin);
  const ranked = normals.map((normal, index) => {
    const probe = { x: originMetres.x + normal.x * 0.25, y: originMetres.y + normal.y * 0.25 };
    const inZone = pointInPolygon(probe, zoneShape, 0.002);
    const inProject = pointInProjectFootprint(probe, project as StoreProject, zone.levelId, 0.002);
    const towardZone = normal.x * (centroid.x - originMetres.x) + normal.y * (centroid.y - originMetres.y);
    return { normal, index, inZone, inProject, towardZone };
  }).sort((first, second) => (
    Number(second.inZone) - Number(first.inZone)
    || Number(second.inProject) - Number(first.inProject)
    || second.towardZone - first.towardZone
    || first.index - second.index
  ));
  return angleMilliDegrees(ranked[0].normal.x, ranked[0].normal.y);
}

function coneFor(
  origin: EntranceSightlinePointMm,
  directionMilliDegrees: number,
): readonly [EntranceSightlinePointMm, EntranceSightlinePointMm, EntranceSightlinePointMm] {
  const left = pointOnRay(origin, directionMilliDegrees - ENTRANCE_SIGHTLINE_POLICY.halfAngleMilliDegrees, ENTRANCE_SIGHTLINE_POLICY.rangeMm);
  const right = pointOnRay(origin, directionMilliDegrees + ENTRANCE_SIGHTLINE_POLICY.halfAngleMilliDegrees, ENTRANCE_SIGHTLINE_POLICY.rangeMm);
  return [origin, left, right];
}

function resolveBlockers(input: EntranceSightlineInput): SightlineBlocker[] {
  const blockers: SightlineBlocker[] = [];
  const hostWallIdsByEntranceLevel = new Map<string, Set<string>>();
  deriveExteriorOpeningPlans2D({
    project: input.project as StoreProject,
    zones: input.zones,
    walls: input.walls,
    openings: input.openings,
    levelId: input.levelId,
  }).filter((plan) => plan.role === 'entrance').forEach((plan) => {
    const levelId = input.zones.find((zone) => zone.id === plan.zoneId)?.levelId;
    if (!levelId) return;
    const ids = hostWallIdsByEntranceLevel.get(levelId) ?? new Set<string>();
    ids.add(plan.wall.id);
    hostWallIdsByEntranceLevel.set(levelId, ids);
  });

  [...(input.verticalConnections ?? [])]
    .filter((connection) => connection.kind === 'elevator')
    .sort((first, second) => first.id.localeCompare(second.id))
    .forEach((connection) => {
      const result = deriveVerticalConnectionDesign(connection, input.levels ?? []);
      if (!result.ok) return;
      const byLevel = new Map<string, EntranceSightlinePointMm[][]>();
      resolveVerticalLevelFootprints([result.design]).forEach((footprint) => {
        if (input.levelId && footprint.levelId !== input.levelId) return;
        const polygons = byLevel.get(footprint.levelId) ?? [];
        polygons.push(footprint.footprint.polygon.map((point) => ({ xMm: point.xMm, yMm: point.yMm })));
        byLevel.set(footprint.levelId, polygons);
      });
      [...byLevel.entries()].sort(([first], [second]) => first.localeCompare(second)).forEach(([levelId, polygons]) => blockers.push({
        type: 'vertical-connection',
        id: connection.id,
        role: 'elevator-core',
        name: connection.name,
        levelId,
        polygons,
      }));
    });

  [...(input.walls ?? [])]
    .filter((wall) => (
      wall.phase !== 'demolish'
      && (!input.levelId || wall.levelId === input.levelId)
      && !hostWallIdsByEntranceLevel.get(wall.levelId)?.has(wall.id)
    ))
    .sort((first, second) => first.id.localeCompare(second.id))
    .forEach((wall) => {
      const polygons = solidWallPolygonsAtEyeHeight(wall, input.openings ?? []);
      if (polygons.length === 0) return;
      blockers.push({
        type: 'wall',
        id: wall.id,
        role: 'solid-wall',
        name: wall.name,
        levelId: wall.levelId,
        polygons,
      });
    });

  [...(input.obstacles ?? [])]
    .filter((obstacle) => (
      !['door', 'window'].includes(obstacle.kind)
      && (!input.levelId || obstacle.levelId === input.levelId)
    ))
    .sort((first, second) => first.id.localeCompare(second.id))
    .forEach((obstacle) => {
      const polygon = quantizePolygon(rectanglePolygon(obstacle));
      if (!polygon) return;
      blockers.push({
        type: 'obstacle',
        id: obstacle.id,
        role: 'physical-obstacle',
        name: obstacle.name,
        levelId: obstacle.levelId,
        polygons: [polygon],
      });
    });

  [...input.zones]
    .filter((zone) => (
      (!input.levelId || zone.levelId === input.levelId)
      && isOpaqueServiceZone(zone)
    ))
    .sort((first, second) => first.id.localeCompare(second.id))
    .forEach((zone) => {
      const polygon = quantizePolygon(zonePolygon(zone));
      if (!polygon) return;
      blockers.push({
        type: 'zone',
        id: zone.id,
        role: 'opaque-service-zone',
        name: zone.name,
        levelId: zone.levelId,
        polygons: [polygon],
      });
    });
  return blockers.sort((first, second) => (
    first.levelId.localeCompare(second.levelId)
    || first.type.localeCompare(second.type)
    || first.id.localeCompare(second.id)
  ));
}

function isOpaqueServiceZone(zone: Zone): boolean {
  if (OPAQUE_SERVICE_KINDS.has(zone.kind)) return true;
  return /(?:back\s*-?\s*yard|storage|service|boh|バックヤード|倉庫|作業室)/iu.test(`${zone.name} ${zone.notes}`);
}

function solidWallPolygonsAtEyeHeight(wall: Wall, openings: readonly Opening[]): EntranceSightlinePointMm[][] {
  const eye = ENTRANCE_SIGHTLINE_POLICY.viewpointHeightMm;
  const wallBottom = metricMm(wall.baseOffset);
  const wallTop = metricMm(wall.baseOffset + wall.height);
  if (wallBottom === undefined || wallTop === undefined || eye < wallBottom || eye > wallTop) return [];
  const start = quantizePoint(wall.start);
  const end = quantizePoint(wall.end);
  const thicknessMm = positiveMm(wall.thickness);
  if (!start || !end || thicknessMm === undefined) return [];
  const lengthMm = Math.round(Math.hypot(end.xMm - start.xMm, end.yMm - start.yMm));
  if (lengthMm <= 0) return [];
  const cuts = openings
    .filter((opening) => opening.hostWallId === wall.id)
    .flatMap((opening) => {
      const bottom = metricMm(wall.baseOffset + opening.sillHeight);
      const top = metricMm(wall.baseOffset + opening.sillHeight + opening.height);
      if (bottom === undefined || top === undefined || eye < bottom || eye > top) return [];
      const center = metricMm(opening.offset);
      const width = positiveMm(opening.width);
      if (center === undefined || width === undefined) return [];
      return [{ start: Math.max(0, center - width / 2), end: Math.min(lengthMm, center + width / 2) }];
    })
    .filter((cut) => cut.end - cut.start > 0)
    .sort((first, second) => first.start - second.start || first.end - second.end);
  const merged: Array<{ start: number; end: number }> = [];
  cuts.forEach((cut) => {
    const previous = merged.at(-1);
    if (previous && cut.start <= previous.end) previous.end = Math.max(previous.end, cut.end);
    else merged.push({ ...cut });
  });
  const solids: Array<{ start: number; end: number }> = [];
  let cursor = 0;
  merged.forEach((cut) => {
    if (cut.start > cursor) solids.push({ start: cursor, end: cut.start });
    cursor = Math.max(cursor, cut.end);
  });
  if (cursor < lengthMm) solids.push({ start: cursor, end: lengthMm });
  const ux = (end.xMm - start.xMm) / lengthMm;
  const uy = (end.yMm - start.yMm) / lengthMm;
  return solids.flatMap((solid): EntranceSightlinePointMm[][] => {
    const polygon = quantizePolygon(orientedSegmentRect(
      { x: (start.xMm + ux * solid.start) / MM_PER_METRE, y: (start.yMm + uy * solid.start) / MM_PER_METRE },
      { x: (start.xMm + ux * solid.end) / MM_PER_METRE, y: (start.yMm + uy * solid.end) / MM_PER_METRE },
      thicknessMm / MM_PER_METRE,
    ));
    return polygon ? [polygon] : [];
  });
}

/**
 * Resolves visibility once for the whole level. Every 0.5 degree ray is owned exclusively by the
 * nearest blocker; equal integer-mm distances use a stable source key instead of input order.
 */
function resolveFrontmostBlockerVisibility(
  view: EntranceSightlineView,
  blockers: readonly SightlineBlocker[],
): BlockerVisibilityProfile[] {
  const angles = sampledRayAngles(view);
  const profiles = blockers.flatMap((blocker): BlockerVisibilityProfile[] => {
    const rawOcclusion = combineOcclusions(view, blocker.polygons);
    if (!rawOcclusion) return [];
    const sampledHits = angles.flatMap((angleMilliDegrees): SightlineRayHit[] => {
      const distanceMm = nearestPolygonRayDistance(view, angleMilliDegrees, blocker.polygons);
      return distanceMm === undefined ? [] : [{ angleMilliDegrees, distanceMm }];
    });
    return sampledHits.length === 0 ? [] : [{ blocker, rawOcclusion, sampledHits, visibleHits: [] }];
  });
  angles.forEach((angleMilliDegrees) => {
    const candidates = profiles.flatMap((profile) => {
      const hit = profile.sampledHits.find((candidate) => candidate.angleMilliDegrees === angleMilliDegrees);
      return hit ? [{ profile, hit }] : [];
    }).sort((first, second) => (
      first.hit.distanceMm - second.hit.distanceMm
      || blockerStableKey(first.profile.blocker).localeCompare(blockerStableKey(second.profile.blocker))
    ));
    const winner = candidates[0];
    if (winner) winner.profile.visibleHits.push(winner.hit);
  });
  return profiles
    .filter((profile) => profile.visibleHits.length > 0)
    .sort((first, second) => blockerStableKey(first.blocker).localeCompare(blockerStableKey(second.blocker)));
}

function visibleOcclusion(profile: BlockerVisibilityProfile): PolygonOcclusion | undefined {
  if (profile.visibleHits.length === 0 || profile.sampledHits.length === 0) return undefined;
  const ordered = [...profile.visibleHits].sort((first, second) => (
    first.distanceMm - second.distanceMm
    || Math.abs(first.angleMilliDegrees) - Math.abs(second.angleMilliDegrees)
    || first.angleMilliDegrees - second.angleMilliDegrees
  ));
  const primary = profile.visibleHits.find((hit) => hit.angleMilliDegrees === 0);
  const representative = primary ?? ordered[0];
  return {
    occludedAreaMm2: visibleAreaShare(
      profile.rawOcclusion.occludedAreaMm2,
      profile.visibleHits.length,
      profile.sampledHits.length,
    ),
    intersectsPrimaryAxis: Boolean(primary),
    distanceMm: representative.distanceMm,
    angleMilliDegrees: primary ? 0 : representative.angleMilliDegrees,
  };
}

function visibleAreaShare(rawAreaMm2: number, visibleHitCount: number, allHitCount: number): number {
  if (visibleHitCount <= 0 || allHitCount <= 0) return 0;
  return Math.max(POSITIVE_AREA_MM2, Math.round(rawAreaMm2 * visibleHitCount / allHitCount));
}

function sampledRayAngles(view: EntranceSightlineView): number[] {
  const angles = new Set<number>([0, -view.halfAngleMilliDegrees, view.halfAngleMilliDegrees]);
  for (
    let relative = -view.halfAngleMilliDegrees;
    relative <= view.halfAngleMilliDegrees;
    relative += RAY_SAMPLE_STEP_MILLIDEGREES
  ) angles.add(relative);
  return [...angles].sort((first, second) => first - second);
}

function blockerStableKey(blocker: Pick<SightlineBlocker, 'type' | 'id'>): string {
  return `${blocker.type}:${blocker.id}`;
}

function nearestPolygonRayDistance(
  view: EntranceSightlineView,
  relativeAngleMilliDegrees: number,
  polygons: readonly (readonly EntranceSightlinePointMm[])[],
): number | undefined {
  const distances = polygons.flatMap((polygon): number[] => {
    const distance = firstRayIntersectionDistanceMm(
      view.origin,
      view.directionMilliDegrees + relativeAngleMilliDegrees,
      view.rangeMm,
      polygon,
    );
    return distance === undefined ? [] : [distance];
  });
  return distances.length > 0 ? Math.min(...distances) : undefined;
}

function nearestFootprintRayDistance(
  view: EntranceSightlineView,
  relativeAngleMilliDegrees: number,
  footprints: readonly EntranceSightlineCandidateFootprint[],
): number | undefined {
  return nearestPolygonRayDistance(
    view,
    relativeAngleMilliDegrees,
    footprints.map((footprint) => footprint.polygon),
  );
}

function combineOcclusions(
  view: EntranceSightlineView,
  polygons: readonly EntranceSightlinePointMm[][],
): PolygonOcclusion | undefined {
  const hits = polygons.flatMap((polygon) => {
    const value = polygonOcclusion(view, polygon);
    return value ? [value] : [];
  });
  if (hits.length === 0) return undefined;
  hits.sort((first, second) => (
    Number(second.intersectsPrimaryAxis) - Number(first.intersectsPrimaryAxis)
    || first.distanceMm - second.distanceMm
    || Math.abs(first.angleMilliDegrees) - Math.abs(second.angleMilliDegrees)
  ));
  return {
    occludedAreaMm2: hits.reduce((sum, hit) => sum + hit.occludedAreaMm2, 0),
    intersectsPrimaryAxis: hits.some((hit) => hit.intersectsPrimaryAxis),
    distanceMm: Math.min(...hits.map((hit) => hit.distanceMm)),
    angleMilliDegrees: hits[0].angleMilliDegrees,
  };
}

function polygonOcclusion(
  view: EntranceSightlineView,
  polygon: readonly EntranceSightlinePointMm[],
): PolygonOcclusion | undefined {
  if (polygon.length < 3) return undefined;
  const coneArea = polygonIntersectionArea(
    view.cone.map(mmPointToMetres),
    polygon.map(mmPointToMetres),
  );
  const occludedAreaMm2 = Math.max(0, Math.round(coneArea * 1_000_000));
  const primaryDistance = firstRayIntersectionDistanceMm(view.origin, view.directionMilliDegrees, view.rangeMm, polygon);
  if (occludedAreaMm2 < POSITIVE_AREA_MM2 && primaryDistance === undefined) return undefined;
  const rayHits: Array<{ distanceMm: number; angleMilliDegrees: number }> = [];
  for (
    let relative = -view.halfAngleMilliDegrees;
    relative <= view.halfAngleMilliDegrees;
    relative += RAY_SAMPLE_STEP_MILLIDEGREES
  ) {
    const distanceMm = firstRayIntersectionDistanceMm(
      view.origin,
      view.directionMilliDegrees + relative,
      view.rangeMm,
      polygon,
    );
    if (distanceMm !== undefined) rayHits.push({ distanceMm, angleMilliDegrees: relative });
  }
  polygon.forEach((point) => {
    const relative = normalizeSignedAngleMilliDegrees(
      angleMilliDegrees(point.xMm - view.origin.xMm, point.yMm - view.origin.yMm) - view.directionMilliDegrees,
    );
    if (Math.abs(relative) > view.halfAngleMilliDegrees) return;
    const distanceMm = firstRayIntersectionDistanceMm(
      view.origin,
      view.directionMilliDegrees + relative,
      view.rangeMm,
      polygon,
    );
    if (distanceMm !== undefined) rayHits.push({ distanceMm, angleMilliDegrees: relative });
  });
  if (primaryDistance !== undefined) rayHits.push({ distanceMm: primaryDistance, angleMilliDegrees: 0 });
  rayHits.sort((first, second) => (
    first.distanceMm - second.distanceMm
    || Math.abs(first.angleMilliDegrees) - Math.abs(second.angleMilliDegrees)
    || first.angleMilliDegrees - second.angleMilliDegrees
  ));
  const fallback = nearestPointOnPolygon(view.origin, polygon);
  const first = rayHits[0] ?? {
    distanceMm: Math.min(view.rangeMm, Math.max(0, Math.round(fallback.distanceMm))),
    angleMilliDegrees: Math.max(
      -view.halfAngleMilliDegrees,
      Math.min(
        view.halfAngleMilliDegrees,
        normalizeSignedAngleMilliDegrees(angleMilliDegrees(
          fallback.point.xMm - view.origin.xMm,
          fallback.point.yMm - view.origin.yMm,
        ) - view.directionMilliDegrees),
      ),
    ),
  };
  return {
    occludedAreaMm2,
    intersectsPrimaryAxis: primaryDistance !== undefined,
    distanceMm: first.distanceMm,
    angleMilliDegrees: primaryDistance !== undefined ? 0 : first.angleMilliDegrees,
  };
}

function firstRayIntersectionDistanceMm(
  origin: EntranceSightlinePointMm,
  directionMilliDegrees: number,
  rangeMm: number,
  polygon: readonly EntranceSightlinePointMm[],
): number | undefined {
  if (pointInPolygon(mmPointToMetres(origin), polygon.map(mmPointToMetres), 0.000001)) return 0;
  const radians = directionMilliDegrees / 1_000 * Math.PI / 180;
  const ray = { x: Math.cos(radians), y: Math.sin(radians) };
  let nearest = Number.POSITIVE_INFINITY;
  polygon.forEach((edgeStart, index) => {
    const edgeEnd = polygon[(index + 1) % polygon.length];
    const edge = { x: edgeEnd.xMm - edgeStart.xMm, y: edgeEnd.yMm - edgeStart.yMm };
    const offset = { x: edgeStart.xMm - origin.xMm, y: edgeStart.yMm - origin.yMm };
    const denominator = cross(ray, edge);
    if (Math.abs(denominator) <= 1e-9) {
      if (Math.abs(cross(offset, ray)) > 1e-6) return;
      [edgeStart, edgeEnd].forEach((point) => {
        const projection = (point.xMm - origin.xMm) * ray.x + (point.yMm - origin.yMm) * ray.y;
        if (projection >= -0.001 && projection <= rangeMm + 0.001) nearest = Math.min(nearest, Math.max(0, projection));
      });
      return;
    }
    const distance = cross(offset, edge) / denominator;
    const edgeRatio = cross(offset, ray) / denominator;
    if (distance >= -0.001 && distance <= rangeMm + 0.001 && edgeRatio >= -0.000001 && edgeRatio <= 1.000001) {
      nearest = Math.min(nearest, Math.max(0, distance));
    }
  });
  return Number.isFinite(nearest) ? Math.round(nearest) : undefined;
}

function nearestPointOnPolygon(
  origin: EntranceSightlinePointMm,
  polygon: readonly EntranceSightlinePointMm[],
): { point: EntranceSightlinePointMm; distanceMm: number } {
  let best = polygon[0] ?? origin;
  let bestDistance = Number.POSITIVE_INFINITY;
  polygon.forEach((start, index) => {
    const end = polygon[(index + 1) % polygon.length];
    const dx = end.xMm - start.xMm;
    const dy = end.yMm - start.yMm;
    const denominator = dx * dx + dy * dy;
    const ratio = denominator <= 0 ? 0 : Math.max(0, Math.min(1, (
      (origin.xMm - start.xMm) * dx + (origin.yMm - start.yMm) * dy
    ) / denominator));
    const point = { xMm: Math.round(start.xMm + dx * ratio), yMm: Math.round(start.yMm + dy * ratio) };
    const distance = Math.hypot(point.xMm - origin.xMm, point.yMm - origin.yMm);
    if (distance < bestDistance) {
      best = point;
      bestDistance = distance;
    }
  });
  return { point: best, distanceMm: bestDistance };
}

function rectanglePolygon(rectangle: Pick<Obstacle, 'x' | 'y' | 'width' | 'depth'>): Point[] {
  return [
    { x: rectangle.x, y: rectangle.y },
    { x: rectangle.x + rectangle.width, y: rectangle.y },
    { x: rectangle.x + rectangle.width, y: rectangle.y + rectangle.depth },
    { x: rectangle.x, y: rectangle.y + rectangle.depth },
  ];
}

function midpointMm(first: Point, second: Point): EntranceSightlinePointMm {
  return {
    xMm: Math.round((first.x + second.x) * MM_PER_METRE / 2),
    yMm: Math.round((first.y + second.y) * MM_PER_METRE / 2),
  };
}

function pointOnRay(
  origin: EntranceSightlinePointMm,
  directionMilliDegrees: number,
  distanceMm: number,
): EntranceSightlinePointMm {
  const radians = directionMilliDegrees / 1_000 * Math.PI / 180;
  return {
    xMm: Math.round(origin.xMm + Math.cos(radians) * distanceMm),
    yMm: Math.round(origin.yMm + Math.sin(radians) * distanceMm),
  };
}

function angleMilliDegrees(dx: number, dy: number): number {
  if (Math.abs(dx) <= 1e-9 && Math.abs(dy) <= 1e-9) return 0;
  return normalizeUnsignedAngleMilliDegrees(Math.round(Math.atan2(dy, dx) * 180 / Math.PI * 1_000));
}

function normalizeUnsignedAngleMilliDegrees(value: number): number {
  return ((value % FULL_TURN_MILLIDEGREES) + FULL_TURN_MILLIDEGREES) % FULL_TURN_MILLIDEGREES;
}

function normalizeSignedAngleMilliDegrees(value: number): number {
  const normalized = normalizeUnsignedAngleMilliDegrees(value);
  return normalized > FULL_TURN_MILLIDEGREES / 2 ? normalized - FULL_TURN_MILLIDEGREES : normalized;
}

function quantizePolygon(points: readonly Point[]): EntranceSightlinePointMm[] | undefined {
  const quantized = points.map(quantizePoint);
  return quantized.every((point): point is EntranceSightlinePointMm => point !== undefined) && quantized.length >= 3
    ? quantized
    : undefined;
}

function quantizePoint(point: Readonly<Point>): EntranceSightlinePointMm | undefined {
  const xMm = metricMm(point.x);
  const yMm = metricMm(point.y);
  return xMm === undefined || yMm === undefined ? undefined : { xMm, yMm };
}

function metricMm(value: number): number | undefined {
  if (!Number.isFinite(value)) return undefined;
  const result = Math.round(value * MM_PER_METRE);
  return Math.abs(result) <= MAX_ABSOLUTE_MM ? result : undefined;
}

function positiveMm(value: number): number | undefined {
  const result = metricMm(value);
  return result !== undefined && result > 0 ? result : undefined;
}

function mmPointToMetres(point: EntranceSightlinePointMm): Point {
  return { x: point.xMm / MM_PER_METRE, y: point.yMm / MM_PER_METRE };
}

function cross(first: { x: number; y: number }, second: { x: number; y: number }): number {
  return first.x * second.y - first.y * second.x;
}

function fnv1a(value: string): string {
  let hash = 0x811c9dc5;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(36);
}
