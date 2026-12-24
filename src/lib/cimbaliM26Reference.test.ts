import {describe,it,expect} from 'vitest';
import type {Fixture} from '../types';
import {createFixtureFromPreset,findAssetPreset} from '../data/fixtureAssets';
import {createFixture} from '../data/fixtures';
import {fixtureTypeFromFixture} from '../data/architecture';
import {builtinAssetForPreset} from './builtinAssets';
import {inspectFixtureModelReference,summarizeFixtureModelReference} from './fixtureModelStatus';
import {cimbaliM26Nominal,isCimbaliM26Reference,hasGroundedCimbaliM26Reference,hasValidCimbaliM26Support,fixtureSupportPlane,measureFixtureAuthoredEnvelope,isValidFixtureSupport,hasValidWallFixtureHost} from './fixturePlacement';
import {createDefaultProject} from '../data/templates';
import {makeDocument,parseDocument} from './storage';
const id='cimbali-m26dt2cptts-handle600',oldId='hoshizaki-mic3a-min403';
const f:Fixture={...createFixtureFromPreset(findAssetPreset(id)!,2,2),id:'cimbali',fixtureTypeId:'type',x:1.4,y:1.4,rotation:30,supportFixtureId:'desk'};
const desk:Fixture={...createFixture('counter',1,1),id:'desk',levelId:f.levelId,x:1,y:1,width:1.6,depth:1.6,height:.8,rotation:0,placementMode:'floor'};
const asset=builtinAssetForPreset(id)!;
const state={fixtures:[desk,f],fixtureTypes:[{...fixtureTypeFromFixture(f),id:'type',assetModelId:asset.id}],assets:[asset]};
describe('Cimbali M26 fixed portafilter reference full conservative support',()=>{
 it('requires full rotated envelope and records exact authored FL without mutation',()=>{
  const before=JSON.stringify(state),status=inspectFixtureModelReference(f,state)!;
  expect(cimbaliM26Nominal(f)).toBe(true);expect(hasValidCimbaliM26Support(f,[desk,f])).toBe(true);expect(fixtureSupportPlane(f)).toBeNull();
  expect(status).toMatchObject({dimensionStatus:'exact',referenceConditionsMatch:true,placementStatus:'matched',projectedSupportOnlyReference:true});
  expect(status.rows.map(r=>r.registeredMm)).toEqual([604,600,558]);expect(summarizeFixtureModelReference(status).showReferenceNote).toBe(true);expect(status.referenceNote).toContain('D600mm');expect(status.referenceNote).toContain('604×547×558mm');
  expect(measureFixtureAuthoredEnvelope(f,[f,desk],3)?.fl?.bottom).toBe(.8);
  expect(measureFixtureAuthoredEnvelope(f,[f,desk],3)?.fl?.top).toBeCloseTo(1.358,10);
  expect(measureFixtureAuthoredEnvelope(f,[f,{...desk,height:.8005}],3)?.fl?.top).toBeCloseTo(1.3585,10);expect(JSON.stringify(state)).toBe(before);
 });
 it('separates exact height558 from edited H558.5 while geometric support remains valid',()=>{
  const g={...f,height:.5585};const edited={...state,fixtures:[desk,g]};
  expect(cimbaliM26Nominal(g)).toBe(false);expect(hasGroundedCimbaliM26Reference(g,[desk,g])).toBe(true);expect(hasValidCimbaliM26Support(g,[desk,g])).toBe(false);
  expect(inspectFixtureModelReference(g,edited)).toMatchObject({dimensionStatus:'mismatch',referenceConditionsMatch:false,placementStatus:'matched'});
  expect(inspectFixtureModelReference(g,edited)?.rows[2].deltaMm).toBe(.5);expect(measureFixtureAuthoredEnvelope(g,[g,desk],3)?.fl?.top).toBeCloseTo(1.3585,10);
 });
 it('denies base-only support and 0.5mm spill, exact footprint allowed',()=>{
  const exact={...f,x:1,y:1,rotation:0};const full={...desk,x:1,y:1,width:.604,depth:.6};const small={...full,x:1,width:.604,depth:.547};
  expect(hasGroundedCimbaliM26Reference(exact,[exact,full])).toBe(true);
  expect(hasGroundedCimbaliM26Reference(exact,[exact,small])).toBe(false);
  const over={...exact,x:1.0005};expect(isValidFixtureSupport([over,full],over,full)).toBe(false);expect(hasGroundedCimbaliM26Reference(over,[over,full])).toBe(false);
 });
 it('denies duplicate, retired, cross-level, height-unknown, cyclic or absent supports',()=>{
  for(const parents of [[],[desk,desk],[{...desk,phase:'demolish' as const}],[{...desk,levelId:'other'}],[{...desk,height:undefined}],[{...desk,supportFixtureId:f.id}],[{...desk,hostWallId:'fake'}]]){
   expect(hasGroundedCimbaliM26Reference(f,[f,...parents])).toBe(false);
   expect(measureFixtureAuthoredEnvelope(f,[f,...parents],3)?.fl).toBeNull();
  }
 });
 it('denies spoofed ID/shape/maker/mode and parent use; old generic unchanged',()=>{
  for(const p of [{assetPresetId:oldId},{shapeKey:'combi-oven-closed'},{kind:'counter'},{manufacturer:'other'},{model:'other'},{placementMode:'floor'},{placementMode:'wall'},{placementMode:'ceiling'},{placementMode:undefined},{phase:'demolish'},{supportFixtureId:undefined},{hostWallId:'fake'},{hostWallSide:1},{wallMountBaseElevation:.8}]){
   const g={...f,...p}as Fixture;expect(hasValidCimbaliM26Support(g,[g,desk])).toBe(false);if(isCimbaliM26Reference(g))expect(fixtureSupportPlane(g)).toBeNull();
  }
  const old=createFixtureFromPreset(findAssetPreset(oldId)!,2,2);expect(old).toMatchObject({height:.403,depth:.553,width:.5,shapeKey:'combi-oven-closed',model:'MIC-3A',placementMode:'surface'});expect(isCimbaliM26Reference(old)).toBe(false);expect(builtinAssetForPreset(oldId)).toBeTruthy();expect(hasValidWallFixtureHost(f,[],3)).toBe(false);
 });
 it('round-trips Cimbali fixed reference and old MIC-3A separately; invalid support only clears references',()=>{
  const old={...createFixtureFromPreset(findAssetPreset(oldId)!,2,2),id:'legacy',supportFixtureId:desk.id};const doc=makeDocument(createDefaultProject('retail'),[],[desk,f,old],[]);
  const got=parseDocument(JSON.stringify(doc))!;expect(got.fixtures[1]).toMatchObject({height:.558,x:f.x,y:f.y,rotation:30,shapeKey:'espresso-two-group-static'});expect(got.fixtures[2]).toMatchObject({height:.403,shapeKey:'combi-oven-closed'});
  const bad=parseDocument(JSON.stringify({...doc,fixtures:[desk,{...f,supportFixtureId:'bad'},old]}))!;expect(bad.fixtures[1].supportFixtureId).toBeUndefined();expect(bad.fixtures[1]).toMatchObject({height:.558,x:f.x,y:f.y,rotation:30});
 });
});
