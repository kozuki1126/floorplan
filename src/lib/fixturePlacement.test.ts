import { describe, expect, it } from 'vitest';
import type { Fixture, Level, Opening, Wall } from '../types';
import { applyFixturePatch, findSupportFixture, fixtureMountingHeight, fixturePlacementBaseElevation, isValidFixtureSupport, normalizeFixtureSupportGraph, hasValidWallFixtureHost, normalizeFixtureWallHosts, planWallFixturePlacement, preciseFixtureNudge, planFloorFixtureWallGap, planFloorFixtureReferenceAlignment, measureFloorFixturePair, hasValidCeilingPanelHost, ceilingPanelHostElevation, directCeilingReferenceHostElevation, hasValidDirectCeilingReferenceHost, xfxLightNominal, isDirectCeilingReference, qt300Nominal, rftColdFreezerNominal, sarOpenGlassNominal, mgtxNominal, mehxClosedNominal, isMehxClosedReference, billyNominal, isBillyKnownFamily, isBillyAnchoringReference, hasValidQt300Support, hasGroundedQt300Reference, qt30hNominal, hasValidQt30hSupport, hasGroundedQt30hReference, measureFloorFixtureWall, measureSurfaceFixtureSupport, planSurfaceFixtureEdgeAlignment, measureSurfaceSiblingSpacing, planSurfaceFixtureSideDuplicate, planSurfaceFixtureCenterTransfer, planSurfaceFixtureInPlaceRotation, planPreciseSurfaceFixtureInPlaceRotation, isSupportFixture, isVisualOnlyRiceCart, hasGroundedGeometricSupport, planSupportedFixtureRotationGesture, planSurfaceFixtureLocalNudge, fixtureSupportPlane, placeFixtureOnSupport, coldWorktableDeckOverlay, isVisualOnlyHandwashStand, isVisualOnlyWastebin, isVisualOnlyTeaDispenser, isVisualOnlyKnifeCabinet, isVisualOnlyDishDispenser, isVisualOnlyXCart, isVisualOnlyUmbrellaStand, isVisualOnlyGuidePole, isVisualOnlySign, isVisualOnlyBakeryCart, isVisualOnlySupportChair, isVisualOnlyThreeSeatBench, isVisualOnlyShoppingCart, isVisualOnlyFoldedBasket, isVisualOnlyGarmentRack, isVisualOnlyFittingRoom, isVisualOnlyShoeMirrorStool, isVisualOnlyDigitalAFrame, isVisualOnlyDoubleBowlSink, isVisualOnlyElectricGriddle, isVisualOnlyLateralShowcase, isVisualOnlyNocriaX, isVisualOnlyWebSpeezaS, isVisualOnlyMshcRamp, mshcRampNominal, doubleBowlSinkNominal, measureDoubleBowlSinkReferencePoints, measureFixtureFrontProjection, measureFixtureLongitudinalEndClearance, parseFloorWallGapMm, measureFixtureAuthoredEnvelope } from './fixturePlacement';

function makeFixture(patch: Partial<Fixture> & Pick<Fixture, 'id'>): Fixture {
  const { id, ...rest } = patch;
  return {
    id,
    name: id,
    kind: 'custom',
    levelId: 'level_ground',
    x: 0,
    y: 0,
    width: 0.3,
    depth: 0.3,
    height: 0.2,
    rotation: 0,
    color: '#888888',
    locked: false,
    ...rest,
  };
}

describe('surface fixture placement', () => {
  it('shares FL-relative base heights for floor, supported surface, ceiling, and wall placement', () => {
    const support = makeFixture({ id: 'support', kind: 'table2', width: 1, depth: 1, height: 0.75 });
    const surface = makeFixture({ id: 'surface', placementMode: 'surface', supportFixtureId: support.id, x: 0.35, y: 0.35, height: 0.2 });
    const floor = makeFixture({ id: 'floor', placementMode: 'floor', supportFixtureId: support.id, height: 1 });
    const ceiling = makeFixture({ id: 'ceiling', placementMode: 'ceiling', height: 0.3 });
    const wall = makeFixture({ id: 'wall', placementMode: 'wall', height: 0.3 });
    const fixtures = [support, surface, floor, ceiling, wall];

    expect(fixturePlacementBaseElevation(floor, fixtures, 3)).toBe(0);
    expect(fixturePlacementBaseElevation(surface, fixtures, 3)).toBe(0.75);
    expect(fixturePlacementBaseElevation(ceiling, fixtures, 3)).toBeCloseTo(2.65);
    expect(fixturePlacementBaseElevation(wall, fixtures, 3)).toBeCloseTo(2.48);
  });

  it('keeps wall and ceiling bases inside low or malformed storey heights', () => {
    const tallCeiling = makeFixture({ id: 'ceiling', placementMode: 'ceiling', height: 1 });
    const tallWall = makeFixture({ id: 'wall', placementMode: 'wall', height: 1 });

    expect(fixturePlacementBaseElevation(tallCeiling, [tallCeiling], 0.8)).toBe(0);
    expect(fixturePlacementBaseElevation(tallWall, [tallWall], 2.4)).toBeCloseTo(1.35);
    expect(fixturePlacementBaseElevation(tallWall, [tallWall], Number.NaN)).toBe(0);
  });

  it('mounts wall and ceiling fixtures below the lowest authored ceiling at their footprint', () => {
    const ceilingFixture = makeFixture({ id: 'ceiling-fixture', placementMode: 'ceiling', x: 1, y: 1, height: 0.3 });
    const outsideFixture = makeFixture({ id: 'outside', placementMode: 'ceiling', x: 4, y: 4, height: 0.3 });
    const ceiling = { id: 'ceiling', name: '下がり天井', levelId: 'level_ground', x: 0, y: 0, width: 3, depth: 3, elevation: 2.4, thickness: 0.08, locked: false };

    expect(fixtureMountingHeight(ceilingFixture, [ceiling], 3)).toBe(2.4);
    expect(fixturePlacementBaseElevation(ceilingFixture, [ceilingFixture, outsideFixture], 3, [ceiling])).toBeCloseTo(2.05);
    expect(fixturePlacementBaseElevation(outsideFixture, [ceilingFixture, outsideFixture], 3, [ceiling])).toBeCloseTo(2.65);
  });

  it('uses rotated footprints instead of accepting an AABB corner as support', () => {
    const support = makeFixture({ id: 'support', kind: 'table2', width: 2, depth: 0.8, height: 0.75, rotation: 45 });
    const outside = makeFixture({ id: 'outside', placementMode: 'surface', x: 0.05, y: -0.45 });
    expect(findSupportFixture([support, outside], outside)).toBeUndefined();
  });

  it('keeps a surface fixture attached when its true footprint is covered', () => {
    const support = makeFixture({ id: 'support', kind: 'table2', width: 2, depth: 0.8, height: 0.75, rotation: 45 });
    const centered = makeFixture({ id: 'centered', placementMode: 'surface', x: 0.85, y: 0.25, rotation: 45 });
    expect(findSupportFixture([support, centered], centered)?.id).toBe('support');
  });

  it('never attaches a surface fixture to a support on another level', () => {
    const support = makeFixture({ id: 'support', kind: 'table2', width: 2, depth: 1, levelId: 'level_ground' });
    const child = makeFixture({ id: 'child', placementMode: 'surface', x: 0.8, y: 0.35, levelId: 'level_2' });
    expect(findSupportFixture([support, child], child)).toBeUndefined();
  });

  it('rejects self-referential and cyclic support updates', () => {
    const first = makeFixture({ id: 'first' });
    const second = makeFixture({ id: 'second', supportFixtureId: 'first' });

    expect(applyFixturePatch([first, second], 'first', { supportFixtureId: 'first' })[0].supportFixtureId).toBeUndefined();
    expect(applyFixturePatch([first, second], 'first', { supportFixtureId: 'second' })[0].supportFixtureId).toBeUndefined();
  });

  it('updates only the requested level when corrupted input contains the same fixture id on two floors', () => {
    const first = makeFixture({ id: 'duplicate', levelId: 'level_first', x: 1 });
    const second = makeFixture({ id: 'duplicate', levelId: 'level_second', x: 2 });
    const updated = applyFixturePatch([first, second], 'duplicate', { x: 9 }, 'level_second');

    expect(updated[0].x).toBe(1);
    expect(updated[1].x).toBe(9);
  });

  it('requires a surface child, a support-capable parent, and full footprint containment', () => {
    const support = makeFixture({ id: 'support', kind: 'table2', width: 1, depth: 1 });
    const floorChild = makeFixture({ id: 'floor-child', x: 0.35, y: 0.35 });
    const surfaceChild = makeFixture({ id: 'surface-child', placementMode: 'surface', x: 0.35, y: 0.35 });
    const overhanging = makeFixture({ id: 'overhanging', placementMode: 'surface', x: 0.85, y: 0.35 });
    const shelf = makeFixture({ id: 'shelf', kind: 'shelf', width: 1, depth: 1 });

    expect(isValidFixtureSupport([support, floorChild], floorChild, support)).toBe(false);
    expect(isValidFixtureSupport([support, surfaceChild], surfaceChild, support)).toBe(true);
    expect(isValidFixtureSupport([support, overhanging], overhanging, support)).toBe(false);
    expect(isValidFixtureSupport([shelf, surfaceChild], surfaceChild, shelf)).toBe(false);
  });

  it('rejects demolished, wall-mounted, and ceiling-mounted support parents', () => {
    const child = makeFixture({ id: 'child', placementMode: 'surface', x: 0.35, y: 0.35, width: 0.3, depth: 0.3 });
    const base = makeFixture({ id: 'support', kind: 'table2', width: 1, depth: 1 });

    expect(isValidFixtureSupport([{ ...base, phase: 'demolish' }, child], child, { ...base, phase: 'demolish' })).toBe(false);
    expect(isValidFixtureSupport([{ ...base, placementMode: 'wall' }, child], child, { ...base, placementMode: 'wall' })).toBe(false);
    expect(isValidFixtureSupport([{ ...base, placementMode: 'ceiling' }, child], child, { ...base, placementMode: 'ceiling' })).toBe(false);
    expect(isValidFixtureSupport([{ ...base, placementMode: 'surface' }, child], child, { ...base, placementMode: 'surface' })).toBe(true);
  });

  it('repositions a child after parent rotation and safely detaches it after an impossible shrink', () => {
    const support = makeFixture({ id: 'support', kind: 'table2', width: 1.4, depth: 0.8, x: 1, y: 1 });
    const child = makeFixture({ id: 'child', placementMode: 'surface', supportFixtureId: 'support', x: 1.55, y: 1.25, width: 0.3, depth: 0.3 });
    const rotated = applyFixturePatch([support, child], support.id, { rotation: 90 });
    const rotatedSupport = rotated.find((item) => item.id === support.id)!;
    const rotatedChild = rotated.find((item) => item.id === child.id)!;

    expect(rotatedChild.supportFixtureId).toBe(support.id);
    expect(isValidFixtureSupport(rotated, rotatedChild, rotatedSupport)).toBe(true);

    const shrunk = applyFixturePatch(rotated, support.id, { width: 0.15, depth: 0.15 });
    expect(shrunk.find((item) => item.id === child.id)?.supportFixtureId).toBeUndefined();
  });

  it('detaches descendants when a support changes phase or placement semantics', () => {
    const support = makeFixture({ id: 'support', kind: 'table2', width: 1, depth: 1 });
    const child = makeFixture({ id: 'child', placementMode: 'surface', supportFixtureId: support.id, x: 0.35, y: 0.35 });

    expect(applyFixturePatch([support, child], support.id, { phase: 'demolish' })[1].supportFixtureId).toBeUndefined();
    expect(applyFixturePatch([support, child], support.id, { placementMode: 'wall' })[1].supportFixtureId).toBeUndefined();
    expect(applyFixturePatch([support, child], support.id, { assetPresetId: 'panasonic-cslx903d2' })[1].supportFixtureId).toBeUndefined();
  });

  it('re-evaluates automatic support when an asset preset changes placement mode', () => {
    const support = makeFixture({ id: 'support', kind: 'table2', width: 1, depth: 1 });
    const child = makeFixture({ id: 'child', x: 0.35, y: 0.35 });
    const updated = applyFixturePatch([support, child], child.id, { assetPresetId: 'teraoka-web3800p' });

    expect(updated.find((item) => item.id === child.id)?.supportFixtureId).toBe(support.id);
  });

  it('normalizes malformed imported support graphs without moving authored coordinates', () => {
    const invalidParent = makeFixture({ id: 'shelf', kind: 'shelf', width: 2, depth: 2 });
    const child = makeFixture({ id: 'child', placementMode: 'surface', supportFixtureId: 'shelf', x: 0.4, y: 0.4 });
    const normalized = normalizeFixtureSupportGraph([invalidParent, child]);

    expect(normalized[1]).toMatchObject({ x: child.x, y: child.y, supportFixtureId: undefined });
  });

  it('keeps a valid nested support DAG together when the root support moves', () => {
    const root = makeFixture({ id: 'root', kind: 'table4', width: 2, depth: 2, x: 1, y: 1 });
    const middle = makeFixture({ id: 'middle', kind: 'counter', placementMode: 'surface', supportFixtureId: 'root', width: 1, depth: 1, x: 1.5, y: 1.5 });
    const top = makeFixture({ id: 'top', placementMode: 'surface', supportFixtureId: 'middle', x: 1.85, y: 1.85 });
    const moved = applyFixturePatch([root, middle, top], root.id, { x: 2, y: 3 });

    expect(moved.find((item) => item.id === 'middle')).toMatchObject({ x: 2.5, y: 3.5, supportFixtureId: 'root' });
    expect(moved.find((item) => item.id === 'top')).toMatchObject({ x: 2.85, y: 3.85, supportFixtureId: 'middle' });
  });
});


describe('explicit geometric wall mounting',()=>{
  const wall:Wall={id:'wall',name:'壁',levelId:'level_ground',start:{x:0,y:1},end:{x:6,y:1},thickness:.1,height:3.2,baseOffset:0,phase:'existing',locked:false};
  const ac=makeFixture({id:'hvac',kind:'aircon',placementMode:'wall',width:.799,depth:.385,height:.295,x:2,y:0,rotation:30});
  const level:Level={id:'level_ground',name:'1階',elevation:0,height:3.2,locked:false};
  it('mounts on the nearest side with back face flush and exact envelope',()=>{
    const placed=planWallFixturePlacement(ac,wall,3.2)!;
    expect(placed).toMatchObject({hostWallId:wall.id,hostWallSide:-1,rotation:0,width:.799,depth:.385,height:.295});
    expect(placed.y+placed.depth).toBeCloseTo(.95,6);
    expect(hasValidWallFixtureHost(placed,[wall],3.2)).toBe(true);
    const opposite=planWallFixturePlacement({...ac,y:2},wall,3.2)!;
    expect(opposite).toMatchObject({hostWallSide:1,rotation:180});
    expect(hasValidWallFixtureHost(opposite,[wall],3.2)).toBe(true);
  });
  it('supports exact diagonal alignment and detects invalid geometry or invalid wall height',()=>{
    const diagonal={...wall,end:{x:6,y:3}};
    const placed=planWallFixturePlacement(ac,diagonal,3.2)!;
    expect(placed.rotation%30).not.toBe(0);
    expect(hasValidWallFixtureHost(placed,[diagonal],3.2)).toBe(true);
    const invalids=[{...wall,height:1},{...wall,phase:'demolish' as const},{...wall,levelId:'different'},{...wall,end:{x:.5,y:1}}];
    for(const invalid of invalids)expect(planWallFixturePlacement(ac,invalid,3.2)).toBeUndefined();
    expect(hasValidWallFixtureHost({...placed,x:placed.x+.05},[diagonal],3.2)).toBe(false);
  });
  it('clears references after deletion or wall edits without relocating or resizing the fixture',()=>{
    const placed=planWallFixturePlacement(ac,wall,3.2)!;
    const stable=[placed];
    expect(normalizeFixtureWallHosts(stable,[wall],[level])).toBe(stable);
    expect(normalizeFixtureWallHosts(stable,[],[level])).toEqual([{...placed,hostWallId:undefined,hostWallSide:undefined}]);
    expect(normalizeFixtureWallHosts(stable,[{...wall,thickness:.4}],[level])).toEqual([{...placed,hostWallId:undefined,hostWallSide:undefined}]);
  });
});


