import type { FootprintSetV4, Opening, Point, StoreProject, Wall, Zone } from '../types';
import { shellPolygon } from './geometry';
import { normalizeProjectFootprintV4, resolveFootprintSetV4 } from './projectFootprintV4';
import { buildOpeningPlanGeometry } from './openingGeometry2D';
import {deriveExteriorOpeningPlans2D,type ExteriorOpeningPlan2D} from './storefrontPlan2D';

export const EXTERIOR_SHELL_THICKNESS_M = 0.16;
export function storeyHeightForScene(height: number): number {
  return Number.isFinite(height) && height > 0 ? height : 3;
}

export type ExteriorEdge3D = Readonly<{
  index: number;
  length: number;
  tangent: Readonly<{ x: number; y: number }>;
  start: Readonly<{ x: number; y: number }>;
  end: Readonly<{ x: number; y: number }>;
}>;

export function exteriorEdges3D(project: StoreProject): ExteriorEdge3D[] {
  const raw = shellPolygon(project);
  const points = raw.filter((point, index) => {
    const previous = raw[(index - 1 + raw.length) % raw.length];
    return Math.hypot(point.x - previous.x, point.y - previous.y) > 0.02;
  });
  const edges: ExteriorEdge3D[] = [];
  for (let index = 0; index < points.length; index += 1) {
    const start = points[index];
    const end = points[(index + 1) % points.length];
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const length = Math.hypot(dx, dy);
    if (length <= 0.02) continue;
    edges.push({
      index,
      length,
      tangent: { x: dx / length, y: dy / length },
      start,
      end,
    });
  }
  return edges;
}

export function footprintBoundaryEdges3D(footprintSet: FootprintSetV4): ExteriorEdge3D[] {
  const edges: ExteriorEdge3D[] = [];
  let edgeIndex = 0;
  footprintSet.regions.forEach((region) => {
    [region.outer, ...region.holes].forEach((ring) => {
      const points = ring.points.filter((point, index) => {
        const previous = ring.points[(index - 1 + ring.points.length) % ring.points.length];
        return Math.hypot(point.x - previous.x, point.y - previous.y) > 0.02;
      });
      points.forEach((start, index) => {
        const end = points[(index + 1) % points.length];
        const dx = end.x - start.x;
        const dy = end.y - start.y;
        const length = Math.hypot(dx, dy);
        if (length <= 0.02) return;
        edges.push({
          index: edgeIndex,
          length,
          tangent: { x: dx / length, y: dy / length },
          start,
          end,
        });
        edgeIndex += 1;
      });
    });
  });
  return edges;
}

function footprintBoundaryWallIds3D(
  footprintSet: FootprintSetV4,
  walls: readonly Wall[],
): Set<string> {
  const edges = footprintBoundaryEdges3D(footprintSet);
  return new Set(walls
    .filter((wall) => edges.some((edge) => wallIntervalOnExteriorEdge3D(wall, edge)))
    .map((wall) => wall.id));
}

function intervalOverlap3D(firstStart: number, firstEnd: number, secondStart: number, secondEnd: number): number {
  return Math.max(0, Math.min(firstEnd, secondEnd) - Math.max(firstStart, secondStart));
}

export function wallIntervalOnExteriorEdge3D(
  wall: Wall,
  edge: ExteriorEdge3D,
): Readonly<{ start: number; end: number }> | null {
  const tolerance = Math.max(0.12, wall.thickness / 2 + 0.02);
  const distanceFromLine = (point: Readonly<{ x: number; y: number }>) => (
    Math.abs((point.x - edge.start.x) * edge.tangent.y - (point.y - edge.start.y) * edge.tangent.x)
  );
  if (distanceFromLine(wall.start) > tolerance || distanceFromLine(wall.end) > tolerance) return null;
  const station = (point: Readonly<{ x: number; y: number }>) => (
    (point.x - edge.start.x) * edge.tangent.x + (point.y - edge.start.y) * edge.tangent.y
  );
  const start = Math.min(station(wall.start), station(wall.end));
  const end = Math.max(station(wall.start), station(wall.end));
  return intervalOverlap3D(start, end, 0, edge.length) > 0.02 ? { start, end } : null;
}

function pointOnExteriorEdge3D(edge: ExteriorEdge3D, station: number): { x: number; y: number } {
  return {
    x: edge.start.x + edge.tangent.x * station,
    y: edge.start.y + edge.tangent.y * station,
  };
}

/**
 * Treat every authored wall collinear with a shell edge as one physical shell owner. All of
 * its openings become supplemental cuts/portals, so suppressing the coincident authored solid
 * never drops a W/D opening that happens to share an E/R host.
 */
