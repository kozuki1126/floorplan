import type { Opening, OpeningKind, Point, StoreProject, Wall, Zone, ZoneKind } from '../types';
import { polygonInsidePolygon, projectFootprintRegions, shellPolygon } from '../lib/geometry';
import { buildOpeningPlanGeometry, placeOpeningOnWall } from '../lib/openingGeometry2D';
import {
  buildPlanTopology2D,
  planPointFromMillimeters,
  planTopologySpaceKey,
  type PlanTopologyBoundary2D,
  type PlanTopologyBoundaryOwner2D,
  type BuildPlanTopologyOptions2D,
  type PlanTopology2D,
  type PlanTopologySpace2D,
  type PlanTopologyIssue2D,
  type PlanTopologyZoneInput2D,
  type QuantizedPlanPoint2D,
} from '../lib/planTopology2D';

/** Template zones that need real architectural separation rather than a visual-only partition. */
export const ARCHITECTURALLY_ENCLOSED_ZONE_KINDS = Object.freeze([
  'kitchen',
  'storage',
  'restroom',
  'circulation',
  'staff',
  'office',
  'fitting',
  'receiving',
] as const satisfies readonly ZoneKind[]);

const ENCLOSED_KINDS = new Set<ZoneKind>(ARCHITECTURALLY_ENCLOSED_ZONE_KINDS);
const MILLIMETERS_PER_METER = 1_000;
const WALL_THICKNESS_METERS = 0.12;
const WALL_END_CLEARANCE_MM = 100;
const SAMPLE_OFFSET_MM = 60;

type Axis = 'horizontal' | 'vertical';
type BoundarySide = 'top' | 'right' | 'bottom' | 'left';

interface NormalizedRectZone {
  roomKey: string;
  levelId: string;
  kind: ZoneKind;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  enclosed: boolean;
}

interface BoundaryClaim {
  lineKey: string;
  levelId: string;
  axis: Axis;
  fixed: number;
  from: number;
  to: number;
  roomKey: string;
  side: BoundarySide;
}

interface BoundaryOwner {
  roomKey: string;
  side: BoundarySide;
}

interface AtomicWall {
  key: string;
  levelId: string;
  axis: Axis;
  fixed: number;
  from: number;
  to: number;
  owners: BoundaryOwner[];
}

interface OpeningCandidate {
  atom: AtomicWall;
  owner: BoundaryOwner;
  room: NormalizedRectZone;
  score: number;
  desiredKind: OpeningKind;
  desiredWidthMm: number;
  opensToward: NonNullable<Opening['opensToward']>;
  preferredHanding: Opening['handing'];
}

export interface GeneratedRoomConnection {
  /** Stable geometry-derived key; deliberately independent of Zone.id/uid(). */
  roomKey: string;
  levelId: string;
  zoneKind: ZoneKind;
  openingIds: string[];
}

export interface GeneratedZoneArchitecture {
  walls: Wall[];
  openings: Opening[];
  roomConnections: GeneratedRoomConnection[];
  /** Stable ownership metadata used by integration and QA to verify shared-wall connectivity. */
  wallRoomKeys: Record<string, string[]>;
  /** Invalid authored rings or complexity limits that make topology generation unsafe. */
  topologyIssues?: PlanTopologyIssue2D[];
}

export interface ZoneArchitectureTopologyRequest2D {
  zones: readonly PlanTopologyZoneInput2D[];
  options: BuildPlanTopologyOptions2D;
}

export interface GenerateZoneArchitectureOptions2D {
  /** Result of building `buildZoneArchitectureTopologyRequest2D(project, zones)`. */
  precomputedTopology?: PlanTopology2D;
}

/** Canonical request used by both the synchronous generator and the asynchronous Worker lane. */
export function buildZoneArchitectureTopologyRequest2D(
  project: StoreProject,
  zones: readonly Zone[],
): ZoneArchitectureTopologyRequest2D {
  return { zones, options: { cutters: shellTopologyCutters(project, zones) } };
}

export function zoneArchitectureNeedsPlanTopology2D(project: StoreProject, zones: readonly Zone[]): boolean {
  return projectShellNeedsTopology(project)
    || zones.some((zone) => zone.polygon && zone.polygon.length >= 3 && !zonePolygonIsEquivalentRectangle(zone));
}

