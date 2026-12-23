import { describe, expect, it } from 'vitest';
import { createWall } from '../data/architecture';
import { createFixture } from '../data/fixtures';
import { createDefaultProject } from '../data/templates';
import type { Fixture, Level, StoreProject, VerticalConnection, Zone } from '../types';
import { floorDuplicatePreviewSpan, floorDuplicatePreviewPolygons, findFreeFixturePlacement, planExactFloorFixtureCenter, planExactFloorFixtureHeading, planExactSupportAssemblyCenter, planExactSupportAssemblyHeading, planPreciseFloorFixtureHeading, planPreciseSupportAssemblyHeading, planStrictFloorFixtureWallGap, planStrictFloorFixturePeerGap, planStrictFloorFixtureDuplicate, planStrictFloorFixtureRepeatedDuplicate, planExactFloorFixtureProjectedCorner, parsePreciseFloorHeading, type FixturePlacementContext } from './fixtureAutoPlacement';
import { fixturePolygon, polygonInsideProjectFootprint, polygonIntersectionArea } from './geometry';

const LEVELS: Level[] = [
  { id: 'level_ground', name: '1階', elevation: 0, height: 3.5, locked: false },
  { id: 'level_upper', name: '2階', elevation: 3.5, height: 3.5, locked: false },
];

function project(overrides: Partial<StoreProject> = {}): StoreProject {
  return { ...createDefaultProject('retail'), frontage: 10, depth: 8, shellPolygon: undefined, ...overrides } as StoreProject;
}

function context(overrides: Partial<FixturePlacementContext> = {}): FixturePlacementContext {
  return { project: project(), levelId: 'level_ground', levels: LEVELS, fixtures: [], walls: [], obstacles: [], verticalConnections: [], ...overrides };
}

function place(fixture: Fixture, center: { x: number; y: number }, ctx: FixturePlacementContext): Fixture {
  const result = findFreeFixturePlacement(fixture, center, ctx);
  expect(result.found).toBe(true);
  return { ...fixture, x: result.x, y: result.y, rotation: result.rotation };
}

function overlaps(first: Fixture, second: Fixture): boolean {
  return polygonIntersectionArea(fixturePolygon(first), fixturePolygon(second)) > 1e-5;
}

