import {describe,it,expect} from 'vitest';
import type {Fixture} from '../types';
import {createFixtureFromPreset,findAssetPreset} from '../data/fixtureAssets';
import {createFixture} from '../data/fixtures';
import {fixtureTypeFromFixture} from '../data/architecture';
import {builtinAssetForPreset} from './builtinAssets';
import {inspectFixtureModelReference,summarizeFixtureModelReference} from './fixtureModelStatus';
import {tre3s120BgNominal,isTre3s120BgReference,fixtureSupportPlane,measureFixtureAuthoredEnvelope,isValidFixtureSupport} from './fixturePlacement';
import {createDefaultProject} from '../data/templates';
import {makeDocument,parseDocument} from './storage';
const id='tanico-tre3s120-bg1000',oldId='tanico-tre-3s-120';
const f:Fixture={...createFixtureFromPreset(findAssetPreset(id)!,2,2),id:'tre3s',fixtureTypeId:'type',x:1.4,y:1.4,rotation:30};
const asset=builtinAssetForPreset(id)!;
const state={fixtures:[f],fixtureTypes:[{...fixtureTypeFromFixture(f),id:'type',assetModelId:asset.id}],assets:[asset]};
describe('TRE-3S-120 standard worktop and BG-inclusive floor reference',()=>{
 it('shows exact full body and source depth separate from approximate W/D and centers',()=>{
  const before=JSON.stringify(state),status=inspectFixtureModelReference(f,state)!;
  expect(tre3s120BgNominal(f)).toBe(true);expect(fixtureSupportPlane(f)).toBeNull();expect(status).toMatchObject({dimensionStatus:'exact',referenceConditionsMatch:true,placementStatus:'matched',backguardHeightReference:true});
  expect(status.rows.map(r=>r.registeredMm)).toEqual([1200,600,1000]);expect(status.referenceNote).toContain('標準天板高850mm');expect(status.referenceNote).toContain('三槽深さ280mm');expect(status.referenceNote).toContain('槽W/D/位置');expect(summarizeFixtureModelReference(status).showReferenceNote).toBe(true);
  expect(measureFixtureAuthoredEnvelope(f,[f],3)?.fl).toMatchObject({bottom:0,top:1,reference:'floor'});expect(JSON.stringify(state)).toBe(before);
 });
 it('keeps authored +0.5mm FL but strict native mismatch',()=>{
  const g={...f,height:1.0005};expect(tre3s120BgNominal(g)).toBe(false);expect(measureFixtureAuthoredEnvelope(g,[g],3)?.fl?.top).toBe(1.0005);
  expect(inspectFixtureModelReference(g,{...state,fixtures:[g]})).toMatchObject({dimensionStatus:'mismatch',referenceConditionsMatch:false,placementStatus:'matched'});
 });
 it('denies invalid placement, support/wall refs and demolition without fabricated FL',()=>{
  for(const p of [{placementMode:'surface'},{placementMode:'wall'},{placementMode:'ceiling'},{placementMode:undefined},{phase:'demolish'},{supportFixtureId:'alias'},{hostWallId:'fake'},{hostWallSide:1},{wallMountBaseElevation:.1}]){
   const g={...f,...p} as Fixture;expect(tre3s120BgNominal(g)).toBe(false);expect(measureFixtureAuthoredEnvelope(g,[g],3)?.fl).toBeNull();
  }
 });
 it('no upper or child support, even role spoof and same SKU legacy shape',()=>{
  const counter={...createFixture('counter',1,1),id:'desk',x:0,y:0,width:4,depth:4,height:.8,levelId:f.levelId,placementMode:'floor' as const};
  const child={...createFixture('register',1.5,1.5),id:'child',x:1.5,y:1.5,width:.1,depth:.1,height:.1,placementMode:'surface' as const,levelId:f.levelId};
  const spoof={...f,kind:'counter' as const};expect(fixtureSupportPlane(spoof)).toBeNull();expect(isValidFixtureSupport([spoof,child],child,spoof)).toBe(false);
  const newChild={...f,placementMode:'surface' as const,supportFixtureId:'desk'};expect(isValidFixtureSupport([newChild,counter],newChild,counter)).toBe(false);
  for(const p of [{assetPresetId:oldId},{shapeKey:'sink-multi'},{kind:'counter'},{manufacturer:'other'},{model:'TRE-3S-150'},{height:.85}]){const g={...f,...p}as Fixture;expect(tre3s120BgNominal(g)).toBe(false);if(isTre3s120BgReference(g))expect(fixtureSupportPlane(g)).toBeNull();}
 });
 it('preserves old H850 generic data and avoids auto linking while new H1000 survives JSON',()=>{
  const old=createFixtureFromPreset(findAssetPreset(oldId)!,2,2);expect(old).toMatchObject({width:1.2,depth:.6,height:.85,shapeKey:'sink-multi',model:'TRE-3S-120',kind:'sink'});expect(isTre3s120BgReference(old)).toBe(false);expect(builtinAssetForPreset(oldId)).toBeFalsy();
  const doc=makeDocument(createDefaultProject('retail'),[],[f,old],[]);const got=parseDocument(JSON.stringify(doc))!;
  expect(got.fixtures[0]).toMatchObject({assetPresetId:id,height:1,shapeKey:'sink-triple-backguard-open',x:f.x,y:f.y,rotation:30});expect(got.fixtures[1]).toMatchObject({assetPresetId:oldId,height:.85,shapeKey:'sink-multi'});
 });
});
