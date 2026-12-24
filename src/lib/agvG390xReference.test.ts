import {describe,it,expect} from 'vitest';
import type {Fixture} from '../types';
import {createFixtureFromPreset,findAssetPreset} from '../data/fixtureAssets';
import {createFixture} from '../data/fixtures';
import {fixtureTypeFromFixture} from '../data/architecture';
import {builtinAssetForPreset} from './builtinAssets';
import {inspectFixtureModelReference} from './fixtureModelStatus';
import {agvG390xNominal,isAgvG390xReference,fixtureSupportPlane,measureFixtureAuthoredEnvelope,isValidFixtureSupport} from './fixturePlacement';
import {createDefaultProject} from '../data/templates';
import {makeDocument,parseDocument} from './storage';
const id='sdrs-agvg390x-handle4745',oldId='sanden-agv90x';
const f:Fixture={...createFixtureFromPreset(findAssetPreset(id)!,2,2),id:'agv',fixtureTypeId:'type',x:1.4,y:1.4,rotation:30};
const asset=builtinAssetForPreset(id)!;
const state={fixtures:[f],fixtureTypes:[{...fixtureTypeFromFixture(f),id:'type',assetModelId:asset.id}],assets:[asset]};
describe('AGV-G390X closed handle-inclusive half-mm envelope and static 3-glass reference',()=>{
 it('registers exact fractional D and separates fixed body, wire shelves and opaque optical proxy',()=>{
  const before=JSON.stringify(state),status=inspectFixtureModelReference(f,state)!;
  expect(agvG390xNominal(f)).toBe(true);expect(fixtureSupportPlane(f)).toBeNull();
  expect(status).toMatchObject({dimensionStatus:'exact',referenceConditionsMatch:true,placementStatus:'matched',componentGeometryApproximate:true,dimensionScope:'derived-closed-body-with-handle-open-installation-clearance-unverified'});
  expect(status.rows.map(r=>r.registeredMm)).toEqual([423,474.5,1378]);expect(status.referenceNote).toContain('423×460×1378mm');expect(status.referenceNote).toContain('D474.5mm');expect(status.referenceNote).toContain('317×367mm×4');expect(status.referenceNote).toContain('三面ガラス');expect(status.referenceNote).toContain('後面不透明');
  expect(measureFixtureAuthoredEnvelope(f,[f],3)?.fl).toMatchObject({bottom:0,top:1.378,reference:'floor'});expect(JSON.stringify(state)).toBe(before);
 });
 it.each([{width:.4231},{depth:.4746},{depth:.475},{height:1.3785},{depth:.46}])('edited body/rounded/nearby dimensions not strict %j',p=>{
  const g={...f,...p};expect(agvG390xNominal(g)).toBe(false);expect(measureFixtureAuthoredEnvelope(g,[g],3)?.fl).toMatchObject({bottom:0,top:g.height});
  expect(inspectFixtureModelReference(g,{...state,fixtures:[g]})).toMatchObject({dimensionStatus:'mismatch',referenceConditionsMatch:false,placementStatus:'matched'});
 });
 it('rejects invalid authored nonfinite values; finite cardinal/rotated envelope uses actual depth',()=>{
  for(const k of ['x','y','rotation','width','depth','height'] as const)for(const bad of [NaN,Infinity])expect(agvG390xNominal({...f,[k]:bad})).toBe(false);
  for(const rotation of [0,30,90,180]){
   const g={...f,rotation};expect(agvG390xNominal(g)).toBe(true);
   const m=measureFixtureAuthoredEnvelope(g,[g],3)!;let a=rotation*Math.PI/180;
   expect(m.spanX).toBeCloseTo(.423*Math.abs(Math.cos(a))+.4745*Math.abs(Math.sin(a)),9);
   expect(m.spanY).toBeCloseTo(.423*Math.abs(Math.sin(a))+.4745*Math.abs(Math.cos(a)),9);
   expect(m.centerX).toBeCloseTo(g.x+.423/2,9);expect(m.centerY).toBeCloseTo(g.y+.4745/2,9);
  }
 });
 it('unconfirmed placement/refs never report FL',()=>{
  for(const p of [{placementMode:'surface'},{placementMode:'wall'},{placementMode:'ceiling'},{placementMode:undefined},{phase:'demolish'},{supportFixtureId:'alias'},{hostWallId:'fake'},{hostWallSide:1},{wallMountBaseElevation:.1}]){
   const g={...f,...p} as Fixture;expect(agvG390xNominal(g)).toBe(false);expect(measureFixtureAuthoredEnvelope(g,[g],3)?.fl).toBeNull();
  }
 });
 it('blocks own and child support and wrong maker/shape/old ID alias',()=>{
  const counter={...createFixture('counter',1,1),id:'desk',x:0,y:0,width:4,depth:4,height:.8,levelId:f.levelId,placementMode:'floor' as const};
  const child={...createFixture('register',1.5,1.5),id:'child',x:1.5,y:1.5,width:.1,depth:.1,height:.1,placementMode:'surface' as const,levelId:f.levelId};
  const spoof={...f,kind:'counter' as const};expect(fixtureSupportPlane(spoof)).toBeNull();expect(isValidFixtureSupport([spoof,child],child,spoof)).toBe(false);
  const newChild={...f,placementMode:'surface' as const,supportFixtureId:'desk'};expect(isValidFixtureSupport([newChild,counter],newChild,counter)).toBe(false);
  for(const p of [{assetPresetId:oldId},{shapeKey:'showcase-glass'},{kind:'counter'},{manufacturer:'SDRS'},{model:'AGV-90X-E'}]){const g={...f,...p}as Fixture;expect(agvG390xNominal(g)).toBe(false);if(isAgvG390xReference(g))expect(fixtureSupportPlane(g)).toBeNull();}
 });
 it('old AGV-90X-E generic four-sided legacy and exact fractional JSON remain separate',()=>{
  const old=createFixtureFromPreset(findAssetPreset(oldId)!,2,2);expect(old).toMatchObject({width:.423,depth:.475,height:1.378,shapeKey:'showcase-glass',manufacturer:'サンデン',model:'AGV-90X-E',kind:'fridge'});expect(isAgvG390xReference(old)).toBe(false);expect(builtinAssetForPreset(oldId)).toBeFalsy();
  const doc=makeDocument(createDefaultProject('retail'),[],[f,old],[]);const got=parseDocument(JSON.stringify(doc))!;
  expect(got.fixtures[0]).toMatchObject({assetPresetId:id,width:.423,depth:.4745,height:1.378,shapeKey:'showcase-three-glass-mirror-closed',x:f.x,y:f.y,rotation:30});expect(got.fixtures[1]).toMatchObject({assetPresetId:oldId,width:.423,depth:.475,height:1.378,shapeKey:'showcase-glass',model:'AGV-90X-E'});
 });
});