describe('wall fixture and authored opening projection conflicts',()=>{
  const level:Level={id:'level_ground',name:'1階',elevation:0,height:3.2,locked:false};
  const wall:Wall={id:'wall-openings',name:'壁',levelId:level.id,start:{x:0,y:1},end:{x:6,y:1},thickness:.1,height:3.2,baseOffset:0,phase:'new',locked:false};
  const source=makeFixture({id:'ac',kind:'aircon',placementMode:'wall',x:2,y:.565,width:.799,depth:.385,height:.295});
  const placed=planWallFixturePlacement(source,wall,level.height)!;
  const along=placed.x+placed.width/2;
  const opening:Opening={id:'opening',name:'開口',kind:'window',hostWallId:wall.id,offset:along,width:1,height:.4,sillHeight:2.7,handing:'left',operation:'fixed',locked:false};
  it('rejects an opening only if both wall-length and FL height intervals overlap',()=>{
    const doorBelow={...opening,kind:'door' as const,sillHeight:0,height:2.1};
    const elsewhere={...opening,offset:5.2};
    expect(hasValidWallFixtureHost(placed,[wall],level.height,[],[doorBelow])).toBe(true);
    expect(hasValidWallFixtureHost(placed,[wall],level.height,[],[elsewhere])).toBe(true);
    expect(hasValidWallFixtureHost(placed,[wall],level.height,[],[opening])).toBe(false);
    expect(hasValidWallFixtureHost({...placed,hostWallSide:1,rotation:180,y:1.05},[wall],level.height,[],[opening])).toBe(false);
    expect(planWallFixturePlacement(source,wall,level.height,[],[opening])).toBeUndefined();
    expect(hasValidWallFixtureHost(placed,[wall],level.height,[],[{...opening,hostWallId:'other-wall'}])).toBe(true);
  });
  it('uses wall base offset and exact projected intervals; does not certify edge clearance',()=>{
    const raised={...wall,baseOffset:.4,height:2.8};
    const adjusted=planWallFixturePlacement(source,raised,level.height)!;
    expect(hasValidWallFixtureHost(adjusted,[raised],level.height,[],[{...opening,sillHeight:2.3}])).toBe(false);
    const touching={...opening,offset:along+placed.width/2+opening.width/2};
    expect(hasValidWallFixtureHost(placed,[wall],level.height,[],[touching])).toBe(true);
    const top=fixturePlacementBaseElevation(placed,[],level.height)+placed.height!;
    expect(hasValidWallFixtureHost(placed,[wall],level.height,[],[{...opening,sillHeight:top}])).toBe(true);
  });
  it('invalidates previously valid references without moving or resizing, including malformed hosted openings',()=>{
    const previous=JSON.stringify(placed);
    expect(normalizeFixtureWallHosts([placed],[wall],[level],[],[opening])).toEqual([{...placed,hostWallId:undefined,hostWallSide:undefined}]);
    expect(normalizeFixtureWallHosts([placed],[wall],[level],[],[{...opening,width:NaN}])).toEqual([{...placed,hostWallId:undefined,hostWallSide:undefined}]);
    expect(JSON.stringify(placed)).toBe(previous);
  });
});


describe('explicit FL wall mounting base',()=>{
  const wall:Wall={id:'wall',name:'壁',levelId:'level_ground',start:{x:0,y:1},end:{x:6,y:1},thickness:.1,height:3.2,baseOffset:0,phase:'new',locked:false};
  const source=makeFixture({id:'hvac',kind:'aircon',placementMode:'wall',width:.799,depth:.385,height:.295,x:2,y:0});
  const mounted=planWallFixturePlacement(source,wall,3.2)!;
  it('retains old heuristic and uses the exact explicit FL value only in wall mode',()=>{
    expect(fixturePlacementBaseElevation(mounted,[],3.2)).toBeCloseTo(2.685,8);
    const explicit={...mounted,wallMountBaseElevation:2.1235};
    expect(fixturePlacementBaseElevation(explicit,[],3.2)).toBe(2.1235);
    expect(hasValidWallFixtureHost(explicit,[wall],3.2)).toBe(true);
    expect(fixturePlacementBaseElevation({...explicit,placementMode:'floor'},[],3.2)).toBe(0);
  });
  it('rejects explicit heights that cross the wall, ceiling or authored opening',()=>{
    const explicit={...mounted,wallMountBaseElevation:2.3};
    const window:Opening={id:'high',name:'高窓',kind:'window',hostWallId:wall.id,offset:mounted.x+mounted.width/2,width:1,height:.4,sillHeight:2.4,handing:'left',operation:'fixed',locked:false};
    expect(hasValidWallFixtureHost(explicit,[wall],3.2,[],[window])).toBe(false);
    expect(hasValidWallFixtureHost({...explicit,wallMountBaseElevation:1.9},[wall],3.2,[],[window])).toBe(true);
    expect(hasValidWallFixtureHost({...explicit,wallMountBaseElevation:3.1},[wall],3.2)).toBe(false);
    expect(hasValidWallFixtureHost({...explicit,wallMountBaseElevation:-.1},[wall],3.2)).toBe(false);
    expect(hasValidWallFixtureHost(explicit,[{...wall,height:2.5}],3.2)).toBe(false);
    const ceiling={id:'low',name:'天井',levelId:'level_ground',x:0,y:0,width:6,depth:1,elevation:2.5,thickness:.05,locked:false};
    expect(hasValidWallFixtureHost(explicit,[wall],3.2,[ceiling])).toBe(false);
  });
});


describe('explicit grid-independent precision nudge',()=>{
  const item=makeFixture({id:'standalone',kind:'table2',x:1.0255,y:2.1235,rotation:30});
  it('moves only the requested drawing coordinate by the exact chosen mm',()=>{
    const other=makeFixture({id:'other',x:3});
    const moved=preciseFixtureNudge([item,other],item.id,item.levelId,'x',1)!;
    expect(moved[0].x).toBeCloseTo(1.0265,12);
    expect(moved[0]).toEqual({...item,x:moved[0].x});
    expect(moved[1]).toBe(other);
    const second=preciseFixtureNudge(moved,item.id,item.levelId,'y',-10)!;
    expect(second[0].y).toBeCloseTo(2.1135,12);
    expect(second[0].x).toBe(moved[0].x);
  });
  it('rejects hosted, supporting, locked, demolished, other-floor and malformed changes',()=>{
    const child=makeFixture({id:'child',supportFixtureId:item.id,placementMode:'surface'});
    expect(preciseFixtureNudge([item,child],item.id,item.levelId,'x',1)).toBeNull();
    for(const patch of [{locked:true},{phase:'demolish' as const},{hostWallId:'host'},{supportFixtureId:'host'},{placementMode:'wall' as const}])
      expect(preciseFixtureNudge([{...item,...patch}],item.id,item.levelId,'x',1)).toBeNull();
    expect(preciseFixtureNudge([item],item.id,'other','x',1)).toBeNull();
    expect(preciseFixtureNudge([item],item.id,item.levelId,'x',5)).toBeNull();
  });
});


describe('floor fixture explicit wall face gap',()=>{
  const fixture=makeFixture({id:'f',x:2,y:2,width:1.2,depth:.8,rotation:30});
  const wall:Wall={id:'authored',levelId:fixture.levelId,name:'wall',start:{x:0,y:0},end:{x:6,y:0},height:2.8,baseOffset:0,thickness:.12,phase:'new',locked:false};
  it('preserves tangent coordinate, rotation and dimensions, uses rotated footprint nearest point',()=>{
    const patch=planFloorFixtureWallGap(fixture,[fixture],wall,50)!;
    const radius=.6*Math.sin(Math.PI/6)+.4*Math.cos(Math.PI/6);
    expect(patch.x).toBe(2);expect(patch.y!+.4-radius).toBeCloseTo(.11,10);
    expect(Object.keys(patch).sort()).toEqual(['x','y']);
    const opposite={...fixture,y:-3};const back=planFloorFixtureWallGap(opposite,[opposite],wall,100)!;
    expect(back.y!+.4+radius).toBeCloseTo(-.16,10);
  });
  it('rejects overhang, uncertain side, support child, invalid target and invalid gap',()=>{
    expect(planFloorFixtureWallGap(fixture,[fixture],{...wall,end:{x:2.1,y:0}},50)).toBeNull();
    expect(planFloorFixtureWallGap({...fixture,y:-.4},[fixture],wall,50)).toBeNull();
    const child=makeFixture({id:'child',supportFixtureId:fixture.id});expect(planFloorFixtureWallGap(fixture,[fixture,child],wall,50)).toBeNull();
    for(const patch of [{phase:'demolish' as const},{levelId:'elsewhere'},{id:'za-wall-generated'},{baseOffset:.1}])expect(planFloorFixtureWallGap(fixture,[fixture],{...wall,...patch},50)).toBeNull();
    expect(planFloorFixtureWallGap(fixture,[fixture],wall,-10)).toBeNull();
  });
});


describe('explicit floor fixture reference datum alignment',()=>{
  const item=makeFixture({id:'moving',x:2.1235,y:3.4565,width:1.2,depth:.8,rotation:30});
  const reference=makeFixture({id:'datum',x:5,y:6,width:.8,depth:.5,rotation:60,locked:true});
  it('aligns exact rotated extremities and centers on only the specified axis',()=>{
    const rx=.4*Math.cos(Math.PI/3)+.25*Math.sin(Math.PI/3),ix=.6*Math.cos(Math.PI/6)+.4*Math.sin(Math.PI/6);
    const ry=.4*Math.sin(Math.PI/3)+.25*Math.cos(Math.PI/3),iy=.6*Math.sin(Math.PI/6)+.4*Math.cos(Math.PI/6);
    for(const [datum,expected,axis] of [['x-min',5.4-rx+ix-.6,'x'],['x-max',5.4+rx-ix-.6,'x'],['y-min',6.25-ry+iy-.4,'y'],['y-max',6.25+ry-iy-.4,'y'],['x-center',4.8,'x'],['y-center',5.85,'y']] as const){
      const patch=planFloorFixtureReferenceAlignment(item,[item,reference],reference,datum)!;
      expect(Object.keys(patch)).toEqual([axis]);expect(patch[axis]).toBeCloseTo(expected,12);
    }
  });
  it('rejects self, cross-floor, non-floor, demolished datum, and supported/locked movers',()=>{
    for(const datum of [item,{...reference,levelId:'other'}, {...reference,placementMode:'surface' as const},{...reference,phase:'demolish' as const}])expect(planFloorFixtureReferenceAlignment(item,[item,datum],datum,'x-center')).toBeNull();
    const child=makeFixture({id:'child',supportFixtureId:item.id});
    expect(planFloorFixtureReferenceAlignment(item,[item,reference,child],reference,'x-center')).toBeNull();
    expect(planFloorFixtureReferenceAlignment({...item,locked:true},[item,reference],reference,'x-center')).toBeNull();
  });
});


describe('read-only floor fixture oriented envelope ruler',()=>{
  const item=makeFixture({id:'a',x:0,y:0,width:1,depth:1});
  it('measures edge/corner gap, center delta, contact, and overlap',()=>{
    const target={...item,id:'b',x:2,y:2,locked:true};
    expect(measureFloorFixturePair(item,target)).toEqual({gap:Math.SQRT2,relation:'separated',centerDx:2,centerDy:2,centerDistance:Math.hypot(2,2)});
    expect(measureFloorFixturePair(item,{...target,x:1,y:0})?.relation).toBe('touching');
    expect(measureFloorFixturePair(item,{...target,x:.95,y:0})).toMatchObject({gap:0,relation:'overlapping'});
    expect(measureFloorFixturePair(item,{...target,x:1.00005,y:0})?.gap).toBeCloseTo(.00005,12);
  });
  it('measures rotated true corners against a flat edge and rejects non-floor/self/cross-level',()=>{
    const a={...item,rotation:45};const b={...item,id:'b',x:2,y:0};
    expect(measureFloorFixturePair(a,b)?.gap).toBeCloseTo(2-(.5+Math.SQRT1_2),12);
    expect(measureFloorFixturePair(a,a)).toBeNull();
    expect(measureFloorFixturePair({...a,placementMode:'surface'},b)).toBeNull();
    expect(measureFloorFixturePair(a,{...b,levelId:'other'})).toBeNull();
    expect(measureFloorFixturePair(a,{...b,phase:'demolish'})).toBeNull();
  });
});


describe('Mitsubishi exact ceiling panel host',()=>{
  const panel=makeFixture({id:'panel',assetPresetId:'mitsubishi-pl-zrp80ea-plp-p160ewf-panel',kind:'aircon',placementMode:'ceiling',x:1,y:1,width:.95,depth:.95,height:.04,rotation:30});
  const ceiling={id:'ceiling',name:'天井',levelId:panel.levelId,x:0,y:0,width:3,depth:3,elevation:2.4,thickness:.08,locked:false};
  it('uses authored underside exactly while retaining legacy 50mm top clearance',()=>{
    expect(hasValidCeilingPanelHost(panel,3,[ceiling])).toBe(true);expect(ceilingPanelHostElevation(panel,3,[ceiling])).toBe(2.4);
    expect(fixturePlacementBaseElevation(panel,[panel],3,[ceiling])).toBeCloseTo(2.36,12);
    expect(fixturePlacementBaseElevation({...panel,assetPresetId:undefined},[panel],3,[ceiling])).toBeCloseTo(2.31,12);
  });
  it('rejects missing, partial, split, conflicting planes, resized and invalid elevations',()=>{
    expect(hasValidCeilingPanelHost(panel,3,[])).toBe(false);
    const partial={...ceiling,width:1.5};const split={...ceiling,id:'right',x:1.5,width:1.5};
    expect(hasValidCeilingPanelHost(panel,3,[partial])).toBe(false);expect(hasValidCeilingPanelHost(panel,3,[partial,split])).toBe(false);
    expect(hasValidCeilingPanelHost(panel,3,[ceiling,{...partial,elevation:2.5}])).toBe(false);
    expect(hasValidCeilingPanelHost(panel,3,[ceiling,{...partial,elevation:2.4}])).toBe(true);
    expect(hasValidCeilingPanelHost(panel,3,[{...ceiling,elevation:3.1}])).toBe(false);
    expect(hasValidCeilingPanelHost(panel,3,[{...ceiling,elevation:NaN}])).toBe(false);
    expect(hasValidCeilingPanelHost({...panel,width:.96},3,[ceiling])).toBe(false);
    expect(hasValidCeilingPanelHost(panel,3,[{...ceiling,levelId:'other'}])).toBe(false);
    const concave={...ceiling,polygon:[{x:0,y:0},{x:3,y:0},{x:3,y:3},{x:1.5,y:3},{x:1.5,y:1.5},{x:0,y:1.5}]};
    expect(hasValidCeilingPanelHost(panel,3,[concave])).toBe(false);
  });
});


