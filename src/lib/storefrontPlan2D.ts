import type { Opening, Point, StoreProject, Wall, Zone } from '../types';
import { zonePolygon } from './geometry';
import { buildOpeningPlanGeometry, splitWallAtOpenings, type OpeningPlanGeometry } from './openingGeometry2D';
import { createFacadeEdgeId } from './facadeDesign';
import { normalizeProjectFootprintV4, resolveFootprintSetV4 } from './projectFootprintV4';

const COORDINATE_TOLERANCE_M = 0.02;
const QUANTIZED_EDGE_EPSILON_M = 0.0005;
const SHELL_CONTACT_TOLERANCE_M = 0.12;
const CORNER_CLEARANCE_M = 0.15;
const MINIMUM_OPENING_WIDTH_M = 0.6;

export type ExteriorOpeningRole = 'entrance' | 'receiving';

interface ShellEdgeStation2D {
  id: string;
  footprintSetId: string;
  regionId: string;
  sourceRegionId?: string;
  ringId: string;
  ringRole: 'outer' | 'courtyard';
  ringEdgeIndex: number;
  index: number;
  length: number;
  tangent: Point;
  start: Point;
  end: Point;
  front: boolean;
}

export interface ExteriorOpeningGap2D {
  /** Stable resolved-v4 boundary identity shared by 2D, 3D and export. */
  boundaryEdgeId?: string;
  footprintSetId?: string;
  regionId?: string;
  ringId?: string;
  ringRole?: ShellEdgeStation2D['ringRole'];
  ringEdgeIndex?: number;
  shellEdgeIndex: number;
  /** Distance in meters from the shell edge's authored start point. */
  startStation: number;
  /** Distance in meters from the shell edge's authored start point. */
  endStation: number;
  /** Legacy axis coordinate for orthogonal plans; station for an oblique edge. */
  startCoordinate: number;
  /** Legacy axis coordinate for orthogonal plans; station for an oblique edge. */
  endCoordinate: number;
  width: number;
  start: Point;
  end: Point;
}

export interface ExteriorOpeningPlan2D {
  source: 'derived' | 'authored';
  role: ExteriorOpeningRole;
  mark: `E${string}` | `R${string}`;
  zoneId: string;
  wall: Wall;
  opening: Opening;
  geometry: OpeningPlanGeometry;
  gap: ExteriorOpeningGap2D;
}

export interface ExteriorShellSegment2D {
  role: 'shell-outline-solid' | 'storefront-shell-solid';
  boundaryEdgeId: string;
  footprintSetId: string;
  regionId: string;
  ringId: string;
  ringRole: ShellEdgeStation2D['ringRole'];
  ringEdgeIndex: number;
  shellEdgeIndex: number;
  start: Point;
  end: Point;
}

export interface DeriveExteriorOpeningPlans2DInput {
  project: StoreProject;
  zones: readonly Zone[];
  walls?: readonly Wall[];
  openings?: readonly Opening[];
  levelId?: string;
}

function cleanPolygon(points: readonly Point[]): Point[] {
  const cleaned = points.filter((point, index) => {
    const previous = points[(index - 1 + points.length) % points.length];
    return Math.hypot(point.x - previous.x, point.y - previous.y) > QUANTIZED_EDGE_EPSILON_M;
  });
  return cleaned.map((point) => ({ ...point }));
}

