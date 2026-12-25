import type { Fixture, Level, Obstacle, Point, StoreProject, VerticalConnection, Wall, Zone } from '../types';
import { fixturePlacementMode, canPreciselyNudgeFixture, planFloorFixtureWallGap, validFloorWallGapMm, isFloorFixtureAlignmentReference, fixtureHeight, fixtureSupportPlane, measureSurfaceFixtureSupport, isStrictRefrigerationReference, isStrictCheckoutProoferReference, isAs25cReference, as25cExplicitFloor, isMgf18kReference, mgf18kExplicitFloor, isCheckoutCutawayReference, checkoutCutawayExplicitFloor, isCheckoutSmalltopReference, checkoutSmalltopExplicitFloor, isBs096BgReference, bs096BgExplicitFloor, isSar350tvcReference, sar350tvcExplicitFloor, isKzBoardReference, kzBoardExplicitFloor, isTreWtNbReference, treWtNbExplicitFloor, isHr120btReference, hr120btExplicitFloor, isMbk4Reference, mbk4ExplicitFloor, isMihl10Reference, mihl10ExplicitFloor, isMrs060Reference, mrs060ExplicitFloor, isNkb120Reference, nkb120ExplicitFloor, isVtb20Reference, vtb20ExplicitFloor, isMpr3Reference, mpr3ExplicitFloor, isMrycl06Reference, mrycl06ExplicitFloor } from './fixturePlacement';
import { fixturePolygon, orientedSegmentRect, polygonInsidePolygon, polygonInsideProjectFootprint, polygonIntersectionArea, polygonDistance, polygonArea, zonePolygon } from './geometry';
import { verticalConnectionOccupancyPolygons } from './verticalConnectionPlacement';

export interface FixturePlacementContext {
  project: StoreProject;
  levelId: string;
  levels: readonly Level[];
  fixtures: readonly Fixture[];
  walls: readonly Wall[];
  obstacles: readonly Obstacle[];
  verticalConnections: readonly VerticalConnection[];
  /** When given, positions inside this zone are preferred. */
  hostZone?: Zone;
  /** Exact authored wall thickness for explicit face measurement; default conservative 40mm. */
  authoredWallThickness?:boolean;
  /** Search grid in metres. */
  gridStep?: number;
  /**
   * Free space kept around the new fixture, in metres. Defaults to half of a 0.9 m aisle for floor
   * items (so two neighbours leave a walkable passage) and 50 mm for wall/ceiling items; when nothing
   * fits, the search retries with 50 mm before giving up.
   */
  clearance?: number;
  maxCandidates?: number;
}

export interface FixturePlacementResult {
  x: number;
  y: number;
  rotation: number;
  found: boolean;
  /** 'zone' when inside the preferred zone, 'plan' when elsewhere on the level, 'fallback' if no free spot. */
  scope: 'zone' | 'plan' | 'fallback';
  clearance: {
    requestedPerFixtureM: number;
    usedPerFixtureM: number | null;
    nearestSameLayerFixtureM: number | null;
    nearestArchitecturalBlockerM: number | null;
  };
}

interface Blocker {
  polygon: Point[];
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

function blocker(polygon: Point[]): Blocker {
  const xs = polygon.map((point) => point.x);
  const ys = polygon.map((point) => point.y);
  return { polygon, minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) };
}

function rectPolygon(x: number, y: number, width: number, depth: number): Point[] {
  return [{ x, y }, { x: x + width, y }, { x: x + width, y: y + depth }, { x, y: y + depth }];
}

const round3 = (value: number) => Math.round(value * 1000) / 1000;
/** Top-left corners land on the 50 mm authoring grid, like createFixture. */
const snapCorner = (value: number) => Math.round(value * 20) / 20;

/**
 * Finds the nearest free position for a new floor/wall/ceiling fixture around a preferred centre.
 * A position is free when the fixture body lies inside the level footprint and its grown footprint
 * avoids walls, columns/obstacles, stair/EV cores and other fixtures of the same mounting layer.
 * Surface (table-top) items are left to the support-placement logic. Deterministic for a given input.
 */
