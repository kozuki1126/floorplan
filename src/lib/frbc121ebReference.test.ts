import {describe,it,expect} from 'vitest';
import type {Fixture} from '../types';
import {createFixtureFromPreset,findAssetPreset} from '../data/fixtureAssets';
import {createFixture} from '../data/fixtures';
import {fixtureTypeFromFixture} from '../data/architecture';
import {builtinAssetForPreset} from './builtinAssets';
import {inspectFixtureModelReference,summarizeFixtureModelReference} from './fixtureModelStatus';
import {frbc121ebClosedNominal,isFrbc121ebClosedReference,fixtureSupportPlane,measureFixtureAuthoredEnvelope,isValidFixtureSupport} from './fixturePlacement';
import {createDefaultProject} from '../data/templates';
import {makeDocument,parseDocument} from './storage';
const id='fujimak-frbc121eb-closed',oldId='fujimak-frbc121e';
const f:Fixture={...createFixtureFromPreset(findAssetPreset(id)!,2,2),id:'frbc',fixtureTypeId:'type',x:1.4,y:1.4,rotation:30};
const asset=builtinAssetForPreset(id)!;
const state={fixtures:[f],fixtureTypes:[{...fixtureTypeFromFixture(f),id:'type',assetModelId:asset.id}],assets:[asset]};
describe('FRBC121EB official nominal closed body, component approximation and floor-only',()=>{
 it('matches exact envelope while visibly separating source-only 12-stage from model; no mutation',()=>{
  const before=JSON.stringify(state),status=inspectFixtureModelReference(f,state)!;
  expect(frbc121ebClosedNominal(f)).toBe(true);expect(fixtureSupportPlane(f)).toBeNull();
  expect(status).toMatchObject({dimensionStatus:'exact',referenceConditionsMatch:true,placementStatus:'matched',componentGeometryApproximate:true});
  expect(status.rows.map(r=>r.registeredMm)).toEqual([840,880,1950]);expect(status.referenceNote).toContain('12段型');expect(status.referenceNote).toContain('庫内ラックなし');expect(status.referenceNote).toContain('部品寸法図未取得');expect(summarizeFixtureModelReference(status).showReferenceNote).toBe(true);
  expect(measureFixtureAuthoredEnvelope(f,[f],3)?.fl).toMatchObject({bottom:0,top:1.95,reference:'floor'});expect(JSON.stringify(state)).toBe(before);
 });
 it('edited authored envelope stays geometric FL, strict native refused',()=>{
  const g={...f,height:1.9505};expect(frbc121ebClosedNominal(g)).toBe(false);expect(measureFixtureAuthoredEnvelope(g,[g],3)?.fl?.top).toBe(1.9505);
  expect(inspectFixtureModelReference(g,{...state,fixtures:[g]})).toMatchObject({dimensionStatus:'mismatch',referenceConditionsMatch:false,placementStatus:'matched'});
 });
 it('orphan/unsupported placements and demolition produce no FL',()=>{
  for(const p of [{placementMode:'surface'},{placementMode:'wall'},{placementMode:'ceiling'},{placementMode:undefined},{phase:'demolish'},{supportFixtureId:'alias'},{hostWallId:'fake'},{hostWallSide:1},{wallMountBaseElevation:.1}]){
   const g={...f,...p} as Fixture;expect(frbc121ebClosedNominal(g)).toBe(false);expect(measureFixtureAuthoredEnvelope(g,[g],3)?.fl).toBeNull();
  }
 });
 it('denies wrong IDs, shape, FRBC121EBW, maker, kind, near dimensions and parent/child use',()=>{
  const counter={...createFixture('counter',1,1),id:'desk',x:0,y:0,width:4,depth:4,height:.8,levelId:f.levelId,placementMode:'floor' as const};
  const child={...createFixture('register',1.5,1.5),id:'child',x:1.5,y:1.5,width:.1,depth:.1,height:.1,placementMode:'surface' as const,levelId:f.levelId};
  const spoof={...f,kind:'counter' as const};expect(fixtureSupportPlane(spoof)).toBeNull();expect(isValidFixtureSupport([spoof,child],child,spoof)).toBe(false);
  const newChild={...f,placementMode:'surface' as const,supportFixtureId:'desk'};expect(isValidFixtureSupport([newChild,counter],newChild,counter)).toBe(false);
  for(const p of [{assetPresetId:oldId},{shapeKey:'fridge-vertical'},{kind:'counter'},{manufacturer:'other'},{model:'FRBC121EBW'},{width:.8405}]){const g={...f,...p}as Fixture;expect(frbc121ebClosedNominal(g)).toBe(false);if(isFrbc121ebClosedReference(g))expect(fixtureSupportPlane(g)).toBeNull();}
 });
 it('keeps old FRBC121E same dimensions, generic shape and old identity unchanged through JSON',()=>{
  const old=createFixtureFromPreset(findAssetPreset(oldId)!,2,2);expect(old).toMatchObject({width:.84,depth:.88,height:1.95,shapeKey:'fridge-vertical',model:'FRBC121E',kind:'freezer'});expect(isFrbc121ebClosedReference(old)).toBe(false);expect(builtinAssetForPreset(oldId)).toBeFalsy();
  const doc=makeDocument(createDefaultProject('retail'),[],[f,old],[]);const got=parseDocument(JSON.stringify(doc))!;
  expect(got.fixtures[0]).toMatchObject({assetPresetId:id,height:1.95,shapeKey:'blast-chiller-handleless-split-closed',x:f.x,y:f.y,rotation:30});expect(got.fixtures[1]).toMatchObject({height:1.95,shapeKey:'fridge-vertical',model:'FRBC121E'});
 });
});