describe('fixture auto placement', () => {
  it('reports the relaxed search and measured footprint gap separately', () => {
    const first = { ...createFixture('table4', 0.5, 0.5), x: 0, y: 0, width: 1, depth: 1, rotation: 0 };
    const second = { ...createFixture('table4', 1.65, 0.5), width: 1, depth: 1, rotation: 0 };
    const result = findFreeFixturePlacement(second, { x: 1.65, y: 0.5 }, context({ project: project({ frontage: 2.2, depth: 1 }), fixtures: [first] }));
    expect(result).toMatchObject({ found: true, scope: 'plan', clearance: { requestedPerFixtureM: 0.45, usedPerFixtureM: 0.05, nearestArchitecturalBlockerM: null } });
    expect(result.clearance.nearestSameLayerFixtureM).toBeCloseTo(0.15, 8);
  });
  it('does not report accepted clearance when placement fails', () => {
    const first = { ...createFixture('table4', 0.5, 0.5), x: 0, y: 0, width: 1, depth: 1, rotation: 0 };
    const second = { ...createFixture('table4', 0.5, 0.5), width: 1, depth: 1, rotation: 0 };
    const result = findFreeFixturePlacement(second, { x: 0.5, y: 0.5 }, context({ project: project({ frontage: 1, depth: 1 }), fixtures: [first] }));
    expect(result).toMatchObject({ found: false, scope: 'fallback', clearance: { requestedPerFixtureM: 0.45, usedPerFixtureM: null, nearestSameLayerFixtureM: null, nearestArchitecturalBlockerM: null } });
  });
  it('keeps the preferred centre on an empty plan', () => {
    const table = createFixture('table4', 5, 4);
    const result = findFreeFixturePlacement(table, { x: 5, y: 4 }, context());
    expect(result).toMatchObject({ found: true, scope: 'plan', x: 5 - table.width / 2, y: 4 - table.depth / 2 });
  });

  it('never stacks repeatedly added fixtures on the same spot', () => {
    const placed: Fixture[] = [];
    for (let index = 0; index < 6; index += 1) {
      const next = place(createFixture('table4', 5, 4), { x: 5, y: 4 }, context({ fixtures: placed }));
      placed.forEach((existing) => expect(overlaps(existing, next)).toBe(false));
      placed.push(next);
    }
    expect(new Set(placed.map((fixture) => `${fixture.x},${fixture.y}`)).size).toBe(6);
    // Floor items keep a walkable 0.9 m aisle between neighbours when space allows.
    const bounds = (fixture: Fixture) => {
      const polygon = fixturePolygon(fixture);
      const xs = polygon.map((point) => point.x);
      const ys = polygon.map((point) => point.y);
      return { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) };
    };
    placed.forEach((first, index) => placed.slice(index + 1).forEach((second) => {
      const a = bounds(first);
      const b = bounds(second);
      const gap = Math.max(b.minX - a.maxX, a.minX - b.maxX, b.minY - a.maxY, a.minY - b.maxY);
      expect(gap).toBeGreaterThanOrEqual(0.9 - 1e-6);
    }));
  });

  it('avoids wall bodies, stair/EV cores and columns', () => {
    const plan = project();
    const wall = createWall(plan, { x: 0, y: 4 }, { x: 10, y: 4 }, 'level_ground');
    const elevator: VerticalConnection = {
      id: 'ev', name: 'EV', kind: 'elevator', fromLevelId: 'level_ground', toLevelId: 'level_upper',
      from: { x: 5, y: 6 }, to: { x: 5, y: 6 }, width: 2, depth: 2, direction: 'both', accessible: true, locked: false,
    } as VerticalConnection;
    const ctx = context({ walls: [wall], verticalConnections: [elevator], obstacles: [{ id: 'col', name: '柱', kind: 'column', levelId: 'level_ground', x: 4.6, y: 1.6, width: 0.8, depth: 0.8, locked: false }] as never });
    for (const center of [{ x: 5, y: 4 }, { x: 5, y: 6 }, { x: 5, y: 2 }]) {
      const fixture = place(createFixture('shelf', center.x, center.y), center, ctx);
      const body = fixturePolygon(fixture);
      expect(polygonIntersectionArea(body, [{ x: 0, y: 3.94 }, { x: 10, y: 3.94 }, { x: 10, y: 4.06 }, { x: 0, y: 4.06 }])).toBeLessThan(1e-5);
      expect(polygonIntersectionArea(body, [{ x: 4, y: 5 }, { x: 6, y: 5 }, { x: 6, y: 7 }, { x: 4, y: 7 }])).toBeLessThan(1e-5);
      expect(polygonIntersectionArea(body, [{ x: 4.6, y: 1.6 }, { x: 5.4, y: 1.6 }, { x: 5.4, y: 2.4 }, { x: 4.6, y: 2.4 }])).toBeLessThan(1e-5);
    }
  });

  it('stays inside a non-rectangular footprint even when the plan centre is outside it', () => {
    // L-shape: the bounding-box centre (5, 4) lies in the missing upper-right quadrant.
    const lShape = project({ shellPolygon: [{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 4 }, { x: 10, y: 4 }, { x: 10, y: 8 }, { x: 0, y: 8 }] });
    const fixture = place(createFixture('table4', 7, 2), { x: 7, y: 2 }, context({ project: lShape }));
    expect(polygonInsideProjectFootprint(fixturePolygon(fixture), lShape, 'level_ground')).toBe(true);
  });

  it('prefers the host zone and falls back to the plan when the zone is full', () => {
    const zone: Zone = { id: 'z', name: 'z', kind: 'sales', levelId: 'level_ground', x: 1, y: 1, width: 2, depth: 2, color: '#ccc', locked: false, required: false, notes: '' };
    const first = findFreeFixturePlacement(createFixture('table2', 2, 2), { x: 2, y: 2 }, context({ hostZone: zone }));
    expect(first.scope).toBe('zone');
    const occupied = createFixture('counter', 2, 2);
    const blocker = { ...occupied, x: 1, y: 1, width: 2, depth: 2 };
    const second = findFreeFixturePlacement(createFixture('table2', 2, 2), { x: 2, y: 2 }, context({ hostZone: zone, fixtures: [blocker] }));
    expect(second).toMatchObject({ found: true, scope: 'plan' });
  });

  it('only collides ceiling-mounted items with the ceiling layer', () => {
    const table = createFixture('table4', 5, 4);
    const aircon = createFixture('aircon', 5, 4);
    const result = findFreeFixturePlacement(aircon, { x: 5, y: 4 }, context({ fixtures: [table] }));
    expect(result).toMatchObject({ found: true, x: aircon.x, y: aircon.y });
  });
});


