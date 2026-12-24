import {describe,it,expect} from 'vitest';
import type {Fixture} from '../types';
import {createFixtureFromPreset,findAssetPreset} from '../data/fixtureAssets';
import {createFixture} from '../data/fixtures';
import {fixtureTypeFromFixture} from '../data/architecture';
import {builtinAssetForPreset} from './builtinAssets';
import {inspectFixtureModelReference,summarizeFixtureModelReference} from './fixtureModelStatus';
import {bsm126rBgNominal,isBsm126rBgReference,fixtureSupportPlane,measureFixtureAuthoredEnvelope,isValidFixtureSupport} from './fixturePlacement';
import {createDefaultProject} from '../data/templates';
import {makeDocument,parseDocument} from './storage';
const id='maruzen-bsm1-126r-bg950',oldId='maruzen-bsm1-126r',rnId='maruzen-bsm1-126rn';
const f:Fixture={...createFixtureFromPreset(findAssetPreset(id)!,2,2),id:'bsm',fixtureTypeId:'type',x:1.4,y:1.4,rotation:30};
const asset=builtinAssetForPreset(id)!;
const state={fixtures:[f],fixtureTypes:[{...fixtureTypeFromFixture(f),id:'type',assetModelId:asset.id}],assets:[asset]};
describe('BSM1-126R exact backguard total950 floor reference, no usable support',()=>{
 it('separates registered total H950 from worktop800; no mutation',()=>{
  const before=JSON.stringify(state),status=inspectFixtureModelReference(f,state)!;
  expect(bsm126rBgNominal(f)).toBe(true);expect(fixtureSupportPlane(f)).toBeNull();
  expect(status).toMatchObject({dimensionStatus:'exact',referenceConditionsMatch:true,placementStatus:'matched',backguardHeightReference:true});
  expect(status.rows.map(r=>r.registeredMm)).toEqual([1200,600,950]);expect(status.referenceNote).toContain('天板高800mm');expect(status.referenceNote).toContain('全高950mm');expect(summarizeFixtureModelReference(status).showReferenceNote).toBe(true);
  expect(measureFixtureAuthoredEnvelope(f,[f],3)?.fl).toMatchObject({bottom:0,top:.95,reference:'floor'});expect(JSON.stringify(state)).toBe(before);
 });
 it('keeps authored edited FL but denies exact native reference for H950.5',()=>{
  const g={...f,height:.9505};expect(bsm126rBgNominal(g)).toBe(false);expect(measureFixtureAuthoredEnvelope(g,[g],3)?.fl?.top).toBe(.9505);
  expect(inspectFixtureModelReference(g,{...state,fixtures:[g]})).toMatchObject({dimensionStatus:'mismatch',referenceConditionsMatch:false,placementStatus:'matched'});
 });
 it('denies forged placement or orphan refs as FL and native',()=>{
  for(const p of [{placementMode:'surface'},{placementMode:'wall'},{placementMode:'ceiling'},{placementMode:undefined},{phase:'demolish'},{supportFixtureId:'alias'},{hostWallId:'fake'},{hostWallSide:1},{wallMountBaseElevation:.1}]){
   const g={...f,...p} as Fixture;expect(bsm126rBgNominal(g)).toBe(false);expect(measureFixtureAuthoredEnvelope(g,[g],3)?.fl).toBeNull();
  }
 });
 it('denies spoofed role as upper support and child',()=>{
  const counter={...createFixture('counter',1,1),id:'desk',x:0,y:0,width:4,depth:4,height:.8,levelId:f.levelId,placementMode:'floor' as const};
  const child={...createFixture('register',1.5,1.5),id:'child',x:1.5,y:1.5,width:.1,depth:.1,height:.1,placementMode:'surface' as const,levelId:f.levelId};
  const spoof={...f,kind:'counter' as const};expect(fixtureSupportPlane(spoof)).toBeNull();expect(isValidFixtureSupport([spoof,child],child,spoof)).toBe(false);
  const newChild={...f,placementMode:'surface' as const,supportFixtureId:'desk'};expect(isValidFixtureSupport([newChild,counter],newChild,counter)).toBe(false);
  for(const p of [{assetPresetId:oldId},{shapeKey:'sink-single'},{kind:'counter'},{manufacturer:'other'},{model:'BSM1-126RN'}]){const g={...f,...p}as Fixture;expect(bsm126rBgNominal(g)).toBe(false);if(isBsm126rBgReference(g))expect(fixtureSupportPlane(g)).toBeNull();}
 });
 it('preserves old generic R H800 and native noBG RN H800 independently',()=>{
  const old=createFixtureFromPreset(findAssetPreset(oldId)!,2,2),rn=createFixtureFromPreset(findAssetPreset(rnId)!,2,2);
  expect(old).toMatchObject({height:.8,shapeKey:'sink-single',model:'BSM1-126R'});expect(rn).toMatchObject({height:.8,shapeKey:'sink-single',model:'BSM1-126RN'});
  expect(isBsm126rBgReference(old)).toBe(false);expect(isBsm126rBgReference(rn)).toBe(false);expect(builtinAssetForPreset(oldId)).toBeFalsy();expect(builtinAssetForPreset(rnId)).toBeTruthy();
  const doc=makeDocument(createDefaultProject('retail'),[],[f,old,rn],[]);const got=parseDocument(JSON.stringify(doc))!;
  expect(got.fixtures[0]).toMatchObject({height:.95,shapeKey:'sink-drainboard-right-backguard',x:f.x,y:f.y,rotation:30});expect(got.fixtures[1]).toMatchObject({height:.8,shapeKey:'sink-single'});expect(got.fixtures[2]).toMatchObject({height:.8,shapeKey:'sink-single',model:'BSM1-126RN'});
 });
});
