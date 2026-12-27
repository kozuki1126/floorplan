import { generateZoneArchitecture } from '../data/zoneArchitecture';
import type { Opening, StoreProject, Wall, Zone } from '../types';
import { buildOpeningPlanGeometry, placeOpeningOnWall } from './openingGeometry2D';
import {doorLeafAppearanceEqualV1,hasExplicitDoorLeafAppearance,preserveGeneratedDoorLeafAppearanceV1} from './doorLeafAppearanceV1';
import { buildPlanTopology2D, type PlanTopology2D, type PlanTopologyIssue2D } from './planTopology2D';

export interface ZoneArchitectureSyncInput {
  project: StoreProject;
  zones: readonly Zone[];
  walls: readonly Wall[];
  openings: readonly Opening[];
  /** Pre-edit geometry used to distinguish authored overrides from generated defaults. */
  baselineProject?: StoreProject;
  baselineZones?: readonly Zone[];
  /** Optional Worker-computed topology for the post-edit geometry, keyed by levelId. */
  precomputedTopologies?: ReadonlyMap<string, PlanTopology2D>;
  /** Optional Worker-computed topology for the pre-edit comparison geometry, keyed by levelId. */
  precomputedBaselineTopologies?: ReadonlyMap<string, PlanTopology2D>;
}

export interface ZoneArchitectureSyncConflict {
  levelId: string;
  type: 'wall' | 'opening';
  id: string;
  name: string;
}

export interface ZoneArchitectureSyncResult {
  walls: Wall[];
  openings: Opening[];
  synchronizedLevelIds: string[];
  /** Customized generated elements that cannot be mapped safely to the new topology. */
  conflicts: ZoneArchitectureSyncConflict[];
  /** Invalid geometry keeps the last valid generated architecture intact. */
  topologyIssues: PlanTopologyIssue2D[];
}

const ZONE_ARCHITECTURE_KEYS = new Set<keyof Zone>([
  'kind', 'levelId', 'x', 'y', 'width', 'depth', 'polygon',
]);

const PROJECT_ARCHITECTURE_KEYS = new Set<keyof StoreProject>([
  'frontage', 'depth', 'shellPolygon', 'footprint', 'ceilingHeight',
]);

export function zonePatchAffectsGeneratedArchitecture(patch: Partial<Zone>): boolean {
  return Object.keys(patch).some((key) => ZONE_ARCHITECTURE_KEYS.has(key as keyof Zone));
}

export function projectPatchAffectsGeneratedArchitecture(patch: Partial<StoreProject>): boolean {
  return Object.keys(patch).some((key) => PROJECT_ARCHITECTURE_KEYS.has(key as keyof StoreProject));
}

export function projectArchitectureGeometrySignature(project: StoreProject): string {
  return JSON.stringify({
    frontage: project.frontage,
    depth: project.depth,
    shellPolygon: project.shellPolygon,
    footprint: project.footprint,
    ceilingHeight: project.ceilingHeight,
  });
}

export function zoneArchitectureGeometrySignature(zones: readonly Zone[], levelId: string): string {
  return JSON.stringify(zones
    .filter((zone) => zone.levelId === levelId)
    .map((zone) => ({
      id: zone.id,
      kind: zone.kind,
      levelId: zone.levelId,
      x: zone.x,
      y: zone.y,
      width: zone.width,
      depth: zone.depth,
      polygon: zone.polygon,
    }))
    .sort((a, b) => a.id.localeCompare(b.id)));
}

/**
 * Keeps previously generated `za-wall-*` architecture transactionally aligned with zone edits.
 * Manual walls are never replaced. A level without generated architecture remains an explicit,
 * author-controlled workflow and is not populated implicitly.
 */
