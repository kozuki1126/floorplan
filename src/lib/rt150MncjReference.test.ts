import {describe,it,expect} from 'vitest';
import type {Ceiling,Fixture,Level,StoreProject,Wall} from '../types';
import {createFixtureFromPreset,findAssetPreset,resolveAssetRenderProfile} from '../data/fixtureAssets';
import {createFixture} from '../data/fixtures';
import {createDefaultProject} from '../data/templates';
import {makeDocument,parseDocument} from './storage';
import {fixtureSpecificationAudit} from './fixtureSpecificationAudit';
import {findFreeFixturePlacement,planExactFloorFixtureCenter,type FixturePlacementContext} from './fixtureAutoPlacement';
import {
 RT150_MNCJ_PRESET_ID,isRt150MncjReference,rt150MncjNominal,
 isStrictRefrigerationReference,strictRefrigerationNominal,isColdWorktableFixture,
 fixtureSupportPlane,isValidFixtureSupport,findSupportFixture,placeFixtureOnSupport,applyFixturePatch,
 measureFixtureAuthoredEnvelope,measureSurfaceFixtureSupport,hasGroundedGeometricSupport,
 planWallFixturePlacement,hasValidWallFixtureHost,ceilingPanelHostElevation,
 directCeilingReferenceHostElevation,fixturePlacementBaseElevation,coldWorktableDeckOverlay
} from './fixturePlacement';

const LEVELS:Level[]=[{id:'level_ground',name:'1階',elevation:0,height:3.2,locked:false}];
const id=RT150_MNCJ_PRESET_ID,oldId='hoshizaki-rt120mncgml';
const f:Fixture={...createFixtureFromPreset(findAssetPreset(id)!,2,2),id:'rt150',x:2,y:2,rotation:37.125,phase:'new'};
const wall:Wall={id:'wall',name:'wall',levelId:'level_ground',start:{x:0,y:1},end:{x:10,y:1},thickness:.1,height:3.2,baseOffset:0,phase:'existing',locked:false};
const ceiling:Ceiling={id:'ceiling',name:'ceiling',levelId:'level_ground',x:-10,y:-10,width:20,depth:20,elevation:3.2,thickness:.15,locked:false};