describe('read-only finite wall footprint ruler',()=>{
  const fixture=makeFixture({id:'f',x:1,y:1,width:1,depth:1,rotation:30,locked:true});
  const wall:Wall={id:'authored-wall',name:'wall',levelId:fixture.levelId,start:{x:0,y:0},end:{x:5,y:0},height:2.8,thickness:.2,baseOffset:0,phase:'new',locked:false};
  it('uses wall face thickness, rotated footprint and reports contact/overlap separately',()=>{
    const radius=.5*Math.sin(Math.PI/6)+.5*Math.cos(Math.PI/6);
    const gap=1.5-radius-.1;
    expect(measureFloorFixtureWall(fixture,wall)).toMatchObject({relation:'separated',wallLength:5,wallThickness:.2});
    expect(measureFloorFixtureWall(fixture,wall)?.gap).toBeCloseTo(gap,12);
    expect(measureFloorFixtureWall({...fixture,y:fixture.y-gap},wall)).toMatchObject({gap:0,relation:'touching'});
    expect(measureFloorFixtureWall({...fixture,y:fixture.y-gap-.01},wall)).toMatchObject({gap:0,relation:'overlapping'});
  });
  it('measures finite wall end instead of its infinite line and rejects invalid references',()=>{
    const beyond={...fixture,x:6,y:1,rotation:0};
    expect(measureFloorFixtureWall(beyond,wall)?.gap).toBeCloseTo(Math.hypot(1,.9),12);
    for(const bad of [{...wall,levelId:'other'},{...wall,phase:'demolish' as const},{...wall,baseOffset:.1},{...wall,id:'za-wall-generated'},{...wall,end:wall.start}])expect(measureFloorFixtureWall(fixture,bad)).toBeNull();
    expect(measureFloorFixtureWall({...fixture,placementMode:'surface'},wall)).toBeNull();
  });
});


describe('read-only rotated surface support measurement',()=>{
  const parent=makeFixture({id:'support',kind:'table2',x:1,y:1,width:1.8,depth:.6,height:.85,rotation:30});
  const child=makeFixture({id:'child',placementMode:'surface',supportFixtureId:parent.id,x:1.65,y:1.15,width:.5,depth:.3,rotation:30});
  it('measures support-local four edge margins, bottom FL and exact containment',()=>{
    const result=measureSurfaceFixtureSupport(child,[parent,child])!;
    expect(result.status).toBe('grounded');expect(result.bottomElevation).toBe(.85);expect(result.containment).toBe('inside');
    expect(result.margins?.left).toBeCloseTo(.65,12);expect(result.margins?.right).toBeCloseTo(.65,12);
    expect(result.margins?.front).toBeCloseTo(.15,12);expect(result.margins?.back).toBeCloseTo(.15,12);
    const rotated={...child,rotation:0};expect(measureSurfaceFixtureSupport(rotated,[parent,rotated])?.margins?.minimum).toBeCloseTo(.3-(.25*.5+.15*Math.cos(Math.PI/6)),12);
  });
  it('never invents support when missing, invalid or ungrounded, exposes overhang',()=>{
    expect(measureSurfaceFixtureSupport({...child,supportFixtureId:undefined},[parent,child])).toMatchObject({status:'missing',bottomElevation:null,margins:null});
    expect(measureSurfaceFixtureSupport(child,[child])).toMatchObject({status:'invalid',bottomElevation:null,margins:null});
    const out={...child,y:2};expect(measureSurfaceFixtureSupport(out,[parent,out])).toMatchObject({status:'invalid',bottomElevation:null,containment:'overhang'});
    expect(measureSurfaceFixtureSupport(child,[{...parent,placementMode:'surface'},child])).toMatchObject({status:'invalid',bottomElevation:null});
    expect(measureSurfaceFixtureSupport(child,[{...parent,levelId:'other'},child])).toMatchObject({status:'invalid',bottomElevation:null});
  });
});


describe('explicit surface support edge alignment',()=>{
  const support=makeFixture({id:'table',kind:'table2',x:1,y:1,width:1.8,depth:.6,height:.85,rotation:30});
  const child=makeFixture({id:'unit',placementMode:'surface',supportFixtureId:support.id,x:1.689,y:1.062,width:.422,depth:.476,height:.337,rotation:30});
  it('aligns the actual rotated support edge with exact margin, retaining other axis and FL',()=>{
    const candidate=planSurfaceFixtureEdgeAlignment(child,[support,child],'left',10)!;
    const measured=measureSurfaceFixtureSupport(candidate,[support,candidate])!;
    expect(measured.margins?.left).toBeCloseTo(.01,12);expect(measured.margins?.front).toBeCloseTo(.062,12);expect(measured.bottomElevation).toBe(.85);
    expect(candidate).toEqual({...child,x:candidate.x,y:candidate.y});
    const centered=planSurfaceFixtureEdgeAlignment(candidate,[support,candidate],'center',10)!;
    expect(centered.x).toBeCloseTo(child.x,12);expect(centered.y).toBeCloseTo(child.y,12);
  });
  it('rejects overhang, sibling overlap, unsupported, locked and dependent children',()=>{
    const narrow={...support,y:1.05,depth:.5};
    expect(planSurfaceFixtureEdgeAlignment(child,[narrow,child],'front',100)).toBeNull();
    const left=planSurfaceFixtureEdgeAlignment(child,[support,child],'left',10)!;
    const sibling={...left,id:'sibling'};
    expect(planSurfaceFixtureEdgeAlignment(child,[support,child,sibling],'left',10)).toBeNull();
    expect(planSurfaceFixtureEdgeAlignment({...child,locked:true},[support,child],'center',10)).toBeNull();
    expect(planSurfaceFixtureEdgeAlignment(child,[child],'center',10)).toBeNull();
    const dependent={...child,id:'dependent',supportFixtureId:child.id};
    expect(planSurfaceFixtureEdgeAlignment(child,[support,child,dependent],'center',10)).toBeNull();
  });
});


describe('read-only same support sibling spacing',()=>{
  const support=makeFixture({id:'support',kind:'table2',x:1,y:1,width:2,depth:1,height:.85,rotation:30});
  const child=makeFixture({id:'child',placementMode:'surface',supportFixtureId:support.id,x:1.8,y:1.35,width:.4,depth:.3,rotation:30});
  const at=(id:string,distance:number)=>({...child,id,x:child.x+distance*Math.cos(Math.PI/6),y:child.y+distance*Math.sin(Math.PI/6)});
  it('orders actual rotated gaps and prioritizes overlap over contact and distinct peers',()=>{
    const a=at('a',.6),b=at('b',-.5),touch=at('touch',.4),over=at('over',-.3);
    const result=measureSurfaceSiblingSpacing(child,[support,child,a,b,touch,over])!;
    expect(result.siblings.map(s=>s.fixture.id)).toEqual(['over','touch','b','a']);
    expect(result.siblings.map(s=>s.relation)).toEqual(['overlapping','touching','separated','separated']);
    expect(result.siblings[2].gap).toBeCloseTo(.1,12);expect(result.siblings[3].gap).toBeCloseTo(.2,12);
  });
  it('uses exact support ID/level and marks invalid peers rather than claiming clearance',()=>{
    const invalid=at('bad',3),other={...at('other',.6),supportFixtureId:'other-support'},demolished={...at('demo',.15),phase:'demolish' as const};
    const cross={...at('cross',.4),levelId:'other'};
    const result=measureSurfaceSiblingSpacing(child,[support,child,invalid,other,demolished,cross]);
    expect(result).toEqual({siblings:[],unverifiedCount:2});expect(measureSurfaceSiblingSpacing(child,[child])).toBeNull();
  });
});


describe('explicit same support side duplicate',()=>{
  const support=makeFixture({id:'support',kind:'table2',x:1,y:1,width:1.8,depth:.6,height:.85,rotation:30});
  const child=makeFixture({id:'source',placementMode:'surface',supportFixtureId:support.id,x:1.689,y:1.062,width:.422,depth:.476,height:.337,rotation:30,fixtureTypeId:'same-type',assetPresetId:'hoshizaki-hmn18d'});
  it('keeps source untouched, preserves dimensions/type/pose/FL and exact projected spacing',()=>{
    const before=JSON.stringify([support,child]);const copy=planSurfaceFixtureSideDuplicate(child,[support,child],'copy','right',50)!;
    expect(copy).toEqual({...child,id:'copy',x:copy.x,y:copy.y});
    expect(copy.x-child.x).toBeCloseTo(.472*Math.cos(Math.PI/6),12);expect(copy.y-child.y).toBeCloseTo(.472*.5,12);
    expect(measureSurfaceFixtureSupport(copy,[support,child,copy])?.bottomElevation).toBe(.85);
    expect(measureSurfaceSiblingSpacing(copy,[support,child,copy])?.siblings[0].gap).toBeCloseTo(.05,12);
    expect(JSON.stringify([support,child])).toBe(before);
  });
  it('rejects overlap, out of bounds, duplicate ID, invalid support, lock and dependent children',()=>{
    const right=planSurfaceFixtureSideDuplicate(child,[support,child],'right','right',50)!;
    expect(planSurfaceFixtureSideDuplicate(child,[support,child,right],'copy','right',50)).toBeNull();
    expect(planSurfaceFixtureSideDuplicate(child,[support,child],'copy','front',0)).toBeNull();
    expect(planSurfaceFixtureSideDuplicate(child,[support,child],'source','right',0)).toBeNull();
    expect(planSurfaceFixtureSideDuplicate(child,[child],'copy','right',0)).toBeNull();
    expect(planSurfaceFixtureSideDuplicate({...child,locked:true},[support,child],'copy','right',0)).toBeNull();
    expect(planSurfaceFixtureSideDuplicate(child,[support,child,{...child,id:'dependent',supportFixtureId:child.id}],'copy','left',0)).toBeNull();
  });
});


describe('explicit different support center transfer',()=>{
  const source=makeFixture({id:'source',kind:'counter',x:1,y:1,width:1.8,depth:.6,height:.85,rotation:30});
  const target=makeFixture({id:'target',kind:'counter',x:4,y:2,width:1.2,depth:.8,height:1.05,rotation:60});
  const child=makeFixture({id:'hmn',placementMode:'surface',supportFixtureId:source.id,x:1.689,y:1.062,width:.422,depth:.476,height:.337,rotation:30,fixtureTypeId:'hmn-type',assetPresetId:'hoshizaki-hmn18d'});
  it('moves exactly to chosen differently rotated support center, no rotation or type change, new FL',()=>{
    const candidate=planSurfaceFixtureCenterTransfer(child,target,[source,target,child])!;
    expect(candidate).toEqual({...child,supportFixtureId:'target',x:4+(1.2-.422)/2,y:2+(.8-.476)/2});
    expect(measureSurfaceFixtureSupport(candidate,[source,target,candidate])?.bottomElevation).toBe(1.05);
  });
  it('rejects occupied center, small or invalid support, same ID, other floor, lock and dependent children',()=>{
    const candidate=planSurfaceFixtureCenterTransfer(child,target,[source,target,child])!;
    expect(planSurfaceFixtureCenterTransfer(child,target,[source,target,child,{...candidate,id:'sibling'}])).toBeNull();
    const small={...target,depth:.4};expect(planSurfaceFixtureCenterTransfer(child,small,[source,small,child])).toBeNull();
    expect(planSurfaceFixtureCenterTransfer(child,source,[source,target,child])).toBeNull();
    expect(planSurfaceFixtureCenterTransfer(child,{...target,levelId:'other'},[source,target,child])).toBeNull();
    expect(planSurfaceFixtureCenterTransfer({...child,locked:true},target,[source,target,child])).toBeNull();
    expect(planSurfaceFixtureCenterTransfer(child,target,[source,target,child,{...child,id:'dependent',supportFixtureId:child.id}])).toBeNull();
    const floating={...target,placementMode:'surface' as const};expect(planSurfaceFixtureCenterTransfer(child,floating,[source,floating,child])).toBeNull();
  });
});


describe('explicit same support fixed center rotation',()=>{
  const support=makeFixture({id:'support',kind:'counter',x:1,y:1,width:1.8,depth:.6,height:.85,rotation:30});
  const child=makeFixture({id:'hmn',placementMode:'surface',supportFixtureId:support.id,x:1.689,y:1.062,width:.422,depth:.476,height:.337,rotation:30,fixtureTypeId:'hmn-type'});
  it('keeps center and FL and exact angle grid, with a half turn or quarter turn that fits',()=>{
    const candidate=planSurfaceFixtureInPlaceRotation(child,[support,child],120)!;
    expect(candidate).toEqual({...child,rotation:120});
    expect(measureSurfaceFixtureSupport(candidate,[support,candidate])?.bottomElevation).toBe(.85);
    expect(planSurfaceFixtureInPlaceRotation(child,[support,child],31)).toBeNull();
  });
  it('refuses rotated footprint overhang, overlap, missing support, locked or dependent children',()=>{
    const narrow={...support,depth:.5,y:1.05};
    expect(planSurfaceFixtureInPlaceRotation(child,[narrow,child],60)).toBeNull();
    const sibling={...child,id:'sibling',x:child.x+.445*Math.cos(Math.PI/6),y:child.y+.445*Math.sin(Math.PI/6)};
    const wide={...support,depth:.8,y:.9};
    expect(planSurfaceFixtureInPlaceRotation(child,[wide,child],60)).not.toBeNull();
    expect(planSurfaceFixtureInPlaceRotation(child,[wide,child,sibling],60)).toBeNull();
    expect(planSurfaceFixtureInPlaceRotation(child,[child],120)).toBeNull();
    expect(planSurfaceFixtureInPlaceRotation({...child,locked:true},[support,child],120)).toBeNull();
  });
});


describe('CR-44 visual-only cart support fail closed',()=>{
  const cart=makeFixture({id:'cart',kind:'custom',assetPresetId:'maruzen-cr44',width:.45,depth:.45,height:.15});
  const child=makeFixture({id:'load',placementMode:'surface',supportFixtureId:cart.id,x:.1,y:.1,width:.2,depth:.2,height:.2});
  it('never presents the handle-inclusive height as a support plane even with supportive kind or shape',()=>{
    for(const candidate of [cart,{...cart,kind:'counter' as const},{...cart,shapeKey:'worktable-open' as const},{...cart,assetPresetId:undefined,shapeKey:'rice-cart-low' as Fixture['shapeKey'],kind:'counter' as const}]){
      expect(isVisualOnlyRiceCart(candidate)).toBe(true);expect(isSupportFixture(candidate)).toBe(false);
      expect(isValidFixtureSupport([candidate,child],child,candidate)).toBe(false);
      expect(hasGroundedGeometricSupport(child,[candidate,child])).toBe(false);
      expect(measureSurfaceFixtureSupport(child,[candidate,child])).toMatchObject({status:'invalid',bottomElevation:null});
      expect(fixturePlacementBaseElevation(child,[candidate,child],3)).toBe(0);
      expect(normalizeFixtureSupportGraph([candidate,child])[1]).toEqual({...child,supportFixtureId:undefined});
    }
  });
  it('keeps an ordinary counter usable and preserves cart full-envelope object height',()=>{
    const counter={...cart,assetPresetId:undefined,kind:'counter' as const};
    expect(isSupportFixture(counter)).toBe(true);expect(fixturePlacementBaseElevation(child,[counter,child],3)).toBe(.15);
    expect(cart.height).toBe(.15);
  });
});


