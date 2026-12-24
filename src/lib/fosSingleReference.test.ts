import {describe,it,expect} from 'vitest';
import type {Fixture} from '../types';
import {createFixtureFromPreset,findAssetPreset} from '../data/fixtureAssets';
import {createFixture} from '../data/fixtures';
import {fixtureTypeFromFixture} from '../data/architecture';
import {builtinAssetForPreset} from './builtinAssets';
import {inspectFixtureModelReference,summarizeFixtureModelReference} from './fixtureModelStatus';
import {fosSingleNominal,isFosSingleReference,fixtureSupportPlane,measureFixtureAuthoredEnvelope,isValidFixtureSupport} from './fixturePlacement';
import {createDefaultProject} from '../data/templates';
import {makeDocument,parseDocument} from './storage';
const id='rakudana-fos-900-470-1500-single-2shelf',oldId='rakutana-fos-900-470-1500';
const f:Fixture={...createFixtureFromPreset(findAssetPreset(id)!,2,2),id:'fos',fixtureTypeId:'type',x:1.4,y:1.4,rotation:30};
const asset=builtinAssetForPreset(id)!;
const state={fixtures:[f],fixtureTypes:[{...fixtureTypeFromFixture(f),id:'type',assetModelId:asset.id}],assets:[asset]};
describe('FOS nominal empty single gondola and adjustable shelf reference pose',()=>{
 it('matches official nominal envelope while showing adjustable reference heights and no support',()=>{
  const before=JSON.stringify(state),status=inspectFixtureModelReference(f,state)!;
  expect(fosSingleNominal(f)).toBe(true);expect(fixtureSupportPlane(f)).toBeNull();expect(status).toMatchObject({dimensionStatus:'exact',referenceConditionsMatch:true,placementStatus:'matched',adjustableShelfPoseReference:true});
  expect(status.rows.map(r=>r.registeredMm)).toEqual([900,470,1500]);expect(status.referenceNote).toContain('棚高可変');expect(status.referenceNote).toContain('100/650/1200mm');expect(status.referenceNote).toContain('載置支持対象外');expect(summarizeFixtureModelReference(status).showReferenceNote).toBe(true);
  expect(measureFixtureAuthoredEnvelope(f,[f],3)?.fl).toMatchObject({bottom:0,top:1.5,reference:'floor'});expect(JSON.stringify(state)).toBe(before);
 });
 it('edited height geometric FL remains but native strict rejects',()=>{
  const g={...f,height:1.5005};expect(fosSingleNominal(g)).toBe(false);expect(measureFixtureAuthoredEnvelope(g,[g],3)?.fl?.top).toBe(1.5005);
  expect(inspectFixtureModelReference(g,{...state,fixtures:[g]})).toMatchObject({dimensionStatus:'mismatch',referenceConditionsMatch:false,placementStatus:'matched'});
 });
 it('invalid placement or associated refs never produce confirmed FL',()=>{
  for(const p of [{placementMode:'surface'},{placementMode:'wall'},{placementMode:'ceiling'},{placementMode:undefined},{phase:'demolish'},{supportFixtureId:'alias'},{hostWallId:'fake'},{hostWallSide:1},{wallMountBaseElevation:.1}]){
   const g={...f,...p} as Fixture;expect(fosSingleNominal(g)).toBe(false);expect(measureFixtureAuthoredEnvelope(g,[g],3)?.fl).toBeNull();
  }
 });
 it('no support for new shelf, re-kind or shape spoof, and no surface child',()=>{
  const counter={...createFixture('counter',1,1),id:'desk',x:0,y:0,width:4,depth:4,height:.8,levelId:f.levelId,placementMode:'floor' as const};
  const child={...createFixture('register',1.5,1.5),id:'child',x:1.5,y:1.5,width:.1,depth:.1,height:.1,placementMode:'surface' as const,levelId:f.levelId};
  const spoof={...f,kind:'counter' as const};expect(fixtureSupportPlane(spoof)).toBeNull();expect(isValidFixtureSupport([spoof,child],child,spoof)).toBe(false);
  const newChild={...f,placementMode:'surface' as const,supportFixtureId:'desk'};expect(isValidFixtureSupport([newChild,counter],newChild,counter)).toBe(false);
  for(const p of [{assetPresetId:oldId},{shapeKey:'shelf-gondola'},{kind:'counter'},{manufacturer:'other'},{model:'FOS 片面H1500-W900'},{width:.9005}]){const g={...f,...p}as Fixture;expect(fosSingleNominal(g)).toBe(false);if(isFosSingleReference(g))expect(fixtureSupportPlane(g)).toBeNull();}
 });
 it('preserves old ID spelling, old generic shape/maker/model and exact dimensions in JSON',()=>{
  const old=createFixtureFromPreset(findAssetPreset(oldId)!,2,2);expect(old).toMatchObject({width:.9,depth:.47,height:1.5,shapeKey:'shelf-gondola',manufacturer:'楽棚 / 店舗用什器',model:'FOS 片面H1500-W900',kind:'shelf'});expect(isFosSingleReference(old)).toBe(false);expect(builtinAssetForPreset(oldId)).toBeFalsy();
  const doc=makeDocument(createDefaultProject('retail'),[],[f,old],[]);const got=parseDocument(JSON.stringify(doc))!;
  expect(got.fixtures[0]).toMatchObject({assetPresetId:id,height:1.5,shapeKey:'gondola-single-two-shelves',x:f.x,y:f.y,rotation:30});expect(got.fixtures[1]).toMatchObject({assetPresetId:oldId,height:1.5,shapeKey:'shelf-gondola',model:'FOS 片面H1500-W900'});
 });
});
