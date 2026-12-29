import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import JSZip from 'jszip';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {ARCHIVE_GENERATED_PRIVATE_ROWS_V1,ARCHIVE_GENERATED_PRIVATE_PINS_V1,openArchiveReferenceLease,closeArchiveReferenceLease,archiveReferenceLeaseCurrent,copyArchiveReferenceNear,verifyArchiveNearSource,verifyArchiveNearScene,type ArchiveReadScope,type ArchiveReferenceLease} from './archiveGeneratedReferenceSourceV1';
import type {ArchiveReservation} from './generatedArchiveReferenceCatalogV1.mjs';
const IDS=['BL031','BL032']as const;
const desc=(id:ArchiveReservation)=>Uint8Array.from(readFileSync(new URL('./__fixtures__/archive-reference-'+id.toLowerCase()+'-descriptor.json',import.meta.url)));
const archive=(id:ArchiveReservation)=>Uint8Array.from(readFileSync(new URL('../../assets/pilots/'+(id==='BL031'?'sdrs-tsr-b090xb-rear-slide-closed-reference-v0.1.0-visual-HOLD.zip':'cleansui-mp02-2-external-reference-v0.1.2-visual-HOLD.zip'),import.meta.url)));
const source=(id:ArchiveReservation)=>({descriptor:desc(id),archive:archive(id)});
const setup=()=>{let s:ArchiveReadScope={owner:{},present:{},levelId:'level_ground',replacementEpoch:1,levelGeneration:1,modeGeneration:1,mode:'viewing',enabled:true};return{get scope(){return s},read:()=>s,set:(v:ArchiveReadScope)=>{s=v;}};};
describe('existing archive exact private metadata and independent Near viewer source',()=>{
 it('both actual original ZIPs and descriptors, exact four embedded members, source/model dimensions and no authority',async()=>{
  const x=setup();expect(ARCHIVE_GENERATED_PRIVATE_ROWS_V1).toHaveLength(2);
  for(const id of IDS){
   const e=source(id),result=await openArchiveReferenceLease(id,e,x.scope,x.read);if(!result.ok)throw Error(result.reason);
   const r=result.lease.receipt;expect(r).toMatchObject({ok:true,reservation:id,visual:'HOLD',nativeAssetPresetId:null,actualPlacement:null,actualInstalledEnvelope:null,nativeAdmission:false,placement:false,renderAdmission:false,registration:false,requirementFulfillment:false,budgetContribution:false,installation:false,operation:false,serviceClearanceAdmission:false,modelDownloadEnabled:false});
   expect(r.sourceWdhMm).toEqual(id==='BL031'?[900,493,1000]:[160,null,300]);expect(r.modelWdhMm).toEqual(id==='BL031'?[900,493,1000]:[160,160,300]);
   expect(result.lease).not.toHaveProperty('near');expect(r).not.toHaveProperty('bytes');expect(r).not.toHaveProperty('asset');
   const expected=await(await JSZip.loadAsync(e.archive)).file(ARCHIVE_GENERATED_PRIVATE_PINS_V1[id].members.near.path)!.async('uint8array');
   const b=copyArchiveReferenceNear(result.lease,x.read)!;expect(new Uint8Array(b)).toEqual(expected);new Uint8Array(b).fill(0);expect(new Uint8Array(copyArchiveReferenceNear(result.lease,x.read)!)).toEqual(expected);
   expect(copyArchiveReferenceNear({...result.lease}as ArchiveReferenceLease,x.read)).toBeNull();closeArchiveReferenceLease(result.lease);expect(copyArchiveReferenceNear(result.lease,x.read)).toBeNull();
  }
 });
 it('crossed/tampered/truncated source archive or descriptor, no stale asynchronous lease',async()=>{
  const x=setup(),a=source('BL031'),b=source('BL032');
  expect(await openArchiveReferenceLease('BL031',b,x.scope,x.read)).toEqual({ok:false,reason:'source-hold'});
  const bad=Uint8Array.from(a.archive);bad[0]^=1;expect(await openArchiveReferenceLease('BL031',{...a,archive:bad},x.scope,x.read)).toEqual({ok:false,reason:'source-hold'});
  expect(await openArchiveReferenceLease('BL031',{...a,descriptor:a.descriptor.subarray(1)},x.scope,x.read)).toEqual({ok:false,reason:'source-hold'});
  const pending=openArchiveReferenceLease('BL031',a,x.scope,x.read);x.set({...x.scope,modeGeneration:2});expect(await pending).toEqual({ok:false,reason:'stale'});
 });
 it('separate exact Near GLB closed-resource and actual decoded role/geometry gates for both models',async()=>{
  const x=setup();
  for(const id of IDS){
   const q=await openArchiveReferenceLease(id,source(id),x.scope,x.read);if(!q.ok)throw Error(q.reason);
   const b=copyArchiveReferenceNear(q.lease,x.read)!;expect(await verifyArchiveNearSource(id,b)).toBe(true);
   expect(await verifyArchiveNearSource(id==='BL031'?'BL032':'BL031',b)).toBe(false);
   const tamper=b.slice(0);new Uint8Array(tamper)[25]^=1;expect(await verifyArchiveNearSource(id,tamper)).toBe(false);
   const gltf=await new Promise<Awaited<ReturnType<GLTFLoader['loadAsync']>>>((resolve,reject)=>new GLTFLoader().parse(b,'',resolve,reject));
   expect(verifyArchiveNearScene(id,gltf.scene)).toBe(true);
   gltf.scene.position.x=.1;expect(verifyArchiveNearScene(id,gltf.scene)).toBe(false);
   closeArchiveReferenceLease(q.lease);
  }
 });
 it('scope mode/owner/level replacement and copied lease cannot preserve viewer eligibility',async()=>{
  const x=setup(),q=await openArchiveReferenceLease('BL032',source('BL032'),x.scope,x.read);if(!q.ok)throw Error(q.reason);
  expect(archiveReferenceLeaseCurrent(q.lease,x.read)).toBe(true);
  x.set({...x.scope,owner:{},replacementEpoch:2});expect(archiveReferenceLeaseCurrent(q.lease,x.read)).toBe(false);expect(copyArchiveReferenceNear(q.lease,x.read)).toBeNull();
 });
});
