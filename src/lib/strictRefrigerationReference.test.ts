import { describe,it,expect } from 'vitest';
import type { Ceiling,Fixture,Wall } from '../types';
import { createFixtureFromPreset,findAssetPreset,resolveAssetRenderProfile } from '../data/fixtureAssets';
import { createFixture } from '../data/fixtures';
import { createDefaultProject } from '../data/templates';
import { makeDocument,parseDocument } from './storage';
import {
 RTS90_PRESET_ID,HRF120_PRESET_ID,isRts90Reference,isHrf120Reference,rts90Nominal,hrf120Nominal,
 isStrictRefrigerationReference,strictRefrigerationNominal,fixtureSupportPlane,isValidFixtureSupport,
 measureFixtureAuthoredEnvelope,findSupportFixture,placeFixtureOnSupport,applyFixturePatch,
 measureSurfaceFixtureSupport,directCeilingReferenceHostElevation,hasValidWallFixtureHost,
 fixturePlacementBaseElevation,planWallFixturePlacement,hasGroundedGeometricSupport,ceilingPanelHostElevation
} from './fixturePlacement';

const cases=[
 {id:RTS90_PRESET_ID,shape:'showcase-sliding-glass-left-unit-closed',model:'RTS-90STD',kind:'fridge',w:.9,d:.459,h:.8,body:.45,recognize:isRts90Reference,other:isHrf120Reference,nominal:rts90Nominal},
 {id:HRF120_PRESET_ID,shape:'fridge-four-door-split-freezer-closed',model:'HRF-120BT3',kind:'freezer',w:1.2,d:.683,h:1.91,body:.65,recognize:isHrf120Reference,other:isRts90Reference,nominal:hrf120Nominal},
] as const;
function fixture(c:typeof cases[number]):Fixture {
 return {...createFixtureFromPreset(findAssetPreset(c.id)!,2,2),id:c.id,x:1.1235,y:1.5432,rotation:37.125};
}
const wall:Wall={id:'wall',name:'wall',levelId:'level_ground',start:{x:0,y:1},end:{x:10,y:1},thickness:.1,height:3.2,baseOffset:0,phase:'existing',locked:false};
const ceiling:Ceiling={id:'ceiling',name:'ceiling',levelId:'level_ground',x:-20,y:-20,width:40,depth:40,elevation:3.2,thickness:.15,locked:false};