/** Converts rectangular templates and freeform zone topology into physical partitions/openings. */
export function generateZoneArchitecture(
  project: StoreProject,
  zones: readonly Zone[],
  options: GenerateZoneArchitectureOptions2D = {},
): GeneratedZoneArchitecture {
  // Preserve the established rectangular template output exactly. As soon as an authored polygon
  // or non-rectangular shell participates, every zone is adapted through the same boundary
  // topology; axis-aligned ids and candidate tie-breaks remain legacy-compatible below.
  if (zoneArchitectureNeedsPlanTopology2D(project, zones)) {
    return generateTopologyZoneArchitecture(project, zones, options.precomputedTopology);
  }
  const normalized = normalizeRectZones(zones);
  const rooms = normalized.filter((zone) => zone.enclosed);
  const accessibleRestroomKeys = new Set(zones
    .filter(isAccessibleRestroomZone)
    .map(zoneArchitectureRoomKey));
  if (rooms.length === 0) return { walls: [], openings: [], roomConnections: [], wallRoomKeys: {} };

  const atoms = buildAtomicWalls(project, normalized, rooms);
  const walls = atoms.map((atom, index) => wallFromAtom(atom, project, index));
  const wallByAtomKey = new Map(atoms.map((atom, index) => [atom.key, walls[index]] as const));
  const wallById = new Map(walls.map((wall) => [wall.id, wall]));
  const wallIndexById = new Map(walls.map((wall, index) => [wall.id, index] as const));
  const wallRoomKeys = Object.fromEntries(atoms.map((atom, index) => [walls[index].id, atom.owners.map((owner) => owner.roomKey).sort()]));
  const provisionalOpenings: Opening[] = [];
  const connectionIds = new Map<string, Set<string>>(rooms.map((room) => [room.roomKey, new Set<string>()]));

  rooms.forEach((room) => {
    const candidates = openingCandidatesForRoom(project, room, atoms, normalized);
    let assigned: Opening | undefined;
    for (const candidate of candidates) {
      const wall = wallByAtomKey.get(candidate.atom.key);
      if (!wall) continue;
      const existing = provisionalOpenings.find((opening) => opening.hostWallId === wall.id);
      if (existing) {
        assigned = existing;
        break;
      }
      assigned = openingForCandidate(candidate, wall);
      if (assigned) {
        provisionalOpenings.push(assigned);
        break;
      }
    }

    // A malformed/narrow input should still remain editable. The fallback uses the longest room
    // boundary and shrinks only when a standard 900 mm leaf physically cannot fit.
    if (!assigned) {
      const fallbackAtom = atoms
        .filter((atom) => atom.owners.some((owner) => owner.roomKey === room.roomKey))
        .sort((a, b) => (b.to - b.from) - (a.to - a.from) || a.key.localeCompare(b.key))[0];
      const fallbackWall = fallbackAtom ? wallByAtomKey.get(fallbackAtom.key) : undefined;
      if (fallbackAtom && fallbackWall) {
        assigned = provisionalOpenings.find((opening) => opening.hostWallId === fallbackWall.id)
          ?? openingForCandidate({
            atom: fallbackAtom,
            owner: fallbackAtom.owners.find((owner) => owner.roomKey === room.roomKey)!,
            room,
            score: Number.MAX_SAFE_INTEGER,
            desiredKind: 'door',
            desiredWidthMm: 900,
            ...openingSemanticsForBoundary(
              room,
              fallbackAtom,
              fallbackAtom.owners.find((owner) => owner.roomKey === room.roomKey)!.side,
            ),
          }, fallbackWall, true);
        if (assigned && !provisionalOpenings.includes(assigned)) provisionalOpenings.push(assigned);
      }
    }
    if (assigned && accessibleRestroomKeys.has(room.roomKey)) {
      const host = wallById.get(assigned.hostWallId);
      if (host) applyAccessibleRestroomDoorPolicy(host, assigned);
    }
    if (assigned) connectionIds.get(room.roomKey)?.add(assigned.id);
  });

  const openings = provisionalOpenings
    .sort((a, b) => {
      const wallOrder = (wallIndexById.get(a.hostWallId) ?? Number.MAX_SAFE_INTEGER)
        - (wallIndexById.get(b.hostWallId) ?? Number.MAX_SAFE_INTEGER);
      return wallOrder || a.offset - b.offset || a.id.localeCompare(b.id);
    });
  let doorMark = 0;
  let passageMark = 0;
  openings.forEach((opening) => {
    if (opening.kind === 'passage') opening.name = `P-${String(++passageMark).padStart(2, '0')}`;
    else opening.name = `D-${String(++doorMark).padStart(2, '0')}`;
  });

  // Shared-wall openings connect every owner of that single host wall; this prevents the common
  // failure where two coincident walls render one door from only one room side.
  openings.forEach((opening) => {
    (wallRoomKeys[opening.hostWallId] ?? []).forEach((roomKey) => connectionIds.get(roomKey)?.add(opening.id));
  });

  const roomConnections = rooms.map((room) => ({
    roomKey: room.roomKey,
    levelId: room.levelId,
    zoneKind: room.kind,
    openingIds: [...(connectionIds.get(room.roomKey) ?? [])].sort(),
  }));

  return { walls, openings, roomConnections, wallRoomKeys };
}

/** Stable room identity for tests/integration; excludes random source ids and display names. */
export function zoneArchitectureRoomKey(zone: Pick<Zone, 'levelId' | 'kind' | 'x' | 'y' | 'width' | 'depth' | 'polygon'>): string {
  if (zone.polygon && zone.polygon.length >= 3 && !zonePolygonIsEquivalentRectangle(zone)) return planTopologySpaceKey(zone);
  const x1 = toMillimeters(zone.x);
  const y1 = toMillimeters(zone.y);
  const x2 = toMillimeters(zone.x + zone.width);
  const y2 = toMillimeters(zone.y + zone.depth);
  return `${stableLevelToken(zone.levelId)}:${zone.kind}:${x1},${y1},${x2},${y2}`;
}

export function isArchitecturallyEnclosedZone(kind: ZoneKind): boolean {
  return ENCLOSED_KINDS.has(kind);
}

interface TopologyOpeningCandidate {
  boundary: PlanTopologyBoundary2D;
  owner: PlanTopologyBoundaryOwner2D;
  room: PlanTopologySpace2D;
  score: number;
  desiredKind: OpeningKind;
  desiredWidthMm: number;
  opensToward: NonNullable<Opening['opensToward']>;
  preferredHanding: Opening['handing'];
}

