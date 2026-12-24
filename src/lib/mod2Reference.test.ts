import {describe,it,expect} from 'vitest';
import type {Fixture} from '../types';
import {createFixtureFromPreset,findAssetPreset} from '../data/fixtureAssets';
import {createFixture} from '../data/fixtures';
import {fixtureTypeFromFixture} from '../data/architecture';
import {builtinAssetForPreset} from './builtinAssets';
import {inspectFixtureModelReference} from './fixtureModelStatus';
import {mod2Nominal,isMod2Reference,hasGroundedMod2Reference,hasValidMod2Support,fixtureSupportPlane,measureFixtureAuthoredEnvelope,isValidFixtureSupport,normalizeFixtureSupportGraph} from './fixturePlacement';
import {createDefaultProject} from '../data/templates';
import {makeDocument,parseDocument} from './storage';
import {validate} from './validate';
const id='cimbali-mod2-empty-hopper',oldId='cimbali-m26dt2cptts-handle600';
const desk:Fixture={...createFixture('counter',1,1),id:'desk',x:0,y:0,width:2,depth:2,height:.8005,placementMode:'floor',phase:'new',levelId:'level_ground'};
const f:Fixture={...createFixtureFromPreset(findAssetPreset(id)!,1,1),id:'mod2',fixtureTypeId:'type',x:.5,y:.5,rotation:0,supportFixtureId:desk.id,levelId:desk.levelId,phase:'new'};
const asset=builtinAssetForPreset(id)!;
const fixtures=[desk,f],state={fixtures,fixtureTypes:[{...fixtureTypeFromFixture(f),id:'type',assetModelId:asset.id}],assets:[asset]};
const fl=(g:Fixture,others:Fixture[]=[desk])=>measureFixtureAuthoredEnvelope(g,[...others,g],3)?.fl;
describe('MOD-2 empty hopper static reference',()=>{
 it('matches exact model only with unique grounded whole envelope and precise fractional FL',()=>{
  const before=JSON.stringify(state),status=inspectFixtureModelReference(f,state)!;
  expect(mod2Nominal(f)).toBe(true);expect(hasValidMod2Support(f,fixtures)).toBe(true);expect(fixtureSupportPlane(f)).toBeNull();
  expect(status).toMatchObject({dimensionStatus:'exact',referenceConditionsMatch:true,placementStatus:'matched',componentGeometryApproximate:true,projectedSupportOnlyReference:true});
  expect(status.rows.map(r=>r.registeredMm)).toEqual([215,405,625]);expect(status.referenceNote).toContain('φ190×200mm');expect(status.referenceNote).toContain('125mm固定参考');expect(fl(f)?.bottom).toBe(.8005);expect(fl(f)?.top).toBeCloseTo(1.4255,12);expect(JSON.stringify(state)).toBe(before);
 });
 it('keeps edited whole geometry FL independently of strict model, including +0.5mm',()=>{
  const g={...f,depth:.4055};
  expect(mod2Nominal(g)).toBe(false);expect(hasGroundedMod2Reference(g,[desk,g])).toBe(true);expect(fl(g)?.bottom).toBe(.8005);
  expect(inspectFixtureModelReference(g,{...state,fixtures:[desk,g]})).toMatchObject({dimensionStatus:'mismatch',referenceConditionsMatch:false,placementStatus:'matched'});
 });
 it('fails closed for missing/duplicate/retired or wrong mode, 0.5mm overhang, unknown height, wrong level and invalid refs',()=>{
  for(const p of [{supportFixtureId:undefined},{supportFixtureId:'missing'},{placementMode:'floor'},{placementMode:'wall'},{placementMode:'ceiling'},{placementMode:undefined},{phase:'demolish'},{x:1.7855},{hostWallId:'fake'},{hostWallSide:1},{wallMountBaseElevation:0}]){
   const g={...f,...p}as Fixture;expect(hasGroundedMod2Reference(g,[desk,g])).toBe(false);expect(fl(g)).toBeNull();
  }
  for(const parents of [[],[desk,desk],[{...desk,levelId:'other'}],[{...desk,height:undefined}],[{...desk,phase:'demolish' as const}],[{...desk,placementMode:'surface' as const,supportFixtureId:undefined}]]){
   expect(hasGroundedMod2Reference(f,[...parents,f])).toBe(false);expect(fl(f,parents)).toBeNull();
  }
 });
 it('prevents upper support even family spoof, keeps old M26 separate',()=>{
  const child={...createFixture('register',.6,.6),id:'child',x:.6,y:.6,width:.03,depth:.03,height:.1,placementMode:'surface' as const,levelId:desk.levelId,supportFixtureId:f.id};
  for(const spoof of [{...f,kind:'counter' as const},{...f,kind:'counter' as const,assetPresetId:undefined},{...f,kind:'counter' as const,shapeKey:undefined}]){
   expect(isMod2Reference(spoof)).toBe(true);expect(fixtureSupportPlane(spoof)).toBeNull();expect(isValidFixtureSupport([desk,spoof,child],child,spoof)).toBe(false);
  }
  const old=createFixtureFromPreset(findAssetPreset(oldId)!,1,1);expect(isMod2Reference(old)).toBe(false);expect(old).toMatchObject({width:.604,depth:.6,height:.558,model:'M26-DT/2CPT(TS)',shapeKey:'espresso-two-group-static'});expect(builtinAssetForPreset(oldId)).toBeTruthy();
 });
 it('roundtrips support and only reports warning for invalid grounded geometry, not edited valid nominal mismatch',()=>{
  const project=createDefaultProject('retail');const doc=makeDocument(project,[],fixtures,[]);const parsed=parseDocument(JSON.stringify(doc))!;
  expect(parsed.fixtures.find(a=>a.id===f.id)).toMatchObject({assetPresetId:id,supportFixtureId:desk.id,width:.215,depth:.405,height:.625,manufacturer:'ラ・チンバリ',model:'MOD-2 (MAGNUM ON DEMAND)'});
  const invalid={...f,supportFixtureId:'missing'};const out=normalizeFixtureSupportGraph([desk,invalid]);const g=out.find(a=>a.id===invalid.id)!;expect(g.supportFixtureId).toBeUndefined();expect([g.x,g.y,g.rotation]).toEqual([invalid.x,invalid.y,invalid.rotation]);
  const warn=(g:Fixture,parents:Fixture[]=[desk])=>validate(project,[],[...parents,g],[]).issues.filter(i=>i.ruleId==='equipment.mod2.surface-host-unconfirmed');
  expect(warn(f)).toEqual([]);expect(warn({...f,width:.2155})).toEqual([]);expect(warn(invalid)).toHaveLength(1);expect(warn({...f,x:1.7855})).toHaveLength(1);expect(warn(f,[desk,desk])).toHaveLength(1);expect(warn({...f,placementMode:'wall'})).toHaveLength(1);expect(warn({...f,phase:'demolish'})).toEqual([]);
 });
});
