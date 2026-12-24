import {describe,it,expect} from 'vitest';
import type {Fixture} from '../types';
import {createFixtureFromPreset,findAssetPreset} from '../data/fixtureAssets';
import {createFixture} from '../data/fixtures';
import {fixtureTypeFromFixture} from '../data/architecture';
import {builtinAssetForPreset} from './builtinAssets';
import {inspectFixtureModelReference,summarizeFixtureModelReference} from './fixtureModelStatus';
import {h80OpenDrawerNominal,isH80OpenDrawerReference,fixtureSupportPlane,measureFixtureAuthoredEnvelope,isValidFixtureSupport} from './fixturePlacement';
import {createDefaultProject} from '../data/templates';
import {makeDocument,parseDocument} from './storage';
const id='ikea-metod-h80-5-open-drawers',oldId='ikea-kitchen-cabinet-h80';
const f:Fixture={...createFixtureFromPreset(findAssetPreset(id)!,2,2),id:'h80',fixtureTypeId:'type',x:1.4,y:1.4,rotation:30};
const asset=builtinAssetForPreset(id)!;
const state={fixtures:[f],fixtureTypes:[{...fixtureTypeFromFixture(f),id:'type',assetModelId:asset.id}],assets:[asset]};
describe('METOD H80-5 exact open storage and mandatory fixing reference',()=>{
 it('shows rail-excluded envelope and mandatory fixing reference',()=>{
  const before=JSON.stringify(state),status=inspectFixtureModelReference(f,state)!;
  expect(h80OpenDrawerNominal(f)).toBe(true);expect(fixtureSupportPlane(f)).toBeNull();expect(status).toMatchObject({dimensionStatus:'exact',referenceConditionsMatch:true,placementStatus:'matched',anchoringRequired:true});
  expect(status.rows.map(r=>r.registeredMm)).toEqual([800,405,2080]);expect(status.referenceNote).toContain('登録外形800×405×2080mm');expect(status.referenceNote).toContain('レール込みD415mm');expect(status.referenceNote).toContain('壁固定必須');expect(summarizeFixtureModelReference(status).showReferenceNote).toBe(true);
  expect(measureFixtureAuthoredEnvelope(f,[f],3)?.fl).toMatchObject({bottom:0,top:2.08,reference:'floor'});expect(JSON.stringify(state)).toBe(before);
 });
 it('keeps authored +0.5mm FL but strict native mismatch',()=>{
  const g={...f,height:2.0805};expect(h80OpenDrawerNominal(g)).toBe(false);expect(measureFixtureAuthoredEnvelope(g,[g],3)?.fl?.top).toBe(2.0805);
  expect(inspectFixtureModelReference(g,{...state,fixtures:[g]})).toMatchObject({dimensionStatus:'mismatch',referenceConditionsMatch:false,placementStatus:'matched'});
 });
 it('denies invalid placement, support/wall refs and demolition without fabricated FL',()=>{
  for(const p of [{placementMode:'surface'},{placementMode:'wall'},{placementMode:'ceiling'},{placementMode:undefined},{phase:'demolish'},{supportFixtureId:'alias'},{hostWallId:'fake'},{hostWallSide:1},{wallMountBaseElevation:.1}]){
   const g={...f,...p} as Fixture;expect(h80OpenDrawerNominal(g)).toBe(false);expect(measureFixtureAuthoredEnvelope(g,[g],3)?.fl).toBeNull();
  }
 });
 it('no upper or child support, even role spoof and same SKU legacy shape',()=>{
  const counter={...createFixture('counter',1,1),id:'desk',x:0,y:0,width:4,depth:4,height:.8,levelId:f.levelId,placementMode:'floor' as const};
  const child={...createFixture('register',1.5,1.5),id:'child',x:1.5,y:1.5,width:.1,depth:.1,height:.1,placementMode:'surface' as const,levelId:f.levelId};
  const spoof={...f,kind:'counter' as const};expect(fixtureSupportPlane(spoof)).toBeNull();expect(isValidFixtureSupport([spoof,child],child,spoof)).toBe(false);
  const newChild={...f,placementMode:'surface' as const,supportFixtureId:'desk'};expect(isValidFixtureSupport([newChild,counter],newChild,counter)).toBe(false);
  for(const p of [{assetPresetId:oldId},{shapeKey:'shelf-open'},{kind:'counter'},{manufacturer:'other'},{model:'METOD H80-4'},{depth:.415}]){const g={...f,...p}as Fixture;expect(h80OpenDrawerNominal(g)).toBe(false);if(isH80OpenDrawerReference(g))expect(fixtureSupportPlane(g)).toBeNull();}
 });
 it('preserves old H80 generic data and avoids auto linking while new exact H80 survives JSON',()=>{
  const old=createFixtureFromPreset(findAssetPreset(oldId)!,2,2);expect(old).toMatchObject({width:.8,depth:.405,height:2.08,shapeKey:'shelf-open',model:'H80-5相当',kind:'shelf'});expect(isH80OpenDrawerReference(old)).toBe(false);expect(builtinAssetForPreset(oldId)).toBeFalsy();expect(fixtureSupportPlane(old)).toBeNull();
  const doc=makeDocument(createDefaultProject('retail'),[],[f,old],[]);const got=parseDocument(JSON.stringify(doc))!;
  expect(got.fixtures[0]).toMatchObject({assetPresetId:id,height:2.08,depth:.405,shapeKey:'cabinet-open-three-drawers',x:f.x,y:f.y,rotation:30});expect(got.fixtures[1]).toMatchObject({assetPresetId:oldId,height:2.08,shapeKey:'shelf-open'});
 });
});
