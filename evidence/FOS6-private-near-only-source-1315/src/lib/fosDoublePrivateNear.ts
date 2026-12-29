/** Separate unadopted reference proof only. No render root escapes; no ordinary registry,
 * Fast, document, placement, price, support or export admission. No model generation.
 * The shared W900/RCS612N contract's actual normal-registry credential is never forged. */
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {FOS_DOUBLE_PRIVATE_TRIAL as C} from './fosDoublePrivateTrialDescriptor';
import {exactTrialAdmission,nominalTrial,rejectTrialSupport} from './rcs612nTrialContract';
import {assertOpaqueTrialRoles} from './rcs612nTrialRoles';
import {authenticateVerifiedNativeAsset} from './verifiedImportRegistry';
import type {AssetModel,Fixture,FixtureTypeDefinition} from '../types';

type DraftFixture=Omit<Fixture,'shapeKey'>&{shapeKey:string};
export type FosDoublePrivateDraft={readonly fixture:DraftFixture;readonly fixtureType:FixtureTypeDefinition;readonly asset:AssetModel;readonly ownedLevels:readonly string[];readonly fixtures:readonly DraftFixture[]};
const N=C.lods.near;
const TOKEN=C.presetId+'-'+C.revision+'-near-'+N.sha256.slice(0,12);
export const FOS_DOUBLE_PRIVATE_ASSET_ID='private-reference-'+TOKEN;
export const FOS_DOUBLE_PRIVATE_STORAGE_KEY='private-reference:'+TOKEN;
const same=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b);
const sha=async(b:Uint8Array<ArrayBuffer>)=>Array.from(new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
const BOUNDS=Object.freeze([Object.freeze([-.6000000238418579,0,-.4399999976158142]),Object.freeze([.6000000238418579,1.5,.4399999976158142])] as const);
type Reason='invalid-draft'|'invalid-input'|'wrong-length'|'invalid-header'|'crypto-unavailable'|'source-sha256'|'normal-registry-admission-unexpected'|'geometry-or-roles';
const fail=(reason:Reason)=>Object.freeze({ok:false as const,reason});
/** Only metadata consistency of a separate private draft, using the same exact floor trial predicates.
 * Shape is proposed, intentionally not part of ordinary FixtureShapeKey until a distinct future adoption. */
export function validFosDoublePrivateDraft(d:FosDoublePrivateDraft):boolean{
 try{
  const f=d.fixture as unknown as Fixture,fs=d.fixtures as unknown as readonly Fixture[],t=d.fixtureType,a=d.asset;
  return Array.isArray(fs)&&Array.isArray(d.ownedLevels)&&nominalTrial(C,f,d.ownedLevels)&&typeof f.id==='string'&&f.id.trim().length>0&&fs.filter(x=>x.id===f.id).length===1&&fs.find(x=>x.id===f.id)===d.fixture&&!fs.some(x=>x.supportFixtureId===f.id)
   &&f.fixtureTypeId===t.id&&t.manufacturer===C.maker&&t.model===C.model&&t.width===1.2&&t.depth===.88&&t.height===1.5
   &&t.assetModelId===a.id&&a.id===FOS_DOUBLE_PRIVATE_ASSET_ID&&a.storageKey===FOS_DOUBLE_PRIVATE_STORAGE_KEY&&a.byteLength===N.bytes&&a.mimeType==='model/gltf-binary';
 }catch{return false;}
}
export const rejectFosDoublePrivateSupport=(a:DraftFixture,b:DraftFixture)=>rejectTrialSupport(C,a as unknown as Fixture,b as unknown as Fixture);
const dispose=(root:THREE.Group)=>{const gs=new Set<THREE.BufferGeometry>(),ms=new Set<THREE.Material>();root.traverse(o=>{if(o instanceof THREE.Mesh){gs.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])ms.add(m);}});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());};
/** Return no credential or scene, only a scoped measurement receipt. Snapshot input
 * before asynchronous digest. Normal authenticateVerifiedNativeAsset MUST stay null. */