function generateTopologyZoneArchitecture(
  project: StoreProject,
  zones: readonly Zone[],
  precomputedTopology?: PlanTopology2D,
): GeneratedZoneArchitecture {
  const request = buildZoneArchitectureTopologyRequest2D(project, zones);
  const topology = precomputedTopology ?? buildPlanTopology2D(request.zones, request.options);
  const spaceByKey = new Map(topology.spaces.map((space) => [space.key, space]));
  const accessibleRestroomKeys = new Set(zones
    .filter(isAccessibleRestroomZone)
    .map((zone) => planTopologySpaceKey(zone)));
  const rooms = topology.spaces.filter((space) => ENCLOSED_KINDS.has(space.zoneKind));
  if (rooms.length === 0) return {
    walls: [], openings: [], roomConnections: [], wallRoomKeys: {}, topologyIssues: topology.issues,
  };

  const shellEdgesByLevel = new Map<string, QuantizedShellEdge2D[]>();
  const shellRegionsByLevel = new Map<string, QuantizedShellRegion2D[]>();
  const shellEdgesForLevel = (levelId: string) => {
    const cached = shellEdgesByLevel.get(levelId);
    if (cached) return cached;
    const edges = quantizedShellEdges(project, levelId);
    shellEdgesByLevel.set(levelId, edges);
    return edges;
  };
  const shellRegionsForLevel = (levelId: string) => {
    const cached = shellRegionsByLevel.get(levelId);
    if (cached) return cached;
    const regions = quantizedShellRegions(project, levelId);
    shellRegionsByLevel.set(levelId, regions);
    return regions;
  };
  const physicalBoundaries = topology.boundaries
    .filter((boundary) => boundary.owners.some((owner) => {
      const space = spaceByKey.get(owner.spaceKey);
      return Boolean(space && ENCLOSED_KINDS.has(space.zoneKind));
    }))
    .filter((boundary) => !topologyBoundaryIsOnShell(boundary, shellEdgesForLevel(boundary.levelId)))
    .sort(compareTopologyBoundariesForWallMarks);
  const walls = physicalBoundaries.map((boundary, index) => wallFromTopologyBoundary(boundary, project, index));
  const wallByBoundaryKey = new Map(physicalBoundaries.map((boundary, index) => [boundary.key, walls[index]] as const));
  const wallById = new Map(walls.map((wall) => [wall.id, wall]));
  const wallIndexById = new Map(walls.map((wall, index) => [wall.id, index] as const));
  const wallRoomKeys = Object.fromEntries(physicalBoundaries.map((boundary, index) => [
    walls[index].id,
    boundary.owners
      .map((owner) => spaceByKey.get(owner.spaceKey))
      .filter((space): space is PlanTopologySpace2D => Boolean(space && ENCLOSED_KINDS.has(space.zoneKind)))
      .map((space) => space.key)
      .filter((roomKey, ownerIndex, roomKeys) => roomKeys.indexOf(roomKey) === ownerIndex)
      .sort(),
  ]));

  const provisionalOpenings: Opening[] = [];
  const connectionIds = new Map<string, Set<string>>(rooms.map((room) => [room.key, new Set<string>()]));
  rooms.forEach((room) => {
    const candidates = topologyOpeningCandidates(
      room,
      physicalBoundaries,
      topology.spaces,
      spaceByKey,
      shellRegionsForLevel(room.levelId),
      shellEdgesForLevel(room.levelId),
    );
    let assigned: Opening | undefined;
    for (const candidate of candidates) {
      const wall = wallByBoundaryKey.get(candidate.boundary.key);
      if (!wall) continue;
      const existing = provisionalOpenings.find((opening) => opening.hostWallId === wall.id);
      if (existing) {
        assigned = existing;
        break;
      }
      assigned = openingForTopologyCandidate(candidate, wall);
      if (assigned) {
        provisionalOpenings.push(assigned);
        break;
      }
    }

    if (!assigned) {
      const fallbackBoundary = physicalBoundaries
        .filter((boundary) => boundary.owners.some((owner) => owner.spaceKey === room.key))
        .sort((a, b) => b.lengthMm - a.lengthMm || a.key.localeCompare(b.key))[0];
      const fallbackWall = fallbackBoundary ? wallByBoundaryKey.get(fallbackBoundary.key) : undefined;
      const fallbackOwner = fallbackBoundary?.owners.find((owner) => owner.spaceKey === room.key);
      if (fallbackBoundary && fallbackWall && fallbackOwner) {
        assigned = provisionalOpenings.find((opening) => opening.hostWallId === fallbackWall.id)
          ?? openingForTopologyCandidate({
            boundary: fallbackBoundary,
            owner: fallbackOwner,
            room,
            score: Number.MAX_SAFE_INTEGER,
            desiredKind: 'door',
            desiredWidthMm: 900,
            opensToward: fallbackOwner.interiorSide,
            preferredHanding: topologyPreferredHanding(room, fallbackBoundary),
          }, fallbackWall, true);
        if (assigned && !provisionalOpenings.includes(assigned)) provisionalOpenings.push(assigned);
      }
    }
    if (assigned && accessibleRestroomKeys.has(room.key)) {
      const host = wallById.get(assigned.hostWallId);
      if (host) applyAccessibleRestroomDoorPolicy(host, assigned);
    }
    if (assigned) connectionIds.get(room.key)?.add(assigned.id);
  });

  const openings = provisionalOpenings.sort((a, b) => {
    const wallOrder = (wallIndexById.get(a.hostWallId) ?? Number.MAX_SAFE_INTEGER)
      - (wallIndexById.get(b.hostWallId) ?? Number.MAX_SAFE_INTEGER);
    return wallOrder || a.offset - b.offset || a.id.localeCompare(b.id);
  });
  let doorMark = 0;
  let passageMark = 0;
  openings.forEach((opening) => {
    if (opening.kind === 'passage') opening.name = `P-${String(++passageMark).padStart(2, '0')}`;
    else opening.name = `D-${String(++doorMark).padStart(2, '0')}`;
  });
  openings.forEach((opening) => {
    (wallRoomKeys[opening.hostWallId] ?? []).forEach((roomKey) => connectionIds.get(roomKey)?.add(opening.id));
  });

  const roomConnections = rooms.map((room) => ({
    roomKey: room.key,
    levelId: room.levelId,
    zoneKind: room.zoneKind,
    openingIds: [...(connectionIds.get(room.key) ?? [])].sort(),
  }));
  return { walls, openings, roomConnections, wallRoomKeys, topologyIssues: topology.issues };
}

function topologyOpeningCandidates(
  room: PlanTopologySpace2D,
  boundaries: readonly PlanTopologyBoundary2D[],
  spaces: readonly PlanTopologySpace2D[],
  spaceByKey: ReadonlyMap<string, PlanTopologySpace2D>,
  shellRegions: readonly QuantizedShellRegion2D[],
  shellEdges: readonly QuantizedShellEdge2D[],
): TopologyOpeningCandidate[] {
  const candidates: TopologyOpeningCandidate[] = [];
  boundaries.forEach((boundary) => {
    const owner = boundary.owners.find((candidate) => candidate.spaceKey === room.key);
    if (!owner) return;
    const directlyAdjacentOpen = boundary.owners
      .filter((candidate) => candidate.spaceKey !== room.key)
      .map((candidate) => spaceByKey.get(candidate.spaceKey))
      .filter((space): space is PlanTopologySpace2D => Boolean(space && !ENCLOSED_KINDS.has(space.zoneKind)))
      .sort((a, b) => openZoneRank(a.zoneKind) - openZoneRank(b.zoneKind) || a.key.localeCompare(b.key))[0];
    const outsideSample = topologyOutsideSample(boundary, owner);
    const sampledContaining = spaces
      .filter((space) => space.levelId === room.levelId && space.key !== room.key)
      .filter((space) => pointInsideQuantizedPolygon(outsideSample, space.polygonMm));
    const sampledOpen = sampledContaining
      .filter((space) => !ENCLOSED_KINDS.has(space.zoneKind))
      .sort((a, b) => openZoneRank(a.zoneKind) - openZoneRank(b.zoneKind) || a.key.localeCompare(b.key))[0];
    const semantics = {
      opensToward: owner.interiorSide,
      preferredHanding: topologyPreferredHanding(room, boundary),
    };
    if (directlyAdjacentOpen) {
      const servicePassage = room.zoneKind === 'kitchen' && directlyAdjacentOpen.zoneKind === 'service';
      candidates.push({
        boundary,
        owner,
        room,
        score: openZoneRank(directlyAdjacentOpen.zoneKind) * 10 - Math.min(9, boundary.lengthMm / 1_000),
        desiredKind: servicePassage ? 'passage' : 'door',
        desiredWidthMm: servicePassage ? 1_200 : 900,
        ...semantics,
      });
      return;
    }
    if (sampledOpen) {
      const servicePassage = room.zoneKind === 'kitchen' && sampledOpen.zoneKind === 'service';
      candidates.push({
        boundary,
        owner,
        room,
        score: 25 + openZoneRank(sampledOpen.zoneKind) * 10,
        desiredKind: servicePassage ? 'passage' : 'door',
        desiredWidthMm: servicePassage ? 1_200 : 900,
        ...semantics,
      });
      return;
    }
    if (pointInsideQuantizedFootprint(outsideSample, shellRegions) && sampledContaining.length === 0) {
      candidates.push({
        boundary,
        owner,
        room,
        score: (topologyBoundaryExtendsShell(boundary, shellEdges) ? 75 : 100)
          + nearestOpenTopologySpaceDistance(outsideSample, spaces, room.levelId) / 10_000,
        desiredKind: 'door',
        desiredWidthMm: 900,
        ...semantics,
      });
      return;
    }
    if (boundary.owners.length > 1) {
      candidates.push({ boundary, owner, room, score: 300, desiredKind: 'door', desiredWidthMm: 900, ...semantics });
      return;
    }
    candidates.push({ boundary, owner, room, score: 500, desiredKind: 'door', desiredWidthMm: 900, ...semantics });
  });
  return candidates.sort((a, b) => a.score - b.score
    || b.boundary.lengthMm - a.boundary.lengthMm
    || topologyWallIdBasis(a.boundary).localeCompare(topologyWallIdBasis(b.boundary))
    || a.owner.interiorSide.localeCompare(b.owner.interiorSide));
}