export function synchronizeGeneratedZoneArchitecture(
  input: ZoneArchitectureSyncInput,
  requestedLevelIds?: readonly string[],
  forceLevelIds: readonly string[] = [],
): ZoneArchitectureSyncResult {
  const shellTopologyIssues = projectShellTopologyIssues(input.project);
  if (shellTopologyIssues.length > 0) {
    return {
      walls: [...input.walls], openings: [...input.openings], synchronizedLevelIds: [], conflicts: [],
      topologyIssues: shellTopologyIssues,
    };
  }
  let walls = [...input.walls];
  let openings = [...input.openings];
  const availableLevels = requestedLevelIds ?? [...new Set([
    ...input.zones.map((zone) => zone.levelId),
    ...input.walls.filter(isGeneratedZoneWall).map((wall) => wall.levelId),
  ])];
  const synchronizedLevelIds: string[] = [];
  const forcedLevels = new Set(forceLevelIds);
  const conflicts: ZoneArchitectureSyncConflict[] = [];
  const topologyIssues: PlanTopologyIssue2D[] = [];
  const hasBaseline = Boolean(input.baselineProject && input.baselineZones);

  [...new Set(availableLevels)].sort().forEach((levelId) => {
    const previousGenerated = walls.filter((wall) => wall.levelId === levelId && isGeneratedZoneWall(wall));
    const generated = generateZoneArchitecture(
      input.project,
      input.zones.filter((zone) => zone.levelId === levelId),
      { precomputedTopology: input.precomputedTopologies?.get(levelId) },
    );
    // Geometry validity is an editor invariant, even on levels whose architecture
    // has not been generated yet. Do not let a free-vertex edit persist a bow-tie
    // merely because there are no za-wall elements to synchronize.
    if (generated.topologyIssues && generated.topologyIssues.length > 0) {
      topologyIssues.push(...generated.topologyIssues);
      return;
    }
    if (previousGenerated.length === 0 && !forcedLevels.has(levelId)) return;
    const removedWallIds = new Set(previousGenerated.map((wall) => wall.id));
    const previousOpenings = openings.filter((opening) => removedWallIds.has(opening.hostWallId));
    const baseline = generateZoneArchitecture(
      input.baselineProject ?? input.project,
      (input.baselineZones ?? input.zones).filter((zone) => zone.levelId === levelId),
      { precomputedTopology: input.precomputedBaselineTopologies?.get(levelId) },
    );
    const baselineWallById = new Map(baseline.walls.map((wall) => [wall.id, wall]));
    const currentWallById = new Map(previousGenerated.map((wall) => [wall.id, wall]));
    const nextWallById = new Map(generated.walls.map((wall) => [wall.id, wall]));
    const nextWallIds = new Set(nextWallById.keys());
    const mergedGeneratedWalls = generated.walls.map((wall) => {
      const currentWall = currentWallById.get(wall.id);
      const baselineWall = baselineWallById.get(wall.id);
      if (!currentWall || !baselineWall) return wall;
      if (hasBaseline && wallGeometryWasCustomized(currentWall, baselineWall)) {
        conflicts.push({ levelId, type: 'wall', id: currentWall.id, name: currentWall.name });
        return wall;
      }
      return mergeWallMetadata(wall, currentWall, baselineWall);
    });
    previousGenerated.forEach((wall) => {
      if (nextWallIds.has(wall.id)) return;
      const baselineWall = baselineWallById.get(wall.id);
      if (hasBaseline && (!baselineWall || wallWasCustomized(wall, baselineWall))) {
        conflicts.push({ levelId, type: 'wall', id: wall.id, name: wall.name });
      }
    });

    const baselineOpeningById = new Map(baseline.openings.map((opening) => [opening.id, opening]));
    const currentOpeningById = new Map(previousOpenings.map((opening) => [opening.id, opening]));
    const nextOpeningIds = new Set(generated.openings.map((opening) => opening.id));
    const preservedManualOpenings: Opening[] = [];
    const mergedGeneratedOpenings = generated.openings.map((opening) => {
      const currentOpening = currentOpeningById.get(opening.id);
      const baselineOpening = baselineOpeningById.get(opening.id);
      if (!currentOpening) return opening;
      if (hasBaseline && !baselineOpening) {
        conflicts.push({ levelId, type: 'opening', id: currentOpening.id, name: currentOpening.name });
        return opening;
      }
      if(!baselineOpening)return opening;
      const merged=mergeOpeningMetadata(opening,currentOpening,baselineOpening);
      const appearance=preserveGeneratedDoorLeafAppearanceV1(merged,currentOpening,baselineOpening);
      if(!appearance.ok){
        conflicts.push({levelId,type:'opening',id:currentOpening.id,name:currentOpening.name});
        return opening;
      }
      return appearance.opening;
    });
    previousOpenings.forEach((opening) => {
      if (nextOpeningIds.has(opening.id)) return;
      const baselineOpening = baselineOpeningById.get(opening.id);
      const manualAddition = !baselineOpening && (hasBaseline || !isGeneratedZoneOpening(opening));
      if (manualAddition) {
        const nextHost = nextWallById.get(opening.hostWallId);
        const fitted = nextHost ? fitManualOpeningToStableWall(opening, nextHost) : undefined;
        const overlaps = fitted && [...mergedGeneratedOpenings, ...preservedManualOpenings]
          .some((candidate) => openingsOverlapOnWall(fitted, candidate));
        if (fitted && !overlaps) preservedManualOpenings.push(fitted);
        else conflicts.push({ levelId, type: 'opening', id: opening.id, name: opening.name });
        return;
      }
      if (hasExplicitDoorLeafAppearance(opening)||(hasBaseline && (!baselineOpening || openingWasCustomized(opening, baselineOpening)))) {
        conflicts.push({ levelId, type: 'opening', id: opening.id, name: opening.name });
      }
    });
    walls = [
      ...walls.filter((wall) => wall.levelId !== levelId || !isGeneratedZoneWall(wall)),
      ...mergedGeneratedWalls,
    ];
    openings = [
      ...openings.filter((opening) => !removedWallIds.has(opening.hostWallId)),
      ...mergedGeneratedOpenings,
      ...preservedManualOpenings,
    ];
    synchronizedLevelIds.push(levelId);
  });

  return {
    walls,
    openings,
    synchronizedLevelIds,
    conflicts: conflicts.sort((a, b) => a.levelId.localeCompare(b.levelId)
      || a.type.localeCompare(b.type) || a.id.localeCompare(b.id)),
    topologyIssues: topologyIssues.sort((a, b) => a.levelId.localeCompare(b.levelId)
      || a.zoneId.localeCompare(b.zoneId) || a.code.localeCompare(b.code)),
  };
}

