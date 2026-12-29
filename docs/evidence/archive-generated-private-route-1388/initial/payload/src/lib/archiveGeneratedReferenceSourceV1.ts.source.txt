/** Exact existing archive bytes, separate metadata lease and isolated Near
 * preview checks. No normal catalog, native history, asset storage or fit admission. */
import JSZip from 'jszip';
import {listGeneratedArchiveReferences,inspectGeneratedArchiveReference,type ArchiveEvidence,type ArchiveReferenceReceipt,type ArchiveReservation} from './generatedArchiveReferenceCatalogV1.mjs';
import * as THREE from 'three';
type Pin=Readonly<{bytes:number;sha256:string}>;
type Meta=Readonly<{descriptor:Pin;archive:Pin;members:Readonly<Record<'raw'|'near'|'mid'|'far',Readonly<{path:string;pin:Pin}>>>;nodes:readonly string[];materials:readonly string[];bounds:readonly [readonly number[],readonly number[]];triangles:number}>;
const pin=(bytes:number,sha256:string):Pin=>Object.freeze({bytes,sha256});
const member=(path:string,p:Pin)=>Object.freeze({path,pin:p});
export const ARCHIVE_GENERATED_PRIVATE_PINS_V1:Readonly<Record<ArchiveReservation,Meta>>=Object.freeze({
 BL031:Object.freeze({
  descriptor:pin(1219,'a8f96f8ba1353c928fd0045d260371ee96a591a0456e497c508bbd9c5b8afa15'),
  archive:pin(925062,'8a389a16f900e5b46675635758cbd36aab58067df2c584e5dd5e0d0bf0e50379'),
  members:Object.freeze({
   raw:member('run-v001/raw.json',pin(67393,'e2b7e5f0234f34d8a472835e4870b8f0b85e97af1ee19917239d7ab61c2e5f3c')),
   near:member('run-v001/tsr-b090xb-near.glb',pin(98212,'96ff958b81388e2e77bd832c9d9c4416ebcdbb02cb306e4c876355bf498e19ad')),
   mid:member('run-v001/tsr-b090xb-mid.glb',pin(75508,'d93c7e4e276a020f40c5059c043d838e3a7ca805e6a6712bebaeab0df5c68894')),
   far:member('run-v001/tsr-b090xb-far.glb',pin(29428,'9f46e88100a9414cc90df963fe6e33fe3b589ddeb4338fe9429d77bdf7b2d4d6'))}),
  nodes:Object.freeze(['tsr_bodyBlack','tsr_gasketDark','tsr_metalSatin','tsr_interiorNeutral','tsr_glassProxy']),
  materials:Object.freeze(['bodyBlack','gasketDark','metalSatin','interiorNeutral','glassProxy']),
  bounds:Object.freeze([Object.freeze([-.44999998807907104,0,-.24650000035762787]),Object.freeze([.44999998807907104,1,.24650000035762787])] as const),triangles:1960}),
 BL032:Object.freeze({
  descriptor:pin(1618,'61e54a9972fc18cbf6c279675b93dbbc38ef9c5cc6d360f35610b75030e76b47'),
  archive:pin(847440,'827e7b128cf6fdae6ca94b7944d10b0944f2456f039743fca621815f13d299de'),
  members:Object.freeze({
   raw:member('raw-v002.json',pin(19468,'20f44ab76cc8fed9915222d21eed1475105a1d021ff53ac62a20657db11ac73b')),
   near:member('run-v002/mp02-2-near.glb',pin(137388,'9b749dec06f3a1c2ca26348bc430aa0ff679a8722d52ad40c29c4422da9040f6')),
   mid:member('run-v002/mp02-2-mid.glb',pin(73824,'6d3642d4d782976fa766fc92d0f6b521f573ba1ad2617dd179d574c7287271f4')),
   far:member('run-v002/mp02-2-far.glb',pin(22412,'bb31d9ce47cced7c25d8576423696b7f5b4ee87a4b4c756d9e003d91e63ead01'))}),
  nodes:Object.freeze(['vesselSatin','clampSatin','brassVisual','gasketDark']),
  materials:Object.freeze(['vesselSatin','clampSatin','brassVisual','gasketDark']),
  bounds:Object.freeze([Object.freeze([-.08500000089406967,0,-.06499999761581421]),Object.freeze([.07500000298023224,.30000001192092896,.0949999988079071])] as const),triangles:3528})
});
export const ARCHIVE_GENERATED_PRIVATE_ROWS_V1=listGeneratedArchiveReferences();
const same=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b);
const digest=async(b:Uint8Array)=>Array.from(new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256',Uint8Array.from(b).buffer)),v=>v.toString(16).padStart(2,'0')).join('');
const matches=async(b:Uint8Array,p:Pin)=>b.byteLength===p.bytes&&await digest(b)===p.sha256;
const selected=(id:ArchiveReservation)=>ARCHIVE_GENERATED_PRIVATE_ROWS_V1.find(r=>r.reservation===id);
const request=(id:ArchiveReservation)=>{const r=selected(id);if(!r)throw Error('reference ID');return JSON.stringify({schema:'generated-archive-reference-selection-v1',reservation:r.reservation,archiveReferenceId:r.archiveReferenceId,sku:r.sku,function:r.function,descriptorSHA256:ARCHIVE_GENERATED_PRIVATE_PINS_V1[id].descriptor.sha256},null,2)+'\n';};
export type ArchiveReadScope=Readonly<{owner:object;present:object;levelId:string;replacementEpoch:number;levelGeneration:number;modeGeneration:number;mode:'editing'|'viewing';enabled:boolean}>;
export type ArchiveScopeReader=()=>ArchiveReadScope|null;
export type ArchiveReferenceLease=Readonly<{scope:'private-archive-metadata-lease-only';receipt:ArchiveReferenceReceipt}>;
type LeaseData={scope:ArchiveReadScope;id:ArchiveReservation;near:Uint8Array};
const leases=new WeakMap<ArchiveReferenceLease,LeaseData>();
export const archiveReferenceSameScope=(a:ArchiveReadScope,b:ArchiveReadScope)=>a.owner===b.owner&&a.present===b.present&&a.levelId===b.levelId&&a.replacementEpoch===b.replacementEpoch&&a.levelGeneration===b.levelGeneration&&a.modeGeneration===b.modeGeneration&&a.mode===b.mode&&a.enabled===b.enabled;
const current=(s:ArchiveReadScope,read:ArchiveScopeReader)=>{try{const l=read();return s.enabled&&!!l&&archiveReferenceSameScope(s,l);}catch{return false;}};
const scopeValid=(s:ArchiveReadScope)=>!!s.owner&&!!s.present&&s.enabled&&typeof s.levelId==='string'&&s.levelId.length>0&&[s.replacementEpoch,s.levelGeneration,s.modeGeneration].every(n=>Number.isSafeInteger(n)&&n>=0)&&(s.mode==='editing'||s.mode==='viewing');
const authorityFalse=(r:ArchiveReferenceReceipt)=>r.nativeAssetPresetId===null&&r.actualPlacement===null&&r.actualInstalledEnvelope===null&&[r.nativeAdmission,r.placement,r.renderAdmission,r.registration,r.requirementFulfillment,r.budgetContribution,r.installation,r.operation,r.serviceClearanceAdmission,r.modelDownloadEnabled].every(v=>v===false)&&r.visual==='HOLD';
export type ArchiveInput=Readonly<{descriptor:Uint8Array;archive:Uint8Array}>;
/** Archive exact identity BEFORE any ZIP parse; extract only four pinned members,
 * never enumerate/render or expose other archive content. Frozen metadata verifier
 * independently verifies all six original bytes again. */
export async function openArchiveReferenceLease(id:ArchiveReservation,input:ArchiveInput,scope:ArchiveReadScope,read:ArchiveScopeReader,requested:()=>boolean=()=>true):Promise<{ok:true;lease:ArchiveReferenceLease}|{ok:false;reason:'stale'|'source-hold'}>{
 const s=Object.freeze({...scope});const live=()=>{try{return scopeValid(s)&&requested()&&current(s,read);}catch{return false;}};
 if(!live())return{ok:false,reason:'stale'};
 try{
  const p=ARCHIVE_GENERATED_PRIVATE_PINS_V1[id];if(!p||!selected(id))return{ok:false,reason:'source-hold'};
  if(!(input.descriptor instanceof Uint8Array)||!(input.archive instanceof Uint8Array)||input.descriptor.byteLength!==p.descriptor.bytes||input.archive.byteLength!==p.archive.bytes)return{ok:false,reason:'source-hold'};
  const descriptor=Uint8Array.from(input.descriptor),archive=Uint8Array.from(input.archive);
  if(!await matches(descriptor,p.descriptor)||!await matches(archive,p.archive))return{ok:false,reason:'source-hold'};
  if(!live())return{ok:false,reason:'stale'};
  const zip=await JSZip.loadAsync(archive);const files={}as Record<'raw'|'near'|'mid'|'far',Uint8Array>;
  for(const k of ['raw','near','mid','far']as const){
   const spec=p.members[k],file=zip.file(spec.path);if(!file||file.dir||!live())return{ok:false,reason:live()?'source-hold':'stale'};
   if(file.unsafeOriginalName!==undefined&&file.unsafeOriginalName!==spec.path)return{ok:false,reason:'source-hold'};
   const bytes=await file.async('uint8array');if(!live())return{ok:false,reason:'stale'};if(!await matches(bytes,spec.pin))return{ok:false,reason:'source-hold'};files[k]=bytes;
  }
  const evidence:ArchiveEvidence={descriptor,archive,raw:files.raw,near:files.near,mid:files.mid,far:files.far};
  const receipt=await inspectGeneratedArchiveReference(request(id),evidence);
  if(!live())return{ok:false,reason:'stale'};
  if(!receipt.ok||receipt.reservation!==id||!authorityFalse(receipt))return{ok:false,reason:'source-hold'};
  const lease=Object.freeze({scope:'private-archive-metadata-lease-only' as const,receipt});leases.set(lease,{scope:s,id,near:Uint8Array.from(files.near)});return{ok:true,lease};
 }catch{return{ok:false,reason:live()?'source-hold':'stale'};}
}
export const closeArchiveReferenceLease=(l:ArchiveReferenceLease)=>{leases.delete(l);};
export const archiveReferenceLeaseCurrent=(l:ArchiveReferenceLease,read:ArchiveScopeReader)=>{const d=leases.get(l);return !!d&&current(d.scope,read);};
/** Fresh private viewer input only; never on metadata receipt or download path. */
export const copyArchiveReferenceNear=(l:ArchiveReferenceLease,read:ArchiveScopeReader):ArrayBuffer|null=>{const d=leases.get(l);return d&&current(d.scope,read)?Uint8Array.from(d.near).buffer:null;};
type GLBJson={asset:{version:string};nodes?:Array<{name:string;mesh:number;matrix?:unknown;translation?:unknown;rotation?:unknown;scale?:unknown;children?:unknown}>;meshes?:Array<{primitives:Array<{material:number;indices:number;mode?:number;attributes:Record<string,number>}>}>;materials?:Array<{name:string}>;accessors?:Array<{count:number;type:string;componentType:number;bufferView:number;min?:number[];max?:number[];sparse?:unknown}>;buffers?:Array<{byteLength:number;uri?:string}>;bufferViews?:Array<{buffer:number;byteLength:number;byteOffset?:number}>;images?:unknown;extensionsUsed?:unknown;extensionsRequired?:unknown;extensions?:unknown};
const noExternal=(x:unknown):boolean=>x===null||typeof x!=='object'||Object.entries(x).every(([k,v])=>!['uri','images','textures','extensions','extensionsUsed','extensionsRequired','sparse'].includes(k)&&noExternal(v));
/** Independent exact Near binary and resource-closure gate, before GLTFLoader.
 * Exact bytes are mandatory; no external resources or decoder paths. */
export async function verifyArchiveNearSource(id:ArchiveReservation,input:ArrayBuffer):Promise<boolean>{
 try{
  const p=ARCHIVE_GENERATED_PRIVATE_PINS_V1[id],bytes=Uint8Array.from(new Uint8Array(input));if(!p||!await matches(bytes,p.members.near.pin))return false;
  const v=new DataView(bytes.buffer);if(bytes.length<28||v.getUint32(0,true)!==0x46546c67||v.getUint32(4,true)!==2||v.getUint32(8,true)!==bytes.length||v.getUint32(16,true)!==0x4e4f534a)return false;
  const n=v.getUint32(12,true),binAt=20+n;if(n%4||binAt+8>bytes.length||v.getUint32(binAt+4,true)!==0x004e4942)return false;
  const bin=v.getUint32(binAt,true);if(bin%4||binAt+8+bin!==bytes.length)return false;
  const j=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(20,binAt)))as GLBJson;
  if(j.asset?.version!=='2.0'||!noExternal(j)||j.buffers?.length!==1||j.buffers[0]?.byteLength!==bin||!j.bufferViews?.length||!j.accessors?.length||!j.nodes||!j.meshes||!j.materials)return false;
  if(!same(j.nodes.map(x=>x.name),p.nodes)||!same(j.materials.map(x=>x.name),p.materials)||j.meshes.length!==p.nodes.length||j.nodes.some((x,i)=>x.mesh!==i||x.matrix!==undefined||x.translation!==undefined||x.rotation!==undefined||x.scale!==undefined||x.children!==undefined))return false;
  if(j.bufferViews.some(b=>b.buffer!==0||!Number.isSafeInteger(b.byteLength)||b.byteLength<=0||!Number.isSafeInteger(b.byteOffset??0)||(b.byteOffset??0)<0||(b.byteOffset??0)+b.byteLength>bin))return false;
  const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];let tri=0;
  for(const [i,m] of j.meshes.entries()){
   if(m.primitives.length!==1)return false;const q=m.primitives[0]!,a=j.accessors[q.attributes.POSITION!],ix=j.accessors[q.indices];
   if(q.material!==i||(q.mode??4)!==4||!a||a.type!=='VEC3'||a.componentType!==5126||!a.min||!a.max||a.min.length!==3||a.max.length!==3||!ix||ix.type!=='SCALAR'||ix.count%3||ix.count<=0)return false;
   tri+=ix.count/3;for(let k=0;k<3;k++){lo[k]=Math.min(lo[k]!,a.min[k]!);hi[k]=Math.max(hi[k]!,a.max[k]!);}
  }
  return tri===p.triangles&&same([lo,hi],p.bounds);
 }catch{return false;}
}
/** Actual decoded geometry separate from raw metadata/byte identity. */
export function verifyArchiveNearScene(id:ArchiveReservation,root:THREE.Group):boolean{
 try{
  const p=ARCHIVE_GENERATED_PRIVATE_PINS_V1[id];if(!p)return false;root.updateMatrixWorld(true);const nodes:string[]=[],materials:string[]=[];let tri=0;
  root.traverse(o=>{if(o instanceof THREE.Mesh){nodes.push(o.name);if(Array.isArray(o.material))throw Error('multi material');materials.push(o.material.name);tri+=(o.geometry.index?.count??o.geometry.getAttribute('position').count)/3;}});
  const bb=new THREE.Box3().setFromObject(root,true);
  return same(nodes,p.nodes)&&same(materials,p.materials)&&tri===p.triangles&&same([bb.min.toArray(),bb.max.toArray()],p.bounds);
 }catch{return false;}
}