function openingForTopologyCandidate(
  candidate: TopologyOpeningCandidate,
  wall: Wall,
  allowNarrowFallback = false,
): Opening | undefined {
  const lengthMm = Math.round(candidate.boundary.lengthMm);
  const maximumWidthMm = lengthMm - WALL_END_CLEARANCE_MM * 2;
  if (maximumWidthMm < (allowNarrowFallback ? 600 : candidate.desiredWidthMm)) return undefined;
  const widthMm = Math.min(candidate.desiredWidthMm, maximumWidthMm);
  const offsetMm = Math.round(lengthMm / 2);
  const kind = candidate.desiredKind === 'passage' && widthMm >= 1_000 ? 'passage' : 'door';
  const idBasis = `${wall.id}|${kind}|${offsetMm}|${widthMm}`;
  const opening: Opening = {
    id: `za-opening-${stableHash(idBasis)}`,
    name: '',
    kind,
    hostWallId: wall.id,
    offset: fromMillimeters(offsetMm),
    width: fromMillimeters(widthMm),
    height: Math.min(2.1, Math.max(2, wall.height - 0.08)),
    sillHeight: 0,
    handing: candidate.preferredHanding,
    operation: kind === 'passage' ? 'none' : 'swing-in',
    opensToward: kind === 'door' ? candidate.opensToward : undefined,
    leafCount: kind === 'door' ? 1 : undefined,
    locked: false,
  };
  return resolveGeneratedDoorConstructability(wall, opening, candidate.room.polygonMm.map(planPointFromMillimeters));
}

function generatedDoorSwingFits(
  wall: Wall,
  opening: Opening,
  handing: Opening['handing'],
  roomPolygon: readonly Point[],
): boolean {
  const geometry = buildOpeningPlanGeometry(
    wall,
    { ...opening, handing, operation: 'swing-in', leafCount: 1 },
    { arcSteps: 96 },
  );
  if (!geometry || geometry.swingEnvelopes.length === 0) return false;
  // Full sector containment matters: vertex-only sampling can jump across a thin recess even with
  // many angles. polygonInsidePolygon additionally splits every sector chord at room-boundary
  // intersections, so a 100 mm notch cannot hide between samples.
  return geometry.swingEnvelopes.every((envelope) => polygonInsidePolygon(envelope, [...roomPolygon], 0.001));
}

function resolveGeneratedDoorConstructability(
  wall: Wall,
  opening: Opening,
  roomPolygon: readonly Point[],
): Opening | undefined {
  if (opening.kind !== 'door') return opening;
  const alternateHanding: Opening['handing'] = opening.handing === 'left' ? 'right' : 'left';
  const viableHanding = [opening.handing, alternateHanding]
    .find((handing) => generatedDoorSwingFits(wall, opening, handing, roomPolygon));
  if (viableHanding) {
    opening.handing = viableHanding;
    opening.operation = 'swing-in';
    opening.leafCount = 1;
    return opening;
  }

  const placement = placeOpeningOnWall(wall, opening);
  if (!placement) return undefined;
  const parkingRunM = Math.max(placement.startOffsetM, placement.frame.lengthM - placement.endOffsetM);
  if (parkingRunM + 1e-9 < placement.placedWidthM + 0.05) return undefined;

  // A surface slider is valid only if the same wall has enough continuous run to park the full
  // leaf plus a 50 mm installation allowance. Otherwise the caller must try another boundary.
  opening.operation = 'sliding';
  opening.leafCount = 1;
  return opening;
}

function isAccessibleRestroomZone(zone: Pick<Zone, 'kind' | 'name'>): boolean {
  return zone.kind === 'restroom' && /(?:バリアフリー|多目的|車椅子)/.test(zone.name);
}

/** Accessible toilet doors must not consume the wheelchair turning/transfer envelope. */
function applyAccessibleRestroomDoorPolicy(wall: Wall, opening: Opening): void {
  if (opening.kind !== 'door') return;
  const placement = placeOpeningOnWall(wall, opening);
  if (!placement) return;
  const parkingRunM = Math.max(placement.startOffsetM, placement.frame.lengthM - placement.endOffsetM);
  if (parkingRunM + 1e-9 >= placement.placedWidthM + 0.05) {
    opening.operation = 'sliding';
    opening.leafCount = 1;
    return;
  }
  opening.operation = 'swing-out';
  opening.opensToward = opening.opensToward === 'positive-normal' ? 'negative-normal' : 'positive-normal';
  opening.leafCount = 1;
}

function wallFromTopologyBoundary(boundary: PlanTopologyBoundary2D, project: StoreProject, index: number): Wall {
  return {
    id: `za-wall-${stableHash(topologyWallIdBasis(boundary))}`,
    name: `W-${String(index + 1).padStart(2, '0')}`,
    levelId: boundary.levelId,
    start: planPointFromMillimeters(boundary.start),
    end: planPointFromMillimeters(boundary.end),
    thickness: WALL_THICKNESS_METERS,
    height: Math.max(2.1, project.ceilingHeight),
    baseOffset: 0,
    materialId: 'mat_wall_white',
    phase: 'new',
    locked: false,
  };
}

function topologyWallIdBasis(boundary: PlanTopologyBoundary2D): string {
  if (boundary.start.yMm === boundary.end.yMm) {
    const from = Math.min(boundary.start.xMm, boundary.end.xMm);
    const to = Math.max(boundary.start.xMm, boundary.end.xMm);
    return `${stableLevelToken(boundary.levelId)}|horizontal|${boundary.start.yMm}:${from}-${to}`;
  }
  if (boundary.start.xMm === boundary.end.xMm) {
    const from = Math.min(boundary.start.yMm, boundary.end.yMm);
    const to = Math.max(boundary.start.yMm, boundary.end.yMm);
    return `${stableLevelToken(boundary.levelId)}|vertical|${boundary.start.xMm}:${from}-${to}`;
  }
  return boundary.key;
}