describe('exact floor center preview',()=>{
  it('preserves dimensions, rotation and exact sub-mm coordinates without a search',()=>{
    const source={...createFixture('custom',1,1),width:.5,depth:.5,height:.99,rotation:30};const ctx=context({fixtures:[source]});
    const result=planExactFloorFixtureCenter(source,{x:3.1235,y:4.2345},ctx);expect(result.ok).toBe(true);if(result.ok)expect(result.fixture).toEqual({...source,x:2.8735,y:3.9844999999999997});
  });
  it('refuses wall/neighbour/outside and attached without moving',()=>{
    const source={...createFixture('custom',1,1),width:.5,depth:.5,rotation:30};const other={...createFixture('custom',3,3),width:1,depth:1};
    expect(planExactFloorFixtureCenter(source,{x:3.5,y:3.5},context({fixtures:[source,other]}))).toMatchObject({ok:false,reason:'fixture'});
    expect(planExactFloorFixtureCenter(source,{x:-1,y:1},context({fixtures:[source]}))).toMatchObject({ok:false,reason:'outside'});
    const child={...createFixture('custom',1,1),placementMode:'surface' as const,supportFixtureId:source.id};
    expect(planExactFloorFixtureCenter(source,{x:2,y:2},context({fixtures:[source,child]}))).toMatchObject({ok:false,reason:'invalid'});
  });
});


it('exact center rejects finite wall, obstacle and vertical core without snapping elsewhere',()=>{
  const source={...createFixture('custom',1,1),width:.5,depth:.5,rotation:30};const plan=project();
  const wall=createWall(plan,{x:0,y:4},{x:10,y:4},'level_ground');
  const elevator={id:'ev',name:'EV',kind:'elevator',fromLevelId:'level_ground',toLevelId:'level_upper',from:{x:5,y:6},to:{x:5,y:6},width:2,depth:2,direction:'both',accessible:true,locked:false} as VerticalConnection;
  const ctx=context({project:plan,fixtures:[source],walls:[wall],verticalConnections:[elevator],obstacles:[{id:'col',name:'柱',kind:'column',levelId:'level_ground',x:4.6,y:1.6,width:.8,depth:.8,locked:false}] as never});
  expect(planExactFloorFixtureCenter(source,{x:5,y:4},ctx)).toMatchObject({ok:false,reason:'wall'});
  expect(planExactFloorFixtureCenter(source,{x:5,y:2},ctx)).toMatchObject({ok:false,reason:'obstacle'});
  expect(planExactFloorFixtureCenter(source,{x:5,y:6},ctx)).toMatchObject({ok:false,reason:'core'});
});


it('exact floor heading preserves position and rejects rotated collision or dependent child',()=>{
 const source={...createFixture('custom',2,2),width:1.2,depth:.5,rotation:0}; const neighbor={...createFixture('custom',2.4,2.65),width:.4,depth:.4};
 const good=planExactFloorFixtureHeading(source,180,context({fixtures:[source,neighbor]}));expect(good).toEqual({ok:true,fixture:{...source,rotation:180}});
 expect(planExactFloorFixtureHeading(source,90,context({fixtures:[source,neighbor]}))).toMatchObject({ok:false,reason:'fixture'});
 expect(planExactFloorFixtureHeading(source,17,context({fixtures:[source]}))).toMatchObject({ok:false,reason:'invalid'});
 const child={...createFixture('custom',2,2),placementMode:'surface' as const,supportFixtureId:source.id};expect(planExactFloorFixtureHeading(source,180,context({fixtures:[source,child]}))).toMatchObject({ok:false,reason:'invalid'});
});

describe('exact atomic support assembly translation',()=>{
  const support={...createFixture('counter',2,2),id:'support',kind:'counter' as const,rotation:30,width:1.8,depth:.8,height:.85,x:1.1,y:1.6};
  const child={...createFixture('custom',2,2),id:'child',placementMode:'surface' as const,supportFixtureId:support.id,width:.4,depth:.4,height:.3,x:1.8,y:1.8,rotation:30};
  it('preserves direct support relation, relative geometry and dimensions at exact off-grid centre',()=>{
    const initial=JSON.stringify([support,child]);const result=planExactSupportAssemblyCenter(support,{x:3.1235,y:4.2345},context({fixtures:[support,child]}));expect(result.ok).toBe(true);
    if(result.ok){expect(result.assembly).toHaveLength(2);expect(result.assembly?.[0].x).toBeCloseTo(2.2235,10);expect(result.assembly?.[1].x).toBeCloseTo(2.9235,10);expect(result.assembly?.[1].y).toBeCloseTo(4.0345,10);expect(result.assembly?.[1]).toMatchObject({supportFixtureId:support.id,rotation:30,width:.4,depth:.4,height:.3});}
    expect(JSON.stringify([support,child])).toBe(initial);
  });
  it('fails closed on locked child, unsupported overhang, nested descendant, overlapping peer and floor obstacle',()=>{
    const center={x:4,y:4};const check=(fixtures:Fixture[])=>planExactSupportAssemblyCenter(support,center,context({fixtures}));
    expect(check([support,{...child,locked:true}])).toMatchObject({ok:false,reason:'invalid'});
    expect(check([support,{...child,x:2.9}])).toMatchObject({ok:false,reason:'invalid'});
    expect(check([support,child,{...child,id:'nested',supportFixtureId:child.id}])).toMatchObject({ok:false,reason:'invalid'});
    expect(check([support,child,{...child,id:'overlap'}])).toMatchObject({ok:false,reason:'fixture'});
    expect(check([support,child,{...support,id:'other',x:3.1,y:3.6}])).toMatchObject({ok:false,reason:'fixture'});
    expect(planExactSupportAssemblyCenter(support,{x:-1,y:1},context({fixtures:[support,child]}))).toMatchObject({ok:false,reason:'outside'});
  });
});

