import {describe,it,expect} from 'vitest';
import type {Fixture} from '../types';
import {createFixtureFromPreset,findAssetPreset} from '../data/fixtureAssets';
import {createFixture} from '../data/fixtures';
import {fixtureTypeFromFixture} from '../data/architecture';
import {builtinAssetForPreset} from './builtinAssets';
import {inspectFixtureModelReference} from './fixtureModelStatus';
import {wireWagonNominal,isWireWagonReference,fixtureSupportPlane,measureFixtureAuthoredEnvelope,isValidFixtureSupport} from './fixturePlacement';
import {createDefaultProject} from '../data/templates';
import {makeDocument,parseDocument} from './storage';
const id='storeexpress-61-753-26-4-black-wire-maxdepth',oldId='ikea-billy-80-202';
const f:Fixture={...createFixtureFromPreset(findAssetPreset(id)!,2,2),id:'wagon',fixtureTypeId:'type',x:1.4,y:1.4,rotation:30};
const asset=builtinAssetForPreset(id)!;
const state={fixtures:[f],fixtureTypes:[{...fixtureTypeFromFixture(f),id:'type',assetModelId:asset.id}],assets:[asset]};
describe('Store Express 61-753-26-4 static one-shelf wagon reference',()=>{
 it('matches exact floor envelope, approximate reference and no support',()=>{
  const before=JSON.stringify(state),status=inspectFixtureModelReference(f,state)!;
  expect(wireWagonNominal(f)).toBe(true);expect(fixtureSupportPlane(f)).toBeNull();expect(status).toMatchObject({dimensionStatus:'exact',referenceConditionsMatch:true,placementStatus:'matched',componentGeometryApproximate:true});
  expect(status.rows.map(r=>r.registeredMm)).toEqual([600,450,860]);expect(status.referenceNote).toContain('最大カゴ深710mm');expect(status.referenceNote).toContain('FL150mm');expect(status.referenceNote).toContain('独自固定参考');expect(status.referenceNote).toContain('載置支持');
  expect(measureFixtureAuthoredEnvelope(f,[f],3)?.fl).toMatchObject({bottom:0,top:.86,reference:'floor'});expect(JSON.stringify(state)).toBe(before);
 });
 it.each([{width:.6005},{depth:.4505},{height:.8605},{width:.601,height:.861}])('edited nominal/half-mm keeps geometric FL but cannot match native registration %j',p=>{
  const g={...f,...p};expect(wireWagonNominal(g)).toBe(false);expect(measureFixtureAuthoredEnvelope(g,[g],3)?.fl).toMatchObject({bottom:0,top:g.height});
  expect(inspectFixtureModelReference(g,{...state,fixtures:[g]})).toMatchObject({dimensionStatus:'mismatch',referenceConditionsMatch:false,placementStatus:'matched'});
 });
 it('rejects all nonfinite authored values, accepts finite cardinal rotations',()=>{
  for(const k of ['x','y','rotation','width','depth','height'] as const)expect(wireWagonNominal({...f,[k]:NaN})).toBe(false);
  for(const rotation of [0,30,90,180])expect(wireWagonNominal({...f,rotation})).toBe(true);
 });
 it('invalid placement or refs never produce confirmed FL',()=>{
  for(const p of [{placementMode:'surface'},{placementMode:'wall'},{placementMode:'ceiling'},{placementMode:undefined},{phase:'demolish'},{supportFixtureId:'alias'},{hostWallId:'fake'},{hostWallSide:1},{wallMountBaseElevation:.1}]){
   const g={...f,...p} as Fixture;expect(wireWagonNominal(g)).toBe(false);expect(measureFixtureAuthoredEnvelope(g,[g],3)?.fl).toBeNull();
  }
 });
 it('does not enable loaded/support use from shape or ID spoof',()=>{
  const counter={...createFixture('counter',1,1),id:'desk',x:0,y:0,width:4,depth:4,height:.8,levelId:f.levelId,placementMode:'floor' as const};
  const child={...createFixture('register',1.5,1.5),id:'child',x:1.5,y:1.5,width:.1,depth:.1,height:.1,placementMode:'surface' as const,levelId:f.levelId};
  const spoof={...f,kind:'counter' as const};expect(fixtureSupportPlane(spoof)).toBeNull();expect(isValidFixtureSupport([spoof,child],child,spoof)).toBe(false);
  const newChild={...f,placementMode:'surface' as const,supportFixtureId:'desk'};expect(isValidFixtureSupport([newChild,counter],newChild,counter)).toBe(false);
  for(const p of [{assetPresetId:oldId},{shapeKey:'bookcase-six-bay-anchoring-reference'},{kind:'counter'},{manufacturer:'other'},{model:'BILLY 005.220.47 / white'}]){const g={...f,...p}as Fixture;expect(wireWagonNominal(g)).toBe(false);if(isWireWagonReference(g))expect(fixtureSupportPlane(g)).toBeNull();}
 });
 it('keeps BILLY native and JSON without migration',()=>{
  const old=createFixtureFromPreset(findAssetPreset(oldId)!,2,2);expect(old).toMatchObject({width:.8,depth:.28,height:2.02,shapeKey:'bookcase-six-bay-anchoring-reference',manufacturer:'IKEA',model:'BILLY 005.220.47 / white',kind:'shelf'});expect(isWireWagonReference(old)).toBe(false);expect(builtinAssetForPreset(oldId)).toBeTruthy();
  const doc=makeDocument(createDefaultProject('retail'),[],[f,old],[]);const got=parseDocument(JSON.stringify(doc))!;
  expect(got.fixtures[0]).toMatchObject({assetPresetId:id,width:.6,depth:.45,height:.86,shapeKey:'wire-wagon-single-lowest-reference',x:f.x,y:f.y,rotation:30});expect(got.fixtures[1]).toMatchObject({assetPresetId:oldId,width:.8,depth:.28,height:2.02,shapeKey:'bookcase-six-bay-anchoring-reference',model:'BILLY 005.220.47 / white'});
 });
});