function compareTopologyBoundariesForWallMarks(a: PlanTopologyBoundary2D, b: PlanTopologyBoundary2D): number {
  const axis = (boundary: PlanTopologyBoundary2D): Axis | 'slanted' => boundary.start.yMm === boundary.end.yMm
    ? 'horizontal'
    : boundary.start.xMm === boundary.end.xMm ? 'vertical' : 'slanted';
  const firstAxis = axis(a);
  const secondAxis = axis(b);
  const axisRank = (value: Axis | 'slanted') => value === 'horizontal' ? 0 : value === 'vertical' ? 1 : 2;
  const firstFixed = firstAxis === 'horizontal' ? a.start.yMm : firstAxis === 'vertical' ? a.start.xMm : 0;
  const secondFixed = secondAxis === 'horizontal' ? b.start.yMm : secondAxis === 'vertical' ? b.start.xMm : 0;
  const firstFrom = firstAxis === 'horizontal'
    ? Math.min(a.start.xMm, a.end.xMm)
    : firstAxis === 'vertical' ? Math.min(a.start.yMm, a.end.yMm) : 0;
  const secondFrom = secondAxis === 'horizontal'
    ? Math.min(b.start.xMm, b.end.xMm)
    : secondAxis === 'vertical' ? Math.min(b.start.yMm, b.end.yMm) : 0;
  const firstTo = firstAxis === 'horizontal'
    ? Math.max(a.start.xMm, a.end.xMm)
    : firstAxis === 'vertical' ? Math.max(a.start.yMm, a.end.yMm) : 0;
  const secondTo = secondAxis === 'horizontal'
    ? Math.max(b.start.xMm, b.end.xMm)
    : secondAxis === 'vertical' ? Math.max(b.start.yMm, b.end.yMm) : 0;
  return a.levelId.localeCompare(b.levelId)
    || axisRank(firstAxis) - axisRank(secondAxis)
    || firstFixed - secondFixed
    || firstFrom - secondFrom
    || firstTo - secondTo
    || topologyWallIdBasis(a).localeCompare(topologyWallIdBasis(b));
}

function topologyPreferredHanding(room: PlanTopologySpace2D, boundary: PlanTopologyBoundary2D): Opening['handing'] {
  const dx = boundary.end.xMm - boundary.start.xMm;
  const dy = boundary.end.yMm - boundary.start.yMm;
  const length = Math.hypot(dx, dy);
  if (length <= 0) return 'left';
  const projections = room.polygonMm
    .filter((point) => Math.abs((point.xMm - boundary.start.xMm) * dy - (point.yMm - boundary.start.yMm) * dx) <= 1)
    .map((point) => ((point.xMm - boundary.start.xMm) * dx + (point.yMm - boundary.start.yMm) * dy) / length)
    .sort((a, b) => a - b);
  const center = length / 2;
  const before = projections.filter((projection) => projection <= center).at(-1) ?? 0;
  const after = projections.find((projection) => projection >= center) ?? length;
  return center - before <= after - center ? 'left' : 'right';
}

function topologyOutsideSample(
  boundary: PlanTopologyBoundary2D,
  owner: PlanTopologyBoundaryOwner2D,
): QuantizedPlanPoint2D {
  const dx = boundary.end.xMm - boundary.start.xMm;
  const dy = boundary.end.yMm - boundary.start.yMm;
  const length = Math.hypot(dx, dy);
  const positiveNormal = { x: -dy / length, y: dx / length };
  const outsideSign = owner.interiorSide === 'positive-normal' ? -1 : 1;
  return {
    xMm: Math.round((boundary.start.xMm + boundary.end.xMm) / 2 + positiveNormal.x * outsideSign * SAMPLE_OFFSET_MM),
    yMm: Math.round((boundary.start.yMm + boundary.end.yMm) / 2 + positiveNormal.y * outsideSign * SAMPLE_OFFSET_MM),
  };
}

function nearestOpenTopologySpaceDistance(
  point: QuantizedPlanPoint2D,
  spaces: readonly PlanTopologySpace2D[],
  levelId: string,
): number {
  const distances = spaces
    .filter((space) => space.levelId === levelId && !ENCLOSED_KINDS.has(space.zoneKind))
    .map((space) => {
      const center = space.polygonMm.reduce((sum, vertex) => ({ xMm: sum.xMm + vertex.xMm, yMm: sum.yMm + vertex.yMm }), { xMm: 0, yMm: 0 });
      return Math.hypot(point.xMm - center.xMm / space.polygonMm.length, point.yMm - center.yMm / space.polygonMm.length);
    });
  return distances.length > 0 ? Math.min(...distances) : 1_000_000;
}

interface QuantizedShellRegion2D {
  outer: QuantizedPlanPoint2D[];
  holes: QuantizedPlanPoint2D[][];
}

interface QuantizedShellEdge2D {
  start: QuantizedPlanPoint2D;
  end: QuantizedPlanPoint2D;
}

function quantizedShellRegions(project: StoreProject, levelId: string): QuantizedShellRegion2D[] {
  return projectFootprintRegions(project, levelId).map((region) => ({
    outer: region.outer.map(quantizedPlanPoint),
    holes: region.holes.map((hole) => hole.map(quantizedPlanPoint)),
  }));
}

function quantizedPlanPoint(point: Point): QuantizedPlanPoint2D {
  return { xMm: toMillimeters(point.x), yMm: toMillimeters(point.y) };
}

function ringEdges<T>(ring: readonly T[]): Array<{ start: T; end: T }> {
  return ring.map((start, index) => ({ start, end: ring[(index + 1) % ring.length] }));
}

function shellTopologyCutters(
  project: StoreProject,
  zones: readonly Zone[],
): Array<{ levelId: string; start: Point; end: Point }> {
  const levels = [...new Set(zones.map((zone) => zone.levelId))].sort();
  return levels.flatMap((levelId) => projectFootprintRegions(project, levelId)
    .flatMap((region) => [region.outer, ...region.holes])
    .flatMap((ring) => ringEdges(ring).map((edge) => ({ levelId, ...edge }))));
}

function quantizedShellEdges(project: StoreProject, levelId: string): QuantizedShellEdge2D[] {
  return quantizedShellRegions(project, levelId)
    .flatMap((region) => [region.outer, ...region.holes])
    .flatMap(ringEdges);
}

function topologyBoundaryIsOnShell(
  boundary: PlanTopologyBoundary2D,
  shellEdges: readonly QuantizedShellEdge2D[],
): boolean {
  return shellEdges.some((edge) => pointsAreCollinear(edge.start, edge.end, boundary.start)
    && pointsAreCollinear(edge.start, edge.end, boundary.end)
    && pointWithinSegmentBounds(boundary.start, edge.start, edge.end)
    && pointWithinSegmentBounds(boundary.end, edge.start, edge.end));
}

function topologyBoundaryExtendsShell(
  boundary: PlanTopologyBoundary2D,
  shellEdges: readonly QuantizedShellEdge2D[],
): boolean {
  return shellEdges.some((edge) => pointsAreCollinear(edge.start, edge.end, boundary.start)
    && pointsAreCollinear(edge.start, edge.end, boundary.end)
    && (sameQuantizedPoint(boundary.start, edge.start)
      || sameQuantizedPoint(boundary.start, edge.end)
      || sameQuantizedPoint(boundary.end, edge.start)
      || sameQuantizedPoint(boundary.end, edge.end)));
}