export function findFreeFixturePlacement(
  fixture: Fixture,
  preferredCenter: Point,
  context: FixturePlacementContext,
): FixturePlacementResult {
  const mode = fixturePlacementMode(fixture);
  const preferredClearance = context.clearance ?? (mode === 'floor' ? 0.45 : 0.05);
  const fallback: FixturePlacementResult = {
    x: round3(snapCorner(preferredCenter.x - fixture.width / 2)),
    y: round3(snapCorner(preferredCenter.y - fixture.depth / 2)),
    rotation: fixture.rotation,
    found: false,
    scope: 'fallback',
    clearance: { requestedPerFixtureM: preferredClearance, usedPerFixtureM: null, nearestSameLayerFixtureM: null, nearestArchitecturalBlockerM: null },
  };
  if (mode === 'surface'||isMbk4Reference(fixture)&&(!mbk4ExplicitFloor(fixture)||fixture.levelId!==context.levelId)||isMihl10Reference(fixture)&&(!mihl10ExplicitFloor(fixture)||fixture.levelId!==context.levelId)||isMrs060Reference(fixture)&&(!mrs060ExplicitFloor(fixture)||fixture.levelId!==context.levelId)||isNkb120Reference(fixture)&&(!nkb120ExplicitFloor(fixture)||fixture.levelId!==context.levelId)||isVtb20Reference(fixture)&&(!vtb20ExplicitFloor(fixture)||fixture.levelId!==context.levelId)||isMpr3Reference(fixture)&&(!mpr3ExplicitFloor(fixture)||fixture.levelId!==context.levelId)||isMrycl06Reference(fixture)&&(!mrycl06ExplicitFloor(fixture)||fixture.levelId!==context.levelId)||isHr120btReference(fixture)&&(!hr120btExplicitFloor(fixture)||fixture.levelId!==context.levelId)||isTreWtNbReference(fixture)&&(!treWtNbExplicitFloor(fixture)||fixture.levelId!==context.levelId)||isKzBoardReference(fixture)&&(!kzBoardExplicitFloor(fixture)||fixture.levelId!==context.levelId)||isSar350tvcReference(fixture)&&(!sar350tvcExplicitFloor(fixture)||fixture.levelId!==context.levelId)||isBs096BgReference(fixture)&&(!bs096BgExplicitFloor(fixture)||fixture.levelId!==context.levelId)||isCheckoutCutawayReference(fixture)&&(!checkoutCutawayExplicitFloor(fixture)||fixture.levelId!==context.levelId)||isCheckoutSmalltopReference(fixture)&&(!checkoutSmalltopExplicitFloor(fixture)||fixture.levelId!==context.levelId)||isMgf18kReference(fixture)&&(!mgf18kExplicitFloor(fixture)||fixture.levelId!==context.levelId)||isAs25cReference(fixture)&&(!as25cExplicitFloor(fixture)||fixture.levelId!==context.levelId)) return fallback;
  const { project, levelId } = context;
  const step = context.gridStep ?? 0.25;
  const clearances = preferredClearance > 0.05 ? [preferredClearance, 0.05] : [preferredClearance];
  const sameLayer = (other: Fixture) => {
    const otherMode = fixturePlacementMode(other);
    if (other.phase === 'demolish' || otherMode === 'surface') return false;
    return mode === 'floor' ? otherMode === 'floor' : otherMode === mode;
  };
  const neighbours = context.fixtures.filter((other) => other.levelId === levelId && other.id !== fixture.id && sameLayer(other));
  // Neighbouring fixtures are grown by the same clearance as the candidate, so two items end up a
  // full aisle (2 × clearance) apart; walls, columns and cores keep a single clearance.
  const grownNeighbours = new Map<number, Blocker[]>();
  const neighbourBlockers = (clearance: number) => {
    let cached = grownNeighbours.get(clearance);
    if (!cached) {
      cached = neighbours.map((other) => blocker(fixturePolygon({
        ...other,
        x: other.x - clearance,
        y: other.y - clearance,
        width: other.width + clearance * 2,
        depth: other.depth + clearance * 2,
      })));
      grownNeighbours.set(clearance, cached);
    }
    return cached;
  };
  const blockers: Blocker[] = [
    ...context.walls.filter((wall) => wall.levelId === levelId && wall.phase !== 'demolish').map((wall) => blocker(orientedSegmentRect(wall.start, wall.end, Math.max(0.04, wall.thickness)))),
    ...(mode === 'ceiling' ? [] : context.obstacles.filter((obstacle) => obstacle.levelId === levelId).map((obstacle) => blocker(rectPolygon(obstacle.x, obstacle.y, obstacle.width, obstacle.depth)))),
    ...(verticalConnectionOccupancyPolygons(context.verticalConnections, context.levels).get(levelId) ?? []).map(blocker),
  ];
  const zoneOutline = context.hostZone ? zonePolygon(context.hostZone) : undefined;

  // These static references are authored at their occupied dimensions (including
  // cited forward projection). Match exact floor placement tolerance; leave legacy 5mm unchanged.
  const containmentTolerance = isStrictRefrigerationReference(fixture) || isStrictCheckoutProoferReference(fixture)||isAs25cReference(fixture)||isMgf18kReference(fixture)||isCheckoutSmalltopReference(fixture)||isBs096BgReference(fixture)||isKzBoardReference(fixture)||isSar350tvcReference(fixture)||isTreWtNbReference(fixture)||isHr120btReference(fixture)||isMbk4Reference(fixture)||isMihl10Reference(fixture)||isMrs060Reference(fixture)||isVtb20Reference(fixture)||isMpr3Reference(fixture)||isMrycl06Reference(fixture) ? 1e-6 : 0.005;
  const fits = (centerX: number, centerY: number, rotation: number, requireZone: boolean, clearance: number): boolean => {
    const grown = { ...fixture, rotation, width: fixture.width + clearance * 2, depth: fixture.depth + clearance * 2, x: centerX - fixture.width / 2 - clearance, y: centerY - fixture.depth / 2 - clearance };
    const body = fixturePolygon({ ...fixture, rotation, x: centerX - fixture.width / 2, y: centerY - fixture.depth / 2 });
    if (!polygonInsideProjectFootprint(body, project, levelId, containmentTolerance)) return false;
    if (requireZone && zoneOutline && !polygonInsidePolygon(body, zoneOutline, containmentTolerance)) return false;
    const polygon = fixturePolygon(grown);
    const xs = polygon.map((point) => point.x);
    const ys = polygon.map((point) => point.y);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    return [...blockers, ...neighbourBlockers(clearance)].every((item) => item.maxX <= minX || item.minX >= maxX || item.maxY <= minY || item.minY >= maxY
      || polygonIntersectionArea(polygon, item.polygon) <= 1e-5);
  };

  const rotations = [fixture.rotation, (fixture.rotation + 90) % 360];
  const radiusLimit = Math.max(project.frontage, project.depth) + 2;
  const maxCandidates = context.maxCandidates ?? 6_000;
  // The selected zone wins over aisle width: try it at every clearance before leaving it.
  const scopes: Array<{ requireZone: boolean; scope: 'zone' | 'plan'; clearance: number }> = [
    ...(zoneOutline ? clearances.map((clearance) => ({ requireZone: true, scope: 'zone' as const, clearance })) : []),
    ...clearances.map((clearance) => ({ requireZone: false, scope: 'plan' as const, clearance })),
  ];
  for (const { requireZone, scope, clearance } of scopes) {
    let inspected = 0;
    for (let ring = 0; ring * step <= radiusLimit && inspected < maxCandidates; ring += 1) {
      const offsets: Array<[number, number]> = [];
      if (ring === 0) offsets.push([0, 0]);
      else {
        for (let index = -ring; index <= ring; index += 1) {
          offsets.push([index, -ring], [index, ring]);
          if (index !== -ring && index !== ring) offsets.push([-ring, index], [ring, index]);
        }
      }
      // Nearest first within a ring; ties broken deterministically.
      offsets.sort((first, second) => Math.hypot(first[0], first[1]) - Math.hypot(second[0], second[1]) || first[1] - second[1] || first[0] - second[0]);
      for (const [dx, dy] of offsets) {
        inspected += 1;
        const cornerX = round3(snapCorner(preferredCenter.x + dx * step - fixture.width / 2));
        const cornerY = round3(snapCorner(preferredCenter.y + dy * step - fixture.depth / 2));
        for (const rotation of rotations) {
          if (fits(cornerX + fixture.width / 2, cornerY + fixture.depth / 2, rotation, requireZone, clearance)) {
            const body = fixturePolygon({ ...fixture, x: cornerX, y: cornerY, rotation });
            const nearest = (polygons: Point[][]): number | null => polygons.length
              ? polygons.reduce((distance, polygon) => Math.min(distance, polygonDistance(body, polygon)), Infinity)
              : null;
            return { x: cornerX, y: cornerY, rotation, found: true, scope, clearance: {
              requestedPerFixtureM: preferredClearance,
              usedPerFixtureM: clearance,
              nearestSameLayerFixtureM: nearest(neighbours.map(fixturePolygon)),
              nearestArchitecturalBlockerM: nearest(blockers.map((item) => item.polygon)),
            } };
          }
        }
      }
    }
  }
  return fallback;
}