describe('rigid grounded support assembly heading',()=>{
 const support={...createFixture('counter',2,2),id:'support',rotation:0,width:1.8,depth:.8,height:.85,x:1.1,y:1.6};
 const child={...createFixture('custom',2.3,2),id:'child',placementMode:'surface' as const,supportFixtureId:support.id,width:.4,depth:.2,height:.3,x:2.1,y:1.9,rotation:30};
 it('rotates child offset and heading around authored support center with exact parent corner',()=>{
  const initial=JSON.stringify([support,child]);const result=planExactSupportAssemblyHeading(support,90,context({fixtures:[support,child]}));expect(result.ok).toBe(true);
  if(result.ok){expect(result.fixture).toEqual({...support,rotation:90});const moved=result.assembly?.[1];expect(moved?.x).toBeCloseTo(1.8,10);expect(moved?.y).toBeCloseTo(2.2,10);expect(moved).toMatchObject({supportFixtureId:support.id,rotation:120,width:.4,depth:.2,height:.3});}
  expect(JSON.stringify([support,child])).toBe(initial);
 });
 it('rejects locked child, invalid heading, collision, nesting, wrong FL and old overhang',()=>{
  const check=(fixtures:Fixture[],angle=90)=>planExactSupportAssemblyHeading(support,angle,context({fixtures}));
  expect(check([support,{...child,locked:true}])).toMatchObject({ok:false,reason:'invalid'});
  expect(check([support,child],17)).toMatchObject({ok:false,reason:'invalid'});
  expect(check([support,child,{...support,id:'block',width:.4,depth:.4,x:1.8,y:2.6}])).toMatchObject({ok:false,reason:'fixture'});
  expect(check([support,child,{...child,id:'nested',supportFixtureId:child.id}])).toMatchObject({ok:false,reason:'invalid'});
  expect(check([support,{...child,levelId:'level_upper'}])).toMatchObject({ok:false,reason:'invalid'});
  expect(check([support,{...child,x:3.1}])).toMatchObject({ok:false,reason:'invalid'});
 });
});

describe('precise standalone floor heading',()=>{
 const source={...createFixture('custom',2,2),id:'source',x:1.4,y:1.8,width:1.2,depth:.4,rotation:30};
 it('accepts decimal degrees exactly and rejects rounding, malformed, nonfinite and out-of-range input',()=>{
  expect(parsePreciseFloorHeading('３７．１２５')).toBe(37.125);expect(parsePreciseFloorHeading('.125')).toBe(.125);expect(parsePreciseFloorHeading('360')).toBe(360);
  for(const v of ['','37.1251','-1','360.001','Infinity','1e2','3°','1+2'])expect(parsePreciseFloorHeading(v)).toBeNull();
  for(const v of [NaN,Infinity,37.1251,-1,360.001])expect(planPreciseFloorFixtureHeading(source,v,context({fixtures:[source]}))).toMatchObject({ok:false,reason:'invalid'});
 });
 it('exact stored centre, no size/type change or implicit move, 360 canonical 0',()=>{
  expect(planPreciseFloorFixtureHeading(source,37.125,context({fixtures:[source]}))).toEqual({ok:true,fixture:{...source,rotation:37.125}});
  expect(planPreciseFloorFixtureHeading(source,360,context({fixtures:[source]}))).toEqual({ok:true,fixture:{...source,rotation:0}});
 });
 it('rejects peer collision, locked source/level, attached child, outside',()=>{
  const peer={...source,id:'peer',x:1.8,y:2.5,width:.4,depth:.4,rotation:0};
  expect(planPreciseFloorFixtureHeading(source,89.999,context({fixtures:[source,peer]}))).toMatchObject({ok:false,reason:'fixture'});
  expect(planPreciseFloorFixtureHeading({...source,locked:true},37.125,context({fixtures:[source]}))).toMatchObject({ok:false,reason:'invalid'});
  expect(planPreciseFloorFixtureHeading(source,37.125,context({fixtures:[source],levels:LEVELS.map(l=>({...l,locked:true}))}))).toMatchObject({ok:false,reason:'invalid'});
  expect(planPreciseFloorFixtureHeading(source,37.125,context({fixtures:[source,{...source,id:'child',placementMode:'surface',supportFixtureId:source.id}]}))).toMatchObject({ok:false,reason:'invalid'});
  expect(planPreciseFloorFixtureHeading({...source,x:-.2},37.125,context({fixtures:[source]}))).toMatchObject({ok:false,reason:'outside'});
 });
});

