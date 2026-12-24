import {describe,it,expect} from 'vitest';
import type {Fixture,Ceiling,Level} from '../types';
import {createFixtureFromPreset,findAssetPreset} from '../data/fixtureAssets';
import {fixtureTypeFromFixture} from '../data/architecture';
import {builtinAssetForPreset} from './builtinAssets';
import {inspectFixtureModelReference,summarizeFixtureModelReference} from './fixtureModelStatus';
import {isByfpVisibleReference,byfpVisibleNominal,fixtureSupportPlane,measureFixtureAuthoredEnvelope,isValidFixtureSupport,hasValidDirectCeilingReferenceHost,directCeilingReferenceHostElevation,fixturePlacementBaseElevation,unconfirmedDirectCeilingReferenceIds,hasValidCeilingPanelHost} from './fixturePlacement';
import {createDefaultProject} from '../data/templates';
import {makeDocument,parseDocument} from './storage';
const id='daikin-byfp56d-visible8',oldId='daikin-cassette-multiflow';
const f:Fixture={...createFixtureFromPreset(findAssetPreset(id)!,2,2),id:'byfp',fixtureTypeId:'type',x:1.4,y:1.4,rotation:37.125};
const asset=builtinAssetForPreset(id)!;
const state={fixtures:[f],fixtureTypes:[{...fixtureTypeFromFixture(f),id:'type',assetModelId:asset.id}],assets:[asset]};
const level:Level={id:f.levelId,name:'1F',elevation:0,height:3,locked:false};
const host:Ceiling={id:'host',name:'天井',levelId:f.levelId,x:0,y:0,width:4,depth:4,elevation:2.4,thickness:.08,locked:false};
describe('BYFP56D room-visible 8mm ceiling reference only',()=>{
 it('keeps exact ceiling contact on one full authored host and official exposed height distinct from hidden references',()=>{
  const before=JSON.stringify(state),status=inspectFixtureModelReference(f,state,{storeyHeight:3,ceilings:[host]})!;
  expect(byfpVisibleNominal(f)).toBe(true);expect(fixtureSupportPlane(f)).toBeNull();expect(hasValidCeilingPanelHost(f,3,[host])).toBe(false);
  const child:Fixture={...f,id:'child',kind:'register',assetPresetId:undefined,shapeKey:undefined,manufacturer:undefined,model:undefined,placementMode:'surface',supportFixtureId:f.id,width:.1,depth:.1,height:.1};
  const desk:Fixture={...child,id:'desk',kind:'counter',placementMode:'floor',supportFixtureId:undefined,width:3,depth:3,height:.8,x:0,y:0,rotation:0};
  expect(isValidFixtureSupport([f,child],child,f)).toBe(false);
  expect(isValidFixtureSupport([f,desk],{...f,placementMode:'surface',supportFixtureId:desk.id},desk)).toBe(false);
  expect(hasValidDirectCeilingReferenceHost(f,3,[host])).toBe(true);expect(directCeilingReferenceHostElevation(f,3,[host])).toBe(2.4);
  expect(fixturePlacementBaseElevation(f,[f],3,[host])).toBeCloseTo(2.392,12);
  expect(measureFixtureAuthoredEnvelope(f,[f],3,[host])?.fl).toMatchObject({bottom:2.392,top:2.4,reference:'ceiling'});
  expect(status).toMatchObject({dimensionStatus:'exact',referenceConditionsMatch:true,placementStatus:'matched',componentGeometryApproximate:true});
  expect(status.rows.map(r=>r.registeredMm)).toEqual([620,620,8]);for(const part of ['室内露出部620×620×8mm','組立46mm','隠蔽本体575mm','開口585–595mm'])expect(status.referenceNote).toContain(part);
  expect(summarizeFixtureModelReference(status).showReferenceNote).toBe(true);expect(JSON.stringify(state)).toBe(before);
 });
 it('requires unique same-level full host; partial/split/duplicate/conflict/invalid not inferred',()=>{
  const partial={...host,id:'left',width:1.7},right={...host,id:'right',x:1.7,width:2.3};
  for(const hosts of [[],[partial],[partial,right],[host,{...host,id:'duplicate'}],[host,{...partial,elevation:2.5}],[{...host,levelId:'other'}],[{...host,elevation:.007}],[{...host,elevation:3.1}],[{...host,thickness:0}],[{...host,elevation:NaN}]]){
   expect(hasValidDirectCeilingReferenceHost(f,3,hosts)).toBe(false);expect(measureFixtureAuthoredEnvelope(f,[f],3,hosts)?.fl).toBeNull();
  }
  expect(hasValidDirectCeilingReferenceHost(f,3,[host,partial])).toBe(true);
  expect(unconfirmedDirectCeilingReferenceIds([f],[level],level.id,[])).toEqual([f.id]);expect(unconfirmedDirectCeilingReferenceIds([f],[level],level.id,[host])).toEqual([]);
 });
 it('rejects edited thickness or width, spoof identity and wrong placement/reference without fabricated FL',()=>{
  for(const patch of [{assetPresetId:oldId},{shapeKey:'aircon-cassette'},{kind:'counter'},{manufacturer:'other'},{model:'BYFP56D-other'},{width:.6205},{height:.0085},{placementMode:undefined},{placementMode:'floor'},{placementMode:'wall'},{placementMode:'surface'},{phase:'demolish'},{supportFixtureId:'fake'},{hostWallId:'fake'},{hostWallSide:1},{wallMountBaseElevation:2.392}]){
   const g={...f,...patch} as Fixture;expect(byfpVisibleNominal(g)).toBe(false);expect(hasValidDirectCeilingReferenceHost(g,3,[host])).toBe(false);expect(measureFixtureAuthoredEnvelope(g,[g],3,[host])?.fl).toBeNull();if(isByfpVisibleReference(g))expect(fixtureSupportPlane(g)).toBeNull();
  }
 });
 it('keeps old generic aircon dimensions and does not auto link; exact native thickness survives JSON',()=>{
  const old=createFixtureFromPreset(findAssetPreset(oldId)!,2,2);expect(old).toMatchObject({width:.710,depth:.780,height:.256,shapeKey:'aircon-cassette',kind:'aircon'});expect(isByfpVisibleReference(old)).toBe(false);expect(builtinAssetForPreset(oldId)).toBeFalsy();
  const doc=makeDocument(createDefaultProject('retail'),[],[f,old],[]);const got=parseDocument(JSON.stringify(doc))!;
  expect(got.fixtures[0]).toMatchObject({assetPresetId:id,height:.008,width:.62,depth:.62,shapeKey:'ceiling-cassette-compact-panel-visible',placementMode:'ceiling',x:f.x,y:f.y,rotation:37.125});
  expect(got.fixtures[1]).toMatchObject({assetPresetId:oldId,height:.256,width:.71,depth:.78,shapeKey:'aircon-cassette'});
 });
});