export type FloorCoordinateTarget='center'|'projected-min'|'projected-max';
export type ExactFloorCenterResult={ok:true;fixture:Fixture;assembly?:Fixture[];copies?:Fixture[]}|{ok:false;reason:'invalid'|'outside'|'fixture'|'wall'|'obstacle'|'core';blocker?:string;failedIndex?:number};
/** Exact world-center move, no search/grid/rotation/clearance relaxation. Pure planar geometry only. */
export function planExactFloorFixtureCenter(source:Fixture,center:Point,context:FixturePlacementContext):ExactFloorCenterResult {
  if(source.levelId!==context.levelId||!canPreciselyNudgeFixture(source,context.fixtures)||![center.x,center.y,source.width,source.depth,source.rotation].every(Number.isFinite)||source.width<=0||source.depth<=0)return {ok:false,reason:'invalid'};
  const candidate={...source,x:center.x-source.width/2,y:center.y-source.depth/2};
  const body=fixturePolygon(candidate);
  if(!polygonInsideProjectFootprint(body,context.project,context.levelId,1e-6))return {ok:false,reason:'outside'};
  const blockers:Array<{polygon:Point[];reason:'fixture'|'wall'|'obstacle'|'core';blocker?:string}>=[];
  for(const item of context.fixtures){if(item.levelId===context.levelId&&item.id!==source.id&&item.phase!=='demolish'&&fixturePlacementMode(item)==='floor')blockers.push({polygon:fixturePolygon(item),reason:'fixture',blocker:item.name});}
  for(const wall of context.walls){if(wall.levelId===context.levelId&&wall.phase!=='demolish'){if(context.authoredWallThickness&&(!Number.isFinite(wall.thickness)||wall.thickness<=0))return {ok:false,reason:'invalid',blocker:wall.name};blockers.push({polygon:orientedSegmentRect(wall.start,wall.end,context.authoredWallThickness?wall.thickness:Math.max(.04,wall.thickness)),reason:'wall',blocker:wall.name});}}
  for(const item of context.obstacles){if(item.levelId===context.levelId)blockers.push({polygon:rectPolygon(item.x,item.y,item.width,item.depth),reason:'obstacle',blocker:item.name});}
  for(const polygon of verticalConnectionOccupancyPolygons(context.verticalConnections,context.levels).get(context.levelId)??[])blockers.push({polygon,reason:'core'});
  for(const item of blockers){
    if(item.polygon.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.y))||polygonArea(item.polygon)<=1e-10)return {ok:false,reason:'invalid',blocker:item.blocker};
    if(polygonIntersectionArea(body,item.polygon)>1e-8)return {ok:false,reason:item.reason,blocker:item.blocker};
  }
  return {ok:true,fixture:candidate};
}

