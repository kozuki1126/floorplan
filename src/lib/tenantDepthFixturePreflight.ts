import {getBuiltinAssetBlob,builtinAssetForPreset,builtinManifestForPreset} from './builtinAssets';
import {authenticateVerifiedNativeAsset} from './verifiedImportRegistry';
import {deriveTenantDepthFixtureAdmission,TENANT_FIXTURE_PILOT,type TenantDepthFixtureSource} from './tenantDepthFixtureAdmission';
import type {TenantDepthConceptSelection} from './tenantDepthConceptAdmission';
import type {TenantFrontageGeometryMaster} from './tenantFrontageGeometry';
type Inputs={source:TenantDepthFixtureSource;master:TenantFrontageGeometryMaster;selection:TenantDepthConceptSelection;aspect:number;fixtureId:string};
type Owned={readonly scope:'authenticated-far-bytes-not-rendered';readonly sha256:string;readonly byteLength:number;take:()=>ArrayBuffer|null;dispose:()=>void};
type Result={ok:false;reason:string}|{ok:true;owned:Owned};
/** Independent preflight only. No GLTF parse, WebGL, scene, ordinary import
 * cache or app state. A subsequent owner must reauthenticate after transfer.
 * Caller current() must guard current inputs/generation and cancellation.
 * Source snapshot and fresh pure admission are independently rechecked. */
export async function prepareTenantDepthFixtureBytes(input:Inputs,current:()=>boolean,signal:AbortSignal):Promise<Result>{
 const hold=(reason:string):Result=>({ok:false,reason});
 const derive=()=>deriveTenantDepthFixtureAdmission(input.source,input.master,input.selection,input.aspect,input.fixtureId);
 let snapshot:string;try{snapshot=JSON.stringify(input);}catch{return hold('fixture-snapshot-hold');}
 const valid=()=>{try{return !signal.aborted&&current()&&JSON.stringify(input)===snapshot&&derive().ok;}catch{return false;}};
 if(!valid())return hold('fixture-preflight-source-hold');
 const p=TENANT_FIXTURE_PILOT;
 const asset=builtinAssetForPreset(p.presetId,p.lod,p.revision),manifest=builtinManifestForPreset(p.presetId,p.lod,p.revision);
 if(!asset||!manifest||manifest.sha256!==p.sha256||manifest.byteLength!==p.byteLength||manifest.presetId!==p.presetId||manifest.lod!==p.lod||manifest.revision!==p.revision||manifest.placementMode!=='floor')return hold('fixture-preflight-registry-hold');
 let buffer:ArrayBuffer|null=null;
 // Pure-data cancellation is synchronous even if underlying read/crypto
 // cannot abort. A late result never becomes available to the caller.
 const clear=()=>{buffer=null;signal.removeEventListener('abort',clear);};
 signal.addEventListener('abort',clear,{once:true});
 try{
  const blob=await getBuiltinAssetBlob(asset.storageKey);if(!valid()||!blob||blob.size!==p.byteLength){clear();return hold('fixture-preflight-read-hold');}
  const bytes=await blob.arrayBuffer();if(!valid()||bytes.byteLength!==p.byteLength){clear();return hold('fixture-preflight-byte-hold');}
  const verified=await authenticateVerifiedNativeAsset(bytes);if(!valid()||!verified||verified.sha256!==p.sha256||verified.byteLength!==p.byteLength||verified.presetId!==p.presetId||verified.lod!==p.lod||verified.revision!==p.revision||verified.placementMode!=='floor'){clear();return hold('fixture-preflight-auth-hold');}
  buffer=bytes;
  const owned:Owned=Object.freeze({scope:'authenticated-far-bytes-not-rendered',sha256:p.sha256,byteLength:p.byteLength,take:()=>{if(!valid()||!buffer){clear();return null;}const result=buffer;clear();return result;},dispose:clear});
  return {ok:true,owned};
 }catch{clear();return hold('fixture-preflight-read-or-auth-hold');}
}