describe('precise grounded support assembly heading',()=>{
 const support={...createFixture('counter',2,2),id:'support',rotation:30,width:1.8,depth:.8,height:.85,x:1.1,y:1.6};
 const radians=Math.PI/6;
 const child={...createFixture('custom',2.3,2),id:'child',placementMode:'surface' as const,supportFixtureId:support.id,width:.4,depth:.2,height:.3,x:2+.3*Math.cos(radians)-.2,y:2+.3*Math.sin(radians)-.1,rotation:35.123456};
 it('preserves relative offset and unrounded child yaw at 37.125° exact',()=>{
  const initial=JSON.stringify([support,child]);const result=planPreciseSupportAssemblyHeading(support,37.125,context({fixtures:[support,child]}));expect(result.ok).toBe(true);
  if(result.ok){expect(result.fixture).toEqual({...support,rotation:37.125});const after=result.assembly?.[1];const a=37.125*Math.PI/180;expect(after?.x).toBeCloseTo(2+.3*Math.cos(a)-.2,12);expect(after?.y).toBeCloseTo(2+.3*Math.sin(a)-.1,12);expect(after?.rotation).toBeCloseTo(child.rotation+7.125,12);expect(after).toMatchObject({supportFixtureId:support.id,width:.4,depth:.2,height:.3});}
  expect(JSON.stringify([support,child])).toBe(initial);
 });
 it('blocks collision, child and level locks, overhang, nesting and invalid decimal input',()=>{
  const check=(fixtures:Fixture[],angle=89.999)=>planPreciseSupportAssemblyHeading(support,angle,context({fixtures}));
  expect(check([support,child,{...support,id:'block',x:1.8,y:2.6,width:.4,depth:.4,rotation:0}])).toMatchObject({ok:false,reason:'fixture'});
  expect(check([support,{...child,locked:true}],37.125)).toMatchObject({ok:false,reason:'invalid'});
  expect(check([support,{...child,x:3.5}],37.125)).toMatchObject({ok:false,reason:'invalid'});
  expect(check([support,child,{...child,id:'nested',supportFixtureId:child.id}],37.125)).toMatchObject({ok:false,reason:'invalid'});
  expect(check([support,child],37.1251)).toMatchObject({ok:false,reason:'invalid'});
  expect(planPreciseSupportAssemblyHeading(support,37.125,context({fixtures:[support,child],levels:LEVELS.map(l=>({...l,locked:true}))}))).toMatchObject({ok:false,reason:'invalid'});
 });
});

describe('strict precise wall face gap placement',()=>{
 const source={...createFixture('custom',2,2),id:'source',width:1.2,depth:.6,rotation:37.125,x:1.4,y:1.7};
 const wall=createWall(project(),{x:.1,y:.5},{x:9,y:.5},'level_ground');wall.thickness=.03;
 const ctx=context({fixtures:[source],walls:[wall]});
 it('uses actual wall face and exact 0.1mm gap, preserves rotation/axis',()=>{
  const result=planStrictFloorFixtureWallGap(source,wall,123.4,ctx);expect(result.ok).toBe(true);
  if(result.ok){expect(result.fixture.x).toBe(source.x);expect(result.fixture.rotation).toBe(source.rotation);expect(Math.min(...fixturePolygon(result.fixture).map(p=>p.y))-.515).toBeCloseTo(.1234,12);}
  const tangent=planStrictFloorFixtureWallGap(source,wall,0,ctx);expect(tangent.ok).toBe(true);
  if(tangent.ok)expect(Math.min(...fixturePolygon(tangent.fixture).map(p=>p.y))-.515).toBeCloseTo(0,12);
 });
 it('refuses obstacle/peer, invalid target, lock, support relation and invalid precision',()=>{
  const peer={...source,id:'peer',x:1.7,y:.6,width:.6,depth:.6,rotation:0};
  expect(planStrictFloorFixtureWallGap(source,wall,100,context({fixtures:[source,peer],walls:[wall]}))).toMatchObject({ok:false,reason:'fixture'});
  expect(planStrictFloorFixtureWallGap({...source,locked:true},wall,100,ctx)).toMatchObject({ok:false,reason:'invalid'});
  expect(planStrictFloorFixtureWallGap(source,wall,12.34,ctx)).toMatchObject({ok:false,reason:'invalid'});
  expect(planStrictFloorFixtureWallGap(source,wall,100,context({fixtures:[source,{...source,id:'child',supportFixtureId:source.id}],walls:[wall]}))).toMatchObject({ok:false,reason:'invalid'});
  expect(planStrictFloorFixtureWallGap(source,{...wall,id:'missing'},100,ctx)).toMatchObject({ok:false,reason:'invalid'});
 });
});