/** Exact heading at the authored center; preserve the stored corner and every other field. */
/** Decimal degrees entered explicitly, no implicit snapping/rounding. */
export function parsePreciseFloorHeading(input:string):number|null {
  const value=input.normalize('NFKC').trim();
  if(!/^(?:[0-9]{1,3}(?:\.[0-9]{1,3})?|\.[0-9]{1,3})$/.test(value))return null;
  const numeric=Number(value);
  return Number.isFinite(numeric)&&numeric>=0&&numeric<=360?numeric:null;
}
/** Standalone floor only, precision up to .001°; a full turn is canonical 0°. */
function validPreciseHeading(rotation:number):boolean {return Number.isFinite(rotation)&&rotation>=0&&rotation<=360&&Math.abs(rotation*1000-Math.round(rotation*1000))<=1e-7;}
export function planPreciseFloorFixtureHeading(source:Fixture,rotation:number,context:FixturePlacementContext):ExactFloorCenterResult {
  if(!validPreciseHeading(rotation)
    ||!context.levels.some(level=>level.id===context.levelId&&!level.locked))return {ok:false,reason:'invalid'};
  const candidate={...source,rotation:rotation===360?0:rotation};
  const result=planExactFloorFixtureCenter(candidate,{x:source.x+source.width/2,y:source.y+source.depth/2},context);
  return result.ok?{ok:true,fixture:candidate}:result;
}
export function planExactFloorFixtureHeading(source:Fixture,rotation:number,context:FixturePlacementContext):ExactFloorCenterResult {
  if(!Number.isInteger(rotation)||rotation<0||rotation>=360||rotation%30!==0)return {ok:false,reason:'invalid'};
  const candidate={...source,rotation};
  const result=planExactFloorFixtureCenter(candidate,{x:source.x+source.width/2,y:source.y+source.depth/2},context);
  return result.ok?{ok:true,fixture:candidate}:result;
}