function shellEdgeStations(project: StoreProject, levelId?: string): ShellEdgeStation2D[] {
  // A present but malformed v4 model is authoritative and must never fall back to shellPolygon.
  const normalized = normalizeProjectFootprintV4(project);
  if (!normalized.ok) return [];
  const footprintSet = levelId
    ? resolveFootprintSetV4(normalized.model, levelId)
    : normalized.model.base;
  const edges: ShellEdgeStation2D[] = [];
  let boundaryIndex = 0;
  footprintSet.regions.forEach((region) => {
    const maximumOuterY = Math.max(...region.outer.points.map((point) => point.y));
    const rings = [
      { ring: region.outer, ringRole: 'outer' as const },
      ...region.holes.map((ring) => ({ ring, ringRole: 'courtyard' as const })),
    ];
    rings.forEach(({ ring, ringRole }) => {
      const points = cleanPolygon(ring.points);
      if (points.length < 3) return;
      points.forEach((start, ringEdgeIndex) => {
        const end = points[(ringEdgeIndex + 1) % points.length];
        const dx = end.x - start.x;
        const dy = end.y - start.y;
        const length = Math.hypot(dx, dy);
        if (length <= QUANTIZED_EDGE_EPSILON_M) return;
        const tangent = { x: dx / length, y: dy / length };
        const outwardNormal = { x: tangent.y, y: -tangent.x };
        edges.push({
          id: createFacadeEdgeId(levelId ?? 'base', region.id, ring.id, start, end),
          footprintSetId: footprintSet.id,
          regionId: region.id,
          ...(region.sourceRegionId ? { sourceRegionId: region.sourceRegionId } : {}),
          ringId: ring.id,
          ringRole,
          ringEdgeIndex,
          index: boundaryIndex,
          length,
          tangent,
          start: { ...start },
          end: { ...end },
          // Courtyard faces are envelope surfaces, but never become an automatic street frontage.
          front: ringRole === 'outer'
            && outwardNormal.y > 0.25
            && Math.max(start.y, end.y) >= maximumOuterY - COORDINATE_TOLERANCE_M,
        });
        boundaryIndex += 1;
      });
    });
  });
  return edges;
}

export function hasAxisAlignedShell(project: StoreProject): boolean {
  const edges = shellEdgeStations(project);
  return edges.length >= 3 && edges.every((edge) => (
    Math.abs(edge.tangent.x) <= COORDINATE_TOLERANCE_M
    || Math.abs(edge.tangent.y) <= COORDINATE_TOLERANCE_M
  ));
}

/** Kept as a focused predicate for callers that require the legacy rectangular frontage. */
export function hasRectangularFrontShell(project: StoreProject): boolean {
  const edges = shellEdgeStations(project);
  return edges.length === 4
    && edges.filter((edge) => Math.abs(edge.tangent.y) <= COORDINATE_TOLERANCE_M).length === 2
    && edges.filter((edge) => Math.abs(edge.tangent.x) <= COORDINATE_TOLERANCE_M).length === 2;
}

function intervalOverlap(startA: number, endA: number, startB: number, endB: number): number {
  return Math.max(0, Math.min(endA, endB) - Math.max(startA, startB));
}

function stationForPoint(edge: ShellEdgeStation2D, point: Point): number {
  return (point.x - edge.start.x) * edge.tangent.x + (point.y - edge.start.y) * edge.tangent.y;
}

function distanceFromEdgeLine(edge: ShellEdgeStation2D, point: Point): number {
  return Math.abs((point.x - edge.start.x) * edge.tangent.y - (point.y - edge.start.y) * edge.tangent.x);
}

function pointAtStation(edge: ShellEdgeStation2D, station: number): Point {
  return {
    x: edge.start.x + edge.tangent.x * station,
    y: edge.start.y + edge.tangent.y * station,
  };
}

function zoneContacts(edge: ShellEdgeStation2D, zone: Zone): Array<{ start: number; end: number }> {
  const points = cleanPolygon(zonePolygon(zone));
  const contacts: Array<{ start: number; end: number }> = [];
  points.forEach((start, index) => {
    const end = points[(index + 1) % points.length];
    if (distanceFromEdgeLine(edge, start) > SHELL_CONTACT_TOLERANCE_M || distanceFromEdgeLine(edge, end) > SHELL_CONTACT_TOLERANCE_M) return;
    const first = stationForPoint(edge, start);
    const second = stationForPoint(edge, end);
    const contactStart = Math.max(0, Math.min(first, second));
    const contactEnd = Math.min(edge.length, Math.max(first, second));
    if (contactEnd - contactStart > COORDINATE_TOLERANCE_M) contacts.push({ start: contactStart, end: contactEnd });
  });
  contacts.sort((first, second) => first.start - second.start || first.end - second.end);
  const merged: Array<{ start: number; end: number }> = [];
  contacts.forEach((contact) => {
    const previous = merged.at(-1);
    if (previous && contact.start <= previous.end + COORDINATE_TOLERANCE_M) {
      previous.end = Math.max(previous.end, contact.end);
    } else {
      merged.push({ ...contact });
    }
  });
  return merged;
}