describe('exact absolute projected footprint corner move',()=>{
 const source={...createFixture('custom',2,2),id:'source',x:1.4,y:1.7,width:1.2,depth:.6,rotation:37.125};
 it('sets projected min or max X/Y exactly at arbitrary angle without resizing/rotation',()=>{
  for(const [anchor,target,extreme] of [['projected-min',{x:3.1235,y:4.2345},Math.min],['projected-max',{x:5.7891,y:6.4321},Math.max]] as const){
   const result=planExactFloorFixtureProjectedCorner(source,target,anchor,context({fixtures:[source]}));expect(result.ok).toBe(true);
   if(result.ok){const corners=fixturePolygon(result.fixture);expect(extreme(...corners.map(p=>p.x))).toBeCloseTo(target.x,12);expect(extreme(...corners.map(p=>p.y))).toBeCloseTo(target.y,12);expect(result.fixture).toMatchObject({id:source.id,rotation:37.125,width:1.2,depth:.6});}
  }
 });
 it('rejects overlap, outside, locked floor/fixture, invalid coordinate, and attached child',()=>{
  const peer={...source,id:'peer',x:3.1,y:4.1,width:.4,depth:.4,rotation:0};
  expect(planExactFloorFixtureProjectedCorner(source,{x:3,y:4},'projected-min',context({fixtures:[source,peer]}))).toMatchObject({ok:false,reason:'fixture'});
  expect(planExactFloorFixtureProjectedCorner(source,{x:-.01,y:2},'projected-min',context({fixtures:[source]}))).toMatchObject({ok:false,reason:'outside'});
  expect(planExactFloorFixtureProjectedCorner(source,{x:NaN,y:2},'projected-min',context({fixtures:[source]}))).toMatchObject({ok:false,reason:'invalid'});
  expect(planExactFloorFixtureProjectedCorner({...source,locked:true},{x:3,y:4},'projected-min',context({fixtures:[source]}))).toMatchObject({ok:false,reason:'invalid'});
  expect(planExactFloorFixtureProjectedCorner(source,{x:3,y:4},'projected-min',context({fixtures:[source],levels:LEVELS.map(l=>({...l,locked:true}))}))).toMatchObject({ok:false,reason:'invalid'});
  expect(planExactFloorFixtureProjectedCorner(source,{x:3,y:4},'projected-min',context({fixtures:[source,{...source,id:'child',supportFixtureId:source.id}]}))).toMatchObject({ok:false,reason:'invalid'});
 });
});

describe('strict one-axis projected peer spacing',()=>{
 const source={...createFixture('custom',2,2),id:'source',x:1.1,y:1.1,width:1.2,depth:.6,rotation:37.125};
 const peer={...createFixture('custom',4,4),id:'peer',x:3.1,y:3.1,width:.8,depth:.7,rotation:60,locked:true};
 const ctx=context({fixtures:[source,peer]});
 it('positions all four explicit sides at 123.4mm from projected edge, preserves other axis and reference',()=>{
  const initial=JSON.stringify([source,peer]);for(const side of ['x-before','x-after','y-before','y-after'] as const){
   const result=planStrictFloorFixturePeerGap(source,peer,side,123.4,ctx);expect(result.ok).toBe(true);
   if(result.ok){const axis=side.startsWith('x')?'x':'y',other=axis==='x'?'y':'x';const a=fixturePolygon(result.fixture).map(p=>p[axis]),b=fixturePolygon(peer).map(p=>p[axis]);const gap=side.endsWith('before')?Math.min(...b)-Math.max(...a):Math.min(...a)-Math.max(...b);
    expect(gap).toBeCloseTo(.1234,12);expect(result.fixture[other]).toBe(source[other]);expect(result.fixture).toMatchObject({rotation:37.125,width:1.2,depth:.6});}
  }expect(JSON.stringify([source,peer])).toBe(initial);
 });
 it('rejects overlap with third fixture, invalid precision/peer/level/lock and supported source',()=>{
  const blocker={...source,id:'blocker',x:4.25,y:1.1,width:.7,depth:.7,rotation:0};
  expect(planStrictFloorFixturePeerGap(source,peer,'x-after',100,context({fixtures:[source,peer,blocker]}))).toMatchObject({ok:false,reason:'fixture'});
  expect(planStrictFloorFixturePeerGap(source,peer,'x-after',12.34,ctx)).toMatchObject({ok:false,reason:'invalid'});
  expect(planStrictFloorFixturePeerGap(source,{...peer,levelId:'level_upper'},'x-after',100,ctx)).toMatchObject({ok:false,reason:'invalid'});
  expect(planStrictFloorFixturePeerGap({...source,locked:true},peer,'x-after',100,ctx)).toMatchObject({ok:false,reason:'invalid'});
  expect(planStrictFloorFixturePeerGap(source,peer,'x-after',100,context({fixtures:[source,peer,{...source,id:'child',supportFixtureId:source.id}]}))).toMatchObject({ok:false,reason:'invalid'});
 });
});

