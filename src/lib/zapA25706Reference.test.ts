import {describe,it,expect} from 'vitest';
import type {Fixture} from '../types';
import {createFixtureFromPreset,findAssetPreset} from '../data/fixtureAssets';
import {createFixture} from '../data/fixtures';
import {fixtureTypeFromFixture} from '../data/architecture';
import {builtinAssetForPreset} from './builtinAssets';
import {inspectFixtureModelReference} from './fixtureModelStatus';
import {zapA25706Nominal,isZapA25706Reference,fixtureSupportPlane,measureFixtureAuthoredEnvelope,isValidFixtureSupport} from './fixturePlacement';
import {createDefaultProject} from '../data/templates';
import {makeDocument,parseDocument} from './storage';
const id='zap-a25706-single-mesh-925515',oldId='zap-gondola-900-450-1200';
const f:Fixture={...createFixtureFromPreset(findAssetPreset(id)!,2,2),id:'zap',fixtureTypeId:'type',x:1.4,y:1.4,rotation:30};
const asset=builtinAssetForPreset(id)!;
const state={fixtures:[f],fixtureTypes:[{...fixtureTypeFromFixture(f),id:'type',assetModelId:asset.id}],assets:[asset]};
describe('A25706 standalone base-only mesh gondola reference',()=>{
 it('matches standalone envelope, separate nominal and independent mesh notes, no support',()=>{
  const before=JSON.stringify(state),status=inspectFixtureModelReference(f,state)!;
  expect(zapA25706Nominal(f)).toBe(true);expect(fixtureSupportPlane(f)).toBeNull();expect(status).toMatchObject({dimensionStatus:'exact',referenceConditionsMatch:true,placementStatus:'matched',componentGeometryApproximate:true});
  expect(status.rows.map(r=>r.registeredMm)).toEqual([925,515,1200]);expect(status.referenceNote).toContain('呼称900×450mm');expect(status.referenceNote).toContain('基台FL110mm');expect(status.referenceNote).toContain('上段棚・フック別売');expect(status.referenceNote).toContain('独自モデル');
  expect(measureFixtureAuthoredEnvelope(f,[f],3)?.fl).toMatchObject({bottom:0,top:1.2,reference:'floor'});expect(JSON.stringify(state)).toBe(before);
 });
 it.each([{width:.9255},{depth:.5155},{height:1.2005},{width:.9,depth:.45}])('edited nominal/half-mm keeps geometric FL but cannot match native registration %j',p=>{
  const g={...f,...p};expect(zapA25706Nominal(g)).toBe(false);expect(measureFixtureAuthoredEnvelope(g,[g],3)?.fl).toMatchObject({bottom:0,top:g.height});
  expect(inspectFixtureModelReference(g,{...state,fixtures:[g]})).toMatchObject({dimensionStatus:'mismatch',referenceConditionsMatch:false,placementStatus:'matched'});
 });
 it('rejects all nonfinite authored values, accepts finite cardinal rotations',()=>{
  for(const k of ['x','y','rotation','width','depth','height'] as const)expect(zapA25706Nominal({...f,[k]:NaN})).toBe(false);
  for(const rotation of [0,30,90,180])expect(zapA25706Nominal({...f,rotation})).toBe(true);
 });
 it('invalid placement or refs never produce confirmed FL',()=>{
  for(const p of [{placementMode:'surface'},{placementMode:'wall'},{placementMode:'ceiling'},{placementMode:undefined},{phase:'demolish'},{supportFixtureId:'alias'},{hostWallId:'fake'},{hostWallSide:1},{wallMountBaseElevation:.1}]){
   const g={...f,...p} as Fixture;expect(zapA25706Nominal(g)).toBe(false);expect(measureFixtureAuthoredEnvelope(g,[g],3)?.fl).toBeNull();
  }
 });
 it('does not enable loaded/support use from shape or ID spoof',()=>{
  const counter={...createFixture('counter',1,1),id:'desk',x:0,y:0,width:4,depth:4,height:.8,levelId:f.levelId,placementMode:'floor' as const};
  const child={...createFixture('register',1.5,1.5),id:'child',x:1.5,y:1.5,width:.1,depth:.1,height:.1,placementMode:'surface' as const,levelId:f.levelId};
  const spoof={...f,kind:'counter' as const};expect(fixtureSupportPlane(spoof)).toBeNull();expect(isValidFixtureSupport([spoof,child],child,spoof)).toBe(false);
  const newChild={...f,placementMode:'surface' as const,supportFixtureId:'desk'};expect(isValidFixtureSupport([newChild,counter],newChild,counter)).toBe(false);
  for(const p of [{assetPresetId:oldId},{shapeKey:'shelf-gondola'},{kind:'counter'},{manufacturer:'other'},{model:'W900 D450 H1200'}]){const g={...f,...p}as Fixture;expect(zapA25706Nominal(g)).toBe(false);if(isZapA25706Reference(g))expect(fixtureSupportPlane(g)).toBeNull();}
 });
 it('keeps old generic W900 D450 H1200 and JSON without migration',()=>{
  const old=createFixtureFromPreset(findAssetPreset(oldId)!,2,2);expect(old).toMatchObject({width:.9,depth:.45,height:1.2,shapeKey:'shelf-gondola',manufacturer:'ZAP / 店舗什器カタログ',model:'W900 D450 H1200',kind:'shelf'});expect(isZapA25706Reference(old)).toBe(false);expect(builtinAssetForPreset(oldId)).toBeFalsy();
  const doc=makeDocument(createDefaultProject('retail'),[],[f,old],[]);const got=parseDocument(JSON.stringify(doc))!;
  expect(got.fixtures[0]).toMatchObject({assetPresetId:id,width:.925,depth:.515,height:1.2,shapeKey:'gondola-single-mesh-base',x:f.x,y:f.y,rotation:30});expect(got.fixtures[1]).toMatchObject({assetPresetId:oldId,width:.9,depth:.45,height:1.2,shapeKey:'shelf-gondola',model:'W900 D450 H1200'});
 });
});