describe('gesture base supported rotation',()=>{
  const support=makeFixture({id:'support',kind:'counter',x:1,y:1,width:1.8,depth:.8,height:.85,rotation:30});
  const child=makeFixture({id:'hmn',placementMode:'surface',supportFixtureId:support.id,x:1.689,y:1.162,width:.422,depth:.476,height:.337,rotation:30,fixtureTypeId:'hmn-type'});
  const sibling={...child,id:'peer',x:child.x+.445*Math.cos(Math.PI/6),y:child.y+.445*Math.sin(Math.PI/6)};
  const base=[support,child,sibling];
  it('rejects collision with the gesture-start fixture array reference unchanged',()=>{
    const result=planSupportedFixtureRotationGesture(base,child.id,child.levelId,60);
    expect(result.status).toBe('rejected');expect(result.fixtures).toBe(base);
    expect(planSupportedFixtureRotationGesture(base,child.id,child.levelId,30)).toEqual({status:'unchanged',fixtures:base});
  });
  it('accepts only original child rotation and never implicitly reassigns supports',()=>{
    const result=planSupportedFixtureRotationGesture(base,child.id,child.levelId,210);
    expect(result.status).toBe('accepted');expect(result.fixtures[1]).toEqual({...child,rotation:210});
    expect(result.fixtures[0]).toBe(support);expect(result.fixtures[2]).toBe(sibling);expect(base[1]).toBe(child);
    expect(planSupportedFixtureRotationGesture(base,support.id,support.levelId,60).status).toBe('not-applicable');
  });
});


describe('precise same support local nudge',()=>{
  const support=makeFixture({id:'support',kind:'counter',x:1,y:1,width:1.8,depth:.6,height:.85,rotation:30});
  const child=makeFixture({id:'hmn',placementMode:'surface',supportFixtureId:support.id,x:1.689,y:1.062,width:.422,depth:.476,height:.337,rotation:30,fixtureTypeId:'hmn-type'});
  it('moves on rotated local axis by exact mm preserving support and world rotation',()=>{
    const candidate=planSurfaceFixtureLocalNudge(child,[support,child],'x',1)!;
    expect(candidate).toEqual({...child,x:candidate.x,y:candidate.y});expect(candidate.x-child.x).toBeCloseTo(.001*Math.cos(Math.PI/6),12);expect(candidate.y-child.y).toBeCloseTo(.0005,12);
    const moved=planSurfaceFixtureLocalNudge(candidate,[support,candidate],'y',-10)!;const m=measureSurfaceFixtureSupport(moved,[support,moved])!;
    expect(m.margins?.left).toBeCloseTo(.69,12);expect(m.margins?.front).toBeCloseTo(.052,12);expect(m.bottomElevation).toBe(.85);
  });
  it('rejects footprint escape, sibling overlap, unsupported and lock',()=>{
    expect(planSurfaceFixtureLocalNudge(child,[support,child],'y',100)).toBeNull();
    const peer={...child,id:'peer',x:child.x+.445*Math.cos(Math.PI/6),y:child.y+.445*Math.sin(Math.PI/6)};
    expect(planSurfaceFixtureLocalNudge(child,[support,child,peer],'x',100)).toBeNull();
    expect(planSurfaceFixtureLocalNudge(child,[child],'x',1)).toBeNull();expect(planSurfaceFixtureLocalNudge({...child,locked:true},[support,child],'x',1)).toBeNull();
  });
});


describe('RT-120MNCG-ML exact deck contract',()=>{
  const rt=makeFixture({id:'rt',kind:'custom',assetPresetId:'hoshizaki-rt120mncgml',placementMode:'floor',x:1,y:1,width:1.2,depth:.626,height:.8,rotation:0});
  const child=makeFixture({id:'child',placementMode:'surface',supportFixtureId:rt.id,width:.2,depth:.2,x:1.5,y:1.226});
  it('excludes front handle from support polygon and reports exact FL and margins; wrong shape/dimensions fail closed',()=>{
    expect(fixtureSupportPlane(rt)).toMatchObject({x:1,width:1.2,depth:.6,height:.8,strict:true});expect(fixtureSupportPlane(rt)?.y).toBeCloseTo(1.026,12);
    expect(fixtureSupportPlane({...rt,rotation:180})?.y).toBeCloseTo(1,12);
    expect(applyFixturePatch([rt,child],rt.id,{depth:.6},rt.levelId)[1].supportFixtureId).toBeUndefined();
    expect(measureSurfaceFixtureSupport(child,[rt,child])?.bottomElevation).toBe(.8);
    expect(measureSurfaceFixtureSupport(child,[rt,child])?.margins?.front).toBeCloseTo(.2,12);
    const over={...child,y:1.025};expect(isValidFixtureSupport([rt,over],over,rt)).toBe(false);expect(normalizeFixtureSupportGraph([rt,over])[1].supportFixtureId).toBeUndefined();
    expect(isSupportFixture({...rt,depth:.6})).toBe(false);expect(isSupportFixture({...rt,assetPresetId:undefined,shapeKey:'cold-worktable-closed' as Fixture['shapeKey'],kind:'counter'})).toBe(false);
  });
  it('centers on rotated deck, keeps shape dimensions, and validates transfer/nudge/rotation/duplicate against actual deck',()=>{
    const rotated={...rt,rotation:90};const centered=placeFixtureOnSupport({...child,rotation:90},rotated);
    expect(centered.x).toBeCloseTo(1.487,12);expect(centered.y).toBeCloseTo(1.213,12);
    const base=makeFixture({id:'base',kind:'counter',x:4,y:4,width:1,depth:1,height:1});const source={...child,x:4.4,y:4.4,supportFixtureId:base.id,rotation:0};
    const moved=planSurfaceFixtureCenterTransfer(source,rt,[base,rt,source])!;expect(moved.y).toBeCloseTo(1.226,12);expect(moved.x).toBeCloseTo(1.5,12);
    const edge={...child,y:1.026};expect(planSurfaceFixtureLocalNudge(edge,[rt,edge],'y',-1)).toBeNull();
    const oriented={...child,width:.4,depth:.2,x:1.4,y:1.026};expect(planSurfaceFixtureInPlaceRotation(oriented,[rt,oriented],90)).toBeNull();
    expect(planSurfaceFixtureSideDuplicate(edge,[rt,edge],'dup','front',0)).toBeNull();
    const centeredEdge=planSurfaceFixtureEdgeAlignment(child,[rt,child],'front',0)!;expect(centeredEdge.y).toBeCloseTo(1.026,12);
  });
});


describe('RT exact rotated deck overlay and BSHD fail closed',()=>{
  const rt=makeFixture({id:'rt',kind:'custom',assetPresetId:'hoshizaki-rt120mncgml',placementMode:'floor',x:1,y:1,width:1.2,depth:.626,height:.8,rotation:30});
  it('returns real deck and handle stripe at arbitrary authored rotation without mutating fixtures',()=>{
    const base=JSON.stringify(rt);const overlay=coldWorktableDeckOverlay([rt],rt.id)!;
    const distance=(a:{x:number;y:number},b:{x:number;y:number})=>Math.hypot(a.x-b.x,a.y-b.y);
    expect(distance(overlay.deck[0],overlay.deck[1])).toBeCloseTo(1.2,12);expect(distance(overlay.deck[1],overlay.deck[2])).toBeCloseTo(.6,12);
    expect(distance(overlay.handleStrip[1],overlay.handleStrip[2])).toBeCloseTo(.026,12);expect(distance(overlay.handleStrip[2],overlay.deck[1])).toBeCloseTo(0,12);
    const child=makeFixture({id:'child',width:.2,depth:.2,x:1.5,y:1.2,placementMode:'surface',supportFixtureId:rt.id});
    expect(coldWorktableDeckOverlay([rt,child],child.id)).toMatchObject({selectedChild:true,fit:'inside',supportId:'rt'});
    expect(coldWorktableDeckOverlay([{...rt,depth:.6}],rt.id)).toBeNull();expect(JSON.stringify(rt)).toBe(base);
  });
  it('rejects basin/backboard as support even with misleading counter or worktable shape',()=>{
    const handwash=makeFixture({id:'sink',kind:'counter',assetPresetId:'maruzen-bshd064h',width:.6,depth:.45,height:1.25});
    const child=makeFixture({id:'load',placementMode:'surface',supportFixtureId:handwash.id,width:.1,depth:.1});
    for(const item of [handwash,{...handwash,shapeKey:'worktable-open' as const},{...handwash,assetPresetId:undefined,shapeKey:'handwash-dispenser-stand' as Fixture['shapeKey']}]){
      expect(isVisualOnlyHandwashStand(item)).toBe(true);expect(fixtureSupportPlane(item)).toBeNull();expect(hasGroundedGeometricSupport(child,[item,child])).toBe(false);expect(normalizeFixtureSupportGraph([item,child])[1].supportFixtureId).toBeUndefined();
    }
  });
});


describe('dual-inlet visual-only wastebin support',()=>{
  const bin=makeFixture({id:'bin',kind:'counter',assetPresetId:'yamazaki-yw20lid',width:.5,depth:.5,height:.99});
  const load=makeFixture({id:'load',placementMode:'surface',supportFixtureId:bin.id,width:.1,depth:.1});
  for(const candidate of [bin,{...bin,shapeKey:'worktable-open' as const},{...bin,assetPresetId:undefined,shapeKey:'dual-inlet-wastebin' as Fixture['shapeKey']}]){
    it('refuses false support contract',()=>{expect(isVisualOnlyWastebin(candidate)).toBe(true);expect(fixtureSupportPlane(candidate)).toBeNull();expect(isValidFixtureSupport([candidate,load],load,candidate)).toBe(false);expect(normalizeFixtureSupportGraph([candidate,load])[1].supportFixtureId).toBeUndefined();});
  }
});


it('PTE grounded appliance cannot become a support parent even with erroneous counter kind',()=>{
  const parent=makeFixture({id:'table',kind:'counter',width:1.8,depth:1,height:.85});
  const pte=makeFixture({id:'pte',kind:'counter',assetPresetId:'hoshizaki-pte100h3wb-wh-min840',placementMode:'surface',supportFixtureId:parent.id,width:.45,depth:.5,height:.84});
  const child=makeFixture({id:'load',placementMode:'surface',supportFixtureId:pte.id,width:.1,depth:.1});
  expect(isVisualOnlyTeaDispenser(pte)).toBe(true);expect(hasGroundedGeometricSupport(pte,[parent,pte])).toBe(true);expect(isSupportFixture(pte)).toBe(false);expect(isValidFixtureSupport([parent,pte,child],child,pte)).toBe(false);
  const shapeOnly={...pte,assetPresetId:undefined,shapeKey:'tea-dispenser-counter' as Fixture['shapeKey']};expect(isVisualOnlyTeaDispenser(shapeOnly)).toBe(true);expect(isSupportFixture(shapeOnly)).toBe(false);
});

it('MCF knife-board cabinet cannot be an appliance support even with forged counter metadata',()=>{
  const cabinet=makeFixture({id:'mcf',kind:'counter',assetPresetId:'maruzen-mcf085b',width:.8,depth:.5,height:.85});
  const child=makeFixture({id:'load',placementMode:'surface',supportFixtureId:cabinet.id,width:.1,depth:.1});
  for(const candidate of [cabinet,{...cabinet,shapeKey:'worktable-open' as const},{...cabinet,assetPresetId:undefined,shapeKey:'knife-board-cabinet-closed' as Fixture['shapeKey']}]){
    expect(isVisualOnlyKnifeCabinet(candidate)).toBe(true);expect(fixtureSupportPlane(candidate)).toBeNull();expect(isValidFixtureSupport([candidate,child],child,candidate)).toBe(false);expect(normalizeFixtureSupportGraph([candidate,child])[1].supportFixtureId).toBeUndefined();
  }
});

it('MSDL lift tray cannot be inferred as a worktop',()=>{
  const parent=makeFixture({id:'msdl',kind:'counter',assetPresetId:'maruzen-msdl5151',width:.6,depth:.6,height:.8});
  const child=makeFixture({id:'load',placementMode:'surface',supportFixtureId:parent.id,width:.1,depth:.1});
  for(const candidate of [parent,{...parent,shapeKey:'worktable-open' as const},{...parent,assetPresetId:undefined,shapeKey:'open-lift-dish-dispenser' as Fixture['shapeKey']}]){
    expect(isVisualOnlyDishDispenser(candidate)).toBe(true);expect(fixtureSupportPlane(candidate)).toBeNull();expect(isValidFixtureSupport([candidate,child],child,candidate)).toBe(false);expect(normalizeFixtureSupportGraph([candidate,child])[1].supportFixtureId).toBeUndefined();
  }
});

it('X-frame cart cannot be a support even with forged counter/worktable metadata',()=>{
 const cart=makeFixture({id:'x-cart',kind:'counter',assetPresetId:'yamazaki-ca387000xmb',width:.5,depth:.5,height:.9});
 const child=makeFixture({id:'load',placementMode:'surface',supportFixtureId:cart.id,width:.1,depth:.1});
 for(const candidate of [cart,{...cart,shapeKey:'worktable-open' as const},{...cart,assetPresetId:undefined,shapeKey:'x-frame-dust-cart-open' as Fixture['shapeKey']}]){
  expect(isVisualOnlyXCart(candidate)).toBe(true);expect(fixtureSupportPlane(candidate)).toBeNull();expect(isValidFixtureSupport([candidate,child],child,candidate)).toBe(false);expect(normalizeFixtureSupportGraph([candidate,child])[1].supportFixtureId).toBeUndefined();
 }
});
describe('read-only rotated authored envelope and FL reference',()=>{
 const base=makeFixture({id:'envelope',width:1.2,depth:.6,height:.85,x:1.1,y:2.2,rotation:30});
 it('projects physical rectangle, preserves centre, does not mutate and identifies height excess',()=>{
  const json=JSON.stringify(base),m=measureFixtureAuthoredEnvelope(base,[base],.8)!;
  const spanX=1.2*Math.cos(Math.PI/6)+.6*Math.sin(Math.PI/6),spanY=1.2*Math.sin(Math.PI/6)+.6*Math.cos(Math.PI/6);
  expect(m.centerX).toBeCloseTo(1.7,10);expect(m.centerY).toBeCloseTo(2.5,10);expect(m.spanX).toBeCloseTo(spanX,10);expect(m.spanY).toBeCloseTo(spanY,10);expect(m.xMin).toBeCloseTo(1.7-spanX/2,10);expect(m.fl).toEqual({bottom:0,top:.85,reference:'floor',withinStorey:false});expect(JSON.stringify(base)).toBe(json);
  expect(measureFixtureAuthoredEnvelope({...base,width:0},[],3)).toBeNull();expect(measureFixtureAuthoredEnvelope({...base,rotation:NaN},[],3)).toBeNull();
 });
 it('shows grounded surface range, not default floor height for unsupported, wall or generic ceiling',()=>{
  const support={...base,id:'support',kind:'counter' as const,rotation:0};const child=makeFixture({id:'child',placementMode:'surface',supportFixtureId:support.id,x:1.3,y:2.3,height:.3});
  const m=measureFixtureAuthoredEnvelope(child,[support,child],3)!;expect(m.fl?.bottom).toBeCloseTo(.85,10);expect(m.fl?.top).toBeCloseTo(1.15,10);expect(m.fl?.reference).toBe('surface');
  expect(measureFixtureAuthoredEnvelope({...child,supportFixtureId:undefined},[support],3)?.fl).toBeNull();
  expect(measureFixtureAuthoredEnvelope({...base,placementMode:'wall'},[],3)?.fl).toBeNull();
  expect(measureFixtureAuthoredEnvelope({...base,placementMode:'ceiling'},[],3)?.fl).toBeNull();
  expect(measureFixtureAuthoredEnvelope({...base,phase:'demolish'},[],3)?.fl).toBeNull();
 });
});