function wallIntervalOnEdge(wall: Wall, edge: ShellEdgeStation2D): { start: number; end: number } | null {
  const tolerance = Math.max(SHELL_CONTACT_TOLERANCE_M, wall.thickness / 2 + COORDINATE_TOLERANCE_M);
  if (distanceFromEdgeLine(edge, wall.start) > tolerance || distanceFromEdgeLine(edge, wall.end) > tolerance) return null;
  const first = stationForPoint(edge, wall.start);
  const second = stationForPoint(edge, wall.end);
  return { start: Math.min(first, second), end: Math.max(first, second) };
}

function fitOpeningInterval(edge: ShellEdgeStation2D, contact: { start: number; end: number }, role: ExteriorOpeningRole): { start: number; end: number } | null {
  const clearance = Math.min(CORNER_CLEARANCE_M, Math.max(0, (edge.length - MINIMUM_OPENING_WIDTH_M) / 2));
  const usableStart = clearance;
  const usableEnd = edge.length - clearance;
  // MLIT's 2025 architectural design standard recommends a 1.2 m clear width and an
  // automatic door for a principal exterior entrance; service access keeps 0.9 m.
  const minimumPreferredWidth = role === 'entrance' ? 1.2 : 0.9;
  const width = Math.min(usableEnd - usableStart, Math.max(minimumPreferredWidth, contact.end - contact.start));
  if (width < MINIMUM_OPENING_WIDTH_M) return null;
  const contactCenter = (contact.start + contact.end) / 2;
  const center = Math.min(usableEnd - width / 2, Math.max(usableStart + width / 2, contactCenter));
  return { start: center - width / 2, end: center + width / 2 };
}

function planForOpening(
  source: ExteriorOpeningPlan2D['source'],
  role: ExteriorOpeningRole,
  mark: ExteriorOpeningPlan2D['mark'],
  zone: Zone,
  edge: ShellEdgeStation2D,
  wall: Wall,
  opening: Opening,
): ExteriorOpeningPlan2D | null {
  const geometry = buildOpeningPlanGeometry(wall, opening);
  if (!geometry) return null;
  const first = stationForPoint(edge, geometry.placement.start);
  const second = stationForPoint(edge, geometry.placement.end);
  const startStation = Math.max(0, Math.min(edge.length, Math.min(first, second)));
  const endStation = Math.max(0, Math.min(edge.length, Math.max(first, second)));
  if (endStation - startStation <= COORDINATE_TOLERANCE_M) return null;
  const firstPoint = pointAtStation(edge, startStation);
  const secondPoint = pointAtStation(edge, endStation);
  const horizontal = Math.abs(edge.tangent.y) <= COORDINATE_TOLERANCE_M;
  const vertical = Math.abs(edge.tangent.x) <= COORDINATE_TOLERANCE_M;
  const firstCoordinate = horizontal ? firstPoint.x : vertical ? firstPoint.y : startStation;
  const secondCoordinate = horizontal ? secondPoint.x : vertical ? secondPoint.y : endStation;
  const startCoordinate = Math.min(firstCoordinate, secondCoordinate);
  const endCoordinate = Math.max(firstCoordinate, secondCoordinate);
  const compatibilityStart = firstCoordinate <= secondCoordinate ? firstPoint : secondPoint;
  const compatibilityEnd = firstCoordinate <= secondCoordinate ? secondPoint : firstPoint;
  return {
    source,
    role,
    mark,
    zoneId: zone.id,
    wall,
    opening,
    geometry,
    gap: {
      boundaryEdgeId: edge.id,
      footprintSetId: edge.footprintSetId,
      regionId: edge.regionId,
      ringId: edge.ringId,
      ringRole: edge.ringRole,
      ringEdgeIndex: edge.ringEdgeIndex,
      shellEdgeIndex: edge.index,
      startStation,
      endStation,
      startCoordinate,
      endCoordinate,
      width: endStation - startStation,
      start: compatibilityStart,
      end: compatibilityEnd,
    },
  };
}