describe('RT-150MNCJ fixed closed occupied table refrigerator',()=>{
 it('uses dedicated ID, exact envelope W1500 D626 H800, source nominal body separately',()=>{
  const p=findAssetPreset(id)!;
  expect(resolveAssetRenderProfile(id)).toEqual({shapeKey:'coldtable-double-right-doors-left-unit-closed',placementMode:'floor'});
  expect(f).toMatchObject({assetPresetId:id,model:'RT-150MNCJ',manufacturer:'ホシザキ',kind:'fridge',shapeKey:'coldtable-double-right-doors-left-unit-closed',width:1.5,depth:.626,height:.8,placementMode:'floor'});
  expect(p.sourceNote).toContain('D38330');expect(p.sourceNote).toContain('同型番販売店転載図');
  expect(p.sourceNote).toContain('公称1500×600×800mm');expect(p.sourceNote).toContain('参考突出26mm');expect(p.sourceNote).toContain('脚芯1120×423');
  expect(p.sourceNote).toContain('上面支持');expect(p.sourceNote).toContain('RT-120MNCG-ML等とは別製品');
  expect(isRt150MncjReference(f)).toBe(true);expect(rt150MncjNominal(f)).toBe(true);
  expect(isStrictRefrigerationReference(f)).toBe(true);expect(strictRefrigerationNominal(f)).toBe(true);
  expect(isColdWorktableFixture(f)).toBe(false);expect(fixtureSupportPlane(f)).toBeNull();expect(coldWorktableDeckOverlay([f],f.id)).toBeNull();
  expect(measureFixtureAuthoredEnvelope(f,[f],3.2)?.fl).toMatchObject({bottom:0,top:.8,reference:'floor'});
  const q=measureFixtureAuthoredEnvelope(f,[f],3.2)!;
  const t=f.rotation*Math.PI/180;
  expect(q.spanX).toBeCloseTo(1.5*Math.abs(Math.cos(t))+.626*Math.abs(Math.sin(t)),10);
  expect(q.spanY).toBeCloseTo(1.5*Math.abs(Math.sin(t))+.626*Math.abs(Math.cos(t)),10);
 });
 it('same width/depth/height do not admit another SKU, same model with altered dimensions or custom adjustment',()=>{
  const invalid:Partial<Fixture>[]=[
   {assetPresetId:oldId},{assetPresetId:'hoshizaki-rts90std-front459'}, {model:'RT-150MNCJ-ML'},
   {shapeKey:'cold-worktable-closed'},{shapeKey:'fridge-counter'},{shapeKey:undefined},
   {assetPresetId:undefined},{kind:'custom'},{manufacturer:'other'},{model:'RT-150MNCG-ML'},{levelId:''},
   {width:1.5001},{width:1.2},{depth:.6},{depth:.6261},{height:.8001},{height:undefined},
   {x:NaN},{y:Infinity},{rotation:NaN},
   {adjustment:{kind:'custom-dimension',referencePresetId:id,reason:'独立調整'}}
  ];
  for(const p of invalid){
   const g={...f,...p};expect(isRt150MncjReference(g),JSON.stringify(p)).toBe(true);
   expect(rt150MncjNominal(g),JSON.stringify(p)).toBe(false);
   expect(strictRefrigerationNominal(g),JSON.stringify(p)).toBe(false);
   expect(fixtureSupportPlane(g),JSON.stringify(p)).toBeNull();
  }
  const edited:Fixture={...f,depth:.6,adjustment:{kind:'custom-dimension',referencePresetId:id,reason:'公称値に編集した調整モデル'}};
  const audit=fixtureSpecificationAudit(edited);
  expect(audit).toMatchObject({referencePresetId:id,dimensionStatus:'changed',identityStatus:'match',adjustmentStatus:'authored-adjustment'});
  expect(audit.dimensions.find(x=>x.axis==='depth')).toMatchObject({registeredMm:626,authoredMm:600,deltaMm:-26});
  expect(measureFixtureAuthoredEnvelope({...f,height:.8005},[f],3.2)?.fl?.top).toBeCloseTo(.8005,10);
 });
 it('floor proxy only, no unconfirmed FL or inherited vertical mounting',()=>{
  const patches:Partial<Fixture>[]=[{placementMode:'surface'},{placementMode:'wall'},{placementMode:'ceiling'},{placementMode:undefined},
   {phase:'demolish'},{supportFixtureId:'desk'},{supportFixtureId:''},{hostWallId:'wall'},{hostWallId:''},{hostWallSide:1},{wallMountBaseElevation:0}];
  for(const p of patches){
   const g={...f,...p};expect(rt150MncjNominal(g),JSON.stringify(p)).toBe(false);
   expect(measureFixtureAuthoredEnvelope(g,[g],3.2,[ceiling],[wall])?.fl,JSON.stringify(p)).toBeNull();
   expect(fixturePlacementBaseElevation(g,[g],3.2,[ceiling])).toBe(0);
  }
  const wallSpoof:Fixture={...f,placementMode:'wall',hostWallId:wall.id,hostWallSide:1,wallMountBaseElevation:.8};
  expect(planWallFixturePlacement(wallSpoof,wall,3.2)).toBeUndefined();expect(hasValidWallFixtureHost(wallSpoof,[wall],3.2)).toBe(false);
  const ceilSpoof:Fixture={...f,shapeKey:'aircon-cassette-panel',kind:'aircon',placementMode:'ceiling',width:.95,depth:.95,height:.04};
  expect(ceilingPanelHostElevation(ceilSpoof,3.2,[ceiling])).toBeNull();
  expect(directCeilingReferenceHostElevation(ceilSpoof,3.2,[ceiling])).toBeNull();
 });
 it('support exclusion even by old ML and counter shape spoof: old ML keeps its measured geometric plane',()=>{
  const desk:Fixture={...createFixture('counter',2,2),id:'desk',x:0,y:0,width:5,depth:5,height:.8,placementMode:'floor'};
  const child:Fixture={...createFixture('register',2,2),id:'child',x:f.x+.1,y:f.y+.1,width:.1,depth:.1,height:.1,placementMode:'surface'};
  const oldMlSpoof:Fixture={...f,assetPresetId:oldId,kind:'custom',width:1.2};
  const idSpoof:Fixture={...f,shapeKey:'cold-worktable-closed',kind:'custom',width:1.2};
  const supportiveSpoof:Fixture={...f,shapeKey:'worktable-open',kind:'counter'};
  for(const support of [f,oldMlSpoof,idSpoof,supportiveSpoof]){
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
  const updated=applyFixturePatch([desk,f],f.id,{placementMode:'surface',supportFixtureId:desk.id},f.levelId).find(x=>x.id===f.id)!;
  expect(updated).toMatchObject({x:f.x,y:f.y,supportFixtureId:undefined});
  const old={...createFixtureFromPreset(findAssetPreset(oldId)!,4,3),id:'old-rt120',rotation:30,phase:'new' as const};
  expect(old).toMatchObject({kind:'custom',model:'RT-120MNCG-ML',width:1.2,depth:.626,height:.8,shapeKey:'cold-worktable-closed'});
  expect(isRt150MncjReference(old)).toBe(false);expect(isStrictRefrigerationReference(old)).toBe(false);
  expect(isColdWorktableFixture(old)).toBe(true);
  expect(fixtureSupportPlane(old)).toMatchObject({width:1.2,depth:.6,height:.8,strict:true});
  expect(coldWorktableDeckOverlay([old],old.id)).toMatchObject({supportId:old.id,deckDepthMm:600});
  const parsed=parseDocument(JSON.stringify(makeDocument(createDefaultProject('retail'),[],[f,old],[])))!;
  expect(parsed.fixtures[0]).toMatchObject({assetPresetId:id,shapeKey:f.shapeKey,width:1.5,depth:.626,height:.8,rotation:37.125,x:f.x,y:f.y});
  expect(rt150MncjNominal(parsed.fixtures[0])).toBe(true);
  expect(parsed.fixtures[1]).toMatchObject({assetPresetId:oldId,shapeKey:old.shapeKey,width:1.2,depth:.626,height:.8,rotation:30});
  expect(fixtureSupportPlane(parsed.fixtures[1])).toMatchObject({width:1.2,depth:.6,height:.8,strict:true});
 });
 it('inherits exact auto-containment: a 622mm section cannot fit occupied 626mm, 630mm can',()=>{
  const g={...f,rotation:0 as const};const c={x:g.x+g.width/2,y:g.y+g.depth/2};
  function context(depth:number):FixturePlacementContext{
   const x=c.x-.8,y=c.y-depth/2;
   const project:StoreProject={...createDefaultProject('retail'),frontage:6,depth:6,footprint:undefined,shellPolygon:[{x,y},{x:x+1.6,y},{x:x+1.6,y:y+depth},{x,y:y+depth}]};
   return {project,levels:LEVELS,levelId:g.levelId,fixtures:[],walls:[],obstacles:[],verticalConnections:[],clearance:0,maxCandidates:64,gridStep:.05};
  }
  const fail=context(.622),pass=context(.63),snapshot=JSON.stringify({g,fail,pass});
  expect(planExactFloorFixtureCenter(g,c,fail)).toEqual({ok:false,reason:'outside'});
  expect(findFreeFixturePlacement(g,c,fail)).toMatchObject({found:false,scope:'fallback'});
  expect(planExactFloorFixtureCenter(g,c,pass)).toMatchObject({ok:true,fixture:{assetPresetId:id,width:1.5,depth:.626}});
  expect(findFreeFixturePlacement(g,c,pass)).toMatchObject({found:true,scope:'plan'});
  expect(JSON.stringify({g,fail,pass})).toBe(snapshot);
 });
});