/** Rigid direct grounded assembly translation, conservatively excludes unrelated
 * projected fixtures. No inferred rotation, relocation or vertical nesting. */
export function planExactSupportAssemblyCenter(source:Fixture,center:Point,context:FixturePlacementContext):ExactFloorCenterResult {
  return planExactSupportAssemblyPose(source,center,source.rotation,context);
}

/** Explicit same-center rigid rotation, not an animated swept-volume check. */
export function planExactSupportAssemblyHeading(source:Fixture,rotation:number,context:FixturePlacementContext):ExactFloorCenterResult {
  if(!Number.isInteger(rotation)||rotation<0||rotation>=360||rotation%30!==0)return {ok:false,reason:'invalid'};
  return planExactSupportAssemblyPose(source,{x:source.x+source.width/2,y:source.y+source.depth/2},rotation,context);
}

/** Same-centre precise heading for direct grounded support assembly. Child yaw
 * follows the exact delta, rather than independently rounding authored angles. */
export function planPreciseSupportAssemblyHeading(source:Fixture,rotation:number,context:FixturePlacementContext):ExactFloorCenterResult {
  if(!validPreciseHeading(rotation))return {ok:false,reason:'invalid'};
  return planExactSupportAssemblyPose(source,{x:source.x+source.width/2,y:source.y+source.depth/2},rotation===360?0:rotation,context);
}

