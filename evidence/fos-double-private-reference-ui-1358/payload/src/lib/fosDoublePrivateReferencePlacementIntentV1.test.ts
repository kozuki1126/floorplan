import {describe,it,expect,vi} from 'vitest';
import {readFileSync} from 'node:fs';
import {makeDocument} from './storage';
import {createDefaultProject} from '../data/templates';
import {createFixtureFromPreset,findAssetPreset} from '../data/fixtureAssets';
import {authenticateVerifiedNativeAsset} from './verifiedImportRegistry';
import {floorPointTicksFromNumeric} from './floorPointPlacementIntentV1';
import {FOS_DOUBLE_PRIVATE_TRIAL as C} from './fosDoublePrivateTrialDescriptor';
import {openFosReferenceLease,closeFosReferenceLease,fosReferenceLeaseCurrent,copyFosReferenceViewerBytes,previewFosReferencePose,acknowledgeFosReferencePose,parseFosReferenceCenterMm,type FosReferenceScope,type FosReferenceLease} from './fosDoublePrivateReferencePlacementIntentV1';
const LEVEL='level_ground';
const original=()=>Uint8Array.from(readFileSync(new URL('./__fixtures__/fos-double-9999-8181rk1512-unadopted-near.glb',import.meta.url)));
const setup=()=>{
 const document=makeDocument(createDefaultProject('retail'),[],[],[]);let scope:FosReferenceScope={document,owner:{},present:{},replacementEpoch:1,levelGeneration:1,modeGeneration:1,levelId:LEVEL,enabled:true,readOnly:false};
 return {document,get scope(){return scope;},setScope:(s:FosReferenceScope)=>{scope=s;},read:()=>scope};
};
async function verified(s:ReturnType<typeof setup>){
 const r=await openFosReferenceLease(original(),s.scope,s.read);if(!r.ok)throw Error(r.reason);return r.lease;
}
describe('private actual source-backed FOS double planar reference only',()=>{
 it('authenticates actual Near GLB, exact 0.1mm centre/quarter-turn, does not write source or inventory',async()=>{
  const x=setup(),before=JSON.stringify(x.document),l=await verified(x);
  expect(l.receipt).toMatchObject({sha256:C.lods.near.sha256,meshes:5,triangles:492,adoption:'not-registered',support:null,placement:null,budgetEffectYen:0});
  const pt=parseFosReferenceCenterMm('2260.1','2500.2')!;
  for(const rotation of [0,90,180,270]as const){
   const q=previewFosReferencePose(l,x.read,pt,rotation);if(!q.ok)throw Error(q.reason);
   expect(q).toMatchObject({scope:'private-fos-planar-reference-envelope-only',nearSha256:C.lods.near.sha256,cornerDeciMm:[16601,20602],dimensionsMm:[1200,880,1500],rotation,nativeCommitted:false,normalRegistryAdmission:false,ordinaryExportAdmission:false,physicalAdmission:false,supportAdmission:false,stockEffect:0,budgetEffectYen:0,requirementFulfilled:false});
   expect(q).not.toHaveProperty('fixture');expect(q).not.toHaveProperty('asset');
   const a=acknowledgeFosReferencePose(l,x.read,q);expect(a).toMatchObject({ok:true,nativeCommitted:false,reference:q});
   const lo=q.polygon.map(p=>[Math.round(p.x*10000),Math.round(p.y*10000)]);expect([Math.min(...lo.map(p=>p[0]!)),Math.min(...lo.map(p=>p[1]!))]).toEqual(rotation%180===0?[16601,20602]:[18201,19002]);
  }
  const b=copyFosReferenceViewerBytes(l,x.read)!;new Uint8Array(b).fill(0);expect(new Uint8Array(copyFosReferenceViewerBytes(l,x.read)!)).toEqual(original());
  expect(await authenticateVerifiedNativeAsset(copyFosReferenceViewerBytes(l,x.read)!)).toBeNull();expect(JSON.stringify(x.document)).toBe(before);
  closeFosReferenceLease(l);
 });
 it('tampered/missing crypto/wrong source and fake lease never produce a verified ghost',async()=>{
  const x=setup(),before=JSON.stringify(x.document),a=original();a[a.length-1]^=1;
  expect(await openFosReferenceLease(a,x.scope,x.read)).toMatchObject({ok:false,reason:'source-verification-hold',detail:'source-sha256'});
  vi.stubGlobal('crypto',undefined);try{expect(await openFosReferenceLease(original(),x.scope,x.read)).toMatchObject({ok:false,reason:'source-verification-hold',detail:'crypto-unavailable'});}finally{vi.unstubAllGlobals();}
  const l=await verified(x),fake={...l}as FosReferenceLease;expect(copyFosReferenceViewerBytes(fake,x.read)).toBeNull();expect(previewFosReferencePose(fake,x.read,floorPointTicksFromNumeric(22600,25000)!,0)).toMatchObject({ok:false,reason:'stale-source'});
  expect(JSON.stringify(x.document)).toBe(before);closeFosReferenceLease(l);
 });
 it('source scope changes and explicit cancellation invalidate asynchronous results, in-place edits cannot reuse lease',async()=>{
  const x=setup();let requested=true;const p=openFosReferenceLease(original(),x.scope,x.read,()=>requested);requested=false;expect(await p).toEqual({ok:false,reason:'stale-source'});
  const q=openFosReferenceLease(original(),x.scope,x.read);x.setScope({...x.scope,replacementEpoch:2});expect(await q).toEqual({ok:false,reason:'stale-source'});
  const l=await verified(x);expect(fosReferenceLeaseCurrent(l,x.read)).toBe(true);x.document.obstacles.push({id:'changed',name:'changed',kind:'column',levelId:LEVEL,x:1,y:1,width:.1,depth:.1,locked:false});
  expect(fosReferenceLeaseCurrent(l,x.read)).toBe(false);expect(copyFosReferenceViewerBytes(l,x.read)).toBeNull();closeFosReferenceLease(l);
 });
 it('exact location blockers/no fallback, locked, malformed point and unverified product authority',async()=>{
  const x=setup(),f=createFixtureFromPreset(findAssetPreset('rakudana-fos-900-470-1500-single-2shelf')!,3,4,LEVEL);
  x.document.fixtures.push(f);
  x.document.walls.push({id:'wall',name:'wall',levelId:LEVEL,start:{x:1,y:1},end:{x:1,y:4},thickness:.09,height:2.7,baseOffset:0,phase:'new',locked:false});
  x.document.obstacles.push({id:'obs',name:'column',kind:'column',levelId:LEVEL,x:3,y:3,width:.4,depth:.4,locked:false});
  const before=JSON.stringify(x.document),l=await verified(x);
  expect(previewFosReferencePose(l,x.read,floorPointTicksFromNumeric(0,0)!,0)).toMatchObject({ok:false,reason:'outside'});
  expect(previewFosReferencePose(l,x.read,floorPointTicksFromNumeric(10000,22000)!,0)).toMatchObject({ok:false,reason:'wall'});
  expect(previewFosReferencePose(l,x.read,floorPointTicksFromNumeric(32000,32000)!,0)).toMatchObject({ok:false,reason:'obstacle'});
  const fpt=floorPointTicksFromNumeric(Math.round((f.x+f.width/2)*10000),Math.round((f.y+f.depth/2)*10000))!;
  expect(previewFosReferencePose(l,x.read,fpt,0)).toMatchObject({ok:false,reason:'fixture'});
  expect(previewFosReferencePose(l,x.read,{xDeciMm:22600.5,yDeciMm:25002,snap:'numeric-0.1mm',gridDeciMm:null},0)).toMatchObject({ok:false,reason:'invalid-point'});
  expect(JSON.stringify(x.document)).toBe(before);closeFosReferenceLease(l);
  x.document.levels[0]!.locked=true;expect(await openFosReferenceLease(original(),x.scope,x.read)).toMatchObject({ok:false,reason:'level-locked'});
 });
 it('forged reference pose, closed or stale owner cannot acknowledge a native placement',async()=>{
  const x=setup(),l=await verified(x),q=previewFosReferencePose(l,x.read,parseFosReferenceCenterMm('2200','2500')!,0);if(!q.ok)throw Error(q.reason);
  expect(acknowledgeFosReferencePose(l,x.read,{...q,cornerDeciMm:[0,0]})).toMatchObject({ok:false,reason:'stale-source'});
  x.setScope({...x.scope,modeGeneration:2});expect(acknowledgeFosReferencePose(l,x.read,q)).toMatchObject({ok:false,reason:'stale-source'});
  closeFosReferenceLease(l);expect(copyFosReferenceViewerBytes(l,x.read)).toBeNull();
 });
 it('strict authored 0.1mm numeric controls, no rounding or inferred position',()=>{
  expect(parseFosReferenceCenterMm('２２６０．１','2500.2')).toMatchObject({xDeciMm:22601,yDeciMm:25002,gridDeciMm:null});
  for(const value of ['','NaN','Infinity','1e3','2.25','500000.1','01'])expect(parseFosReferenceCenterMm(value,'20')).toBeNull();
 });
});