describe('Dedicated floor-only closed refrigeration reference geometry',()=>{
 it.each(cases)('admits only exact closed envelope: $id',c=>{
  const f=fixture(c);
  expect(resolveAssetRenderProfile(c.id)).toEqual({shapeKey:c.shape,placementMode:'floor'});
  expect(f).toMatchObject({kind:c.kind,manufacturer:'ホシザキ',model:c.model,shapeKey:c.shape,width:c.w,depth:c.d,height:c.h,placementMode:'floor'});
  expect(c.recognize(f)).toBe(true);expect(c.other(f)).toBe(false);expect(c.nominal(f)).toBe(true);
  expect(strictRefrigerationNominal(f)).toBe(true);expect(fixtureSupportPlane(f)).toBeNull();
  expect(measureFixtureAuthoredEnvelope(f,[f],3.2)?.fl).toMatchObject({bottom:0,top:c.h,reference:'floor'});
  const a=measureFixtureAuthoredEnvelope(f,[f],3.2)!;
  const rad=f.rotation*Math.PI/180;
  expect(a.spanX).toBeCloseTo(c.w*Math.abs(Math.cos(rad))+c.d*Math.abs(Math.sin(rad)),10);
  expect(a.spanY).toBeCloseTo(c.w*Math.abs(Math.sin(rad))+c.d*Math.abs(Math.cos(rad)),10);
  expect(c.nominal({...f,phase:'existing',rotation:-723.125,x:0,y:1})).toBe(true);
 });
 it.each(cases)('rejects even small altered dimensions, source identity, and any adjustment: $id',c=>{
  const f=fixture(c), other=cases.find(x=>x.id!==c.id)!;
  const invalid:Partial<Fixture>[]=[
   {depth:c.body},{depth:c.d+.0001},{width:c.w+.0001},{height:c.h+.0001},{height:undefined},
   {assetPresetId:undefined},{assetPresetId:other.id},{shapeKey:undefined},{shapeKey:other.shape},
   {kind:'counter'},{manufacturer:'other'},{model:c.model+'-OTHER'},{levelId:''},
   {x:NaN},{y:Infinity},{rotation:NaN},
   {adjustment:{kind:'custom-dimension',referencePresetId:c.id,reason:'same dims but customized'}}
  ];
  for(const p of invalid){
   const g={...f,...p};
   expect(c.nominal(g),JSON.stringify(p)).toBe(false);
   expect(strictRefrigerationNominal(g),JSON.stringify(p)).toBe(false);
   expect(isStrictRefrigerationReference(g),JSON.stringify(p)).toBe(true);
   expect(fixtureSupportPlane(g),JSON.stringify(p)).toBeNull();
  }
  const edited={...f,height:c.h+.0001};
  expect(measureFixtureAuthoredEnvelope(edited,[edited],3.2)?.fl?.top).toBeCloseTo(c.h+.0001,10);
  expect(measureFixtureAuthoredEnvelope({...f,phase:'demolish'},[f],3.2)?.fl).toBeNull();
 });
 it.each(cases)('invalid mounting cannot inherit a support or certified FL: $id',c=>{
  const f=fixture(c);
  const patches:Partial<Fixture>[]=[
   {placementMode:'surface'},{placementMode:'wall'},{placementMode:'ceiling'},{placementMode:undefined},
   {phase:'demolish'},{supportFixtureId:'desk'},{supportFixtureId:''},
   {hostWallId:'wall'},{hostWallId:''},{hostWallSide:1},{wallMountBaseElevation:0}
  ];
  for(const p of patches){
   const g={...f,...p};
   expect(c.nominal(g),JSON.stringify(p)).toBe(false);
   expect(measureFixtureAuthoredEnvelope(g,[g],3.2,[ceiling],[wall])?.fl,JSON.stringify(p)).toBeNull();
   expect(fixturePlacementBaseElevation(g,[g],3.2,[ceiling]),JSON.stringify(p)).toBe(0);
  }
  const fixtureOnWall={...f,placementMode:'wall' as const,hostWallId:wall.id,hostWallSide:-1 as const};
  expect(hasValidWallFixtureHost(fixtureOnWall,[wall],3.2)).toBe(false);
  expect(planWallFixturePlacement(fixtureOnWall,wall,3.2)).toBeUndefined();
  // An ID-only spoof into a known ceiling size must still be denied.
  const ceilingSpoof:Fixture={...f,shapeKey:'aircon-cassette-panel',kind:'aircon',placementMode:'ceiling',width:.95,depth:.95,height:.04};
  expect(ceilingPanelHostElevation(ceilingSpoof,3.2,[ceiling])).toBeNull();
  expect(directCeilingReferenceHostElevation(ceilingSpoof,3.2,[ceiling])).toBeNull();
 });
 it.each(cases)('support exclusion survives spoof, edits, and auto-assignment: $id',c=>{
  const f=fixture(c);
  const desk:Fixture={...createFixture('counter',2,2),id:'desk',x:0,y:0,width:5,depth:5,height:.8,placementMode:'floor'};
  const child:Fixture={...createFixture('register',2,2),id:'child',x:f.x+.1,y:f.y+.1,width:.1,depth:.1,height:.1,placementMode:'surface'};
  const supportSpoof:Fixture={...f,kind:'counter',shapeKey:'worktable-open'};
  const onlyShapeSpoof:Fixture={...f,assetPresetId:'fake',kind:'counter'};
  for(const support of [f,supportSpoof,onlyShapeSpoof]){
   expect(fixtureSupportPlane(support)).toBeNull();
   expect(isValidFixtureSupport([support,child],child,support)).toBe(false);
   expect(placeFixtureOnSupport(child,support)).toEqual({supportFixtureId:undefined});
  }
  const attached:Fixture={...f,placementMode:'surface',supportFixtureId:desk.id};
  expect(isValidFixtureSupport([attached,desk],attached,desk)).toBe(false);
  expect(findSupportFixture([desk,attached],attached)).toBeUndefined();
  expect(placeFixtureOnSupport(attached,desk)).toEqual({supportFixtureId:undefined});
  expect(hasGroundedGeometricSupport(attached,[desk,attached])).toBe(false);
  expect(measureSurfaceFixtureSupport(attached,[desk,attached])?.status).toBe('invalid');
  const patched=applyFixturePatch([desk,f],f.id,{placementMode:'surface',supportFixtureId:desk.id},f.levelId).find(x=>x.id===f.id)!;
  expect(patched).toMatchObject({x:f.x,y:f.y,supportFixtureId:undefined});
 });
 it('native v4 round trip and legacy RTS120/HR75 dimensions/profiles unchanged',()=>{
  const fs=cases.map(fixture);
  const legacy=[
   createFixtureFromPreset(findAssetPreset('hoshizaki-rts120std')!,3,3),
   createFixtureFromPreset(findAssetPreset('hoshizaki-hr75bt3')!,4,4)
  ];
  expect(legacy[0]).toMatchObject({width:1.2,depth:.45,height:.8,shapeKey:'showcase-glass',model:'RTS-120STD',kind:'fridge'});
  expect(legacy[1]).toMatchObject({width:.75,depth:.65,height:1.91,shapeKey:'fridge-vertical',model:'HR-75BT3',kind:'fridge'});
  for(const f of legacy){
   expect(isStrictRefrigerationReference(f)).toBe(false);expect(strictRefrigerationNominal(f)).toBe(false);
   expect(fixtureSupportPlane(f)).toBeNull();
  }
  const all=[...fs,...legacy];
  const parsed=parseDocument(JSON.stringify(makeDocument(createDefaultProject('retail'),[],all,[])))!;
  expect(parsed.fixtures).toHaveLength(4);
  for(let i=0;i<all.length;i++){
   const f=all[i],g=parsed.fixtures[i];
   expect(g).toMatchObject({assetPresetId:f.assetPresetId,manufacturer:f.manufacturer,model:f.model,shapeKey:f.shapeKey,placementMode:'floor',width:f.width,depth:f.depth,height:f.height,x:f.x,y:f.y,rotation:f.rotation});
  }
  expect(parsed.fixtures.slice(0,2).every(strictRefrigerationNominal)).toBe(true);
  expect(parsed.fixtures.slice(2).some(isStrictRefrigerationReference)).toBe(false);
 });
});