function planExactSupportAssemblyPose(source:Fixture,center:Point,rotation:number,context:FixturePlacementContext):ExactFloorCenterResult {
  const children=context.fixtures.filter(item=>item.supportFixtureId===source.id);
  const level=context.levels.find(item=>item.id===context.levelId&&!item.locked);
  if(!children.length||!fixtureSupportPlane(source)||!level)return {ok:false,reason:'invalid'};
  const ids=new Set(children.map(item=>item.id));
  if(ids.size!==children.length||ids.has(source.id)||context.fixtures.some(item=>item.supportFixtureId&&ids.has(item.supportFixtureId)))return {ok:false,reason:'invalid'};
  const candidate={...source,rotation};
  const isolated={...context,fixtures:context.fixtures.filter(item=>!ids.has(item.id))};
  const floor=rotation!==source.rotation?planPreciseFloorFixtureHeading(source,rotation,isolated):planExactFloorFixtureCenter(candidate,center,isolated);
  if(!floor.ok)return floor;
  const dx=floor.fixture.x-source.x,dy=floor.fixture.y-source.y;
  const angleDelta=rotation-source.rotation,angle=angleDelta*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle);
  const oldX=source.x+source.width/2,oldY=source.y+source.depth/2;
  const moved=children.map(child=>{
    if(angleDelta===0)return {...child,x:child.x+dx,y:child.y+dy};
    const localX=child.x+child.width/2-oldX,localY=child.y+child.depth/2-oldY;
    const yaw=child.rotation+angleDelta;
    return {...child,x:center.x+localX*c-localY*s-child.width/2,y:center.y+localX*s+localY*c-child.depth/2,rotation:yaw>=0&&yaw<360?yaw:((yaw%360)+360)%360};
  });
  const next=context.fixtures.map(item=>item.id===source.id?floor.fixture:moved.find(child=>child.id===item.id)??item);
  for(const child of children){
    const after=moved.find(item=>item.id===child.id)!;
    if(child.locked||child.hostWallId||child.phase==='demolish'||child.levelId!==source.levelId||fixturePlacementMode(child)!=='surface')return {ok:false,reason:'invalid',blocker:child.name};
    const beforeMeasure=measureSurfaceFixtureSupport(child,[...context.fixtures]),afterMeasure=measureSurfaceFixtureSupport(after,next);
    if(beforeMeasure?.status!=='grounded'||afterMeasure?.status!=='grounded'||!beforeMeasure.margins||!afterMeasure.margins||beforeMeasure.margins.minimum< -1e-9||afterMeasure.margins.minimum< -1e-9||afterMeasure.bottomElevation!==beforeMeasure.bottomElevation||!Number.isFinite(fixtureHeight(after))||fixtureHeight(after)<=0||!Number.isFinite(level.height)||afterMeasure.bottomElevation===null||afterMeasure.bottomElevation+fixtureHeight(after)>level.height+1e-9)return {ok:false,reason:'invalid',blocker:child.name};
    const polygon=fixturePolygon(after);
    if(!polygonInsideProjectFootprint(polygon,context.project,context.levelId,1e-6))return {ok:false,reason:'outside',blocker:child.name};
    for(const peer of next){
      if(peer.id===source.id||peer.id===child.id||peer.levelId!==source.levelId||peer.phase==='demolish')continue;
      const shape=fixturePolygon(peer);
      if(shape.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.y))||polygonArea(shape)<=1e-10)return {ok:false,reason:'invalid',blocker:peer.name};
      if(polygonIntersectionArea(polygon,shape)>1e-8)return {ok:false,reason:'fixture',blocker:peer.name};
    }
  }
  return {ok:true,fixture:floor.fixture,assembly:[floor.fixture,...moved]};
}

/** Exact wall-normal move only, then strict final planar geometry validation.
 * The reference wall remains in the blocker set; zero-gap tangency is permitted. */
export function planStrictFloorFixtureWallGap(source:Fixture,wall:Wall,gapMm:number,context:FixturePlacementContext):ExactFloorCenterResult {
  if(!context.levels.some(level=>level.id===context.levelId&&!level.locked)||!context.walls.some(item=>item.id===wall.id&&item===wall))return {ok:false,reason:'invalid'};
  const patch=planFloorFixtureWallGap(source,context.fixtures,wall,gapMm);
  if(!patch||patch.x===undefined||patch.y===undefined)return {ok:false,reason:'invalid'};
  const candidate={...source,x:patch.x,y:patch.y};
  const result=planExactFloorFixtureCenter(candidate,{x:candidate.x+candidate.width/2,y:candidate.y+candidate.depth/2},{...context,authoredWallThickness:true});
  return result.ok?{ok:true,fixture:candidate}:result;
}

/** Translate a standalone authored footprint to an explicit axis-aligned projected
 * bounding corner, not the unrotated input corner or a physical vertex. */
