import type {FloorplanDocument} from '../types';
import {builtinAssetForPreset,builtinManifestForPreset,getBuiltinAssetBlob} from './builtinAssets';
import {A3_RECOVERY_CAPTURE_MAX,captureCanonicalDocument,recoverySha} from './a3RecoveryCanonicalSource';
import {parseDocument} from './storage';
import {walkthroughSourceCanonicalV1} from './walkthroughPlanV1';
import {CHECKOUT_REFERENCE_V1,inspectCheckoutSupportPlanningRefV1,type CheckoutSupportPlanningRefV1,type CheckoutSupportPlanningInspectionV1,type CheckoutSurfaceRoleV1} from './checkoutSupportPlanningRefV1';
import hostCatalogText from '../../assets/catalog/storeexpress-61-830-18-1-white-smalltop-open-h1100.json?raw';
import deviceCatalogText from '../../assets/catalog/toshibatec-qt300-15-white-max419.json?raw';

const SOURCE_LABEL='現在図面スナップショット（未保存）' as const;
const SOURCE_KIND='current-in-memory-export-format-snapshot-not-import-original' as const;
type Request={activeLevelId:string;selectedFixtureIds:readonly string[];role:CheckoutSurfaceRoleV1};
type HoldIssue='invalid-selection'|'invalid-host'|'invalid-assignment'|'registry-mismatch'|'source-unconfirmed'|'snapshot-parser-mismatch'|'stale-source'|'busy'|'asset-mismatch';
const unknown={nativeAdmission:false,supportAdmission:false,fixtureCreated:false,physicalAdmission:false,rendererAdmission:false,videoAdmission:false} as const;
type Admission=typeof unknown&({ok:false;issue:HoldIssue}|{ok:true;host:CheckoutSupportPlanningRefV1['host'];hostStorageKey:string;deviceStorageKey:string});
type Output=typeof unknown&({state:'hold';issue:HoldIssue}|{
 state:'reference-result';source:{kind:typeof SOURCE_KIND;label:typeof SOURCE_LABEL;canonicalSha256:string;rawNativeSha256:string;byteLength:number};
 fixtureId:string;levelId:string;role:CheckoutSurfaceRoleV1;poseLocalMm:CheckoutSupportPlanningRefV1['poseLocalMm'];inspection:CheckoutSupportPlanningInspectionV1;
});
const bad=(issue:HoldIssue):Admission=>({...unknown,ok:false,issue});
const hold=(issue:HoldIssue):Output=>({...unknown,state:'hold',issue});
const ID=/^[A-Za-z0-9_.:-]{1,128}$/;
const HOST=CHECKOUT_REFERENCE_V1.host,DEVICE=CHECKOUT_REFERENCE_V1.device;
function exactGridMm(m:number):number|null{
 if(!Number.isFinite(m))return null;
 const units=Math.round(m*10000),mm=units/10;
 return Number.isSafeInteger(units)&&Math.abs(mm)<=1000000&&mm/1000===m?mm:null;
}
function registered(candidate:typeof HOST|typeof DEVICE,mode:'floor'|'surface',dimensions:readonly number[],size:number){
 const manifest=builtinManifestForPreset(candidate.presetId,'near',candidate.revision),asset=builtinAssetForPreset(candidate.presetId,'near',candidate.revision);
 const token=candidate.presetId+'-'+candidate.revision+'-near-'+candidate.nearSha256.slice(0,12);
 if(!manifest||!asset||manifest.presetId!==candidate.presetId||manifest.revision!==candidate.revision||manifest.lod!=='near'||manifest.sha256!==candidate.nearSha256||manifest.byteLength!==size||manifest.placementMode!==mode||manifest.dimensionsMm.width!==dimensions[0]||manifest.dimensionsMm.depth!==dimensions[1]||manifest.dimensionsMm.height!==dimensions[2]||asset.id!=='builtin-'+token||asset.storageKey!=='builtin:'+token||asset.mimeType!=='model/gltf-binary'||asset.byteLength!==size)return null;
 return asset;
}
/** Stronger selected-host assignment admission for App reference use only.
 * Legacy drawing and generic support behavior remain untouched. No bytes loaded. */
