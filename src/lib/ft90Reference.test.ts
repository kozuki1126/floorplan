import {describe,it,expect} from 'vitest';
import type {Fixture} from '../types';
import {createFixtureFromPreset,findAssetPreset} from '../data/fixtureAssets';
import {createFixture} from '../data/fixtures';
import {fixtureTypeFromFixture} from '../data/architecture';
import {builtinAssetForPreset} from './builtinAssets';
import {inspectFixtureModelReference,summarizeFixtureModelReference} from './fixtureModelStatus';
import {ft90ClosedNominal,isFt90ClosedReference,fixtureSupportPlane,measureFixtureAuthoredEnvelope,isValidFixtureSupport} from './fixturePlacement';
import {createDefaultProject} from '../data/templates';
import {makeDocument,parseDocument} from './storage';
const id='hoshizaki-ft90snj-handle626',oldId='hoshizaki-table-freezer-900';
const f:Fixture={...createFixtureFromPreset(findAssetPreset(id)!,2,2),id:'ft',fixtureTypeId:'type',x:1.4,y:1.4,rotation:30};
const asset=builtinAssetForPreset(id)!;
const state={fixtures:[f],fixtureTypes:[{...fixtureTypeFromFixture(f),id:'type',assetModelId:asset.id}],assets:[asset]};
describe('FT-90SNJ closed body and pull-inclusive floor reference',()=>{
 it('shows exact closed envelope separate from nominal cabinet and open-depth reference',()=>{
  const before=JSON.stringify(state),status=inspectFixtureModelReference(f,state)!;
  expect(ft90ClosedNominal(f)).toBe(true);expect(fixtureSupportPlane(f)).toBeNull();expect(status).toMatchObject({dimensionStatus:'exact',referenceConditionsMatch:true,placementStatus:'matched',closedFreezerHandleReference:true});
  expect(status.rows.map(r=>r.registeredMm)).toEqual([900,626,800]);expect(status.referenceNote).toContain('公称本体900×600×800mm');expect(status.referenceNote).toContain('登録参考D626mm');expect(status.referenceNote).toContain('開扉D1143mm');expect(summarizeFixtureModelReference(status).showReferenceNote).toBe(true);
  expect(measureFixtureAuthoredEnvelope(f,[f],3)?.fl).toMatchObject({bottom:0,top:.8,reference:'floor'});expect(JSON.stringify(state)).toBe(before);
 });
 it('keeps authored +0.5mm FL but strict native mismatch',()=>{
  const g={...f,height:.8005};expect(ft90ClosedNominal(g)).toBe(false);expect(measureFixtureAuthoredEnvelope(g,[g],3)?.fl?.top).toBe(.8005);
  expect(inspectFixtureModelReference(g,{...state,fixtures:[g]})).toMatchObject({dimensionStatus:'mismatch',referenceConditionsMatch:false,placementStatus:'matched'});
 });
 it('denies invalid placement, support/wall refs and demolition without fabricated FL',()=>{
  for(const p of [{placementMode:'surface'},{placementMode:'wall'},{placementMode:'ceiling'},{placementMode:undefined},{phase:'demolish'},{supportFixtureId:'alias'},{hostWallId:'fake'},{hostWallSide:1},{wallMountBaseElevation:.1}]){
   const g={...f,...p} as Fixture;expect(ft90ClosedNominal(g)).toBe(false);expect(measureFixtureAuthoredEnvelope(g,[g],3)?.fl).toBeNull();
  }
 });
 it('no upper or child support, even role spoof and same SKU legacy shape',()=>{
  const counter={...createFixture('counter',1,1),id:'desk',x:0,y:0,width:4,depth:4,height:.8,levelId:f.levelId,placementMode:'floor' as const};
  const child={...createFixture('register',1.5,1.5),id:'child',x:1.5,y:1.5,width:.1,depth:.1,height:.1,placementMode:'surface' as const,levelId:f.levelId};
  const spoof={...f,kind:'counter' as const};expect(fixtureSupportPlane(spoof)).toBeNull();expect(isValidFixtureSupport([spoof,child],child,spoof)).toBe(false);
  const newChild={...f,placementMode:'surface' as const,supportFixtureId:'desk'};expect(isValidFixtureSupport([newChild,counter],newChild,counter)).toBe(false);
  for(const p of [{assetPresetId:oldId},{shapeKey:'fridge-counter'},{kind:'counter'},{manufacturer:'other'},{model:'FT-90SNJ-R'},{depth:.6}]){const g={...f,...p}as Fixture;expect(ft90ClosedNominal(g)).toBe(false);if(isFt90ClosedReference(g))expect(fixtureSupportPlane(g)).toBeNull();}
 });
 it('preserves old D600 generic data and avoids auto linking while new D626 survives JSON',()=>{
  const old=createFixtureFromPreset(findAssetPreset(oldId)!,2,2);expect(old).toMatchObject({width:.9,depth:.6,height:.8,shapeKey:'fridge-counter',model:'Jタイプ 900×600',kind:'freezer'});expect(isFt90ClosedReference(old)).toBe(false);expect(builtinAssetForPreset(oldId)).toBeFalsy();expect(fixtureSupportPlane(old)).toBeNull();
  const doc=makeDocument(createDefaultProject('retail'),[],[f,old],[]);const got=parseDocument(JSON.stringify(doc))!;
  expect(got.fixtures[0]).toMatchObject({assetPresetId:id,height:.8,depth:.626,shapeKey:'coldtable-single-left-unit-closed',x:f.x,y:f.y,rotation:30});expect(got.fixtures[1]).toMatchObject({assetPresetId:oldId,height:.8,shapeKey:'fridge-counter'});
 });
});