export function planExactFloorFixtureProjectedCorner(source:Fixture,target:Point,anchor:Exclude<FloorCoordinateTarget,'center'>,context:FixturePlacementContext):ExactFloorCenterResult {
  if(!['projected-min','projected-max'].includes(anchor)||!context.levels.some(level=>level.id===context.levelId&&!level.locked)
    ||!canPreciselyNudgeFixture(source,context.fixtures)||![target.x,target.y,source.width,source.depth,source.rotation].every(Number.isFinite)||source.width<=0||source.depth<=0)return {ok:false,reason:'invalid'};
  const polygon=fixturePolygon(source);
  const extreme=anchor==='projected-min'?Math.min:Math.max;
  const x=extreme(...polygon.map(p=>p.x)),y=extreme(...polygon.map(p=>p.y));
  const candidate={...source,x:source.x+target.x-x,y:source.y+target.y-y};
  const result=planExactFloorFixtureCenter(candidate,{x:candidate.x+candidate.width/2,y:candidate.y+candidate.depth/2},context);
  return result.ok?{ok:true,fixture:candidate}:result;
}

/** Side in drawing axes; projected edge gap is not the Euclidean closest distance. */
export type FloorPeerGapSide='x-before'|'x-after'|'y-before'|'y-after';
export function planStrictFloorFixturePeerGap(source:Fixture,reference:Fixture,side:FloorPeerGapSide,gapMm:number,context:FixturePlacementContext):ExactFloorCenterResult {
  if(!['x-before','x-after','y-before','y-after'].includes(side)||!validFloorWallGapMm(gapMm)
    ||!context.levels.some(level=>level.id===context.levelId&&!level.locked)||!context.fixtures.some(item=>item===reference)
    ||!canPreciselyNudgeFixture(source,context.fixtures)||!isFloorFixtureAlignmentReference(source,reference)
    ||![source.width,source.depth,source.rotation].every(Number.isFinite)||source.width<=0||source.depth<=0)return {ok:false,reason:'invalid'};
  const axis=side.startsWith('x')?'x':'y',before=side.endsWith('before');
  const target=fixturePolygon(reference).map(point=>point[axis]),moving=fixturePolygon(source).map(point=>point[axis]);
  const desired=before?Math.min(...target)-gapMm/1000:Math.max(...target)+gapMm/1000;
  const current=before?Math.max(...moving):Math.min(...moving);
  const candidate={...source,[axis]:source[axis]+desired-current};
  const result=planExactFloorFixtureCenter(candidate,{x:candidate.x+candidate.width/2,y:candidate.y+candidate.depth/2},context);
  return result.ok?{ok:true,fixture:candidate}:result;
}

/** Copy one standalone floor fixture at the explicit projected gap. No search,
 * inherited support link, or relaxation. An existing source yields a new phase copy. */
export function planStrictFloorFixtureDuplicate(source:Fixture,id:string,side:FloorPeerGapSide,gapMm:number,context:FixturePlacementContext):ExactFloorCenterResult {
  if(!id||context.fixtures.some(item=>item.id===id)||!context.fixtures.some(item=>item===source)
    ||!['x-before','x-after','y-before','y-after'].includes(side)||!validFloorWallGapMm(gapMm)
    ||!context.levels.some(level=>level.id===context.levelId&&!level.locked)||!canPreciselyNudgeFixture(source,context.fixtures)
    ||![source.width,source.depth,source.rotation].every(Number.isFinite)||source.width<=0||source.depth<=0)return {ok:false,reason:'invalid'};
  const axis=side.startsWith('x')?'x':'y',sign=side.endsWith('before')?-1:1;
  const values=fixturePolygon(source).map(point=>point[axis]);
  const span=Math.max(...values)-Math.min(...values);
  const candidate:Fixture={...source,id,phase:'new',locked:false,supportFixtureId:undefined,hostWallId:undefined,hostWallSide:undefined,wallMountBaseElevation:undefined,[axis]:source[axis]+sign*(span+gapMm/1000)};
  const result=planExactFloorFixtureCenter(candidate,{x:candidate.x+candidate.width/2,y:candidate.y+candidate.depth/2},context);
  return result.ok?{ok:true,fixture:candidate}:result;
}