describe('strict exact floor fixture duplicate',()=>{
 const source={...createFixture('custom',4,4),id:'source',x:3.4,y:3.7,width:1.2,depth:.6,rotation:37.125,phase:'existing' as const,fixtureTypeId:'type-native',assetPresetId:'native'};
 const ctx=context({fixtures:[source]});
 it('copies into all four directions with exact edge interval and same type/asset, new phase/ID',()=>{
  const initial=JSON.stringify(source);for(const side of ['x-before','x-after','y-before','y-after'] as const){
   const result=planStrictFloorFixtureDuplicate(source,'new-id',side,123.4,ctx);expect(result.ok).toBe(true);
   if(result.ok){const axis=side.startsWith('x')?'x':'y',other=axis==='x'?'y':'x';const a=fixturePolygon(result.fixture).map(p=>p[axis]),b=fixturePolygon(source).map(p=>p[axis]);const gap=side.endsWith('before')?Math.min(...b)-Math.max(...a):Math.min(...a)-Math.max(...b);
    expect(gap).toBeCloseTo(.1234,12);expect(result.fixture[other]).toBe(source[other]);expect(result.fixture).toMatchObject({id:'new-id',phase:'new',rotation:37.125,width:1.2,depth:.6,fixtureTypeId:'type-native',assetPresetId:'native'});expect(result.fixture.supportFixtureId).toBeUndefined();
   }
  }expect(JSON.stringify(source)).toBe(initial);
 });
 it('rejects collision, outside, locks, ID collision, invalid gap, linked child',()=>{
  const blocker={...source,id:'blocker',x:4.8,y:3.7,width:.7,depth:.7,rotation:0};
  expect(planStrictFloorFixtureDuplicate(source,'new','x-after',100,context({fixtures:[source,blocker]}))).toMatchObject({ok:false,reason:'fixture'});
  expect(planStrictFloorFixtureDuplicate(source,'source','x-after',100,ctx)).toMatchObject({ok:false,reason:'invalid'});
  expect(planStrictFloorFixtureDuplicate(source,'new','x-after',12.34,ctx)).toMatchObject({ok:false,reason:'invalid'});
  expect(planStrictFloorFixtureDuplicate(source,'new','x-after',100,context({fixtures:[source,{...source,id:'child',supportFixtureId:source.id}]}))).toMatchObject({ok:false,reason:'invalid'});
  const locked={...source,locked:true};expect(planStrictFloorFixtureDuplicate(locked,'new','x-after',100,context({fixtures:[locked]}))).toMatchObject({ok:false,reason:'invalid'});
  const edge={...source,x:.1};expect(planStrictFloorFixtureDuplicate(edge,'new','x-before',100,context({fixtures:[edge]}))).toMatchObject({ok:false,reason:'outside'});
 });
});

