import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import JSZip from 'jszip';
import type {FloorplanDocument} from '../types';
import {openG36,closeG36,copyG36,g36Current,previewG36,verifyG36LodV1,G36_DIMENSIONS_V1,type G36Scope} from './g36TenantBodyReferenceV1';
/** Future exact-source run only; missing source is a failure, never skipped. */
function inputs(){
 const p=process.env.G36_NATIVE_REFERENCE;if(!p)throw Error('G36 exact native source path required');
 return {native:Uint8Array.from(readFileSync(p)),archive:Uint8Array.from(readFileSync('assets/pilots/checkpointjapan-g36-v0.1.1-a1-candidate-visual-HOLD.zip'))};
}
function harness(){
 const bytes=inputs(),document=JSON.parse(new TextDecoder().decode(bytes.native)) as FloorplanDocument;
 const initial:G36Scope={scope:{owner:{},present:{},levelId:'level_ground',replacementEpoch:0,levelGeneration:0,modeGeneration:0,mode:'viewing',enabled:true},generation:0,entryId:'opening-atelier-entry',document};
 let current:G36Scope|null=initial;return {bytes,initial,read:()=>current,replace:(n:G36Scope|null)=>current=n};
}
describe('G36 exact private body preview source candidate',()=>{
 it('default off has no read or source admission',async()=>{
  const h=harness();let reads=0;
  expect(await openG36(h.bytes,h.initial,()=>{reads++;return h.initial;})).toEqual({ok:false,reason:'disabled'});
  expect(reads).toBe(0);
 });
 it('all three original role/bounds/triangle receipts, catalog delta separate',async()=>{
  const h=harness(),z=await JSZip.loadAsync(h.bytes.archive);
  for(const [lod,tri] of [['near',740],['mid',484],['far',412]] as const){
   const raw=await z.file('g36-'+lod+'.glb')!.async('uint8array'),r=await verifyG36LodV1(lod,raw);
   expect(r).toMatchObject({lod,triangles:tri,materials:4});
   expect(r?.boundsWDH[1]).toBeCloseTo(173.17,3);
   raw[raw.length-1]=raw[raw.length-1]!^1;expect(await verifyG36LodV1(lod,raw)).toBeNull();
  }
  expect(G36_DIMENSIONS_V1.catalogMm[1]).toBe(173);expect(G36_DIMENSIONS_V1.depthDeltaMm).toBe(.17);
 });
 it('fixed original 0/2 nominal body comparison, no source mutation/count/price/fit admission',async()=>{
  const h=harness(),before=JSON.stringify(h.initial.document),r=await openG36(h.bytes,h.initial,h.read,()=>true,true);
  expect(r.ok).toBe(true);if(!r.ok)throw Error(r.reason);
  const a=previewG36(r.lease,0,h.read),b=previewG36(r.lease,2,h.read);
  expect(a).toMatchObject({choice:0,bodies:[],nominalRawBodyGapMm:2400,actualQuantity:null,priceYen:null});
  expect(b).toMatchObject({choice:2,nominalRawBodyGapMm:2053.66,nominalCatalogBodyGapMm:2054,actualQuantity:null,priceYen:null,securityEffect:'not-assessed',usableOpeningWidth:'not-assessed',fireEgress:'not-assessed'});
  expect(b?.bodies).toHaveLength(2);
  for(const x of b?.bodies??[]){expect(x.overlaps).toEqual([]);expect(x.wallInnerGapMm).toBe(220);expect(x.commonDatumGapMm).toBe(280);expect(x.zoneOverlapMm2).toBeCloseTo(46755.9,4);}
  expect(b?.bodies[0]?.nearestBody.gapMm).toBeCloseTo(886.453608487,5);
  expect(b?.bodies[1]?.nearestBody.gapMm).toBeCloseTo(1379.311422413,5);
  expect(previewG36(r.lease,1 as 0,h.read)).toBeNull();expect(JSON.stringify(h.initial.document)).toBe(before);
  closeG36(r.lease);
 });
 it('exact all3 copy buffers independent, stale/closed lease cannot return model',async()=>{
  const h=harness(),r=await openG36(h.bytes,h.initial,h.read,()=>true,true);if(!r.ok)throw Error(r.reason);
  for(const [lod,size] of [['near',21968],['mid',16172],['far',14340]] as const){
   const a=copyG36(r.lease,lod,h.read),b=copyG36(r.lease,lod,h.read);
   expect(a?.byteLength).toBe(size);expect(a).not.toBe(b);if(!a||!b)throw Error('missing LOD');
   new Uint8Array(a)[0]=0;expect(new Uint8Array(b)[0]).toBe(0x67);
  }
  h.replace({...h.initial,generation:1});expect(g36Current(r.lease,h.read)).toBe(false);
  expect(copyG36(r.lease,'near',h.read)).toBeNull();expect(previewG36(r.lease,2,h.read)).toBeNull();
  h.replace(h.initial);expect(g36Current(r.lease,h.read)).toBe(false);closeG36(r.lease);
 });
 it('rejects corrupt native/zip even of same length before reading any new model',async()=>{
  for(const which of ['native','archive'] as const){const h=harness();h.bytes[which][100]=h.bytes[which][100]!^1;
   expect(await openG36(h.bytes,h.initial,h.read,()=>true,true)).toMatchObject({ok:false});}
 });
 it('rejects changed author owner/geometry/entry, scope and stale async token',async()=>{
  const h=harness();h.initial.document.project.facade!.signText='other';
  expect(await openG36(h.bytes,h.initial,h.read,()=>true,true)).toMatchObject({ok:false});
  const u=harness(),p=openG36(u.bytes,u.initial,u.read,()=>true,true);u.replace({...u.initial,generation:1});
  expect(await p).toMatchObject({ok:false});
  const v=harness();v.initial.entryId='opening-atelier-left-glass';
  expect(await openG36(v.bytes,v.initial,v.read,()=>true,true)).toMatchObject({ok:false});
 });
});