export function admitCheckoutSupportSnapshotV1(document:FloorplanDocument,request:Request):Admission{
 try{
  if(document.app!=='floorplan'||document.version!==4||!ID.test(document.project.id)||!ID.test(request.activeLevelId)||request.selectedFixtureIds.length!==1||!ID.test(request.selectedFixtureIds[0]!)||(request.role!=='staff-main-exposed'&&request.role!=='customer-small-top'))return bad('invalid-selection');
  const fMatches=document.fixtures.filter(f=>f.id===request.selectedFixtureIds[0]),levels=document.levels.filter(l=>l.id===request.activeLevelId);
  if(fMatches.length!==1||levels.length!==1)return bad('invalid-selection');
  const f=fMatches[0]!,l=levels[0]!,xMm=exactGridMm(f.x),yMm=exactGridMm(f.y);
  if(f.levelId!==l.id||!Number.isFinite(l.elevation)||!Number.isFinite(l.height)||l.height<=0||f.assetPresetId!==HOST.presetId||f.kind!=='counter'||f.shapeKey!=='checkout-smalltop-open-reference'||f.manufacturer!=='ストア・エキスプレス'||f.model!=='61-830-18-1'||f.sourceUrl!=='https://www.store-express.com/shop/g/g61-830-18-1/'||f.placementMode!=='floor'||f.phase==='demolish'||f.adjustment!==undefined||f.supportFixtureId!==undefined||f.hostWallId!==undefined||f.hostWallSide!==undefined||f.wallMountBaseElevation!==undefined||document.fixtures.some(c=>c.supportFixtureId===f.id)||xMm===null||yMm===null||!Number.isFinite(f.rotation)||f.rotation<0||f.rotation>=360||f.width!==1.2||f.depth!==.6||f.height!==1.1)return bad('invalid-host');
  const host=registered(HOST,'floor',[1200,600,1100],85952),device=registered(DEVICE,'surface',[359,280,419],52540);
  if(!host||!device)return bad('registry-mismatch');
  const ts=document.fixtureTypes.filter(t=>t.id===f.fixtureTypeId);
  if(!f.fixtureTypeId||!ID.test(f.fixtureTypeId)||ts.length!==1)return bad('invalid-assignment');
  const t=ts[0]!;
  if(t.assetModelId!==host.id||t.manufacturer!==f.manufacturer||t.model!==f.model||t.width!==f.width||t.depth!==f.depth||t.height!==f.height)return bad('invalid-assignment');
  const assets=document.assets.filter(a=>a.id===host.id);
  if(assets.length!==1||document.assets.filter(a=>a.storageKey===host.storageKey).length!==1)return bad('invalid-assignment');
  const assigned=assets[0]!;
  if(assigned.storageKey!==host.storageKey||assigned.mimeType!==host.mimeType||assigned.byteLength!==host.byteLength)return bad('invalid-assignment');
  return {...unknown,ok:true,host:{...HOST,fixtureId:f.id,levelId:l.id,pose:{xMm,yMm,rotationDeg:f.rotation,widthMm:1200,depthMm:600,heightMm:1100}},hostStorageKey:host.storageKey,deviceStorageKey:device.storageKey};
 }catch{return bad('invalid-selection');}
}
type Snapshot={text:string;canonical:string;raw:Uint8Array};
/** The raw bytes here are the existing canonical JSON export-format serialization
 * of current in-memory document, not imported-file bytes. No save/download. */
function snapshot(document:FloorplanDocument):Snapshot|null{
 try{
  const captured=captureCanonicalDocument(document),canonical=walkthroughSourceCanonicalV1(document);
  if(!captured||canonical===null)return null;
  const text=captured.canonicalText,raw=new TextEncoder().encode(text);
  if(raw.length===0||raw.length>A3_RECOVERY_CAPTURE_MAX)return null;
  return {text,canonical,raw};
 }catch{return null;}
}
let lease:symbol|null=null;
/** Call only from an explicit verification action. Caller supplies an owner/
 * epoch/selection guard; false or thrown late guard discards all results. This
 * one-lease adapter never starts background work and never mutates a document. */