it('envelope FL reports only valid explicit wall and ceiling panel geometry',()=>{
 const wall:Wall={id:'wall',name:'壁',levelId:'level_ground',start:{x:0,y:1},end:{x:6,y:1},thickness:.1,height:3.2,baseOffset:0,phase:'existing',locked:false};
 const ac=makeFixture({id:'hvac',kind:'aircon',placementMode:'wall',width:.799,depth:.385,height:.295,x:2,y:0,rotation:30});
 const hosted=planWallFixturePlacement(ac,wall,3.2)!;const measured=measureFixtureAuthoredEnvelope(hosted,[hosted],3.2,[],[wall])!;
 expect(measured.fl?.reference).toBe('wall');expect(measured.fl?.bottom).toBeCloseTo(fixturePlacementBaseElevation(hosted,[hosted],3.2),10);
 expect(measureFixtureAuthoredEnvelope(hosted,[hosted],3.2,[],[])?.fl).toBeNull();
 const panel=makeFixture({id:'panel',assetPresetId:'mitsubishi-pl-zrp80ea-plp-p160ewf-panel',kind:'aircon',placementMode:'ceiling',x:1,y:1,width:.95,depth:.95,height:.04,rotation:30});
 const ceiling={id:'ceiling',name:'天井',levelId:panel.levelId,x:0,y:0,width:3,depth:3,elevation:2.4,thickness:.08,locked:false};
 expect(measureFixtureAuthoredEnvelope(panel,[panel],3,[ceiling])?.fl).toEqual({bottom:2.36,top:2.4,reference:'ceiling',withinStorey:true});
 expect(measureFixtureAuthoredEnvelope(panel,[panel],3,[{...ceiling,width:1.5}])?.fl).toBeNull();
});

it('open umbrella stand must not become a supporting surface',()=>{
 const stand=makeFixture({id:'stand',kind:'counter',assetPresetId:'yamazaki-ya97lidbl',width:.5,depth:.5,height:.9});
 const child=makeFixture({id:'load',placementMode:'surface',supportFixtureId:stand.id,width:.1,depth:.1});
 for(const candidate of [stand,{...stand,shapeKey:'worktable-open' as const},{...stand,assetPresetId:undefined,shapeKey:'umbrella-stand-octo-open' as Fixture['shapeKey']}]){
  expect(isVisualOnlyUmbrellaStand(candidate)).toBe(true);expect(fixtureSupportPlane(candidate)).toBeNull();expect(isValidFixtureSupport([candidate,child],child,candidate)).toBe(false);expect(normalizeFixtureSupportGraph([candidate,child])[1].supportFixtureId).toBeUndefined();
 }
});

it('stowed guide pole cannot act as a worktop even if imported kind or shape is misleading',()=>{
 const pole=makeFixture({id:'pole',kind:'counter',assetPresetId:'yamazaki-yg41lpc',width:.4,depth:.4,height:.9});
 const child=makeFixture({id:'load',placementMode:'surface',supportFixtureId:pole.id,width:.1,depth:.1});
 for(const candidate of [pole,{...pole,shapeKey:'worktable-open' as const},{...pole,assetPresetId:undefined,shapeKey:'guide-pole-belt-stowed' as Fixture['shapeKey']}]){
  expect(isVisualOnlyGuidePole(candidate)).toBe(true);expect(fixtureSupportPlane(candidate)).toBeNull();expect(isValidFixtureSupport([candidate,child],child,candidate)).toBe(false);expect(normalizeFixtureSupportGraph([candidate,child])[1].supportFixtureId).toBeUndefined();
 }
});

it('blank sign cannot be a supporting surface even with a misleading counter or worktable profile',()=>{
 const sign=makeFixture({id:'sign',kind:'counter',assetPresetId:'yamazaki-yo52lpc',width:.4,depth:.4,height:1.1});
 const child=makeFixture({id:'load',placementMode:'surface',supportFixtureId:sign.id,width:.1,depth:.1});
 for(const candidate of [sign,{...sign,shapeKey:'worktable-open' as const},{...sign,assetPresetId:undefined,shapeKey:'sign-brilliant-c-blank' as Fixture['shapeKey']}]){
  expect(isVisualOnlySign(candidate)).toBe(true);expect(fixtureSupportPlane(candidate)).toBeNull();expect(isValidFixtureSupport([candidate,child],child,candidate)).toBe(false);expect(normalizeFixtureSupportGraph([candidate,child])[1].supportFixtureId).toBeUndefined();
 }
});

it('empty bakery rack cart never provides a worktop even when misleading counter metadata is imported',()=>{
 const rack=makeFixture({id:'rack',kind:'counter',assetPresetId:'maruzen-mbrc620',width:.8,depth:.6,height:1.8});
 const child=makeFixture({id:'child',placementMode:'surface',supportFixtureId:rack.id,width:.1,depth:.1});
 for(const candidate of [rack,{...rack,shapeKey:'worktable-open' as const},{...rack,assetPresetId:undefined,shapeKey:'bakery-rack-cart-empty' as Fixture['shapeKey']}]){
  expect(isVisualOnlyBakeryCart(candidate)).toBe(true);expect(fixtureSupportPlane(candidate)).toBeNull();expect(isValidFixtureSupport([candidate,child],child,candidate)).toBe(false);expect(normalizeFixtureSupportGraph([candidate,child])[1].supportFixtureId).toBeUndefined();
 }
});
it('accepts exact 0.1mm wall gaps without rounding invalid inputs',()=>{
 expect(parseFloorWallGapMm('１２３．４')).toBe(123.4);expect(parseFloorWallGapMm('3000')).toBe(3000);expect(parseFloorWallGapMm('.1')).toBe(.1);
 for(const raw of ['','-1','12.34','3000.1','12mm','1e2','Infinity'])expect(parseFloorWallGapMm(raw)).toBeNull();
});

it('standing work support chair seat is never inferred as an equipment worktop',()=>{
 const chair=makeFixture({id:'chair',kind:'counter',assetPresetId:'yamazaki-yb173lle-min600',width:.4,depth:.5,height:.6});
 const load=makeFixture({id:'load',placementMode:'surface',supportFixtureId:chair.id,width:.1,depth:.1});
 for(const candidate of [chair,{...chair,shapeKey:'worktable-open' as const},{...chair,assetPresetId:undefined,shapeKey:'stand-support-chair-min600' as Fixture['shapeKey']}]){
  expect(isVisualOnlySupportChair(candidate)).toBe(true);expect(fixtureSupportPlane(candidate)).toBeNull();expect(isValidFixtureSupport([candidate,load],load,candidate)).toBe(false);expect(normalizeFixtureSupportGraph([candidate,load])[1].supportFixtureId).toBeUndefined();
 }
});

it('three seat plywood bench cannot be a worktop even with erroneous counter metadata',()=>{
 const bench=makeFixture({id:'bench',kind:'counter',assetPresetId:'yamazaki-yb168lwn',width:1.5,depth:.5,height:.8});
 const child=makeFixture({id:'load',placementMode:'surface',supportFixtureId:bench.id,width:.1,depth:.1});
 for(const candidate of [bench,{...bench,shapeKey:'worktable-open' as const},{...bench,assetPresetId:undefined,shapeKey:'three-seat-plywood-bench' as Fixture['shapeKey']}]){
  expect(isVisualOnlyThreeSeatBench(candidate)).toBe(true);expect(fixtureSupportPlane(candidate)).toBeNull();expect(isValidFixtureSupport([candidate,child],child,candidate)).toBe(false);expect(normalizeFixtureSupportGraph([candidate,child])[1].supportFixtureId).toBeUndefined();
 }
});

it('empty two-tier shopping cart cannot act as equipment worktop',()=>{
 const cart=makeFixture({id:'cart',kind:'counter',assetPresetId:'yamato-pvn901ec100',width:.5,depth:.8,height:.9});
 const child=makeFixture({id:'load',placementMode:'surface',supportFixtureId:cart.id,width:.1,depth:.1});
 for(const candidate of [cart,{...cart,shapeKey:'worktable-open' as const},{...cart,assetPresetId:undefined,shapeKey:'shopping-cart-two-tier-empty' as Fixture['shapeKey']}]){
  expect(isVisualOnlyShoppingCart(candidate)).toBe(true);expect(fixtureSupportPlane(candidate)).toBeNull();expect(isValidFixtureSupport([candidate,child],child,candidate)).toBe(false);expect(normalizeFixtureSupportGraph([candidate,child])[1].supportFixtureId).toBeUndefined();
 }
});

it('folded SL20 perforated basket cannot act as a support, cart remains excluded',()=>{
 const basket=makeFixture({id:'basket',kind:'counter',assetPresetId:'yamato-sl20-red-darkgray-folded',width:.4,depth:.3,height:.23});
 const child=makeFixture({id:'load',placementMode:'surface',supportFixtureId:basket.id,width:.1,depth:.1});
 for(const candidate of [basket,{...basket,shapeKey:'worktable-open' as const},{...basket,assetPresetId:undefined,shapeKey:'shopping-basket-perforated-folded' as Fixture['shapeKey']}]){
  expect(isVisualOnlyFoldedBasket(candidate)).toBe(true);expect(fixtureSupportPlane(candidate)).toBeNull();expect(isValidFixtureSupport([candidate,child],child,candidate)).toBe(false);expect(normalizeFixtureSupportGraph([candidate,child])[1].supportFixtureId).toBeUndefined();
 }
 expect(fixtureSupportPlane(makeFixture({id:'cart',kind:'counter',assetPresetId:'yamato-pvn901ec100'}))).toBeNull();
});

it('garment H-base rack must not become a support plane even with forged counter metadata',()=>{
 const rack=makeFixture({id:'rack',kind:'counter',assetPresetId:'storeexpress-61-818-91-2-black-min1160'});
 const child=makeFixture({id:'load',placementMode:'surface',supportFixtureId:rack.id,width:.1,depth:.1});
 for(const candidate of [rack,{...rack,shapeKey:'worktable-open' as const},{...rack,assetPresetId:undefined,shapeKey:'garment-rack-h-base-min1160' as Fixture['shapeKey']}]){
  expect(isVisualOnlyGarmentRack(candidate)).toBe(true);expect(fixtureSupportPlane(candidate)).toBeNull();expect(isValidFixtureSupport([candidate,child],child,candidate)).toBe(false);expect(normalizeFixtureSupportGraph([candidate,child])[1].supportFixtureId).toBeUndefined();
 }
});

it('curtainless fitting room has no support plane even with forged counter metadata',()=>{
 const room=makeFixture({id:'room',kind:'counter',assetPresetId:'storeexpress-61-427-34-1-white-curtainless'});
 const child=makeFixture({id:'load',placementMode:'surface',supportFixtureId:room.id,width:.1,depth:.1});
 for(const candidate of [room,{...room,shapeKey:'worktable-open' as const},{...room,assetPresetId:undefined,shapeKey:'fitting-room-curtainless-open-top' as Fixture['shapeKey']}]){
  expect(isVisualOnlyFittingRoom(candidate)).toBe(true);expect(fixtureSupportPlane(candidate)).toBeNull();expect(isValidFixtureSupport([candidate,child],child,candidate)).toBe(false);expect(normalizeFixtureSupportGraph([candidate,child])[1].supportFixtureId).toBeUndefined();
 }
});

it('shoe mirror stool must not act as equipment support, even with conflicting metadata',()=>{
 const stool=makeFixture({id:'stool',kind:'counter',assetPresetId:'storeexpress-61-139-7-1-shoe-mirror-stool'});
 const child=makeFixture({id:'load',placementMode:'surface',supportFixtureId:stool.id,width:.1,depth:.1});
 for(const candidate of [stool,{...stool,shapeKey:'worktable-open' as const},{...stool,assetPresetId:undefined,shapeKey:'shoe-mirror-stool-dual-ended' as Fixture['shapeKey']}]){
  expect(isVisualOnlyShoeMirrorStool(candidate)).toBe(true);expect(fixtureSupportPlane(candidate)).toBeNull();expect(isValidFixtureSupport([candidate,child],child,candidate)).toBe(false);expect(normalizeFixtureSupportGraph([candidate,child])[1].supportFixtureId).toBeUndefined();
 }
});
it('measures local strip projection for both rotated ends, ignoring off-strip and other-level peers',()=>{
 const source=makeFixture({id:'source',x:2,y:2,width:1,depth:.5,rotation:37.125,placementMode:'floor'});
 const rad=source.rotation*Math.PI/180,c=Math.cos(rad),s=Math.sin(rad),cx=2.5,cy=2.25;
 const peer=(id:string,x:number,y:number,overrides:Partial<Fixture>={})=>makeFixture({id,name:id,placementMode:'floor',x:cx+x*c-y*s-.1,y:cy+x*s+y*c-.1,width:.2,depth:.2,rotation:37.125,levelId:source.levelId,...overrides});
 const before=JSON.stringify(source);
 const refs=[source,peer('plus',.7234,0),peer('minus',-.9,0,{locked:true}),peer('off-strip',.65,.5),peer('upstairs',.65,0,{levelId:'other'}),peer('removed',.65,0,{phase:'demolish'}),peer('surface',.65,0,{placementMode:'surface'})];
 const m=measureFixtureLongitudinalEndClearance(source,refs)!;
 expect(m[0].heading).toBeCloseTo(217.125,12);expect(m[1].heading).toBeCloseTo(37.125,12);expect(m[1].point.x).toBeCloseTo(cx+c*.5,12);expect(m[1].point.y).toBeCloseTo(cy+s*.5,12);
 expect(m[0].nearest?.id).toBe('minus');expect(m[0].nearest?.gap).toBeCloseTo(.3,12);
 expect(m[1].nearest?.id).toBe('plus');expect(m[1].nearest?.gap).toBeCloseTo(.1234,12);
 expect(measureFixtureLongitudinalEndClearance(source,[source,peer('cross',.53,0)])![1].nearest).toMatchObject({gap:0,relation:'crosses-end'});
 expect(measureFixtureLongitudinalEndClearance(source,[source,peer('touch',.6,0)])![1].nearest).toMatchObject({gap:0,relation:'touching-end'});
 expect(measureFixtureLongitudinalEndClearance(source,[source])!.every(end=>end.nearest===null)).toBe(true);
 expect(measureFixtureLongitudinalEndClearance({...source,rotation:NaN},refs)).toBeNull();
 expect(JSON.stringify(source)).toBe(before);
});
it('strip clipping excludes the nearest projected vertex outside transverse span',()=>{
 const source=makeFixture({id:'source',x:0,y:0,width:1,depth:.2,rotation:0,placementMode:'floor'});
 const peer=makeFixture({id:'diagonal',x:1.5,y:.1,width:.4,depth:.4,rotation:45,placementMode:'floor'});
 const m=measureFixtureLongitudinalEndClearance(source,[source,peer])!;
 expect(m[1].nearest?.gap).toBeCloseTo(1.2-.4/Math.sqrt(2)+.1-.5,12);
});