describe('atomic exact equal-spaced floor row copies',()=>{
 const source={...createFixture('custom',2,2),id:'source',x:1.4,y:1.7,width:.8,depth:.6,rotation:37.125,phase:'existing' as const,fixtureTypeId:'type-native',assetPresetId:'native'};
 const ctx=context({fixtures:[source]});
 it('preflights 2-4 exact copies in index order; no type or original change',()=>{
  const before=JSON.stringify(source);for(const n of [2,3,4]){
   const ids=Array.from({length:n},(_,i)=>'copy-'+i);
   const result=planStrictFloorFixtureRepeatedDuplicate(source,ids,'x-after',123.4,ctx);expect(result.ok).toBe(true);
   if(result.ok){expect(result.copies?.map(item=>item.id)).toEqual(ids);const row=[source,...result.copies!];for(let i=1;i<row.length;i++){
    const curr=fixturePolygon(row[i]).map(p=>p.x),prev=fixturePolygon(row[i-1]).map(p=>p.x);
    expect(Math.min(...curr)-Math.max(...prev)).toBeCloseTo(.1234,12);
    expect(row[i]).toMatchObject({phase:'new',rotation:37.125,y:source.y,fixtureTypeId:'type-native',assetPresetId:'native'});
    expect(row[i].supportFixtureId).toBeUndefined();
   }}
  }expect(JSON.stringify(source)).toBe(before);
 });
 it('first or later candidate failure exposes no partial copies; rejects duplicate IDs, count, locked and links',()=>{
  const blocker={...source,id:'blocker',x:3.65,y:1.7,width:.5,depth:.6,rotation:0};
  const result=planStrictFloorFixtureRepeatedDuplicate(source,['c1','c2','c3'],'x-after',123.4,context({fixtures:[source,blocker]}));
  expect(result).toMatchObject({ok:false,reason:'fixture',failedIndex:2});expect('copies' in result).toBe(false);
  expect(planStrictFloorFixtureRepeatedDuplicate(source,['c1'],'x-after',100,ctx)).toMatchObject({ok:false,reason:'invalid'});
  expect(planStrictFloorFixtureRepeatedDuplicate(source,['c1','c1'],'x-after',100,ctx)).toMatchObject({ok:false,reason:'invalid'});
  expect(planStrictFloorFixtureRepeatedDuplicate(source,['source','c2'],'x-after',100,ctx)).toMatchObject({ok:false,reason:'invalid'});
  const locked={...source,locked:true};expect(planStrictFloorFixtureRepeatedDuplicate(locked,['c1','c2'],'x-after',100,context({fixtures:[locked]}))).toMatchObject({ok:false,reason:'invalid'});
  expect(planStrictFloorFixtureRepeatedDuplicate(source,['c1','c2'],'x-after',100,context({fixtures:[source,{...source,id:'child',supportFixtureId:source.id}]}))).toMatchObject({ok:false,reason:'invalid'});
 });
});

it('duplicate thumbnail matches verified rotated geometry and marks atomic failure without fixture payload',()=>{
 const source={...createFixture('custom',2,2),id:'source',x:1.4,y:1.7,width:.8,depth:.6,rotation:37.125};
 const initial=JSON.stringify(source);
 const result=planStrictFloorFixtureRepeatedDuplicate(source,['a','b','c'],'x-after',123.4,context({fixtures:[source]}));
 expect(result.ok).toBe(true);
 const row=floorDuplicatePreviewPolygons(source,'x-after',123.4,3,result);
 if(result.ok)expect(row.map(item=>item.polygon)).toEqual(result.copies!.map(fixturePolygon));
 expect(row.map(item=>item.state)).toEqual(['ready','ready','ready']);
 const blocked=floorDuplicatePreviewPolygons(source,'x-after',123.4,3,{ok:false,reason:'fixture',failedIndex:2});
 expect(blocked.map(item=>item.state)).toEqual(['cancelled','blocked','unchecked']);
 for(let n=0;n<3;n++)for(let k=0;k<4;k++)expect(blocked[n].polygon[k].x).toBeCloseTo(row[n].polygon[k].x,12);
 expect(Object.keys(blocked[0]).sort()).toEqual(['index','polygon','state']);
 expect(floorDuplicatePreviewPolygons(source,'x-after',123.45,3,result)).toEqual([]);
 expect(JSON.stringify(source)).toBe(initial);
});

it('verified repeated projection total includes the source, rotated copies and exact gaps only on success',()=>{
 const source={...createFixture('custom',4,4),id:'source',x:4.2,y:3.7,width:.8,depth:.6,rotation:37.125};
 const initial=JSON.stringify(source),poly=fixturePolygon(source),width=Math.max(...poly.map(p=>p.x))-Math.min(...poly.map(p=>p.x)),depth=Math.max(...poly.map(p=>p.y))-Math.min(...poly.map(p=>p.y));
 for(const side of ['x-before','x-after','y-before','y-after'] as const){
  const r=planStrictFloorFixtureRepeatedDuplicate(source,['a','b','c'],side,123.4,context({fixtures:[source]}));
  expect(r.ok).toBe(true);const s=floorDuplicatePreviewSpan(source,side,123.4,3,r)!;expect(s.count).toBe(4);expect(s.gapTotal).toBeCloseTo(.3702,12);
  expect(s.spanX).toBeCloseTo(side.startsWith('x')?width*4+.3702:width,12);expect(s.spanY).toBeCloseTo(side.startsWith('y')?depth*4+.3702:depth,12);
  expect(floorDuplicatePreviewSpan(source,side,123.4,4,r)).toBeNull();
  expect(floorDuplicatePreviewSpan(source,side,123.45,3,r)).toBeNull();
 }
 expect(floorDuplicatePreviewSpan(source,'x-after',123.4,3,{ok:false,reason:'fixture',failedIndex:2})).toBeNull();
 expect(JSON.stringify(source)).toBe(initial);
});