function deriveExteriorAuthoredOpeningPlans3D(
  project: StoreProject,
  walls: readonly Wall[],
  openings: readonly Opening[],
  semanticPlans: readonly ExteriorOpeningPlan2D[],
  boundaryEdges: readonly ExteriorEdge3D[] = exteriorEdges3D(project),
): Readonly<{ wallIds: Set<string>; openingPlans: ExteriorOpeningPlan2D[] }> {
  const edges = boundaryEdges;
  const wallIds = new Set<string>();
  const openingPlans: ExteriorOpeningPlan2D[] = [];
  if (edges.length === 0) return { wallIds, openingPlans };
  const semanticByOpeningId = new Map(semanticPlans.map((plan) => [plan.opening.id, plan]));
  walls.forEach((wall) => {
    const edge = edges.find((candidate) => wallIntervalOnExteriorEdge3D(wall, candidate));
    if (!edge) return;
    wallIds.add(wall.id);
    openings.filter((opening) => opening.hostWallId === wall.id).forEach((opening) => {
      const semanticPlan = semanticByOpeningId.get(opening.id);
      if (semanticPlan) {
        openingPlans.push(semanticPlan);
        return;
      }
      const geometry = buildOpeningPlanGeometry(wall, opening);
      if (!geometry) return;
      const station = (point: Readonly<{ x: number; y: number }>) => (
        (point.x - edge.start.x) * edge.tangent.x + (point.y - edge.start.y) * edge.tangent.y
      );
      const first = station(geometry.placement.start);
      const second = station(geometry.placement.end);
      const startStation = Math.max(0, Math.min(edge.length, Math.min(first, second)));
      const endStation = Math.max(0, Math.min(edge.length, Math.max(first, second)));
      if (endStation - startStation <= 0.02) return;
      const firstPoint = pointOnExteriorEdge3D(edge, startStation);
      const secondPoint = pointOnExteriorEdge3D(edge, endStation);
      const horizontal = Math.abs(edge.tangent.y) <= 0.02;
      const vertical = Math.abs(edge.tangent.x) <= 0.02;
      const firstCoordinate = horizontal ? firstPoint.x : vertical ? firstPoint.y : startStation;
      const secondCoordinate = horizontal ? secondPoint.x : vertical ? secondPoint.y : endStation;
      const startCoordinate = Math.min(firstCoordinate, secondCoordinate);
      const endCoordinate = Math.max(firstCoordinate, secondCoordinate);
      const compatibilityStart = firstCoordinate <= secondCoordinate ? firstPoint : secondPoint;
      const compatibilityEnd = firstCoordinate <= secondCoordinate ? secondPoint : firstPoint;
      openingPlans.push({
        source: 'authored',
        role: 'entrance',
        mark: `E-${opening.id}`,
        zoneId: `authored-exterior-${opening.id}`,
        wall,
        opening,
        geometry,
        gap: {
          shellEdgeIndex: edge.index,
          startStation,
          endStation,
          startCoordinate,
          endCoordinate,
          width: endStation - startStation,
          start: compatibilityStart,
          end: compatibilityEnd,
        },
      });
    });
  });
  return { wallIds, openingPlans };
}

function uniqueExteriorOpeningPlans3D(plans: readonly ExteriorOpeningPlan2D[]): ExteriorOpeningPlan2D[] {
  const unique = new Map<string, ExteriorOpeningPlan2D>();
  plans.forEach((plan) => {
    if (!unique.has(plan.opening.id)) unique.set(plan.opening.id, plan);
  });
  return [...unique.values()];
}

export type ResolvedLegacyShell3D = Point[] | null | undefined;

/**
 * `undefined` keeps the historical frontage/depth rectangle branch, an array keeps the historical
 * single-ring opening branch, and `null` means the resolved level contains regions/holes that
 * cannot be represented by one legacy shell.
 */
function resolvedLegacyShellPolygon3D(
  project: StoreProject,
  footprintSet: FootprintSetV4 | undefined,
): ResolvedLegacyShell3D {
  if (!footprintSet) return project.shellPolygon;
  if (footprintSet.regions.length !== 1 || footprintSet.regions[0].holes.length !== 0) return null;
  const points = footprintSet.regions[0].outer.points;
  if (!project.shellPolygon && ringMatchesDefaultRectangle3D(points, project)) return undefined;
  return points.map((point) => ({ ...point }));
}

function ringMatchesDefaultRectangle3D(
  points: readonly Point[],
  project: Pick<StoreProject, 'frontage' | 'depth'>,
): boolean {
  if (points.length !== 4) return false;
  const token = (point: Point) => `${Math.round(point.x * 1_000)},${Math.round(point.y * 1_000)}`;
  const actual = new Set(points.map(token));
  const expected = [
    { x: 0, y: 0 },
    { x: project.frontage, y: 0 },
    { x: project.frontage, y: project.depth },
    { x: 0, y: project.depth },
  ].map(token);
  const followsPerimeter = points.every((point, index) => {
    const next = points[(index + 1) % points.length];
    return Math.round(point.x * 1_000) === Math.round(next.x * 1_000)
      || Math.round(point.y * 1_000) === Math.round(next.y * 1_000);
  });
  return followsPerimeter && actual.size === 4 && expected.every((point) => actual.has(point));
}