it('opened digital signage is never a worktop even with misleading counter type',()=>{
 const sign=makeFixture({id:'sign',kind:'counter',assetPresetId:'first-comabo-cm691-yellow-open'});
 const child=makeFixture({id:'load',placementMode:'surface',supportFixtureId:sign.id,width:.1,depth:.1});
 for(const candidate of [sign,{...sign,shapeKey:'worktable-open' as const},{...sign,assetPresetId:undefined,shapeKey:'signage-digital-a-frame-open' as Fixture['shapeKey']}]){
  expect(isVisualOnlyDigitalAFrame(candidate)).toBe(true);expect(fixtureSupportPlane(candidate)).toBeNull();expect(isValidFixtureSupport([candidate,child],child,candidate)).toBe(false);expect(normalizeFixtureSupportGraph([candidate,child])[1].supportFixtureId).toBeUndefined();
 }
});
it('front projection uses true local negative Y, preserves asymmetric footprint and ignores rear and off-strip neighbours',()=>{
 const source=makeFixture({id:'source',x:2,y:2,width:.6,depth:.8,rotation:37.125,placementMode:'floor'});
 const r=source.rotation*Math.PI/180,c=Math.cos(r),s=Math.sin(r),cx=2.3,cy=2.4;
 const peer=(id:string,x:number,y:number,overrides:Partial<Fixture>={})=>makeFixture({id,name:id,placementMode:'floor',x:cx+x*c-y*s-.1,y:cy+x*s+y*c-.1,width:.2,depth:.2,rotation:source.rotation,levelId:source.levelId,...overrides});
 const others=[source,peer('front',0,-.6234,{locked:true}),peer('rear',0,.51),peer('off-band',.55,-.51),peer('upstairs',0,-.51,{levelId:'other'}),peer('removed',0,-.51,{phase:'demolish'}),peer('tabletop',0,-.51,{placementMode:'surface'})];
 const initial=JSON.stringify(others),m=measureFixtureFrontProjection(source,others)!;
 expect(m.heading).toBeCloseTo(307.125,12);expect(m.point.x).toBeCloseTo(cx+s*.4,12);expect(m.point.y).toBeCloseTo(cy-c*.4,12);expect(m.nearest?.id).toBe('front');expect(m.nearest?.gap).toBeCloseTo(.1234,12);
 expect(measureFixtureFrontProjection(source,[source,peer('cross',0,-.43)])?.nearest).toMatchObject({gap:0,relation:'crosses-end'});
 expect(measureFixtureFrontProjection(source,[source,peer('touch',0,-.5)])?.nearest).toMatchObject({gap:0,relation:'touching-end'});
 expect(measureFixtureFrontProjection(source,[source,peer('rear',0,.52)])?.nearest).toBeNull();
 expect(measureFixtureFrontProjection({...source,width:0},others)).toBeNull();
 expect(JSON.stringify(others)).toBe(initial);
});

it('two open sink bowls never qualify as a flat equipment support, and nominal readout requires an unchanged catalog envelope',()=>{
 const sink=makeFixture({id:'sink',kind:'counter',assetPresetId:'maruzen-bs2-126n',shapeKey:'sink-double-no-backguard' as Fixture['shapeKey'],width:1.2,depth:.6,height:.8,placementMode:'floor'});
 const child=makeFixture({id:'load',placementMode:'surface',supportFixtureId:sink.id,width:.1,depth:.1});
 for(const candidate of [sink,{...sink,shapeKey:'worktable-open' as const},{...sink,assetPresetId:undefined}]){
  expect(isVisualOnlyDoubleBowlSink(candidate)).toBe(true);expect(fixtureSupportPlane(candidate)).toBeNull();expect(isSupportFixture(candidate)).toBe(false);expect(isValidFixtureSupport([candidate,child],child,candidate)).toBe(false);expect(normalizeFixtureSupportGraph([candidate,child])[1].supportFixtureId).toBeUndefined();
 }
 expect(doubleBowlSinkNominal(sink)).toEqual({count:2,widthMm:545,depthMm:460,heightMm:250});
 for(const candidate of [{...sink,assetPresetId:undefined},{...sink,width:1.21},{...sink,depth:NaN},{...sink,shapeKey:'worktable-open' as const}])expect(doubleBowlSinkNominal(candidate)).toBeNull();
});

it('projects BS2-126N model-reference points using the corrected 180-degree front basis, retaining exact authored coordinates',()=>{
 const sink=makeFixture({id:'sink',kind:'custom',assetPresetId:'maruzen-bs2-126n',shapeKey:'sink-double-no-backguard' as Fixture['shapeKey'],width:1.2,depth:.6,height:.8,placementMode:'floor',x:2.1235,y:4.5678,rotation:0});
 const original=JSON.stringify(sink);
 const points=measureDoubleBowlSinkReferencePoints(sink)!;
 expect(points.map(p=>p.side)).toEqual([-1,1]);
 expect(points[0].mouth.x).toBeCloseTo(2.436,12);
 expect(points[0].mouth.y).toBeCloseTo(4.8678,12);
 expect(points[1].mouth.x).toBeCloseTo(3.011,12);
 expect(points[1].fitting.x).toBeCloseTo(3.0135,12);
 expect(points[1].fitting.y).toBeCloseTo(4.8928,12);
 const rotated=measureDoubleBowlSinkReferencePoints({...sink,rotation:90})!;
 expect(rotated[0].mouth.x).toBeCloseTo(2.7235,12);expect(rotated[0].mouth.y).toBeCloseTo(4.5803,12);
 expect(rotated[1].fitting.x).toBeCloseTo(2.6985,12);expect(rotated[1].fitting.y).toBeCloseTo(5.1578,12);
 const theta=37.125*Math.PI/180, q=measureDoubleBowlSinkReferencePoints({...sink,rotation:37.125})!;
 expect(q[0].fitting.x).toBeCloseTo(2.7235-.290*Math.cos(theta)-.025*Math.sin(theta),12);
 expect(q[0].fitting.y).toBeCloseTo(4.8678-.290*Math.sin(theta)+.025*Math.cos(theta),12);
 expect(JSON.stringify(sink)).toBe(original);
});
it('withholds sink reference coordinates for unsupported dimensions, posing or identity including nonfinite values',()=>{
 const sink=makeFixture({id:'sink',assetPresetId:'maruzen-bs2-126n',shapeKey:'sink-double-no-backguard' as Fixture['shapeKey'],width:1.2,depth:.6,height:.8,placementMode:'floor'});
 for(const f of [{...sink,assetPresetId:undefined},{...sink,width:1.201},{...sink,placementMode:'surface' as const},{...sink,hostWallId:'wall'},{...sink,supportFixtureId:'table'},{...sink,phase:'demolish' as const},{...sink,x:NaN},{...sink,y:Infinity},{...sink,rotation:Infinity},{...sink,height:undefined}])expect(measureDoubleBowlSinkReferencePoints(f)).toBeNull();
});

it('keeps MEG-066 at unchanged fixed envelope on a genuine same-level support only; no 600mm counter overhang fallback',()=>{
  const support=makeFixture({id:'counter',kind:'counter',width:.8,depth:.8,height:.85,x:2,y:3,rotation:30});
  const g=makeFixture({id:'griddle',assetPresetId:'maruzen-meg066',shapeKey:'electric-griddle-countertop',placementMode:'surface',width:.6,depth:.63,height:.4,x:2.1,y:3.085,rotation:30,supportFixtureId:support.id});
  const original=JSON.stringify(g), good=[support,g];
  expect(hasGroundedGeometricSupport(g,good)).toBe(true);
  expect(measureSurfaceFixtureSupport(g,good)).toMatchObject({status:'grounded',bottomElevation:.85,containment:'inside'});
  expect(measureFixtureAuthoredEnvelope(g,good,3)?.fl).toMatchObject({bottom:.85,top:1.25,reference:'surface'});
  const shallow={...support,depth:.6,y:3.1};
  const shallowGraph=[shallow,g];
  expect(isValidFixtureSupport(shallowGraph,g,shallow)).toBe(false);
  expect(placeFixtureOnSupport(g,shallow)).toEqual({supportFixtureId:undefined});
  expect(measureSurfaceFixtureSupport(g,shallowGraph)).toMatchObject({status:'invalid',bottomElevation:null,containment:'overhang'});
  expect(normalizeFixtureSupportGraph(shallowGraph)[1]).toEqual({...g,supportFixtureId:undefined});
  for(const bad of [{...g,levelId:'other'}, {...g,phase:'demolish' as const}, {...g,placementMode:'floor' as const}]){
    expect(isValidFixtureSupport([support,bad],bad,support)).toBe(false);
    expect(hasGroundedGeometricSupport(bad,[support,bad])).toBe(false);
    expect(measureFixtureAuthoredEnvelope(bad,[support,bad],3)?.fl).toBeNull();
  }
  expect(measureSurfaceFixtureSupport({...g,supportFixtureId:undefined},[support])).toMatchObject({status:'missing'});
  expect(measureFixtureAuthoredEnvelope({...g,placementMode:'floor',supportFixtureId:undefined},[],3)?.fl).toBeNull();
  // Neither a retained presetId nor shapeKey can be turned into a support by an authored generic counter kind.
  const fakeLoad=makeFixture({id:'load',placementMode:'surface',supportFixtureId:g.id,width:.1,depth:.1,x:g.x,y:g.y});
  for(const invalidParent of [{...g,kind:'counter' as const,shapeKey:'worktable-open' as const},{...g,kind:'counter' as const,assetPresetId:undefined}]){
    expect(isVisualOnlyElectricGriddle(invalidParent)).toBe(true);expect(fixtureSupportPlane(invalidParent)).toBeNull();
    expect(isValidFixtureSupport([invalidParent,fakeLoad],fakeLoad,invalidParent)).toBe(false);
    expect(normalizeFixtureSupportGraph([invalidParent,fakeLoad])[1].supportFixtureId).toBeUndefined();
  }
  expect(JSON.stringify(g)).toBe(original);
});


describe('explicit precise surface heading separate from the legacy 30-degree gesture',()=>{
  const support=makeFixture({id:'precise-support',kind:'counter',width:1.2,depth:1.2,height:.85,x:1,y:1});
  const child=makeFixture({id:'precise-child',kind:'custom',width:.6,depth:.63,height:.4,x:1.3,y:1.285,placementMode:'surface',supportFixtureId:support.id,rotation:0});
  it('accepts exact 37.125 degrees, maintains complete final rotated containment, identity, FL and canonical 360→0',()=>{
    const fixtures=[support,child], before=JSON.stringify(fixtures);
    expect(planSurfaceFixtureInPlaceRotation(child,fixtures,37.125)).toBeNull();
    const precise=planPreciseSurfaceFixtureInPlaceRotation(child,fixtures,37.125)!;
    expect(precise).toEqual({...child,rotation:37.125});
    const measured=measureSurfaceFixtureSupport(precise,[support,precise]);
    expect(measured?.status).toBe('grounded');expect(measured?.margins?.minimum).toBeGreaterThan(0);expect(measured?.bottomElevation).toBe(.85);
    expect(planPreciseSurfaceFixtureInPlaceRotation(precise,[support,precise],360)).toEqual(child);
    expect(planPreciseSurfaceFixtureInPlaceRotation(child,fixtures,359.999)?.rotation).toBe(359.999);
    for(const invalid of [-1,360.001,37.1251,NaN,Infinity])expect(planPreciseSurfaceFixtureInPlaceRotation(child,fixtures,invalid)).toBeNull();
    expect(JSON.stringify(fixtures)).toBe(before);
  });
  it('rejects a fully supported original whose target corner overhangs, collides with a same-surface peer, or is locked, nested or no longer supported',()=>{
    const tight={...support,width:.8,depth:.8},close={...child,x:1.1,y:1.085};
    expect(measureSurfaceFixtureSupport(close,[tight,close])?.status).toBe('grounded');
    expect(planPreciseSurfaceFixtureInPlaceRotation(close,[tight,close],37.125)).toBeNull();
    const small=makeFixture({id:'sibling',kind:'custom',width:.1,depth:.1,x:1.92,y:1.58,placementMode:'surface',supportFixtureId:support.id});
    expect(planPreciseSurfaceFixtureInPlaceRotation(child,[support,child,small],37.125)).toBeNull();
    expect(planPreciseSurfaceFixtureInPlaceRotation({...child,locked:true},[support,child],37.125)).toBeNull();
    expect(planPreciseSurfaceFixtureInPlaceRotation(child,[child],37.125)).toBeNull();
    expect(planPreciseSurfaceFixtureInPlaceRotation({...child,phase:'demolish'},[support,child],37.125)).toBeNull();
    const hosted=makeFixture({id:'nested',supportFixtureId:child.id,placementMode:'surface'});
    expect(planPreciseSurfaceFixtureInPlaceRotation(child,[support,child,hosted],37.125)).toBeNull();
  });
});

it('61-830-39-2 is a floor-only closed glass display, not a supporting top or supported child',()=>{
  const s=makeFixture({id:'lateral',assetPresetId:'storeexpress-lateral-showcase-90-180',shapeKey:'lateral-glass-showcase-closed',kind:'shelf',placementMode:'floor',width:.954,depth:.419,height:1.8,x:1,y:2,rotation:30});
  const original=JSON.stringify(s);
  expect(measureFixtureAuthoredEnvelope(s,[s],3)?.fl).toEqual({bottom:0,top:1.8,reference:'floor',withinStorey:true});
  const load=makeFixture({id:'load',placementMode:'surface',supportFixtureId:s.id,width:.1,depth:.1,x:1.4,y:2.15,rotation:30});
  for(const parent of [s,{...s,kind:'counter' as const,shapeKey:'worktable-open' as const},{...s,kind:'counter' as const,assetPresetId:undefined},{...s,kind:'counter' as const,shapeKey:'shelf-glass' as const}]){
    expect(isVisualOnlyLateralShowcase(parent)).toBe(true);expect(fixtureSupportPlane(parent)).toBeNull();
    expect(isValidFixtureSupport([parent,load],load,parent)).toBe(false);
    expect(normalizeFixtureSupportGraph([parent,load])[1].supportFixtureId).toBeUndefined();
  }
  const counter=makeFixture({id:'counter',kind:'counter',width:2,depth:2,height:.85,x:.5,y:1.5,rotation:0});
  const wrong={...s,placementMode:'surface' as const,supportFixtureId:counter.id};
  expect(isValidFixtureSupport([counter,wrong],wrong,counter)).toBe(false);
  expect(hasGroundedGeometricSupport(wrong,[counter,wrong])).toBe(false);
  expect(normalizeFixtureSupportGraph([counter,wrong])[1]).toEqual({...wrong,supportFixtureId:undefined});
  expect(measureFixtureAuthoredEnvelope(wrong,[counter,wrong],3)?.fl).toBeNull();
  expect(measureFixtureAuthoredEnvelope({...s,placementMode:'ceiling'},[s],3)?.fl).toBeNull();
  expect(JSON.stringify(s)).toBe(original);
});

