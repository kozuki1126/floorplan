import {describe,it,expect} from 'vitest';
import type {Fixture,Wall,Opening} from '../types';
import {createFixtureFromPreset,findAssetPreset} from '../data/fixtureAssets';
import {fixtureTypeFromFixture} from '../data/architecture';
import {builtinAssetForPreset} from './builtinAssets';
import {inspectFixtureModelReference,summarizeFixtureModelReference} from './fixtureModelStatus';
import {daikinClosedNominal,isDaikinClosedReference,hasValidDaikinWallReference,hasValidWallFixtureHost,planWallFixturePlacement,fixtureSupportPlane,measureFixtureAuthoredEnvelope,normalizeFixtureWallHosts} from './fixturePlacement';
import {createDefaultProject} from '../data/templates';
import {makeDocument,parseDocument} from './storage';

const id='daikin-f40ztep-w-indoor-closed', oldId='daikin-e-series-f40ztep';
const f:Fixture={...createFixtureFromPreset(findAssetPreset(id)!,2,2),id:'closed',fixtureTypeId:'type',wallMountBaseElevation:1.9};
const wall:Wall={id:'wall1',name:'壁',levelId:f.levelId,start:{x:0,y:0},end:{x:5,y:0},thickness:.1,height:3,baseOffset:0,phase:'new',locked:false};
const context={storeyHeight:3,walls:[wall]};
const mounted=planWallFixturePlacement(f,wall,3)!;
const asset=builtinAssetForPreset(id)!;
const state={fixtures:[mounted],fixtureTypes:[{...fixtureTypeFromFixture(mounted),id:'type',assetModelId:asset.id}],assets:[asset]};
describe('F40ZTEP-W closed body and geometric wall reference',()=>{
 it('matches exact registered body, independent of plate and opening; no mutation',()=>{
  const before=JSON.stringify(state), status=inspectFixtureModelReference(mounted,state,context)!;
  expect(daikinClosedNominal(mounted)).toBe(true);expect(status).toMatchObject({referenceConditionsMatch:true,dimensionStatus:'exact',shapeStatus:'matched',placementStatus:'matched',wallBodyOnlyReference:true});
  expect(status.headline).toContain('据付条件未確認');expect(status.referenceNote).toContain('D235mm');expect(status.referenceNote).toContain('D414mm');expect(summarizeFixtureModelReference(status).showReferenceNote).toBe(true);
  expect(fixtureSupportPlane(mounted)).toBeNull();expect(JSON.stringify(state)).toBe(before);
  expect(measureFixtureAuthoredEnvelope(mounted,[mounted],3,[],[wall])?.fl).toMatchObject({bottom:1.9,top:2.185,reference:'wall'});
 });
 it('preserves exact closed reference on either wall side or diagonal wall',()=>{
  for(const candidate of [f,{...f,y:-2}]){
   const placed=planWallFixturePlacement(candidate,wall,3)!;expect(hasValidDaikinWallReference(placed,[wall],3)).toBe(true);
  }
  const diagonal={...wall,end:{x:5,y:5}};
  const placed=planWallFixturePlacement({...f,x:2,y:3},diagonal,3)!;
  expect(hasValidDaikinWallReference(placed,[diagonal],3)).toBe(true);expect(daikinClosedNominal(placed)).toBe(true);
 });
 it('distinguishes edited but aligned envelope from strict native eligibility',()=>{
  for(const patch of [{width:.7705},{depth:.235},{height:.2855}]){
   const g=planWallFixturePlacement({...f,...patch},wall,3)!;
   expect(daikinClosedNominal(g)).toBe(false);expect(hasValidDaikinWallReference(g,[wall],3)).toBe(true);
   expect(measureFixtureAuthoredEnvelope(g,[g],3,[],[wall])?.fl?.bottom).toBe(1.9);
   expect(inspectFixtureModelReference(g,state,context)).toMatchObject({referenceConditionsMatch:false,dimensionStatus:'mismatch'});
  }
 });
 it('denies orphan, duplicate, wrong-level, retired or displaced hosts',()=>{
  for(const walls of [[],[wall,wall],[{...wall,levelId:'other'}],[{...wall,phase:'demolish' as const}],[{...wall,start:{x:0,y:.02},end:{x:5,y:.02}}]]){
   expect(hasValidDaikinWallReference(mounted,walls,3)).toBe(false);
   expect(measureFixtureAuthoredEnvelope(mounted,[mounted],3,[],walls)?.fl).toBeNull();
   expect(inspectFixtureModelReference(mounted,state,{storeyHeight:3,walls})).toMatchObject({referenceConditionsMatch:false,placementStatus:'unconfirmed'});
  }
 });
 it('rejects positive overlap with authored opening but allows contact edge',()=>{
  const center=mounted.x+mounted.width/2;
  const opening:Opening={id:'o',name:'窓',kind:'window',hostWallId:wall.id,offset:center,width:.5,height:.3,sillHeight:1.95,handing:'left',operation:'fixed',locked:false};
  expect(hasValidDaikinWallReference(mounted,[wall],3,[],[opening])).toBe(false);
  expect(measureFixtureAuthoredEnvelope(mounted,[mounted],3,[],[wall],[opening])?.fl).toBeNull();
  expect(hasValidDaikinWallReference(mounted,[wall],3,[],[{...opening,offset:center+mounted.width/2+opening.width/2}])).toBe(true);
 });
 it('denies spoofed support, missing explicit wall, bad side/FL and wrong phase',()=>{
  for(const p of [{placementMode:'floor'},{placementMode:undefined},{supportFixtureId:'fake'},{hostWallSide:undefined},{hostWallSide:0},{wallMountBaseElevation:NaN},{wallMountBaseElevation:2.9},{height:undefined},{phase:'demolish'},{y:mounted.y+.005}]){
   const g={...mounted,...p} as Fixture;expect(hasValidDaikinWallReference(g,[wall],3)).toBe(false);expect(measureFixtureAuthoredEnvelope(g,[g],3,[],[wall])?.fl??null).toBeNull();
  }
 });
 it('denies inconsistent identity; old generic remains unchanged',()=>{
  for(const p of [{kind:'counter'},{shapeKey:'aircon-wall'},{assetPresetId:'other'},{manufacturer:'ダイキン'},{model:'F40ZTEP-W / Eシリーズ'},{x:NaN}]){
   const g={...mounted,...p} as Fixture;expect(daikinClosedNominal(g)).toBe(false);if(isDaikinClosedReference(g))expect(fixtureSupportPlane(g)).toBeNull();
  }
  const old=createFixtureFromPreset(findAssetPreset(oldId)!,2,2);
  expect(old).toMatchObject({assetPresetId:oldId,shapeKey:'aircon-wall',manufacturer:'ダイキン',model:'F40ZTEP-W / Eシリーズ',width:.770,depth:.233,height:.285});
  expect(isDaikinClosedReference(old)).toBe(false);expect(builtinAssetForPreset(oldId)).toBeFalsy();expect(hasValidWallFixtureHost(planWallFixturePlacement(old,wall,3)!,[wall],3)).toBe(true);
 });
 it('preserves persisted coordinates, explicit FL and shape on wall alignment; invalid host clears refs only',()=>{
  const doc=makeDocument(createDefaultProject('retail'),[],[mounted],[]);const level={...doc.levels[0],id:f.levelId,height:3};
  const next=normalizeFixtureWallHosts([mounted],[{...wall,end:{x:5,y:.1}}],[level]);
  expect(next[0]).toMatchObject({x:mounted.x,y:mounted.y,rotation:mounted.rotation,wallMountBaseElevation:1.9,shapeKey:'aircon-wall-closed-rounded'});
  expect(next[0].hostWallId).toBeUndefined();expect(next[0].hostWallSide).toBeUndefined();
  const got=parseDocument(JSON.stringify({...doc,walls:[wall]}))!;
  expect(got.fixtures[0]).toMatchObject({assetPresetId:id,shapeKey:'aircon-wall-closed-rounded',depth:.233,x:mounted.x,y:mounted.y,wallMountBaseElevation:1.9});
 });
});
