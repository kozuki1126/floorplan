import {describe,it,expect} from 'vitest';
import type {Fixture,Zone} from '../types';
import {createFixtureFromPreset,findAssetPreset} from '../data/fixtureAssets';
import {createFixture,isTableOnlyFixture} from '../data/fixtures';
import {fixtureTypeFromFixture} from '../data/architecture';
import {builtinAssetForPreset} from './builtinAssets';
import {inspectFixtureModelReference,summarizeFixtureModelReference} from './fixtureModelStatus';
import {vedboWhiteNominal,isVedboWhiteReference,fixtureSupportPlane,measureFixtureAuthoredEnvelope,isValidFixtureSupport} from './fixturePlacement';
import {fixtureSeatCapacity,customerSeatCapacity} from './seating';
import {createDefaultProject} from '../data/templates';
import {makeDocument,parseDocument} from './storage';
const id='ikea-vedbo-10417456-white',oldId='ikea-vedbo-table';
const f:Fixture={...createFixtureFromPreset(findAssetPreset(id)!,2,2),id:'vedbo',fixtureTypeId:'type',x:1.2,y:1.2,rotation:30};
const asset=builtinAssetForPreset(id)!;
const state={fixtures:[f],fixtureTypes:[{...fixtureTypeFromFixture(f),id:'type',assetModelId:asset.id}],assets:[asset]};
describe('VEDBO exact official SKU table only, zero implicit seats and no certified tabletop support',()=>{
 it('matches official nominal dimensions and always visible no-chair/no-support note',()=>{
  const before=JSON.stringify(state),status=inspectFixtureModelReference(f,state)!;
  expect(vedboWhiteNominal(f)).toBe(true);expect(fixtureSupportPlane(f)).toBeNull();expect(status).toMatchObject({dimensionStatus:'exact',referenceConditionsMatch:true,placementStatus:'matched',tableOnlyReference:true});
  expect(status.rows.map(r=>r.registeredMm)).toEqual([1600,950,750]);expect(status.referenceNote).toContain('明示席0');expect(summarizeFixtureModelReference(status).showReferenceNote).toBe(true);
  expect(measureFixtureAuthoredEnvelope(f,[f],3)?.fl).toMatchObject({bottom:0,top:.75,reference:'floor'});expect(JSON.stringify(state)).toBe(before);
 });
 it('new table alone has zero seats, separate chair fixtures count, old estimate remains',()=>{
  const dining:Zone={id:'dining',name:'dining',kind:'dining',levelId:f.levelId,x:0,y:0,width:5,depth:5,color:'#aaa',locked:false,required:true,notes:''};
  const table={...f,x:1.2,y:1.2,rotation:0};
  const chair={...createFixture('chair',2,2.4),id:'chair',levelId:f.levelId};
  const chair2={...createFixture('chair',3.5,3.5),id:'chair2',levelId:f.levelId};
  const old={...createFixtureFromPreset(findAssetPreset(oldId)!,2,2),id:'legacy',levelId:f.levelId,x:1.2,y:1.2,rotation:0};
  expect(isTableOnlyFixture(table)).toBe(true);expect(fixtureSeatCapacity(table)).toBe(0);expect(fixtureSeatCapacity({...table,assetPresetId:'other'})).toBe(0);expect(fixtureSeatCapacity({...table,kind:'chair'})).toBe(0);
  expect(customerSeatCapacity([dining],[table])).toBe(0);expect(customerSeatCapacity([dining],[table,chair])).toBe(1);expect(customerSeatCapacity([dining],[table,chair,chair2])).toBe(2);
  expect(isTableOnlyFixture(old)).toBe(false);expect(fixtureSeatCapacity(old)).toBe(4);expect(customerSeatCapacity([dining],[old,chair])).toBe(4);
 });
 it('rejects edited dimension for native but keeps valid authored FL',()=>{
  const g={...f,height:.7505};expect(vedboWhiteNominal(g)).toBe(false);expect(measureFixtureAuthoredEnvelope(g,[g],3)?.fl?.top).toBe(.7505);
  expect(inspectFixtureModelReference(g,{...state,fixtures:[g]})).toMatchObject({dimensionStatus:'mismatch',referenceConditionsMatch:false,placementStatus:'matched'});
 });
 it('denies wrong refs/placement and support even under role spoof',()=>{
  for(const p of [{placementMode:'surface'},{placementMode:'wall'},{placementMode:'ceiling'},{placementMode:undefined},{phase:'demolish'},{supportFixtureId:'alias'},{hostWallId:'fake'},{hostWallSide:1},{wallMountBaseElevation:.1}]){
   const g={...f,...p} as Fixture;expect(vedboWhiteNominal(g)).toBe(false);expect(measureFixtureAuthoredEnvelope(g,[g],3)?.fl).toBeNull();
  }
  const counter={...createFixture('counter',1,1),id:'desk',x:0,y:0,width:4,depth:4,height:.8,levelId:f.levelId,placementMode:'floor' as const};
  const child={...createFixture('register',1.5,1.5),id:'child',x:1.5,y:1.5,width:.1,depth:.1,height:.1,placementMode:'surface' as const,levelId:f.levelId};
  const spoof={...f,kind:'counter' as const};expect(fixtureSupportPlane(spoof)).toBeNull();expect(isValidFixtureSupport([spoof,child],child,spoof)).toBe(false);
  const newChild={...f,placementMode:'surface' as const,supportFixtureId:'desk'};expect(isValidFixtureSupport([newChild,counter],newChild,counter)).toBe(false);
  for(const p of [{assetPresetId:oldId},{shapeKey:'table-light'},{kind:'table2'},{manufacturer:'other'},{model:'VEDBO 160×95×75'},{width:1.6005}]){const g={...f,...p}as Fixture;expect(vedboWhiteNominal(g)).toBe(false);if(isVedboWhiteReference(g))expect(fixtureSupportPlane(g)).toBeNull();}
 });
 it('keeps old table-light generic same dimensions and estimate through JSON',()=>{
  const old=createFixtureFromPreset(findAssetPreset(oldId)!,2,2);expect(old).toMatchObject({width:1.6,depth:.95,height:.75,shapeKey:'table-light',model:'VEDBO 160×95×75',kind:'table4'});expect(isVedboWhiteReference(old)).toBe(false);expect(builtinAssetForPreset(oldId)).toBeFalsy();
  const doc=makeDocument(createDefaultProject('retail'),[],[f,old],[]);const got=parseDocument(JSON.stringify(doc))!;
  expect(got.fixtures[0]).toMatchObject({assetPresetId:id,height:.75,shapeKey:'dining-table-rounded-splayed',x:f.x,y:f.y,rotation:30});expect(got.fixtures[1]).toMatchObject({assetPresetId:oldId,height:.75,shapeKey:'table-light',model:'VEDBO 160×95×75'});
 });
});