it('AS-X404R2W uses the closed body wall host without automatic 5mm shift and rejects floor/support/invalid FL or opening',()=>{
 const wall:Wall={id:'nocria-wall',name:'壁',levelId:'level_ground',start:{x:0,y:1},end:{x:6,y:1},thickness:.1,height:3.2,baseOffset:0,phase:'existing',locked:false};
 const ac=makeFixture({id:'nocria',kind:'aircon',assetPresetId:'fujitsu-as-x404r2',shapeKey:'aircon-wall-dual-side-pods',placementMode:'wall',width:.798,depth:.396,height:.293,x:2,y:0,rotation:30,wallMountBaseElevation:2.4});
 const mounted=planWallFixturePlacement(ac,wall,3.2)!;
 expect(mounted).toMatchObject({hostWallId:wall.id,hostWallSide:-1,rotation:0,width:.798,depth:.396,height:.293});
 expect(mounted.y+mounted.depth).toBeCloseTo(.95,6);expect(hasValidWallFixtureHost(mounted,[wall],3.2)).toBe(true);
 expect(measureFixtureAuthoredEnvelope(mounted,[mounted],3.2,[],[wall])?.fl).toMatchObject({bottom:2.4,top:2.693,reference:'wall'});
 const opening:Opening={id:'o',name:'窓',kind:'window',hostWallId:wall.id,offset:mounted.x+mounted.width/2,width:1,height:.4,sillHeight:2.3,handing:'left',operation:'fixed',locked:false};
 expect(hasValidWallFixtureHost(mounted,[wall],3.2,[],[opening])).toBe(false);
 expect(hasValidWallFixtureHost({...mounted,levelId:'other'},[wall],3.2)).toBe(false);
 expect(hasValidWallFixtureHost({...mounted,rotation:180},[wall],3.2)).toBe(false);
 expect(hasValidWallFixtureHost({...mounted,y:mounted.y-.005},[wall],3.2)).toBe(false);
 const counter=makeFixture({id:'c',kind:'counter',width:2,depth:2,height:.8,x:1,y:0});
 for(const bad of [{...ac,placementMode:'surface' as const,supportFixtureId:counter.id}, {...ac,placementMode:'floor' as const}]){
  expect(isValidFixtureSupport([counter,bad],bad,counter)).toBe(false);expect(measureFixtureAuthoredEnvelope(bad,[counter,bad],3.2)?.fl).toBeNull();
 }
 for(const candidate of [{...ac,kind:'counter' as const,shapeKey:'worktable-open' as const,placementMode:'floor' as const},{...ac,kind:'counter' as const,assetPresetId:undefined,placementMode:'floor' as const}]){
  expect(isVisualOnlyNocriaX(candidate)).toBe(true);expect(fixtureSupportPlane(candidate)).toBeNull();
 }
});


it('WebSpeezaSL-S is floor-only, never a support surface, and old S/W is not relabeled',()=>{
 const f=makeFixture({id:'webspeeza',kind:'register',assetPresetId:'teraoka-webspeeza-sl-s',shapeKey:'pos-checkout-lane-tower',placementMode:'floor',width:1.7,depth:.45,height:1.38,x:1,y:1,rotation:30});
 const support=makeFixture({id:'counter',kind:'counter',width:4,depth:4,height:.8,x:0,y:0});
 const child=makeFixture({id:'child',kind:'register',placementMode:'surface',width:.2,depth:.2,x:1.3,y:1.1});
 const wall:Wall={id:'wall',name:'壁',levelId:'level_ground',start:{x:0,y:1},end:{x:6,y:1},thickness:.1,height:3.2,baseOffset:0,phase:'existing',locked:false};
 expect(measureFixtureAuthoredEnvelope(f,[f],3.2)?.fl).toMatchObject({bottom:0,top:1.38,reference:'floor'});
 for(const bad of [{...f,placementMode:'surface' as const,supportFixtureId:support.id},{...f,placementMode:'wall' as const},{...f,placementMode:'ceiling' as const}]){
   expect(measureFixtureAuthoredEnvelope(bad,[support,bad],3.2)?.fl).toBeNull();
   expect(isValidFixtureSupport([support,bad],bad,support)).toBe(false);
   expect(planWallFixturePlacement(bad,wall,3.2)).toBeUndefined();
 }
 for(const asCounter of [{...f,kind:'counter' as const,shapeKey:'worktable-open' as const},{...f,kind:'counter' as const,assetPresetId:undefined}]){
   expect(isVisualOnlyWebSpeezaS(asCounter)).toBe(true);expect(fixtureSupportPlane(asCounter)).toBeNull();
   expect(isValidFixtureSupport([asCounter,child],child,asCounter)).toBe(false);
 }
 expect(isVisualOnlyWebSpeezaS({...f,assetPresetId:'teraoka-webspeeza-sl',shapeKey:'pos-self-checkout'})).toBe(false);
});

it('MSHC ramp reference is exact-only for nominal readout, floor-only and never a load-bearing support',()=>{
 const f=makeFixture({id:'mshc',kind:'custom',assetPresetId:'maruzen-mshc30se-ramp-reference',shapeKey:'cart-in-disinfection-cabinet-ramp-reference',manufacturer:'マルゼン',model:'MSHC-30SE',placementMode:'floor',width:1.35,depth:1.3,height:2,x:1,y:1,rotation:30});
 const support=makeFixture({id:'counter',kind:'counter',width:4,depth:4,height:.8,x:0,y:0});
 const child=makeFixture({id:'child',kind:'register',placementMode:'surface',width:.2,depth:.2,x:1.3,y:1.1});
 const wall:Wall={id:'wall',name:'壁',levelId:'level_ground',start:{x:0,y:1},end:{x:6,y:1},thickness:.1,height:3.2,baseOffset:0,phase:'existing',locked:false};
 expect(mshcRampNominal(f)).toEqual({widthMm:1350,depthMm:1300,heightMm:2000,bodyDepthMm:1000,rampDepthMm:300,estimatedRiseMm:25});
 expect(measureFixtureAuthoredEnvelope(f,[f],3.2)?.fl).toMatchObject({bottom:0,top:2,reference:'floor'});
 for(const bad of [{...f,placementMode:'surface' as const,supportFixtureId:support.id},{...f,placementMode:'wall' as const},{...f,placementMode:'ceiling' as const}]){
  expect(mshcRampNominal(bad)).toBeNull();expect(measureFixtureAuthoredEnvelope(bad,[support,bad],3.2)?.fl).toBeNull();expect(isValidFixtureSupport([support,bad],bad,support)).toBe(false);expect(planWallFixturePlacement(bad,wall,3.2)).toBeUndefined();
 }
 for(const asCounter of [{...f,kind:'counter' as const,shapeKey:'worktable-open' as const},{...f,kind:'counter' as const,assetPresetId:undefined}]){
  expect(isVisualOnlyMshcRamp(asCounter)).toBe(true);expect(fixtureSupportPlane(asCounter)).toBeNull();expect(isValidFixtureSupport([asCounter,child],child,asCounter)).toBe(false);expect(mshcRampNominal(asCounter)).toBeNull();
 }
 expect(mshcRampNominal({...f,depth:1.325})).toBeNull();expect(mshcRampNominal({...f,model:'wrong'})).toBeNull();
 const legacy={...f,assetPresetId:'maruzen-mshc-30se',shapeKey:'cabinet-solid' as const,depth:1};
 expect(isVisualOnlyMshcRamp(legacy)).toBe(false);expect(mshcRampNominal(legacy)).toBeNull();
});

describe('XFX exact direct ceiling reference independently of legacy Mitsubishi',()=>{
 const light=makeFixture({id:'xfx',assetPresetId:'panasonic-xfx450denle9',shapeKey:'linear-led-base-light-surface',manufacturer:'パナソニック エレクトリックワークス',model:'XFX450DEN LE9',kind:'custom',placementMode:'ceiling',x:1,y:1,width:1.25,depth:.23,height:.05,rotation:30});
 const ceiling={id:'ceiling',name:'天井',levelId:light.levelId,x:0,y:0,width:3,depth:3,elevation:2.4,thickness:.08,locked:false};
 it('uses exact rotated full-plane contact, not generic clearance',()=>{
  expect(xfxLightNominal(light)).toBe(true);
  expect(isDirectCeilingReference(light)).toBe(true);
  expect(hasValidCeilingPanelHost(light,3,[ceiling])).toBe(false);
  expect(hasValidDirectCeilingReferenceHost(light,3,[ceiling])).toBe(true);
  expect(directCeilingReferenceHostElevation(light,3,[ceiling])).toBe(2.4);
  expect(fixturePlacementBaseElevation(light,[light],3,[ceiling])).toBeCloseTo(2.35,12);
  expect(measureFixtureAuthoredEnvelope(light,[light],3,[ceiling])?.fl).toMatchObject({bottom:2.35,top:2.4,reference:'ceiling'});
 });
 it('requires one actual full host, rejects split, duplicate full, conflicts and malformed geometry',()=>{
  const partial={...ceiling,id:'left',width:1.6},right={...ceiling,id:'right',x:1.6,width:1.4};
  for(const hosts of [[],[partial],[partial,right],[ceiling,{...ceiling,id:'duplicate'}],[ceiling,{...partial,elevation:2.5}],[{...ceiling,levelId:'other'}],[{...ceiling,elevation:.049}],[{...ceiling,elevation:3.1}],[{...ceiling,thickness:0}],[{...ceiling,elevation:NaN}]])
    expect(hasValidDirectCeilingReferenceHost(light,3,hosts)).toBe(false);
  expect(hasValidDirectCeilingReferenceHost(light,3,[ceiling,partial])).toBe(true);
 });
 it.each([{assetPresetId:undefined},{shapeKey:undefined},{kind:'aircon'},{manufacturer:'other'},{model:'other'},{width:1.2505},{placementMode:undefined},{placementMode:'floor'},{placementMode:'wall'},{placementMode:'surface'},{phase:'demolish'},{supportFixtureId:'fake'},{hostWallId:'fake'},{hostWallSide:1},{wallMountBaseElevation:2.35}])('rejects spoof/edited/false support %j',patch=>{
  const f={...light,...patch} as Fixture;
  expect(hasValidDirectCeilingReferenceHost(f,3,[ceiling])).toBe(false);
  expect(measureFixtureAuthoredEnvelope(f,[f],3,[ceiling])?.fl).toBeNull();
  expect(isSupportFixture(f)).toBe(false);
 });
});

describe('QT300 exact maximum-height integrated POS support contract',()=>{
 const qt=makeFixture({id:'qt',assetPresetId:'toshibatec-qt300-15-white-max419',shapeKey:'pos-compact-15-integrated-printer',manufacturer:'東芝テック',model:'QT-300',kind:'register',placementMode:'surface',x:.4,y:.4,width:.359,depth:.28,height:.419,rotation:30,supportFixtureId:'desk'});
 const desk=makeFixture({id:'desk',kind:'counter',x:0,y:0,width:1.2,depth:1.2,height:.85,placementMode:'floor'});
 it('grounded authored exact rotated envelope qualifies, and edited width retains geometric FL only',()=>{
  expect(qt300Nominal(qt)).toBe(true);expect(hasValidQt300Support(qt,[qt,desk])).toBe(true);expect(isSupportFixture(qt)).toBe(false);
  expect(measureFixtureAuthoredEnvelope(qt,[qt,desk],3)?.fl).toMatchObject({bottom:.85,top:1.269,reference:'surface'});
  const edit={...qt,width:.3595};expect(hasValidQt300Support(edit,[edit,desk])).toBe(false);expect(hasGroundedQt300Reference(edit,[edit,desk])).toBe(true);expect(measureFixtureAuthoredEnvelope(edit,[edit,desk],3)?.fl).not.toBeNull();
 });
 it('does not borrow generic 2mm overhang tolerance, inferred heights or duplicate support',()=>{
  const over={...qt,x:desk.width-.359+.0005,y:.4,rotation:0};
  expect(isValidFixtureSupport([over,desk],over,desk)).toBe(false);expect(hasValidQt300Support(over,[over,desk])).toBe(false);
  const old={...over,assetPresetId:'toshibatec-qt300',shapeKey:'pos-compact' as const};
  expect(isValidFixtureSupport([old,desk],old,desk)).toBe(true);
  for(const parent of [{...desk,levelId:'other'},{...desk,height:undefined},{...desk,phase:'demolish' as const},{...desk,hostWallId:'fake'},{...desk,supportFixtureId:qt.id}])expect(hasGroundedQt300Reference(qt,[qt,parent])).toBe(false);
  expect(hasGroundedQt300Reference(qt,[qt,desk,{...desk}])).toBe(false);
  expect(hasGroundedQt300Reference(qt,[qt])).toBe(false);
 });
 it('rejects identity spoof, wrong mode or unsupported own placement without changing generic support',()=>{
  for(const patch of [{assetPresetId:'old'},{shapeKey:'pos-compact'},{kind:'counter'},{manufacturer:'other'},{model:'other'},{height:.4185},{placementMode:'floor'},{placementMode:'wall'},{placementMode:'ceiling'},{placementMode:undefined},{phase:'demolish'},{supportFixtureId:undefined},{supportFixtureId:'qt'},{hostWallId:'bad'},{hostWallSide:1},{wallMountBaseElevation:.85}]){
   const f={...qt,...patch} as Fixture;expect(hasValidQt300Support(f,[f,desk])).toBe(false);expect(isSupportFixture(f)).toBe(false);
  }
  for(const placementMode of ['floor','wall','ceiling'] as const){const f={...qt,placementMode,supportFixtureId:undefined};expect(measureFixtureAuthoredEnvelope(f,[f,desk],3)?.fl).toBeNull();}
 });
});

describe('RFT-120MTCJ exact closed handle envelope and nominal deck',()=>{
 const rft=makeFixture({id:'rft',assetPresetId:'hoshizaki-rft120mtcj-handle476',shapeKey:'cold-freezer-worktable-closed',kind:'freezer',manufacturer:'ホシザキ',model:'RFT-120MTCJ',placementMode:'floor',width:1.2,depth:.476,height:.8,x:1,y:1,rotation:0});
 const load=makeFixture({id:'load',placementMode:'surface',supportFixtureId:rft.id,x:1.5,y:1.026,width:.2,depth:.2,height:.3});
 it('separates D476 from D450 deck, exactly excludes front 26mm and uses FL800',()=>{
  expect(rftColdFreezerNominal(rft)).toBe(true);const deck=fixtureSupportPlane(rft)!;
  expect(deck).toMatchObject({width:1.2,depth:.45,height:.8,strict:true});expect(deck.x).toBeCloseTo(1,12);expect(deck.y).toBeCloseTo(1.026,12);
  expect(fixtureSupportPlane({...rft,rotation:180})?.y).toBeCloseTo(1,12);
  const ninety=fixtureSupportPlane({...rft,rotation:90})!;expect(ninety.x).toBeCloseTo(.987,12);expect(ninety.y).toBeCloseTo(1.013,12);
  expect(isValidFixtureSupport([rft,load],load,rft)).toBe(true);expect(measureSurfaceFixtureSupport(load,[rft,load])?.bottomElevation).toBe(.8);
  const over={...load,y:1.0255};expect(isValidFixtureSupport([rft,over],over,rft)).toBe(false);
  expect(normalizeFixtureSupportGraph([rft,over])[1]).toMatchObject({x:over.x,y:over.y,width:over.width,depth:over.depth});expect(normalizeFixtureSupportGraph([rft,over])[1].supportFixtureId).toBeUndefined();
  for(const patch of [{depth:.4765},{height:.8005},{manufacturer:'other'},{model:'other'},{hostWallSide:1 as const},{wallMountBaseElevation:.8}]){
   const resized=applyFixturePatch([rft,load],rft.id,patch,rft.levelId);expect(resized[1].supportFixtureId).toBeUndefined();expect(resized[1]).toMatchObject({x:load.x,y:load.y,rotation:load.rotation});
  }
 });
 it('uses rotated support and overlay, preserves old RT deck and rejects wrong identity/ref/pose',()=>{
  const rotated={...rft,rotation:30};const before=JSON.stringify(rotated);const overlay=coldWorktableDeckOverlay([rotated],rotated.id)!;
  const dist=(a:{x:number;y:number},b:{x:number;y:number})=>Math.hypot(a.x-b.x,a.y-b.y);
  expect(overlay.deckDepthMm).toBe(450);expect(dist(overlay.deck[1],overlay.deck[2])).toBeCloseTo(.45,12);expect(dist(overlay.handleStrip[1],overlay.handleStrip[2])).toBeCloseTo(.026,12);expect(dist(overlay.handleStrip[2],overlay.deck[1])).toBeCloseTo(0,12);expect(JSON.stringify(rotated)).toBe(before);
  const rt=makeFixture({id:'rt',kind:'custom',assetPresetId:'hoshizaki-rt120mncgml',placementMode:'floor',x:1,y:1,width:1.2,depth:.626,height:.8});expect(coldWorktableDeckOverlay([rt],rt.id)?.deckDepthMm).toBe(600);
  for(const patch of [{assetPresetId:'hoshizaki-rft120mncj'},{shapeKey:'fridge-counter'},{kind:'counter'},{manufacturer:'other'},{model:'other'},{depth:.4765},{height:.8005},{placementMode:'surface'},{placementMode:'wall'},{placementMode:'ceiling'},{placementMode:undefined},{phase:'demolish'},{supportFixtureId:'fake'},{hostWallId:'fake'},{hostWallSide:1},{wallMountBaseElevation:.8}]){
   const f={...rft,...patch} as Fixture;expect(rftColdFreezerNominal(f)).toBe(false);expect(fixtureSupportPlane(f)).toBeNull();
  }
  for(const placementMode of ['surface','wall','ceiling'] as const){const f={...rft,placementMode,supportFixtureId:rt.id};expect(isValidFixtureSupport([f,rt],f,rt)).toBe(false);expect(measureFixtureAuthoredEnvelope(f,[f,rt],3)?.fl).toBeNull();}
 });
});