export async function verifyFosDoublePrivateNear(input:Uint8Array|ArrayBuffer,d:FosDoublePrivateDraft){
 if(!validFosDoublePrivateDraft(d))return fail('invalid-draft');
 // Snapshot the identity gate, not a mutable source fixture handle.
 const f=d.fixture as unknown as Fixture;const ft=d.fixtureType;const a=d.asset;const owned=[...d.ownedLevels];const fixtures=d.fixtures as unknown as readonly Fixture[];
 const fixtureId=f.id;
 let draftSnapshot:string;try{draftSnapshot=JSON.stringify(d);}catch{return fail('invalid-draft');}
 const sameDraft=()=>{try{return fixtureId===d.fixture.id&&validFosDoublePrivateDraft(d)&&JSON.stringify(d)===draftSnapshot;}catch{return false;}};
 if(!(input instanceof Uint8Array)&&!(input instanceof ArrayBuffer))return fail('invalid-input');
 const bytes=Uint8Array.from(input instanceof ArrayBuffer?new Uint8Array(input):input);
 if(bytes.length!==N.bytes)return fail('wrong-length');
 const v=new DataView(bytes.buffer);
 if(v.getUint32(0,true)!==0x46546c67||v.getUint32(4,true)!==2||v.getUint32(8,true)!==bytes.length||v.getUint32(12,true)!==5896||v.getUint32(16,true)!==0x4e4f534a||v.getUint32(20+5896,true)!==26280||v.getUint32(24+5896,true)!==0x004e4942)return fail('invalid-header');
 let digest:string;try{digest=await sha(bytes);}catch{return fail('crypto-unavailable');}
 if(digest!==N.sha256)return fail('source-sha256');
 // The shared real admission path stays blocked. No fabricated VerifiedNativeAsset.
 try{
  const normal=await authenticateVerifiedNativeAsset(bytes.buffer);
  if(normal!==null||exactTrialAdmission(C,f,ft,a,normal??undefined,owned,fixtures))return fail('normal-registry-admission-unexpected');
 }catch{return fail('crypto-unavailable');}
 // Do not trust any caller mutation while hashing or loading. Recheck exact draft.
 if(!sameDraft())return fail('invalid-draft');
 let root:THREE.Group|undefined;
 try{
  const gltf=await new Promise<Awaited<ReturnType<GLTFLoader['loadAsync']>>>((resolve,reject)=>new GLTFLoader().parse(bytes.buffer,'',resolve,reject));
  root=gltf.scene;root.updateMatrixWorld(true);assertOpaqueTrialRoles(C,root,'near');
  const bbox=new THREE.Box3().setFromObject(root,true);const min=bbox.min.toArray(),max=bbox.max.toArray();
  // Exact Float32 source coordinates, rather than relaxed catalogue tolerance.
  if(!same([min,max],BOUNDS))return fail('geometry-or-roles');
  let meshes=0,triangles=0;root.traverse(o=>{if(o instanceof THREE.Mesh){meshes++;triangles+=(o.geometry.index?.count??o.geometry.getAttribute('position').count)/3;}});
  if(meshes!==N.draws||triangles!==N.triangles)return fail('geometry-or-roles');
  if(!sameDraft())return fail('invalid-draft');
  const receipt=Object.freeze({scope:'private-unadopted-near-reference-measurement-only' as const,sha256:digest,byteLength:bytes.length,presetId:C.presetId,sourceSKU:C.sku,fixtureId,sourceUrl:C.sourceUrl,sourceArchive:C.sourceArchive,rawReceiptSha256:C.rawReceiptSha256,nominalMm:C.nominalMm,actualGlbBoundsM:BOUNDS,meshes,triangles,visual:'HOLD' as const,adoption:'not-registered' as const,installation:'unverified' as const,support:null,placement:null,normalRegistryAdmission:false,ordinaryExportAdmission:false,fastAdmission:false,automaticPlacement:false,physicalAdmission:false,budgetEffectYen:0,fulfillsDemand:false});
  return Object.freeze({ok:true as const,receipt,copyVerifiedBytes:()=>Uint8Array.from(bytes).buffer});
 }catch{return fail('geometry-or-roles');}finally{if(root)dispose(root);}
}
