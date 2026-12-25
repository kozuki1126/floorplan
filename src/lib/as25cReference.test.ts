import {describe,it,expect} from 'vitest';
import type {Fixture,Level,Wall,Ceiling,StoreProject} from '../types';
import {findAssetPreset,resolveAssetRenderProfile,createFixtureFromPreset} from '../data/fixtureAssets';
import {createFixture} from '../data/fixtures';
import {createDefaultProject} from '../data/templates';
import {makeDocument,parseDocument} from './storage';
import {fixtureSpecificationAudit} from './fixtureSpecificationAudit';
import {AS25C_PRESET_ID,AS25C_SHAPE,isAs25cReference,as25cIdentity,as25cExplicitFloor,as25cNominal,fixtureSupportPlane,isValidFixtureSupport,findSupportFixture,placeFixtureOnSupport,applyFixturePatch,measureFixtureAuthoredEnvelope,measureSurfaceFixtureSupport,hasGroundedGeometricSupport,planWallFixturePlacement,hasValidWallFixtureHost,ceilingPanelHostElevation,directCeilingReferenceHostElevation,fixturePlacementBaseElevation,canPreciselyNudgeFixture} from './fixturePlacement';
import {findFreeFixturePlacement,planExactFloorFixtureCenter,type FixturePlacementContext} from './fixtureAutoPlacement';
const W=.566,D=.847,H=1.055;
function fixture():Fixture{return {...createFixtureFromPreset(findAssetPreset(AS25C_PRESET_ID)!,2,2),id:'as25c',x:2,y:2,rotation:37.125,phase:'new'};}
const LEVELS:Level[]=[{id:'level_ground',name:'1階',elevation:0,height:3.2,locked:false}];
const wall:Wall={id:'wall',name:'wall',levelId:'level_ground',start:{x:0,y:1},end:{x:10,y:1},thickness:.1,height:3.2,baseOffset:0,phase:'existing',locked:false};
const ceiling:Ceiling={id:'ceil',name:'ceiling',levelId:'level_ground',x:-10,y:-10,width:20,depth:20,elevation:3.2,thickness:.15,locked:false};
describe('BL037 AS25C exact static closed envelope; not operational or safety certification',()=>{
 it('strict distinct SKU and published closed vs open-height reference',()=>{
  const f=fixture(),p=findAssetPreset(AS25C_PRESET_ID)!;
  expect(resolveAssetRenderProfile(AS25C_PRESET_ID)).toEqual({shapeKey:AS25C_SHAPE,placementMode:'floor'});
  expect(f).toMatchObject({assetPresetId:AS25C_PRESET_ID,model:'AS25C',manufacturer:'愛工舎',kind:'custom',shapeKey:AS25C_SHAPE,width:W,depth:D,height:H,placementMode:'floor'});
  for(const word of ['P-88093F','566×847×1055','566×847×1315mmは資料値のみ','φ480','φ446','H300','45L','約130kg','ガード安全','施工未認証'])expect(p.sourceNote).toContain(word);
  expect(as25cIdentity(f)&&as25cExplicitFloor(f)&&as25cNominal(f)).toBe(true);
  expect(as25cNominal({...f,phase:'existing',rotation:-749.125})).toBe(true);
  expect(fixtureSupportPlane(f)).toBeNull();
  const q=measureFixtureAuthoredEnvelope(f,[f],3.2)!;
  expect(q.fl).toMatchObject({bottom:0,top:H,reference:'floor'});
  const t=f.rotation*Math.PI/180;
  expect(q.spanX).toBeCloseTo(W*Math.abs(Math.cos(t))+D*Math.abs(Math.sin(t)),10);
  expect(q.spanY).toBeCloseTo(W*Math.abs(Math.sin(t))+D*Math.abs(Math.cos(t)),10);
 });
 it.each<Partial<Fixture>>([
  {assetPresetId:undefined},{assetPresetId:'maruzen-bw126'},{shapeKey:undefined},{shapeKey:'worktable-open'},
  {manufacturer:'other'},{model:'AS50C'},{kind:'counter'},{levelId:''},{height:1.315},
  {width:W+.0001},{depth:D+.0001},{height:H+.0001},{height:undefined},
  {x:NaN},{y:Infinity},{rotation:NaN},
  {adjustment:{kind:'custom-dimension',referencePresetId:AS25C_PRESET_ID,reason:'same dimension not same reference'}}
 ])('never admits edited property to dedicated reference %o',patch=>{
  const f={...fixture(),...patch};
  expect(isAs25cReference(f)).toBe(true);
  expect(as25cNominal(f)).toBe(false);
  expect(fixtureSupportPlane(f)).toBeNull();
 });
 it('reports open H1315 as authored change only, not guard pose admission',()=>{
  const f={...fixture(),height:1.315,adjustment:{kind:'custom-dimension' as const,referencePresetId:AS25C_PRESET_ID,reason:'図面参照値への調整'}};
  const a=fixtureSpecificationAudit(f);
  expect(a).toMatchObject({referencePresetId:AS25C_PRESET_ID,dimensionStatus:'changed',identityStatus:'match',adjustmentStatus:'authored-adjustment'});
  expect(a.dimensions.find(d=>d.axis==='height')?.deltaMm).toBe(260);
  expect(as25cNominal(f)).toBe(false);
  expect(measureFixtureAuthoredEnvelope(f,[f],3.2)?.fl).toMatchObject({bottom:0,top:1.315,reference:'floor'});
 });
 it.each<Partial<Fixture>>([
  {placementMode:'wall'},{placementMode:'ceiling'},{placementMode:'surface'},{placementMode:undefined},
  {phase:'demolish'},{supportFixtureId:'desk'},{supportFixtureId:''},{hostWallId:'wall'},{hostWallId:''},
  {hostWallSide:1},{wallMountBaseElevation:0}
 ])('does not claim confirmed FL for invalid floor metadata %o',patch=>{
  const f={...fixture(),...patch};
  expect(as25cExplicitFloor(f)).toBe(false);
  expect(as25cNominal(f)).toBe(false);
  expect(canPreciselyNudgeFixture(f,[])).toBe(false);
  expect(measureFixtureAuthoredEnvelope(f,[f],3.2,[ceiling],[wall])?.fl).toBeNull();
  expect(fixturePlacementBaseElevation(f,[f],3.2,[ceiling])).toBe(0);
 });
 it('keeps floor-only envelope even under explicit wall/ceiling role spoofs, no support in both directions',()=>{
  const f=fixture(),w={...f,placementMode:'wall' as const,hostWallId:wall.id,hostWallSide:1 as const,wallMountBaseElevation:.8};
  expect(planWallFixturePlacement(w,wall,3.2)).toBeUndefined();expect(hasValidWallFixtureHost(w,[wall],3.2)).toBe(false);
  const c={...f,shapeKey:'aircon-cassette-panel' as const,kind:'aircon' as const,placementMode:'ceiling' as const,width:.95,depth:.95,height:.04};
  expect(ceilingPanelHostElevation(c,3.2,[ceiling])).toBeNull();expect(directCeilingReferenceHostElevation(c,3.2,[ceiling])).toBeNull();
  const desk:Fixture={...createFixture('counter',2,2),id:'desk',x:0,y:0,width:5,depth:5,height:.8,placementMode:'floor'};
  const child:Fixture={...createFixture('custom',2,2),id:'child',x:f.x+.1,y:f.y+.1,width:.2,depth:.2,height:.2,placementMode:'surface'};
  for(const support of [f,{...f,shapeKey:'worktable-open' as const,kind:'counter' as const},{...f,assetPresetId:'maruzen-bw126',kind:'counter' as const}]){
   expect(fixtureSupportPlane(support)).toBeNull();
   expect(isValidFixtureSupport([support,child],child,support)).toBe(false);
   expect(placeFixtureOnSupport(child,support)).toEqual({supportFixtureId:undefined});
  }
  const attached:Fixture={...f,placementMode:'surface',supportFixtureId:desk.id};
  expect(isValidFixtureSupport([desk,attached],attached,desk)).toBe(false);
  expect(findSupportFixture([desk,attached],attached)).toBeUndefined();
  expect(placeFixtureOnSupport(attached,desk)).toEqual({supportFixtureId:undefined});
  expect(hasGroundedGeometricSupport(attached,[desk,attached])).toBe(false);
  expect(measureSurfaceFixtureSupport(attached,[desk,attached])?.status).toBe('invalid');
  const patched=applyFixturePatch([desk,f],f.id,{placementMode:'surface',supportFixtureId:desk.id},f.levelId).find(x=>x.id===f.id)!;
  expect(patched).toMatchObject({x:f.x,y:f.y,supportFixtureId:undefined});
 });
 it('authoring uses closed occupied footprint and strict containment; invalid host auto-placement fails',()=>{
  const f={...fixture(),rotation:0},center={x:f.x+W/2,y:f.y+D/2};
  function context(depth:number):FixturePlacementContext{
   const x=center.x-(W+.1)/2,y=center.y-depth/2;
   const project:StoreProject={...createDefaultProject('retail'),frontage:6,depth:6,footprint:undefined,shellPolygon:[{x,y},{x:x+W+.1,y},{x:x+W+.1,y:y+depth},{x,y:y+depth}]};
   return {project,levels:LEVELS,levelId:f.levelId,fixtures:[],walls:[],obstacles:[],verticalConnections:[],clearance:0,maxCandidates:64,gridStep:.05};
  }
  const fail=context(D-.004),pass=context(D+.004),before=JSON.stringify({f,fail,pass});
  expect(planExactFloorFixtureCenter(f,center,fail)).toEqual({ok:false,reason:'outside'});
  expect(findFreeFixturePlacement(f,center,fail)).toMatchObject({found:false,scope:'fallback'});
  expect(planExactFloorFixtureCenter(f,center,pass)).toMatchObject({ok:true,fixture:{assetPresetId:AS25C_PRESET_ID,width:W,depth:D,height:H}});
  expect(findFreeFixturePlacement(f,center,pass)).toMatchObject({found:true,scope:'plan'});
  expect(findFreeFixturePlacement({...f,placementMode:undefined},center,pass)).toMatchObject({found:false,scope:'fallback'});
  expect(planExactFloorFixtureCenter({...f,placementMode:undefined},center,pass)).toEqual({ok:false,reason:'invalid'});
  expect(JSON.stringify({f,fail,pass})).toBe(before);
 });
 it('JSON v4 preserves closed AS25C, edited original, and old generic fixtures without migration',()=>{
  const f=fixture(),edit={...f,id:'as25c-edit',height:1.315};
  const old={...createFixtureFromPreset(findAssetPreset('maruzen-bw126')!,5,3),id:'old',rotation:30,phase:'new' as const};
  expect(old).toMatchObject({kind:'counter',model:'BW-126',width:1.2,depth:.6,height:.8,shapeKey:'worktable-open'});
  expect(isAs25cReference(old)).toBe(false);expect(fixtureSupportPlane(old)).not.toBeNull();
  const all=[f,edit,old],document=makeDocument(createDefaultProject('retail'),[],all,[]);
  const g=parseDocument(JSON.stringify(document))!;
  for(let i=0;i<all.length;i++){
   const p=all[i];expect(g.fixtures[i]).toMatchObject({id:p.id,assetPresetId:p.assetPresetId,manufacturer:p.manufacturer,model:p.model,shapeKey:p.shapeKey,placementMode:'floor',width:p.width,depth:p.depth,height:p.height,x:p.x,y:p.y,rotation:p.rotation});
  }
  expect(as25cNominal(g.fixtures[0])).toBe(true);
  expect(as25cNominal(g.fixtures[1])).toBe(false);expect(fixtureSupportPlane(g.fixtures[1])).toBeNull();
  expect(isAs25cReference(g.fixtures[2])).toBe(false);expect(fixtureSupportPlane(g.fixtures[2])).not.toBeNull();
 });
});