function pointInsideQuantizedPolygon(point: QuantizedPlanPoint2D, polygon: readonly QuantizedPlanPoint2D[]): boolean {
  let inside = false;
  for (let index = 0, previousIndex = polygon.length - 1; index < polygon.length; previousIndex = index, index += 1) {
    const current = polygon[index];
    const previous = polygon[previousIndex];
    const crosses = (current.yMm > point.yMm) !== (previous.yMm > point.yMm)
      && point.xMm < ((previous.xMm - current.xMm) * (point.yMm - current.yMm)) / (previous.yMm - current.yMm) + current.xMm;
    if (crosses) inside = !inside;
  }
  return inside;
}

function pointInsideQuantizedFootprint(
  point: QuantizedPlanPoint2D,
  regions: readonly QuantizedShellRegion2D[],
): boolean {
  return regions.some((region) => pointInsideQuantizedPolygon(point, region.outer)
    && region.holes.every((hole) => !pointInsideQuantizedPolygon(point, hole)));
}

function pointsAreCollinear(first: QuantizedPlanPoint2D, second: QuantizedPlanPoint2D, point: QuantizedPlanPoint2D): boolean {
  return (second.xMm - first.xMm) * (point.yMm - first.yMm)
    - (second.yMm - first.yMm) * (point.xMm - first.xMm) === 0;
}

function pointWithinSegmentBounds(point: QuantizedPlanPoint2D, start: QuantizedPlanPoint2D, end: QuantizedPlanPoint2D): boolean {
  return point.xMm >= Math.min(start.xMm, end.xMm) && point.xMm <= Math.max(start.xMm, end.xMm)
    && point.yMm >= Math.min(start.yMm, end.yMm) && point.yMm <= Math.max(start.yMm, end.yMm);
}

function sameQuantizedPoint(first: QuantizedPlanPoint2D, second: QuantizedPlanPoint2D): boolean {
  return first.xMm === second.xMm && first.yMm === second.yMm;
}

function normalizeRectZones(zones: readonly Zone[]): NormalizedRectZone[] {
  const unique = new Map<string, NormalizedRectZone>();
  zones.forEach((zone) => {
    if (zone.polygon && zone.polygon.length >= 3 && !zonePolygonIsEquivalentRectangle(zone)) return;
    if (![zone.x, zone.y, zone.width, zone.depth].every(Number.isFinite)) return;
    const x1 = toMillimeters(zone.x);
    const y1 = toMillimeters(zone.y);
    const x2 = toMillimeters(zone.x + zone.width);
    const y2 = toMillimeters(zone.y + zone.depth);
    if (x2 - x1 < 50 || y2 - y1 < 50) return;
    const roomKey = zoneArchitectureRoomKey(zone);
    if (unique.has(roomKey)) return;
    unique.set(roomKey, {
      roomKey,
      levelId: zone.levelId,
      kind: zone.kind,
      x1,
      y1,
      x2,
      y2,
      enclosed: ENCLOSED_KINDS.has(zone.kind),
    });
  });
  return [...unique.values()].sort((a, b) => a.roomKey.localeCompare(b.roomKey));
}

function zonePolygonIsEquivalentRectangle(
  zone: Pick<Zone, 'x' | 'y' | 'width' | 'depth' | 'polygon'>,
): boolean {
  if (!zone.polygon || zone.polygon.length !== 4) return false;
  const points = zone.polygon.map((point) => ({
    x: toMillimeters(zone.x + point.x),
    y: toMillimeters(zone.y + point.y),
  }));
  const actual = new Set(points.map((point) => `${point.x},${point.y}`));
  const x1 = toMillimeters(zone.x);
  const y1 = toMillimeters(zone.y);
  const x2 = toMillimeters(zone.x + zone.width);
  const y2 = toMillimeters(zone.y + zone.depth);
  const expected = [`${x1},${y1}`, `${x2},${y1}`, `${x2},${y2}`, `${x1},${y2}`];
  const perimeterOrder = points.every((point, index) => {
    const next = points[(index + 1) % points.length];
    return point.x === next.x || point.y === next.y;
  });
  return perimeterOrder && actual.size === 4 && expected.every((point) => actual.has(point));
}

function projectShellNeedsTopology(project: StoreProject): boolean {
  // v4 may resolve to different rings per level and can contain multiple outers/holes. Even a
  // rectangular v4 base therefore stays on the topology path instead of being projected to the
  // legacy single-ring adapter.
  if (project.footprint) return true;
  if (!project.shellPolygon || project.shellPolygon.length === 0) return false;
  if (project.shellPolygon.length !== 4) return true;
  const points = project.shellPolygon.map((point) => ({ x: toMillimeters(point.x), y: toMillimeters(point.y) }));
  const actual = new Set(points.map((point) => `${point.x},${point.y}`));
  const expected = [
    '0,0', `${toMillimeters(project.frontage)},0`,
    `${toMillimeters(project.frontage)},${toMillimeters(project.depth)}`, `0,${toMillimeters(project.depth)}`,
  ];
  const perimeterOrder = points.every((point, index) => {
    const next = points[(index + 1) % points.length];
    return point.x === next.x || point.y === next.y;
  });
  return !perimeterOrder || actual.size !== 4 || expected.some((point) => !actual.has(point));
}