function deriveForZone(
  project: StoreProject,
  zone: Zone,
  role: ExteriorOpeningRole,
  mark: ExteriorOpeningPlan2D['mark'],
  edges: ShellEdgeStation2D[],
  walls: readonly Wall[],
  openings: readonly Opening[],
): ExteriorOpeningPlan2D | null {
  const candidates = edges.flatMap((edge) => {
    return zoneContacts(edge, zone).map((contact) => ({ edge, contact, overlap: contact.end - contact.start }));
  }).sort((first, second) => {
    const firstPriority = role === 'entrance' ? (first.edge.front ? 0 : 1) : (first.edge.front ? 1 : 0);
    const secondPriority = role === 'entrance' ? (second.edge.front ? 0 : 1) : (second.edge.front ? 1 : 0);
    return firstPriority - secondPriority
      || second.overlap - first.overlap
      || first.edge.index - second.edge.index
      || first.contact.start - second.contact.start;
  });
  for (const { edge, contact } of candidates) {
    const desired = fitOpeningInterval(edge, contact, role);
    if (!desired) continue;
    const matchingWalls = walls.filter((wall) => {
      if (wall.levelId !== zone.levelId) return false;
      const interval = wallIntervalOnEdge(wall, edge);
      return Boolean(interval && intervalOverlap(interval.start, interval.end, desired.start, desired.end) > COORDINATE_TOLERANCE_M);
    }).sort((first, second) => first.id.localeCompare(second.id));
    for (const wall of matchingWalls) {
      for (const opening of openings
        .filter((candidate) => candidate.hostWallId === wall.id)
        .sort((first, second) => first.id.localeCompare(second.id))) {
        const geometry = buildOpeningPlanGeometry(wall, opening);
        if (!geometry) continue;
        const first = stationForPoint(edge, geometry.placement.start);
        const second = stationForPoint(edge, geometry.placement.end);
        if (intervalOverlap(Math.min(first, second), Math.max(first, second), desired.start, desired.end) <= COORDINATE_TOLERANCE_M) continue;
        return planForOpening('authored', role, mark, zone, edge, wall, opening);
      }
    }
    if (matchingWalls.length > 0) return null;

    const wall: Wall = {
      id: `derived-${role}-wall-${zone.id}`,
      name: role === 'entrance' ? '外周ファサード' : '外周搬入口壁',
      levelId: zone.levelId,
      start: { ...edge.start },
      end: { ...edge.end },
      thickness: 0.16,
      height: Math.max(0.2, project.ceilingHeight),
      baseOffset: 0,
      phase: 'new',
      locked: true,
    };
    const desiredCenterPoint = pointAtStation(edge, (desired.start + desired.end) / 2);
    const opening: Opening = {
      id: `derived-${role}-opening-${zone.id}`,
      name: role === 'entrance' ? '自動引戸' : '搬入口サービス引戸',
      kind: 'door',
      hostWallId: wall.id,
      offset: Math.hypot(desiredCenterPoint.x - wall.start.x, desiredCenterPoint.y - wall.start.y),
      width: desired.end - desired.start,
      height: Math.max(0.1, Math.min(role === 'entrance' ? 2.3 : 2.4, wall.height - 0.12)),
      sillHeight: 0,
      handing: 'left',
      operation: 'sliding',
      opensToward: 'positive-normal',
      leafCount: 2,
      locked: true,
    };
    if (!splitWallAtOpenings(wall, [opening])) return null;
    return planForOpening('derived', role, mark, zone, edge, wall, opening);
  }
  return null;
}

/**
 * Derives transient entrance/receiving openings from arbitrary straight shell-edge contacts without
 * mutating the authored document. Entrance wins shared frontage; receiving prefers a
 * rear/side edge. Existing collinear wall openings are reused and solid walls suppress
 * generation, preventing duplicate exterior construction.
 */
