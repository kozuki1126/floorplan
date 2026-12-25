import { describe,expect,it,vi } from 'vitest';
import * as THREE from 'three';
import {createFixtureFromPreset,findAssetPreset} from '../data/fixtureAssets';
import {fixtureTypeFromFixture} from '../data/architecture';
import type {Fixture} from '../types';
import {builtinAssetForPreset,builtinManifestForPreset,getBuiltinAssetBlob} from './builtinAssets';
import {admitGeometryReference,geometryReferenceContextBlock,GEOMETRY_REFERENCE_PILOT_IDS,runGeometryReference} from './fixtureGeometryInspection';
import {auditPilotRegisteredNearGeometry} from '../components/ThreePreview';

function setup(id:string){
 const asset=builtinAssetForPreset(id,'near')!;
 const fixture:Fixture={...createFixtureFromPreset(findAssetPreset(id)!,2,2),id:'selected',fixtureTypeId:'type-selected',phase:'new'};
 const state={fixtures:[fixture],fixtureTypes:[{...fixtureTypeFromFixture(fixture),id:fixture.fixtureTypeId!,assetModelId:asset.id}],assets:[asset],levels:[{id:'level_ground',name:'Ground',elevation:0,height:3,locked:false}]};
 return {fixture,state,asset};
}
describe('independent registered Near geometry CPU inspection pilot',()=>{
 it.each(GEOMETRY_REFERENCE_PILOT_IDS)('admits exact assigned reference only and verifies actual fresh bytes for %s',async id=>{
  const {fixture,state,asset}=setup(id),before=JSON.stringify(state);
  const admission=admitGeometryReference(state,fixture.id,'level_ground');expect(admission.status).toBe('eligible');
  if(admission.status!=='eligible')throw Error('admission');
  expect(admission.request.sha256).toBe(builtinManifestForPreset(id,'near')!.sha256);
  const r=await runGeometryReference(admission.request,new AbortController().signal);
  expect(r).toMatchObject({presetId:id,sha256:admission.request.sha256,revision:admission.request.revision,lod:'near',byteLength:asset.byteLength});
  expect(r.widthMm).toBeCloseTo(fixture.width*1000,2);expect(r.heightMm).toBeCloseTo(fixture.height!*1000,2);expect(r.depthMm).toBeCloseTo(fixture.depth*1000,2);expect(r.minYMm).toBeCloseTo(0,2);
  expect(r.meshCount).toBe(id.includes('bw')?2:5);
  expect(r.triangleCount).toBe(id.includes('as25c')?4924:id.includes('bw')?1408:1492);
  expect(JSON.stringify(state)).toBe(before);expect(Object.isFrozen(r)).toBe(true);expect(Object.keys(r)).not.toContain('rendered');
 });
 it('fails closed on duplicate fixture/type/level/asset/storage key, wrong dimensions, phase, kind, host, assignment and unsupported IDs',()=>{
  const {fixture,state,asset}=setup('aicohsha-as25c-closed');
  const blocked=(s:typeof state)=>expect(admitGeometryReference(s,fixture.id,'level_ground').status).toBe('blocked');
  for(const change of [{width:fixture.width+.0001},{manufacturer:'wrong'},{shapeKey:undefined},{phase:'demolish'},{placementMode:'wall'},{supportFixtureId:'host'},{hostWallSide:1},{levelId:'other'},{adjustment:{kind:'custom-dimension',reason:'same'}}] as Partial<Fixture>[])blocked({...state,fixtures:[{...fixture,...change}]});
  blocked({...state,fixtures:[fixture,{...fixture,levelId:'other'}]});blocked({...state,fixtureTypes:[state.fixtureTypes[0],state.fixtureTypes[0]]});blocked({...state,levels:[state.levels[0],state.levels[0]]});blocked({...state,assets:[asset,asset]});
  blocked({...state,assets:[asset,{...asset,id:'duplicate-key'}]});blocked({...state,assets:[{...asset,byteLength:asset.byteLength+1}]});blocked({...state,assets:[{...asset,storageKey:'external'}]});
  const far=builtinAssetForPreset(fixture.assetPresetId!,'far')!;
  blocked({...state,assets:[far],fixtureTypes:[{...state.fixtureTypes[0],assetModelId:far.id}]});
  expect(admitGeometryReference({...state,fixtures:[{...fixture,assetPresetId:'maruzen-bw126'}]},fixture.id,'level_ground').status).toBe('unsupported');
 });
 it('requires 2D single-selection and no hidden export/topology/known low-memory cap',()=>{
  const p={viewMode:'plan' as const,selectedCount:1,pendingThreeExports:0,topologyPending:false,deviceMemoryGb:8};
  expect(geometryReferenceContextBlock(p)).toBeNull();
  for(const patch of [{viewMode:'three' as const},{viewMode:'split' as const},{selectedCount:2},{pendingThreeExports:1},{topologyPending:true},{deviceMemoryGb:4},{deviceMemoryGb:0}])expect(geometryReferenceContextBlock({...p,...patch})).not.toBeNull();
 });
 it('rejects same-length wrong raw bytes/expected SHA and releases fresh CPU resources on cancellation after parse',async()=>{
  const {fixture,asset}=setup('maruzen-bw096-bg950'),manifest=builtinManifestForPreset(fixture.assetPresetId!,'near')!;
  const raw=await(await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer();
  const corrupt=raw.slice(0);new Uint8Array(corrupt)[corrupt.byteLength-1]^=1;
  await expect(auditPilotRegisteredNearGeometry(corrupt,fixture,manifest.sha256,()=>{})).rejects.toThrow('SHA256');
  await expect(auditPilotRegisteredNearGeometry(raw,fixture,'0'.repeat(64),()=>{})).rejects.toThrow('登録');
  const geometryDispose=vi.spyOn(THREE.BufferGeometry.prototype,'dispose'),materialDispose=vi.spyOn(THREE.Material.prototype,'dispose');
  let check=0;
  try{
   await expect(auditPilotRegisteredNearGeometry(raw,fixture,manifest.sha256,()=>{if(++check===3)throw Error('cancelled after parse')})).rejects.toThrow('cancelled');
   expect(geometryDispose).toHaveBeenCalledTimes(2);expect(materialDispose).toHaveBeenCalledTimes(2);
  }finally{geometryDispose.mockRestore();materialDispose.mockRestore();}
 });
 it('cancellation and stale result retain one lease until settlement and allow later independent retry',async()=>{
  const {fixture,state}=setup('maruzen-bw156-bg950'),a=admitGeometryReference(state,fixture.id,'level_ground');
  if(a.status!=='eligible')throw Error('admission');
  const abort=new AbortController(),first=runGeometryReference(a.request,abort.signal);
  await expect(runGeometryReference(a.request,new AbortController().signal)).rejects.toThrow('処理中');
  abort.abort();await expect(first).rejects.toThrow('中止');
  await expect(runGeometryReference(a.request,new AbortController().signal,()=>false)).rejects.toThrow('中止');
  await expect(runGeometryReference(a.request,new AbortController().signal)).resolves.toMatchObject({meshCount:2,triangleCount:1408});
 });
});