function buildAtomicWalls(
  project: StoreProject,
  allZones: readonly NormalizedRectZone[],
  rooms: readonly NormalizedRectZone[],
): AtomicWall[] {
  const claimsByLine = new Map<string, BoundaryClaim[]>();
  const cutPointsByLine = new Map<string, Set<number>>();
  const registerCut = (levelId: string, axis: Axis, fixed: number, from: number, to: number) => {
    const lineKey = boundaryLineKey(levelId, axis, fixed);
    const points = cutPointsByLine.get(lineKey) ?? new Set<number>();
    points.add(from);
    points.add(to);
    cutPointsByLine.set(lineKey, points);
  };
  const registerClaim = (
    room: NormalizedRectZone,
    axis: Axis,
    fixed: number,
    from: number,
    to: number,
    side: BoundarySide,
  ) => {
    const lineKey = boundaryLineKey(room.levelId, axis, fixed);
    const claim: BoundaryClaim = { lineKey, levelId: room.levelId, axis, fixed, from, to, roomKey: room.roomKey, side };
    claimsByLine.set(lineKey, [...(claimsByLine.get(lineKey) ?? []), claim]);
    registerCut(room.levelId, axis, fixed, from, to);
  };

  allZones.forEach((zone) => {
    registerCut(zone.levelId, 'horizontal', zone.y1, zone.x1, zone.x2);
    registerCut(zone.levelId, 'horizontal', zone.y2, zone.x1, zone.x2);
    registerCut(zone.levelId, 'vertical', zone.x1, zone.y1, zone.y2);
    registerCut(zone.levelId, 'vertical', zone.x2, zone.y1, zone.y2);
  });
  rooms.forEach((room) => {
    registerClaim(room, 'horizontal', room.y1, room.x1, room.x2, 'top');
    registerClaim(room, 'vertical', room.x2, room.y1, room.y2, 'right');
    registerClaim(room, 'horizontal', room.y2, room.x1, room.x2, 'bottom');
    registerClaim(room, 'vertical', room.x1, room.y1, room.y2, 'left');
  });

  const shellEdges = axisAlignedShellEdges(project);
  const atoms: AtomicWall[] = [];
  [...claimsByLine.keys()].sort().forEach((lineKey) => {
    const claims = claimsByLine.get(lineKey)!;
    const points = new Set(cutPointsByLine.get(lineKey) ?? []);
    const sorted = [...points].sort((a, b) => a - b);
    for (let index = 0; index < sorted.length - 1; index += 1) {
      const from = sorted[index];
      const to = sorted[index + 1];
      if (to - from < 2) continue;
      const midpoint = (from + to) / 2;
      const covering = claims.filter((claim) => claim.from <= midpoint && claim.to >= midpoint);
      if (covering.length === 0) continue;
      const first = covering[0];
      if (segmentIsOnShell(first.axis, first.fixed, from, to, shellEdges)) continue;
      const owners = dedupeOwners(covering.map(({ roomKey, side }) => ({ roomKey, side })));
      atoms.push({
        key: `${lineKey}:${from}-${to}`,
        levelId: first.levelId,
        axis: first.axis,
        fixed: first.fixed,
        from,
        to,
        owners,
      });
    }
  });
  return atoms.sort(compareAtoms);
}

function openingCandidatesForRoom(
  project: StoreProject,
  room: NormalizedRectZone,
  atoms: readonly AtomicWall[],
  zones: readonly NormalizedRectZone[],
): OpeningCandidate[] {
  const candidates: OpeningCandidate[] = [];
  atoms.forEach((atom) => {
    const owner = atom.owners.find((candidate) => candidate.roomKey === room.roomKey);
    if (!owner) return;
    const adjacentOpen = zones
      .filter((zone) => !zone.enclosed && zone.levelId === room.levelId && zone.roomKey !== room.roomKey)
      .filter((zone) => openZoneTouchesBoundary(zone, room, owner.side, atom.from, atom.to))
      .sort((a, b) => openZoneRank(a.kind) - openZoneRank(b.kind) || a.roomKey.localeCompare(b.roomKey));
    const preferredOpen = adjacentOpen[0];
    const servicePassage = room.kind === 'kitchen' && preferredOpen?.kind === 'service';
    if (preferredOpen) {
      candidates.push({
        atom,
        owner,
        room,
        score: openZoneRank(preferredOpen.kind) * 10 - Math.min(9, (atom.to - atom.from) / 1_000),
        desiredKind: servicePassage ? 'passage' : 'door',
        desiredWidthMm: servicePassage ? 1_200 : 900,
        ...openingSemanticsForBoundary(room, atom, owner.side),
      });
      return;
    }

    const sample = outwardSample(room, owner.side, atom);
    const sampleInsideShell = pointInsideProjectShell(sample, project, room.levelId);
    const containing = zones.filter((zone) => zone.levelId === room.levelId && pointInsideRect(sample, zone));
    const containingOpen = containing.filter((zone) => !zone.enclosed).sort((a, b) => openZoneRank(a.kind) - openZoneRank(b.kind))[0];
    if (containingOpen) {
      candidates.push({
        atom,
        owner,
        room,
        score: 25 + openZoneRank(containingOpen.kind) * 10,
        desiredKind: room.kind === 'kitchen' && containingOpen.kind === 'service' ? 'passage' : 'door',
        desiredWidthMm: room.kind === 'kitchen' && containingOpen.kind === 'service' ? 1_200 : 900,
        ...openingSemanticsForBoundary(room, atom, owner.side),
      });
      return;
    }
    if (sampleInsideShell && containing.length === 0) {
      candidates.push({
        atom,
        owner,
        room,
        score: 100 + nearestOpenZoneDistance(sample, zones, room.levelId) / 10_000,
        desiredKind: 'door',
        desiredWidthMm: 900,
        ...openingSemanticsForBoundary(room, atom, owner.side),
      });
      return;
    }
    if (atom.owners.length > 1) {
      candidates.push({ atom, owner, room, score: 300, desiredKind: 'door', desiredWidthMm: 900, ...openingSemanticsForBoundary(room, atom, owner.side) });
      return;
    }
    candidates.push({ atom, owner, room, score: 500, desiredKind: 'door', desiredWidthMm: 900, ...openingSemanticsForBoundary(room, atom, owner.side) });
  });
  return candidates.sort((a, b) => a.score - b.score
    || (b.atom.to - b.atom.from) - (a.atom.to - a.atom.from)
    || a.atom.key.localeCompare(b.atom.key)
    || a.owner.side.localeCompare(b.owner.side));
}

function openingForCandidate(candidate: OpeningCandidate, wall: Wall, allowNarrowFallback = false): Opening | undefined {
  const lengthMm = candidate.atom.to - candidate.atom.from;
  const standardWidthMm = candidate.desiredWidthMm;
  const maximumWidthMm = lengthMm - WALL_END_CLEARANCE_MM * 2;
  if (maximumWidthMm < (allowNarrowFallback ? 600 : standardWidthMm)) return undefined;
  const widthMm = Math.min(standardWidthMm, maximumWidthMm);
  const offsetMm = Math.round(lengthMm / 2);
  const kind = candidate.desiredKind === 'passage' && widthMm >= 1_000 ? 'passage' : 'door';
  const idBasis = `${wall.id}|${kind}|${offsetMm}|${widthMm}`;
  const opening: Opening = {
    id: `za-opening-${stableHash(idBasis)}`,
    name: '',
    kind,
    hostWallId: wall.id,
    offset: fromMillimeters(offsetMm),
    width: fromMillimeters(widthMm),
    height: Math.min(2.1, Math.max(2, wall.height - 0.08)),
    sillHeight: 0,
    handing: candidate.preferredHanding,
    operation: kind === 'passage' ? 'none' : 'swing-in',
    opensToward: kind === 'door' ? candidate.opensToward : undefined,
    leafCount: kind === 'door' ? 1 : undefined,
    locked: false,
  };
  const roomPolygon = [
    { x: fromMillimeters(candidate.room.x1), y: fromMillimeters(candidate.room.y1) },
    { x: fromMillimeters(candidate.room.x2), y: fromMillimeters(candidate.room.y1) },
    { x: fromMillimeters(candidate.room.x2), y: fromMillimeters(candidate.room.y2) },
    { x: fromMillimeters(candidate.room.x1), y: fromMillimeters(candidate.room.y2) },
  ];
  return resolveGeneratedDoorConstructability(wall, opening, roomPolygon);
}