export async function inspectCheckoutSupportSnapshotV1(document:FloorplanDocument,request:Request,isCurrent:()=>boolean):Promise<Output>{
 if(lease!==null)return hold('busy');
 let current:(()=>boolean)|null=null;
 try{
  if(typeof isCurrent!=='function'||!isCurrent())return hold('stale-source');
  const capturedRequest:Request={activeLevelId:request.activeLevelId,selectedFixtureIds:[...request.selectedFixtureIds],role:request.role};
  const a=admitCheckoutSupportSnapshotV1(document,capturedRequest);if(!a.ok)return hold(a.issue);
  const s=snapshot(document);if(!s)return hold('source-unconfirmed');
  const parsed=parseDocument(s.text);
  if(!parsed||walkthroughSourceCanonicalV1(parsed)!==s.canonical)return hold('snapshot-parser-mismatch');
  // Recheck assigned identity after the strict official parser, not raw metadata alone.
  const b=admitCheckoutSupportSnapshotV1(parsed,capturedRequest);
  if(!b.ok||JSON.stringify(b)!==JSON.stringify(a))return hold('snapshot-parser-mismatch');
  current=()=>{try{
   const now=snapshot(document);
   return isCurrent()&&request.activeLevelId===capturedRequest.activeLevelId&&request.role===capturedRequest.role&&request.selectedFixtureIds.length===1&&request.selectedFixtureIds[0]===capturedRequest.selectedFixtureIds[0]&&now?.text===s.text&&now.canonical===s.canonical;
  }catch{return false;}};
  if(!current())return hold('stale-source');
  const mine=Symbol();lease=mine;
  try{
   const hostCatalog=new TextEncoder().encode(hostCatalogText),deviceCatalog=new TextEncoder().encode(deviceCatalogText);
   if(hostCatalog.length!==15552||deviceCatalog.length!==12890)return hold('asset-mismatch');
   const hostCatalogSha=await recoverySha(hostCatalogText);if(!current())return hold('stale-source');
   const deviceCatalogSha=await recoverySha(deviceCatalogText);if(!current())return hold('stale-source');
   if(hostCatalogSha!==HOST.catalogSha256||deviceCatalogSha!==DEVICE.catalogSha256)return hold('asset-mismatch');
   const rawNativeSha256=await recoverySha(s.text);if(!current())return hold('stale-source');
   const canonicalSha256=await recoverySha(s.canonical);if(!current())return hold('stale-source');
   const hostBlob=await getBuiltinAssetBlob(a.hostStorageKey);if(!current())return hold('stale-source');
   if(!hostBlob||hostBlob.type!=='model/gltf-binary'||hostBlob.size!==85952)return hold('asset-mismatch');
   const hostNear=new Uint8Array(await hostBlob.arrayBuffer());if(!current())return hold('stale-source');
   const deviceBlob=await getBuiltinAssetBlob(a.deviceStorageKey);if(!current())return hold('stale-source');
   if(!deviceBlob||deviceBlob.type!=='model/gltf-binary'||deviceBlob.size!==52540)return hold('asset-mismatch');
   const deviceNear=new Uint8Array(await deviceBlob.arrayBuffer());if(!current())return hold('stale-source');
   const poseLocalMm={centerX:0,centerY:capturedRequest.role==='staff-main-exposed'?-100:200,rotationDeg:0};
   const ref:CheckoutSupportPlanningRefV1={app:'floorplan-checkout-support-planning-reference',version:1,source:{projectId:document.project.id,documentVersion:4,profile:'native-v4-scene-no-view-time-sha256-v1',rawNativeSha256,canonicalSha256},host:a.host,role:capturedRequest.role,device:{...DEVICE,envelopeMm:[359,280,419]},poseLocalMm,state:'planning-reference-only',limits:{load:'unknown',installation:'unknown',operation:'unknown',electrical:'unknown'}};
   const inspection=await inspectCheckoutSupportPlanningRefV1(JSON.stringify(ref),document,{rawNative:s.raw,hostNear,hostCatalog,deviceNear,deviceCatalog});if(!current())return hold('stale-source');
   if(!inspection.ok&&inspection.issue!=='overhang'&&inspection.issue!=='height-outside-level')return hold(inspection.issue==='asset-mismatch'?'asset-mismatch':inspection.issue==='stale-source'?'stale-source':'source-unconfirmed');
   return {...unknown,state:'reference-result',source:{kind:SOURCE_KIND,label:SOURCE_LABEL,canonicalSha256,rawNativeSha256,byteLength:s.raw.length},fixtureId:a.host.fixtureId,levelId:a.host.levelId,role:capturedRequest.role,poseLocalMm,inspection};
  }finally{if(lease===mine)lease=null;}
 }catch{return hold(current&&!current()?'stale-source':'source-unconfirmed');}
}
