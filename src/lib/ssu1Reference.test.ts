import {describe,it,expect} from 'vitest';
import type {Fixture} from '../types';
import {createFixtureFromPreset,findAssetPreset} from '../data/fixtureAssets';
import {createFixture} from '../data/fixtures';
import {fixtureTypeFromFixture} from '../data/architecture';
import {builtinAssetForPreset} from './builtinAssets';
import {inspectFixtureModelReference,summarizeFixtureModelReference} from './fixtureModelStatus';
import {ssu1Nominal,isVisualOnlySsu1,hasGroundedSsu1Reference,hasValidSsu1Support,fixtureSupportPlane,measureFixtureAuthoredEnvelope,isValidFixtureSupport,hasValidWallFixtureHost} from './fixturePlacement';
import {createDefaultProject} from '../data/templates';
import {makeDocument,parseDocument} from './storage';
const id='toshibatec-ssu1-156-20deg',oldId='toshibatec-willpos-one-ssu1';
const f:Fixture={...createFixtureFromPreset(findAssetPreset(id)!,2,2),id:'ssu1',fixtureTypeId:'type',x:1.4,y:1.4,rotation:30,supportFixtureId:'desk'};
const desk:Fixture={...createFixture('counter',1,1),id:'desk',levelId:f.levelId,x:1,y:1,width:1.2,depth:1.2,height:.8,rotation:0,placementMode:'floor'};
const asset=builtinAssetForPreset(id)!;
const state={fixtures:[desk,f],fixtureTypes:[{...fixtureTypeFromFixture(f),id:'type',assetModelId:asset.id}],assets:[asset]};
describe('SS-U1 15.6 inch portrait fixed20 exact projected support and fractional height',()=>{
 it('requires full rotated envelope and records exact authored FL without mutation',()=>{
  const before=JSON.stringify(state),status=inspectFixtureModelReference(f,state)!;
  expect(ssu1Nominal(f)).toBe(true);expect(hasValidSsu1Support(f,[desk,f])).toBe(true);expect(fixtureSupportPlane(f)).toBeNull();
  expect(status).toMatchObject({dimensionStatus:'exact',referenceConditionsMatch:true,placementStatus:'matched',projectedSupportOnlyReference:true});
  expect(status.rows.map(r=>r.registeredMm)).toEqual([237,200,657.5]);expect(summarizeFixtureModelReference(status).showReferenceNote).toBe(true);
  expect(measureFixtureAuthoredEnvelope(f,[f,desk],3)?.fl?.bottom).toBe(.8);
  expect(measureFixtureAuthoredEnvelope(f,[f,desk],3)?.fl?.top).toBeCloseTo(1.4575,10);
  expect(measureFixtureAuthoredEnvelope(f,[f,{...desk,height:.8005}],3)?.fl?.top).toBeCloseTo(1.458,10);expect(JSON.stringify(state)).toBe(before);
 });
 it('separates exact height657.5 from edited H658 while geometric support remains valid',()=>{
  const g={...f,height:.658};const edited={...state,fixtures:[desk,g]};
  expect(ssu1Nominal(g)).toBe(false);expect(hasGroundedSsu1Reference(g,[desk,g])).toBe(true);expect(hasValidSsu1Support(g,[desk,g])).toBe(false);
  expect(inspectFixtureModelReference(g,edited)).toMatchObject({dimensionStatus:'mismatch',referenceConditionsMatch:false,placementStatus:'matched'});
  expect(inspectFixtureModelReference(g,edited)?.rows[2].deltaMm).toBe(.5);expect(measureFixtureAuthoredEnvelope(g,[g,desk],3)?.fl?.top).toBeCloseTo(1.458,10);
 });
 it('denies base-only support and 0.5mm spill, exact footprint allowed',()=>{
  const exact={...f,x:1,y:1,rotation:0};const full={...desk,x:1,y:1,width:.237,depth:.2};const small={...full,x:1+.0435,width:.15};
  expect(hasGroundedSsu1Reference(exact,[exact,full])).toBe(true);
  expect(hasGroundedSsu1Reference(exact,[exact,small])).toBe(false);
  const over={...exact,x:1.0005};expect(isValidFixtureSupport([over,full],over,full)).toBe(false);expect(hasGroundedSsu1Reference(over,[over,full])).toBe(false);
 });
 it('denies duplicate, retired, cross-level, height-unknown, cyclic or absent supports',()=>{
  for(const parents of [[],[desk,desk],[{...desk,phase:'demolish' as const}],[{...desk,levelId:'other'}],[{...desk,height:undefined}],[{...desk,supportFixtureId:f.id}],[{...desk,hostWallId:'fake'}]]){
   expect(hasGroundedSsu1Reference(f,[f,...parents])).toBe(false);
   expect(measureFixtureAuthoredEnvelope(f,[f,...parents],3)?.fl).toBeNull();
  }
 });
 it('denies spoofed ID/shape/maker/mode and parent use; old generic unchanged',()=>{
  for(const p of [{assetPresetId:oldId},{shapeKey:'pos-compact'},{kind:'counter'},{manufacturer:'other'},{model:'other'},{placementMode:'floor'},{placementMode:'wall'},{placementMode:'ceiling'},{placementMode:undefined},{phase:'demolish'},{supportFixtureId:undefined},{hostWallId:'fake'},{hostWallSide:1},{wallMountBaseElevation:.8}]){
   const g={...f,...p}as Fixture;expect(hasValidSsu1Support(g,[g,desk])).toBe(false);if(isVisualOnlySsu1(g))expect(fixtureSupportPlane(g)).toBeNull();
  }
  const old=createFixtureFromPreset(findAssetPreset(oldId)!,2,2);expect(old).toMatchObject({height:.658,shapeKey:'pos-compact',model:'WILLPOS-One SS-U1',placementMode:'surface'});expect(isVisualOnlySsu1(old)).toBe(false);expect(builtinAssetForPreset(oldId)).toBeFalsy();expect(hasValidWallFixtureHost(f,[],3)).toBe(false);
 });
 it('round-trips fractional H and old H658 separately; invalid support only clears references',()=>{
  const old={...createFixtureFromPreset(findAssetPreset(oldId)!,2,2),id:'legacy',supportFixtureId:desk.id};const doc=makeDocument(createDefaultProject('retail'),[],[desk,f,old],[]);
  const got=parseDocument(JSON.stringify(doc))!;expect(got.fixtures[1]).toMatchObject({height:.6575,x:f.x,y:f.y,rotation:30,shapeKey:'pos-portrait-156-fixed20'});expect(got.fixtures[2]).toMatchObject({height:.658,shapeKey:'pos-compact'});
  const bad=parseDocument(JSON.stringify({...doc,fixtures:[desk,{...f,supportFixtureId:'bad'},old]}))!;expect(bad.fixtures[1].supportFixtureId).toBeUndefined();expect(bad.fixtures[1]).toMatchObject({height:.6575,x:f.x,y:f.y,rotation:30});
 });
});