/**
 * A generated service-room door opens into its owning room, not into the public aisle.
 * The hinge is placed at the nearer return wall so the open leaf rests along the room edge.
 */
function openingSemanticsForBoundary(
  room: NormalizedRectZone,
  atom: AtomicWall,
  side: BoundarySide,
): Pick<OpeningCandidate, 'opensToward' | 'preferredHanding'> {
  const opensToward: NonNullable<Opening['opensToward']> = side === 'top' || side === 'right'
    ? 'positive-normal'
    : 'negative-normal';
  const center = (atom.from + atom.to) / 2;
  const roomStart = atom.axis === 'horizontal' ? room.x1 : room.y1;
  const roomEnd = atom.axis === 'horizontal' ? room.x2 : room.y2;
  const preferredHanding: Opening['handing'] = center - roomStart <= roomEnd - center ? 'left' : 'right';
  return { opensToward, preferredHanding };
}

function wallFromAtom(atom: AtomicWall, project: StoreProject, index: number): Wall {
  const start: Point = atom.axis === 'horizontal'
    ? { x: fromMillimeters(atom.from), y: fromMillimeters(atom.fixed) }
    : { x: fromMillimeters(atom.fixed), y: fromMillimeters(atom.from) };
  const end: Point = atom.axis === 'horizontal'
    ? { x: fromMillimeters(atom.to), y: fromMillimeters(atom.fixed) }
    : { x: fromMillimeters(atom.fixed), y: fromMillimeters(atom.to) };
  return {
    id: `za-wall-${stableHash(atom.key)}`,
    name: `W-${String(index + 1).padStart(2, '0')}`,
    levelId: atom.levelId,
    start,
    end,
    thickness: WALL_THICKNESS_METERS,
    height: Math.max(2.1, project.ceilingHeight),
    baseOffset: 0,
    materialId: 'mat_wall_white',
    phase: 'new',
    locked: false,
  };
}

function openZoneTouchesBoundary(
  open: NormalizedRectZone,
  room: NormalizedRectZone,
  side: BoundarySide,
  from: number,
  to: number,
): boolean {
  if (side === 'top') return open.y2 === room.y1 && intervalsOverlap(open.x1, open.x2, from, to) > 0;
  if (side === 'bottom') return open.y1 === room.y2 && intervalsOverlap(open.x1, open.x2, from, to) > 0;
  if (side === 'left') return open.x2 === room.x1 && intervalsOverlap(open.y1, open.y2, from, to) > 0;
  return open.x1 === room.x2 && intervalsOverlap(open.y1, open.y2, from, to) > 0;
}

function outwardSample(room: NormalizedRectZone, side: BoundarySide, atom: AtomicWall): Point {
  const midpoint = (atom.from + atom.to) / 2;
  if (side === 'top') return { x: midpoint, y: room.y1 - SAMPLE_OFFSET_MM };
  if (side === 'bottom') return { x: midpoint, y: room.y2 + SAMPLE_OFFSET_MM };
  if (side === 'left') return { x: room.x1 - SAMPLE_OFFSET_MM, y: midpoint };
  return { x: room.x2 + SAMPLE_OFFSET_MM, y: midpoint };
}

function pointInsideRect(point: Point, rect: NormalizedRectZone): boolean {
  return point.x > rect.x1 && point.x < rect.x2 && point.y > rect.y1 && point.y < rect.y2;
}

function pointInsideProjectShell(pointMm: Point, project: StoreProject, levelId: string): boolean {
  return pointInsideQuantizedFootprint(
    { xMm: Math.round(pointMm.x), yMm: Math.round(pointMm.y) },
    quantizedShellRegions(project, levelId),
  );
}

function nearestOpenZoneDistance(point: Point, zones: readonly NormalizedRectZone[], levelId: string): number {
  const distances = zones
    .filter((zone) => !zone.enclosed && zone.levelId === levelId)
    .map((zone) => Math.hypot(point.x - (zone.x1 + zone.x2) / 2, point.y - (zone.y1 + zone.y2) / 2));
  return distances.length > 0 ? Math.min(...distances) : 1_000_000;
}

function openZoneRank(kind: ZoneKind): number {
  const order: ZoneKind[] = [
    'service', 'dining', 'sales', 'queue', 'entrance', 'checkout', 'display', 'produce', 'deli', 'dairy', 'frozen', 'custom',
  ];
  const rank = order.indexOf(kind);
  return rank >= 0 ? rank : order.length;
}

function axisAlignedShellEdges(project: StoreProject): Array<{ axis: Axis; fixed: number; from: number; to: number }> {
  const points = shellPolygon(project).map((point) => ({ x: toMillimeters(point.x), y: toMillimeters(point.y) }));
  const edges: Array<{ axis: Axis; fixed: number; from: number; to: number }> = [];
  points.forEach((point, index) => {
    const next = points[(index + 1) % points.length];
    if (point.y === next.y) edges.push({ axis: 'horizontal', fixed: point.y, from: Math.min(point.x, next.x), to: Math.max(point.x, next.x) });
    else if (point.x === next.x) edges.push({ axis: 'vertical', fixed: point.x, from: Math.min(point.y, next.y), to: Math.max(point.y, next.y) });
  });
  return edges;
}

function segmentIsOnShell(
  axis: Axis,
  fixed: number,
  from: number,
  to: number,
  shellEdges: readonly { axis: Axis; fixed: number; from: number; to: number }[],
): boolean {
  return shellEdges.some((edge) => edge.axis === axis && edge.fixed === fixed && edge.from <= from && edge.to >= to);
}

function boundaryLineKey(levelId: string, axis: Axis, fixed: number): string {
  return `${stableLevelToken(levelId)}|${axis}|${fixed}`;
}

function dedupeOwners(owners: readonly BoundaryOwner[]): BoundaryOwner[] {
  return [...new Map(owners.map((owner) => [`${owner.roomKey}|${owner.side}`, owner])).values()]
    .sort((a, b) => a.roomKey.localeCompare(b.roomKey) || a.side.localeCompare(b.side));
}

function compareAtoms(a: AtomicWall, b: AtomicWall): number {
  return a.levelId.localeCompare(b.levelId)
    || a.axis.localeCompare(b.axis)
    || a.fixed - b.fixed
    || a.from - b.from
    || a.to - b.to
    || a.key.localeCompare(b.key);
}

function intervalsOverlap(a1: number, a2: number, b1: number, b2: number): number {
  return Math.max(0, Math.min(a2, b2) - Math.max(a1, b1));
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

function fromMillimeters(value: number): number {
  return Math.round(value) / MILLIMETERS_PER_METER;
}