function projectShellTopologyIssues(project: StoreProject): PlanTopologyIssue2D[] {
  if (!project.shellPolygon) return [];
  if (project.shellPolygon.length < 3) {
    return [{ zoneId: '__project-shell__', levelId: '__building__', code: 'degenerate-ring' }];
  }
  const shellZone: Zone = {
    id: '__project-shell__', name: 'Project shell', kind: 'custom', levelId: '__building__',
    x: 0, y: 0, width: project.frontage, depth: project.depth,
    polygon: project.shellPolygon, color: '#000000', locked: false, required: false, notes: '',
  };
  return buildPlanTopology2D([shellZone]).issues.map((issue) => ({ ...issue, zoneId: '__project-shell__' }));
}

function isGeneratedZoneWall(wall: Pick<Wall, 'id'>): boolean {
  return wall.id.startsWith('za-wall-');
}

function isGeneratedZoneOpening(opening: Pick<Opening, 'id'>): boolean {
  return opening.id.startsWith('za-opening-');
}

function fitManualOpeningToStableWall(opening: Opening, wall: Wall): Opening | undefined {
  if (![opening.offset, opening.width, opening.height, opening.sillHeight].every(Number.isFinite)) return undefined;
  if (opening.height <= 0 || opening.sillHeight < 0 || opening.width <= 0
    || opening.sillHeight + opening.height > wall.height + 0.01) return undefined;
  const wallLength = Math.hypot(wall.end.x - wall.start.x, wall.end.y - wall.start.y);
  const minimumWidth = opening.kind === 'window' ? 0.1 : 0.6;
  const width = Math.min(opening.width, wallLength);
  if (!Number.isFinite(wallLength) || width + 1e-9 < minimumWidth) return undefined;
  const offset = Math.min(wallLength - width / 2, Math.max(width / 2, opening.offset));
  const fitted: Opening = { ...opening, hostWallId: wall.id, offset, width };
  const placement = placeOpeningOnWall(wall, fitted);
  if (!placement) return undefined;
  const normalized: Opening = {
    ...fitted,
    offset: placement.centerOffsetM,
    width: placement.placedWidthM,
  };
  return buildOpeningPlanGeometry(wall, normalized) ? normalized : undefined;
}