describe('SAR exact open-top floor showcase has no upper supporting plane',()=>{
 const sar=makeFixture({id:'sar',assetPresetId:'panasonic-sar-es120fu-open-glass',shapeKey:'showcase-island-open-glass',kind:'fridge',manufacturer:'パナソニック',model:'SAR-ES120FU',placementMode:'floor',width:1.17,depth:.87,height:.83,x:1,y:1,rotation:30});
 const table=makeFixture({id:'table',kind:'counter',placementMode:'floor',width:2,depth:2,height:.8,x:0,y:0});
 it('strict nominal and floor FL while refusing any own support or false wall/surface references',()=>{
  expect(sarOpenGlassNominal(sar)).toBe(true);expect(isSupportFixture(sar)).toBe(false);
  expect(measureFixtureAuthoredEnvelope(sar,[sar],3)?.fl).toMatchObject({bottom:0,top:.83,reference:'floor'});
  const child=makeFixture({id:'pos',placementMode:'surface',supportFixtureId:sar.id,width:.2,depth:.2,x:1.45,y:1.3});
  expect(isValidFixtureSupport([sar,child],child,sar)).toBe(false);
  for(const patch of [{assetPresetId:'panasonic-sar-es120fu'},{shapeKey:'showcase-island'},{kind:'counter'},{manufacturer:'other'},{model:'other'},{width:1.1705},{depth:.8705},{height:.8305},{placementMode:'surface'},{placementMode:'wall'},{placementMode:'ceiling'},{placementMode:undefined},{phase:'demolish'},{supportFixtureId:'table'},{hostWallId:'fake'},{hostWallSide:1},{wallMountBaseElevation:1}]){
   const f={...sar,...patch} as Fixture;expect(sarOpenGlassNominal(f)).toBe(false);expect(fixtureSupportPlane(f)).toBeNull();
  }
  for(const placementMode of ['surface','wall','ceiling'] as const){const f={...sar,placementMode,supportFixtureId:table.id};expect(isValidFixtureSupport([f,table],f,table)).toBe(false);expect(measureFixtureAuthoredEnvelope(f,[f,table],3)?.fl).toBeNull();}
  for(const patch of [{placementMode:undefined},{hostWallSide:1 as const},{wallMountBaseElevation:1}]){const f={...sar,...patch};expect(measureFixtureAuthoredEnvelope(f,[f],3)?.fl).toBeNull();}
  const edited={...sar,width:1.1705};expect(measureFixtureAuthoredEnvelope(edited,[edited],3)?.fl).toMatchObject({bottom:0,top:.83});

 });
});

describe('MGTX F nominal body+fixed backguard reference only',()=>{
 const f=makeFixture({id:'mgtx',assetPresetId:'maruzen-mgtx126f-backguard1000',shapeKey:'gas-table-four-ring-backguard-nominal',kind:'stove',manufacturer:'マルゼン',model:'MGTX-126F',placementMode:'floor',width:1.2,depth:.6,height:1,x:1,y:1,rotation:30});
 const desk=makeFixture({id:'desk',kind:'counter',placementMode:'floor',width:2,depth:2,height:.85,x:0,y:0});
 it('strict nominal scope and floor model FL, not occupied depth or supporting plane',()=>{
  expect(mgtxNominal(f)).toBe(true);expect(isSupportFixture(f)).toBe(false);
  expect(measureFixtureAuthoredEnvelope(f,[f],3)?.fl).toMatchObject({bottom:0,top:1,reference:'floor'});
  const edited={...f,depth:.6005};expect(mgtxNominal(edited)).toBe(false);expect(measureFixtureAuthoredEnvelope(edited,[edited],3)?.fl).toMatchObject({bottom:0,top:1});
  const child=makeFixture({id:'load',placementMode:'surface',supportFixtureId:f.id,width:.2,depth:.2,x:1.5,y:1.2});expect(isValidFixtureSupport([f,child],child,f)).toBe(false);
 });
 it('rejects role spoofer, wrong mode and orphan mount reference without loosening old legacy',()=>{
  for(const patch of [{assetPresetId:'maruzen-mgtx-126e'},{shapeKey:'stove-range'},{kind:'counter'},{manufacturer:'other'},{model:'MGTX-126E'},{height:.8},{depth:.6005},{placementMode:'surface'},{placementMode:'wall'},{placementMode:'ceiling'},{placementMode:undefined},{phase:'demolish'},{supportFixtureId:'desk'},{hostWallId:'fake'},{hostWallSide:1},{wallMountBaseElevation:.8}]){
   const fake={...f,...patch} as Fixture;expect(mgtxNominal(fake)).toBe(false);expect(fixtureSupportPlane(fake)).toBeNull();
  }
  for(const patch of [{placementMode:'surface' as const,supportFixtureId:desk.id},{placementMode:'wall' as const},{placementMode:'ceiling' as const},{placementMode:undefined},{hostWallSide:1 as const},{wallMountBaseElevation:.8}]){
   const fake={...f,...patch};expect(measureFixtureAuthoredEnvelope(fake,[fake,desk],3)?.fl).toBeNull();
  }
  const old={...f,assetPresetId:'maruzen-mgtx-126e',shapeKey:'stove-range' as const,model:'MGTX-126E',height:.8};expect(measureFixtureAuthoredEnvelope(old,[old],3)?.fl).toMatchObject({bottom:0,top:.8});
 });
});

describe('QT30H exact black fixed18 terminal support contract',()=>{
 const qt=makeFixture({id:'qt',assetPresetId:'toshibatec-qt30h-12-black-18deg',shapeKey:'pos-flat-12-fixed18',manufacturer:'東芝テック',model:'WILLPOS-Touch QT-30H 12.1型',kind:'register',placementMode:'surface',x:.4,y:.4,width:.295,depth:.265,height:.142,rotation:30,supportFixtureId:'desk'});
 const desk=makeFixture({id:'desk',kind:'counter',x:0,y:0,width:1.2,depth:1.2,height:.85,placementMode:'floor'});
 it('grounded authored exact rotated envelope qualifies, and edited width retains geometric FL only',()=>{
  expect(qt30hNominal(qt)).toBe(true);expect(hasValidQt30hSupport(qt,[qt,desk])).toBe(true);expect(isSupportFixture(qt)).toBe(false);
  expect(measureFixtureAuthoredEnvelope(qt,[qt,desk],3)?.fl).toMatchObject({bottom:.85,top:.992,reference:'surface'});
  const edit={...qt,width:.2955};expect(hasValidQt30hSupport(edit,[edit,desk])).toBe(false);expect(hasGroundedQt30hReference(edit,[edit,desk])).toBe(true);expect(measureFixtureAuthoredEnvelope(edit,[edit,desk],3)?.fl).not.toBeNull();
 });
 it('does not borrow generic 2mm overhang tolerance, inferred heights or duplicate support',()=>{
  const over={...qt,x:desk.width-.295+.0005,y:.4,rotation:0};
  expect(isValidFixtureSupport([over,desk],over,desk)).toBe(false);expect(hasValidQt30hSupport(over,[over,desk])).toBe(false);
  const old={...over,assetPresetId:'toshibatec-qt30h-12',shapeKey:'pos-flat' as const};
  expect(isValidFixtureSupport([old,desk],old,desk)).toBe(true);
  for(const parent of [{...desk,levelId:'other'},{...desk,height:undefined},{...desk,phase:'demolish' as const},{...desk,hostWallId:'fake'},{...desk,supportFixtureId:qt.id}])expect(hasGroundedQt30hReference(qt,[qt,parent])).toBe(false);
  expect(hasGroundedQt30hReference(qt,[qt,desk,{...desk}])).toBe(false);
  expect(hasGroundedQt30hReference(qt,[qt])).toBe(false);
 });
 it('rejects identity spoof, wrong mode or unsupported own placement without changing generic support',()=>{
  for(const patch of [{assetPresetId:'old'},{shapeKey:'pos-flat'},{kind:'counter'},{manufacturer:'other'},{model:'other'},{height:.1415},{placementMode:'floor'},{placementMode:'wall'},{placementMode:'ceiling'},{placementMode:undefined},{phase:'demolish'},{supportFixtureId:undefined},{supportFixtureId:'qt'},{hostWallId:'bad'},{hostWallSide:1},{wallMountBaseElevation:.85}]){
   const f={...qt,...patch} as Fixture;expect(hasValidQt30hSupport(f,[f,desk])).toBe(false);expect(isSupportFixture(f)).toBe(false);
  }
  for(const placementMode of ['floor','wall','ceiling'] as const){const f={...qt,placementMode,supportFixtureId:undefined};expect(measureFixtureAuthoredEnvelope(f,[f,desk],3)?.fl).toBeNull();}
 });
});


describe('BILLY same-ID dedicated anchored-warning shape must never migrate old generic',()=>{
 const f=makeFixture({id:'billy',assetPresetId:'ikea-billy-80-202',shapeKey:'bookcase-six-bay-anchoring-reference',kind:'shelf',manufacturer:'IKEA',model:'BILLY 005.220.47 / white',placementMode:'floor',x:1,y:1,width:.8,depth:.28,height:2.02,rotation:30});
 it('exact new floor model geometric reference, no usable support surface',()=>{
  expect(billyNominal(f)).toBe(true);expect(isBillyAnchoringReference(f)).toBe(true);expect(isSupportFixture(f)).toBe(false);expect(measureFixtureAuthoredEnvelope(f,[f],3)?.fl).toMatchObject({bottom:0,top:2.02,reference:'floor'});
  const edit={...f,width:.8005};expect(billyNominal(edit)).toBe(false);expect(measureFixtureAuthoredEnvelope(edit,[edit],3)?.fl?.bottom).toBe(0);
  for(const p of [{placementMode:'surface'},{placementMode:'wall'},{placementMode:'ceiling'},{placementMode:undefined},{hostWallSide:1},{wallMountBaseElevation:.1},{supportFixtureId:'fake'},{hostWallId:'fake'}]){const g={...f,...p} as Fixture;expect(billyNominal(g)).toBe(false);expect(measureFixtureAuthoredEnvelope(g,[g],3)?.fl).toBeNull();}
 });
 it('old same ID remains old generic, shape-only spoof cannot support',()=>{
  const old={...f,shapeKey:'shelf-open' as const,model:'BILLY 80×28×202',kind:'counter' as const,height:.8};
  expect(isBillyKnownFamily(old)).toBe(true);expect(isBillyAnchoringReference(old)).toBe(false);expect(billyNominal(old)).toBe(false);expect(isSupportFixture(old)).toBe(true);
  const missing={...old,shapeKey:undefined,model:undefined};expect(billyNominal(missing)).toBe(false);expect(isSupportFixture(missing)).toBe(true);
  const spoof={...f,assetPresetId:'other',kind:'counter' as const};expect(isBillyKnownFamily(spoof)).toBe(true);expect(billyNominal(spoof)).toBe(false);expect(isSupportFixture(spoof)).toBe(false);
 });
});

describe('MEHX closed body+handle reference, no authenticated upper support',()=>{
 const f=makeFixture({id:'mehx',assetPresetId:'maruzen-mehx-t126-closed632',shapeKey:'hot-storage-glass-double-closed',kind:'custom',manufacturer:'マルゼン',model:'MEHX-T126',placementMode:'floor',x:1,y:1,width:1.2,depth:.632,height:.8,rotation:30});
 it('only strict closed reference qualifies; geometry floor FL remains independent of edited width',()=>{
  expect(mehxClosedNominal(f)).toBe(true);expect(isMehxClosedReference(f)).toBe(true);expect(fixtureSupportPlane(f)).toBeNull();
  expect(measureFixtureAuthoredEnvelope(f,[f],3)?.fl).toMatchObject({bottom:0,top:.8,reference:'floor'});
  const edit={...f,depth:.6325};expect(mehxClosedNominal(edit)).toBe(false);expect(measureFixtureAuthoredEnvelope(edit,[edit],3)?.fl?.bottom).toBe(0);
  for(const p of [{placementMode:'surface'},{placementMode:'wall'},{placementMode:'ceiling'},{placementMode:undefined},{hostWallSide:1},{wallMountBaseElevation:.1},{supportFixtureId:'fake'},{hostWallId:'fake'}]){const g={...f,...p}as Fixture;expect(mehxClosedNominal(g)).toBe(false);expect(measureFixtureAuthoredEnvelope(g,[g],3)?.fl).toBeNull();}
 });
 it('no inferred support even spoofed as counter; old nominal body remains generic',()=>{
  const old={...f,assetPresetId:'maruzen-mehx-t126',shapeKey:'cabinet-solid' as const,kind:'counter' as const,depth:.6};expect(mehxClosedNominal(old)).toBe(false);expect(isMehxClosedReference(old)).toBe(false);expect(isSupportFixture(old)).toBe(true);
  for(const patch of [{kind:'counter'},{assetPresetId:'old'},{shapeKey:'cabinet-solid'},{model:'other'},{manufacturer:'other'},{phase:'demolish'},{depth:.6}]){const g={...f,...patch}as Fixture;expect(mehxClosedNominal(g)).toBe(false);if(isMehxClosedReference(g))expect(fixtureSupportPlane(g)).toBeNull();}
  const desk=makeFixture({id:'desk',kind:'counter',width:3,depth:3,height:.85,x:0,y:0});const child={...f,kind:'register' as const,placementMode:'surface' as const,supportFixtureId:desk.id};expect(isValidFixtureSupport([child,desk],child,desk)).toBe(false);
 });
});