export function deriveExteriorOpeningPlans2D({
  project,
  zones,
  walls = [],
  openings = [],
  levelId,
}: DeriveExteriorOpeningPlans2DInput): ExteriorOpeningPlan2D[] {
  const edges = shellEdgeStations(project, levelId);
  if (edges.length === 0) return [];
  const candidates = zones
    .filter((zone) => (!levelId || zone.levelId === levelId) && (zone.kind === 'entrance' || zone.kind === 'receiving'))
    .sort((first, second) => (first.kind === 'entrance' ? 0 : 1) - (second.kind === 'entrance' ? 0 : 1)
      || first.id.localeCompare(second.id));
  const counters: Record<ExteriorOpeningRole, number> = { entrance: 0, receiving: 0 };
  const results: ExteriorOpeningPlan2D[] = [];
  candidates.forEach((zone) => {
    const role: ExteriorOpeningRole = zone.kind === 'entrance' ? 'entrance' : 'receiving';
    counters[role] += 1;
    const prefix = role === 'entrance' ? 'E' : 'R';
    const mark = `${prefix}${String(counters[role]).padStart(2, '0')}` as ExteriorOpeningPlan2D['mark'];
    const plan = deriveForZone(project, zone, role, mark, edges, walls, openings);
    if (!plan) return;
    const overlapsExisting = results.some((existing) => (
      (existing.gap.boundaryEdgeId && plan.gap.boundaryEdgeId
        ? existing.gap.boundaryEdgeId === plan.gap.boundaryEdgeId
        : existing.gap.shellEdgeIndex === plan.gap.shellEdgeIndex)
      && intervalOverlap(existing.gap.startStation, existing.gap.endStation, plan.gap.startStation, plan.gap.endStation) > COORDINATE_TOLERANCE_M
    ));
    if (!overlapsExisting) results.push(plan);
  });
  return results;
}

/** Compatibility helper for consumers interested only in the customer entrance. */
export function deriveStorefrontPlan2D(input: DeriveExteriorOpeningPlans2DInput): ExteriorOpeningPlan2D | null {
  return deriveExteriorOpeningPlans2D(input).find((plan) => plan.role === 'entrance') ?? null;
}

export function buildExteriorShellSegments2D(
  project: StoreProject,
  plans: readonly ExteriorOpeningPlan2D[],
  levelId?: string,
): ExteriorShellSegment2D[] {
  const edges = shellEdgeStations(project, levelId);
  if (edges.length === 0) return [];
  return edges.flatMap((edge): ExteriorShellSegment2D[] => {
    const cuts = plans
      .filter((plan) => plan.gap.boundaryEdgeId
        ? plan.gap.boundaryEdgeId === edge.id
        : plan.gap.shellEdgeIndex === edge.index)
      .map((plan) => ({ start: plan.gap.startStation, end: plan.gap.endStation }))
      .sort((first, second) => first.start - second.start);
    const provenance = {
      boundaryEdgeId: edge.id,
      footprintSetId: edge.footprintSetId,
      regionId: edge.regionId,
      ringId: edge.ringId,
      ringRole: edge.ringRole,
      ringEdgeIndex: edge.ringEdgeIndex,
      shellEdgeIndex: edge.index,
    };
    if (cuts.length === 0) return [{ role: 'shell-outline-solid', ...provenance, start: edge.start, end: edge.end }];
    const merged: Array<{ start: number; end: number }> = [];
    cuts.forEach((cut) => {
      const previous = merged.at(-1);
      if (previous && cut.start <= previous.end + COORDINATE_TOLERANCE_M) previous.end = Math.max(previous.end, cut.end);
      else merged.push({ ...cut });
    });
    const solids: Array<{ start: number; end: number }> = [];
    let cursor = 0;
    merged.forEach((cut) => {
      if (cut.start - cursor > COORDINATE_TOLERANCE_M) solids.push({ start: cursor, end: cut.start });
      cursor = Math.max(cursor, cut.end);
    });
    if (edge.length - cursor > COORDINATE_TOLERANCE_M) solids.push({ start: cursor, end: edge.length });
    return solids.map((solid) => ({
      role: 'storefront-shell-solid',
      ...provenance,
      start: pointAtStation(edge, solid.start),
      end: pointAtStation(edge, solid.end),
    }));
  });
}