function openingsOverlapOnWall(first: Opening, second: Opening): boolean {
  if (first.id === second.id || first.hostWallId !== second.hostWallId) return false;
  const horizontalOverlap = Math.min(first.offset + first.width / 2, second.offset + second.width / 2)
    - Math.max(first.offset - first.width / 2, second.offset - second.width / 2);
  const verticalOverlap = Math.min(first.sillHeight + first.height, second.sillHeight + second.height)
    - Math.max(first.sillHeight, second.sillHeight);
  return horizontalOverlap > 0.001 && verticalOverlap > 0.001;
}

function wallGeometryWasCustomized(current: Wall, baseline: Wall): boolean {
  return current.start.x !== baseline.start.x || current.start.y !== baseline.start.y
    || current.end.x !== baseline.end.x || current.end.y !== baseline.end.y;
}

function wallWasCustomized(current: Wall, baseline: Wall): boolean {
  return wallGeometryWasCustomized(current, baseline)
    || current.name !== baseline.name
    || current.thickness !== baseline.thickness
    || current.height !== baseline.height
    || current.baseOffset !== baseline.baseOffset
    || current.materialId !== baseline.materialId
    || current.phase !== baseline.phase
    || current.locked !== baseline.locked;
}

function mergeWallMetadata(generated: Wall, current: Wall, baseline: Wall): Wall {
  return {
    ...generated,
    name: current.name !== baseline.name ? current.name : generated.name,
    thickness: current.thickness !== baseline.thickness ? current.thickness : generated.thickness,
    height: current.height !== baseline.height ? current.height : generated.height,
    baseOffset: current.baseOffset !== baseline.baseOffset ? current.baseOffset : generated.baseOffset,
    materialId: current.materialId !== baseline.materialId ? current.materialId : generated.materialId,
    phase: current.phase !== baseline.phase ? current.phase : generated.phase,
    locked: current.locked !== baseline.locked ? current.locked : generated.locked,
  };
}

function openingWasCustomized(current: Opening, baseline: Opening): boolean {
  return current.name !== baseline.name
    || current.kind !== baseline.kind
    || current.hostWallId !== baseline.hostWallId
    || current.offset !== baseline.offset
    || current.width !== baseline.width
    || current.height !== baseline.height
    || current.sillHeight !== baseline.sillHeight
    || current.handing !== baseline.handing
    || current.operation !== baseline.operation
    || current.opensToward !== baseline.opensToward
    || current.leafCount !== baseline.leafCount
    || !doorLeafAppearanceEqualV1(current.leafAppearance,baseline.leafAppearance)
    || current.locked !== baseline.locked;
}

function mergeOpeningMetadata(generated: Opening, current: Opening, baseline: Opening): Opening {
  return {
    ...generated,
    name: current.name !== baseline.name ? current.name : generated.name,
    kind: current.kind !== baseline.kind ? current.kind : generated.kind,
    offset: current.offset !== baseline.offset ? current.offset : generated.offset,
    width: current.width !== baseline.width ? current.width : generated.width,
    height: current.height !== baseline.height ? current.height : generated.height,
    sillHeight: current.sillHeight !== baseline.sillHeight ? current.sillHeight : generated.sillHeight,
    handing: current.handing !== baseline.handing ? current.handing : generated.handing,
    operation: current.operation !== baseline.operation ? current.operation : generated.operation,
    opensToward: current.opensToward !== baseline.opensToward ? current.opensToward : generated.opensToward,
    leafCount: current.leafCount !== baseline.leafCount ? current.leafCount : generated.leafCount,
    locked: current.locked !== baseline.locked ? current.locked : generated.locked,
  };
}
