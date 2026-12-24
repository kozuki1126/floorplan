import {describe,it,expect} from 'vitest';
import type {Fixture} from '../types';
import {createFixtureFromPreset,findAssetPreset} from '../data/fixtureAssets';
import {createFixture} from '../data/fixtures';
import {fixtureTypeFromFixture} from '../data/architecture';
import {builtinAssetForPreset} from './builtinAssets';
import {inspectFixtureModelReference} from './fixtureModelStatus';
import {cl513ClosedNominal,isCl513ClosedReference,fixtureSupportPlane,measureFixtureAuthoredEnvelope,isValidFixtureSupport} from './fixturePlacement';
import {createDefaultProject} from '../data/templates';
import {makeDocument,parseDocument} from './storage';
const id='yamazaki-cl513000xmb-closed',oldId='ikea-billy-80-202';
const f:Fixture={...createFixtureFromPreset(findAssetPreset(id)!,2,2),id:'cl513',fixtureTypeId:'type',x:1.4,y:1.4,rotation:37.125,phase:'new'};
const asset=builtinAssetForPreset(id)!;
const state={fixtures:[f],fixtureTypes:[{...fixtureTypeFromFixture(f),id:'type',assetModelId:asset.id}],assets:[asset]};
describe('CL513 closed cleaning locker reference',()=>{
 it('exact nominal floor and closed reference, no support',()=>{
  const before=JSON.stringify(state),status=inspectFixtureModelReference(f,state)!;
  expect(cl513ClosedNominal(f)).toBe(true);expect(fixtureSupportPlane(f)).toBeNull();
  expect(status).toMatchObject({dimensionStatus:'exact',referenceConditionsMatch:true,placementStatus:'matched',componentGeometryApproximate:true});
  expect(status.rows.map(r=>r.registeredMm)).toEqual([455,400,1790]);expect(status.referenceNote).toContain('通風意匠12');expect(status.referenceNote).toContain('機能なし');expect(status.referenceNote).toContain('未モデル');
  expect(measureFixtureAuthoredEnvelope(f,[f],3)?.fl).toMatchObject({bottom:0,top:1.79,reference:'floor'});expect(JSON.stringify(state)).toBe(before);
 });
 it.each([{width:.4555},{depth:.4005},{height:1.7905}])('edited half-mm cannot match native but retains geometric FL %j',p=>{
  const g={...f,...p};expect(cl513ClosedNominal(g)).toBe(false);expect(measureFixtureAuthoredEnvelope(g,[g],3)?.fl).toMatchObject({bottom:0,top:g.height});
  expect(inspectFixtureModelReference(g,{...state,fixtures:[g]})).toMatchObject({dimensionStatus:'mismatch',referenceConditionsMatch:false,placementStatus:'matched'});
 });
 it('rejects nonfinite, wrong placement or stray refs without fabricated FL',()=>{
  for(const k of ['x','y','rotation','width','depth','height']as const)expect(cl513ClosedNominal({...f,[k]:NaN})).toBe(false);
  for(const p of [{placementMode:'surface'},{placementMode:'wall'},{placementMode:'ceiling'},{placementMode:undefined},{phase:'demolish'},{supportFixtureId:'alias'},{hostWallId:'fake'},{hostWallSide:1},{wallMountBaseElevation:.1}]){
   const g={...f,...p}as Fixture;expect(cl513ClosedNominal(g)).toBe(false);expect(measureFixtureAuthoredEnvelope(g,[g],3)?.fl).toBeNull();
  }
 });
 it('deny support both directions even family ID or shape spoof; no migration of old generic',()=>{
  const counter={...createFixture('counter',1,1),id:'desk',x:0,y:0,width:4,depth:4,height:.8,levelId:f.levelId,placementMode:'floor' as const};
  const child={...createFixture('register',1.5,1.5),id:'child',x:1.5,y:1.5,width:.1,depth:.1,height:.1,placementMode:'surface' as const,levelId:f.levelId};
  for(const g of [{...f,kind:'counter' as const},{...f,kind:'counter' as const,assetPresetId:undefined},{...f,kind:'counter' as const,shapeKey:undefined}]){
   expect(isCl513ClosedReference(g)).toBe(true);expect(cl513ClosedNominal(g)).toBe(false);expect(fixtureSupportPlane(g)).toBeNull();expect(isValidFixtureSupport([g,child],child,g)).toBe(false);
  }
  const c={...f,placementMode:'surface' as const,supportFixtureId:'desk'};expect(isValidFixtureSupport([c,counter],c,counter)).toBe(false);
  const old=createFixtureFromPreset(findAssetPreset(oldId)!,2,2);expect(isCl513ClosedReference(old)).toBe(false);expect(builtinAssetForPreset(oldId)).toBeTruthy();
  const generic={...createFixture('custom',2,2),width:.455,depth:.4,height:1.79,manufacturer:'山崎産業',model:'CL513-000X-MB'};expect(isCl513ClosedReference(generic)).toBe(false);expect(cl513ClosedNominal(generic)).toBe(false);
 });
 it('retains precise authored pose and old identity through JSON reload',()=>{
  const old={...createFixtureFromPreset(findAssetPreset(oldId)!,2,2),phase:'new' as const};
  const doc=makeDocument(createDefaultProject('retail'),[],[f,old],[]);const got=parseDocument(JSON.stringify(doc))!;
  expect(got.fixtures[0]).toMatchObject({assetPresetId:id,width:.455,depth:.4,height:1.79,shapeKey:'cleaning-locker-single-door-closed',x:f.x,y:f.y,rotation:37.125});
  expect(got.fixtures[1]).toMatchObject({assetPresetId:oldId,width:.8,depth:.28,height:2.02,shapeKey:'bookcase-six-bay-anchoring-reference'});
 });
});