/** Preflight every requested consecutive copy against the original document and
 * all earlier candidates. Never expose partial candidates on failure. */
export function planStrictFloorFixtureRepeatedDuplicate(source:Fixture,ids:readonly string[],side:FloorPeerGapSide,gapMm:number,context:FixturePlacementContext):ExactFloorCenterResult {
  if(![2,3,4].includes(ids.length)||new Set(ids).size!==ids.length||ids.some(id=>!id||context.fixtures.some(item=>item.id===id)))return {ok:false,reason:'invalid'};
  const copies:Fixture[]=[];
  let reference=source;
  for(const id of ids){
    const result=planStrictFloorFixtureDuplicate(reference,id,side,gapMm,{...context,fixtures:[...context.fixtures,...copies]});
    if(!result.ok)return {...result,failedIndex:copies.length+1};
    copies.push(result.fixture);reference=result.fixture;
  }
  return {ok:true,fixture:copies[copies.length-1],copies};
}

/** Display-only polygons for a requested duplicate row. Failed preflight never
 * yields insertable fixtures: preceding green is avoided because the row is atomic. */
export function floorDuplicatePreviewPolygons(source:Fixture,side:FloorPeerGapSide,gapMm:number,count:number,result:ExactFloorCenterResult) {
  if(!['x-before','x-after','y-before','y-after'].includes(side)||!validFloorWallGapMm(gapMm)||![1,2,3,4].includes(count)
    ||![source.x,source.y,source.width,source.depth,source.rotation].every(Number.isFinite)||source.width<=0||source.depth<=0)return [];
  const polygon=fixturePolygon(source),axis=side.startsWith('x')?'x':'y',sign=side.endsWith('before')?-1:1;
  const values=polygon.map(point=>point[axis]),step=sign*(Math.max(...values)-Math.min(...values)+gapMm/1000);
  const verified=result.ok?(result.copies??[result.fixture]):null;
  const failed=!result.ok?(result.failedIndex??1):0;
  return Array.from({length:count},(_,i)=>({
    index:i+1,
    polygon:verified?.[i]?fixturePolygon(verified[i]):polygon.map(point=>({...point,[axis]:point[axis]+step*(i+1)})),
    state:result.ok?'ready' as const:i+1===failed?'blocked' as const:i+1<failed?'cancelled' as const:'unchecked' as const,
  }));
}

/** Read-only projected envelope of the verified original plus candidate copies.
 * Return no dimensions for a blocked/invalid or incomplete preflight. */
export function floorDuplicatePreviewSpan(source:Fixture,side:FloorPeerGapSide,gapMm:number,count:number,result:ExactFloorCenterResult) {
  if(!result.ok)return null;
  const verified=result.copies??[result.fixture];
  if(verified.length!==count||![1,2,3,4].includes(count)||!['x-before','x-after','y-before','y-after'].includes(side)||!validFloorWallGapMm(gapMm))return null;
  const all=[source,...verified];
  if(!all.every(item=>[item.x,item.y,item.width,item.depth,item.rotation].every(Number.isFinite)&&item.width>0&&item.depth>0))return null;
  const polygons=all.map(fixturePolygon),points=polygons.flat(),axis=side.startsWith('x')?'x':'y';
  const x=points.map(p=>p.x),y=points.map(p=>p.y);
  const intervals=polygons.map(poly=>({lo:Math.min(...poly.map(p=>p[axis])),hi:Math.max(...poly.map(p=>p[axis]))})).sort((a,b)=>a.lo-b.lo);
  const gaps=intervals.slice(1).map((curr,i)=>curr.lo-intervals[i].hi);
  if(gaps.some(g=>Math.abs(g-gapMm/1000)>1e-8))return null;
  return {count:all.length,axis,spanX:Math.max(...x)-Math.min(...x),spanY:Math.max(...y)-Math.min(...y),gapTotal:gaps.reduce((a,b)=>a+b,0)};
}
