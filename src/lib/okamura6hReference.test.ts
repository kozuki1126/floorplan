import {describe,it,expect} from 'vitest';
import type {Fixture} from '../types';
import {createFixtureFromPreset,findAssetPreset} from '../data/fixtureAssets';
import {createFixture} from '../data/fixtures';
import {fixtureTypeFromFixture} from '../data/architecture';
import {builtinAssetForPreset} from './builtinAssets';
import {inspectFixtureModelReference,summarizeFixtureModelReference} from './fixtureModelStatus';
import {okamura6hSingleNominal,isOkamura6hSingleReference,fixtureSupportPlane,measureFixtureAuthoredEnvelope,isValidFixtureSupport} from './fixturePlacement';
import {createDefaultProject} from '../data/templates';
import {makeDocument,parseDocument} from './storage';
const id='okamura-6h75lg-za75-single1240',oldId='okamura-6h-shelf';
const f:Fixture={...createFixtureFromPreset(findAssetPreset(id)!,2,2),id:'sixh',fixtureTypeId:'type',x:1.4,y:1.4,rotation:30};
const asset=builtinAssetForPreset(id)!;
const state={fixtures:[f],fixtureTypes:[{...fixtureTypeFromFixture(f),id:'type',assetModelId:asset.id}],assets:[asset]};
describe('6H75LG ZA75 exact single rack and adjustable shelf reference',()=>{
 it('shows W1240 standalone separate catalogue nominal1200 and linked width',()=>{
  const before=JSON.stringify(state),status=inspectFixtureModelReference(f,state)!;
  expect(okamura6hSingleNominal(f)).toBe(true);expect(fixtureSupportPlane(f)).toBeNull();expect(status).toMatchObject({dimensionStatus:'exact',referenceConditionsMatch:true,placementStatus:'matched',adjustableShelfPoseReference:true});
  expect(status.rows.map(r=>r.registeredMm)).toEqual([1240,450,2100]);expect(status.referenceNote).toContain('単体外形1240×450×2100mm');expect(status.referenceNote).toContain('呼称W1200mm');expect(status.referenceNote).toContain('独自参考姿勢');expect(summarizeFixtureModelReference(status).showReferenceNote).toBe(true);
  expect(measureFixtureAuthoredEnvelope(f,[f],3)?.fl).toMatchObject({bottom:0,top:2.1,reference:'floor'});expect(JSON.stringify(state)).toBe(before);
 });
 it('keeps authored +0.5mm FL but strict native mismatch',()=>{
  const g={...f,height:2.1005};expect(okamura6hSingleNominal(g)).toBe(false);expect(measureFixtureAuthoredEnvelope(g,[g],3)?.fl?.top).toBe(2.1005);
  expect(inspectFixtureModelReference(g,{...state,fixtures:[g]})).toMatchObject({dimensionStatus:'mismatch',referenceConditionsMatch:false,placementStatus:'matched'});
 });
 it('denies invalid placement, support/wall refs and demolition without fabricated FL',()=>{
  for(const p of [{placementMode:'surface'},{placementMode:'wall'},{placementMode:'ceiling'},{placementMode:undefined},{phase:'demolish'},{supportFixtureId:'alias'},{hostWallId:'fake'},{hostWallSide:1},{wallMountBaseElevation:.1}]){
   const g={...f,...p} as Fixture;expect(okamura6hSingleNominal(g)).toBe(false);expect(measureFixtureAuthoredEnvelope(g,[g],3)?.fl).toBeNull();
  }
 });
 it('no upper or child support, even role spoof and same SKU legacy shape',()=>{
  const counter={...createFixture('counter',1,1),id:'desk',x:0,y:0,width:4,depth:4,height:.8,levelId:f.levelId,placementMode:'floor' as const};
  const child={...createFixture('register',1.5,1.5),id:'child',x:1.5,y:1.5,width:.1,depth:.1,height:.1,placementMode:'surface' as const,levelId:f.levelId};
  const spoof={...f,kind:'counter' as const};expect(fixtureSupportPlane(spoof)).toBeNull();expect(isValidFixtureSupport([spoof,child],child,spoof)).toBe(false);
  const newChild={...f,placementMode:'surface' as const,supportFixtureId:'desk'};expect(isValidFixtureSupport([newChild,counter],newChild,counter)).toBe(false);
  for(const p of [{assetPresetId:oldId},{shapeKey:'shelf-open'},{kind:'counter'},{manufacturer:'other'},{model:'6H75LS ZA75'},{width:1.2}]){const g={...f,...p}as Fixture;expect(okamura6hSingleNominal(g)).toBe(false);if(isOkamura6hSingleReference(g))expect(fixtureSupportPlane(g)).toBeNull();}
 });
 it('preserves old W940 generic data and avoids auto linking while new W1240 survives JSON',()=>{
  const old=createFixtureFromPreset(findAssetPreset(oldId)!,2,2);expect(old).toMatchObject({width:.94,depth:.45,height:2.1,shapeKey:'shelf-open',model:'6H75LG ZA75',kind:'shelf'});expect(isOkamura6hSingleReference(old)).toBe(false);expect(builtinAssetForPreset(oldId)).toBeFalsy();expect(fixtureSupportPlane(old)).toBeNull();
  const doc=makeDocument(createDefaultProject('retail'),[],[f,old],[]);const got=parseDocument(JSON.stringify(doc))!;
  expect(got.fixtures[0]).toMatchObject({assetPresetId:id,height:2.1,width:1.24,depth:.45,shapeKey:'rack-five-level-open-medium',x:f.x,y:f.y,rotation:30});expect(got.fixtures[1]).toMatchObject({assetPresetId:oldId,height:2.1,width:.94,shapeKey:'shelf-open'});
 });
});