// Exact owner determination shared by the renderer and the non-mutating reference readout.
export function deriveExteriorShellOwnership({project,levelId,zones,walls,openings}: {
  project:StoreProject; levelId:string; zones:readonly Zone[]; walls:readonly Wall[]; openings:readonly Opening[];
}) {
  const normalizedFootprint = project.footprint ? normalizeProjectFootprintV4(project) : null;
  const footprintSet = normalizedFootprint?.ok
    ? resolveFootprintSetV4(normalizedFootprint.model, levelId)
    : undefined;
  const invalidAuthoritativeFootprint = normalizedFootprint !== null && !normalizedFootprint.ok;
  const resolvedLegacyShell = invalidAuthoritativeFootprint
    ? null
    : resolvedLegacyShellPolygon3D(project, footprintSet);
  const hasLegacyPolygonShell = Array.isArray(resolvedLegacyShell);
  const hasComplexFootprint = resolvedLegacyShell === null;
  const legacyShellProject: StoreProject = hasLegacyPolygonShell
    ? { ...project, shellPolygon: resolvedLegacyShell.map((point) => ({ ...point })) }
    : project;
  const wallHeight = storeyHeightForScene(project.ceilingHeight);
  const wallThickness = EXTERIOR_SHELL_THICKNESS_M;
  // Complex shells use the same exterior-opening plan as the 2D editor/export. Derive this
  // independently of visibility/LOD so editing-fast and an opening-layer toggle cannot heal the
  // physical wall gap. Authored exterior walls are represented by the shell below, then reused
  // only as opening hosts to avoid coincident wall solids and z-fighting.
  const authoritativeExteriorOpeningPlans = invalidAuthoritativeFootprint
    ? []
    : deriveExteriorOpeningPlans2D({ project, zones, walls, openings, levelId });
  const footprintBoundaryEdges = hasComplexFootprint && footprintSet ? footprintBoundaryEdges3D(footprintSet) : [];
  const exteriorAuthoredArchitecture = invalidAuthoritativeFootprint
    ? { wallIds: new Set<string>(), openingPlans: [] as ExteriorOpeningPlan2D[] }
    : hasLegacyPolygonShell
      ? deriveExteriorAuthoredOpeningPlans3D(legacyShellProject, walls, openings, authoritativeExteriorOpeningPlans)
      : hasComplexFootprint && footprintSet
        ? deriveExteriorAuthoredOpeningPlans3D(project, walls, openings, authoritativeExteriorOpeningPlans, footprintBoundaryEdges)
        : deriveExteriorAuthoredOpeningPlans3D(project, walls, openings, authoritativeExteriorOpeningPlans, exteriorEdges3D(project));
  const exteriorOpeningPlans = authoritativeExteriorOpeningPlans;
  const exteriorOpeningPlans3D = uniqueExteriorOpeningPlans3D([
    ...exteriorOpeningPlans,
    ...exteriorAuthoredArchitecture.openingPlans,
  ]);
  // The default rectangular shell has a dedicated wall-splitting branch, but its zone-derived
  // entrance still needs the same deterministic opening plan as polygon shells so facade cladding
  // cannot cover the clear portal. Complex multi-region footprints use their resolved boundary
  // plans above, keeping shell cuts, facade segmentation, the 2D opening semantics and GLB aligned.
  const facadeBoundaryEdges = invalidAuthoritativeFootprint
    ? []
    : hasComplexFootprint && footprintSet
      ? footprintBoundaryEdges3D(footprintSet)
      : exteriorEdges3D(hasLegacyPolygonShell ? legacyShellProject : project);
  const exteriorAuthoredWallIds = new Set(exteriorAuthoredArchitecture.wallIds);
  if (hasComplexFootprint && footprintSet) {
    footprintBoundaryWallIds3D(footprintSet, walls).forEach((wallId) => exteriorAuthoredWallIds.add(wallId));
  }
  exteriorOpeningPlans
    .filter((plan) => plan.source === 'authored')
    .forEach((plan) => exteriorAuthoredWallIds.add(plan.wall.id));
  return {
    normalizedFootprint, footprintSet, invalidAuthoritativeFootprint, resolvedLegacyShell, hasLegacyPolygonShell,
    hasComplexFootprint, legacyShellProject, wallHeight, wallThickness, exteriorOpeningPlans3D, facadeBoundaryEdges,
    exteriorAuthoredWallIds,
  };
}
