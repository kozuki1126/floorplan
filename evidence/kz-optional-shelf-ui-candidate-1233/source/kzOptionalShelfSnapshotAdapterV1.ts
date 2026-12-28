import type {FloorplanDocument,Fixture} from '../types';
import {builtinAssetForPreset,builtinManifestForPreset,getBuiltinAssetBlob} from './builtinAssets';
import {A3_RECOVERY_CAPTURE_MAX,captureCanonicalDocument,recoverySha} from './a3RecoveryCanonicalSource';
import {parseDocument} from './storage';
import {walkthroughSourceCanonicalV1} from './walkthroughPlanV1';
import {kzBoardDrawingReference} from './kzBoardDrawingReference';
import {KZ_OPTIONAL_SHELF_SOURCE_V1 as S,inspectKzOptionalShelfPlanningV1,type KzOptionalShelfPlanningRequestV1 as Request,type KzOptionalShelfPlanningResultV1 as Inspection} from './kzOptionalShelfPlanningV1';

export type KzShelfSnapshotSelection={activeLevelId:string;hostIds:[string,string];counts:[[number,number],[number,number]];axis:'x'|'y';stationMm:number;planningTargetWidthMm:number};
type Host=Request['hosts'][number];
type Issue='invalid-selection'|'invalid-host'|'invalid-assignment'|'missing-shelf-file'|'source-unconfirmed'|'snapshot-parser-mismatch'|'stale-source'|'busy'|'asset-mismatch'|'invalid-route';
const no={nativeAdmission:false,supportAdmission:false,fixtureCreated:false,physicalAdmission:false,rendererAdmission:false,videoAdmission:false,packageAdmission:false} as const;
export type KzShelfSnapshotOutput=typeof no&({state:'hold';issue:Issue}|{state:'reference-result';source:{kind:'current-in-memory-export-format-snapshot-not-import-original';rawNativeSha256:string;canonicalSha256:string;byteLength:number};selection:KzShelfSnapshotSelection;inspection:Extract<Inspection,{ok:true}>});
const hold=(issue:Issue):KzShelfSnapshotOutput=>({...no,state:'hold',issue});
const ID=/^[A-Za-z0-9_.:-]{1,128}$/;
const finiteGrid=(v:unknown,min=-1000000,max=1000000):v is number=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max&&Math.abs(v*10-Math.round(v*10))<=1e-7;
const gridMm=(m:number)=>{const mm=Math.round(m*10000)/10;return finiteGrid(mm)&&mm/1000===m?mm:null;};
const count=(x:unknown):x is number=>typeof x==='number'&&Number.isInteger(x)&&x>=0&&x<=12;
function host(d:FloorplanDocument,f:Fixture,levelId:string):Omit<Host,'front'|'rear'>|null{
 const ms=d.fixtures.filter(x=>x.id===f.id),ls=d.levels.filter(x=>x.id===levelId);
 if(ms.length!==1||ls.length!==1||f.levelId!==levelId||!ID.test(f.id)||f.assetPresetId!==S.hostPresetId||!kzBoardDrawingReference(f,d.fixtureTypes,d.levels.map(x=>x.id),d.assets)?.valid||d.fixtures.some(c=>c.supportFixtureId===f.id)||!Number.isFinite(ls[0]!.height)||ls[0]!.height<1.2)return null;
 const t=d.fixtureTypes.filter(x=>x.id===f.fixtureTypeId),a=builtinAssetForPreset(S.hostPresetId,'near','0.1.0'),m=builtinManifestForPreset(S.hostPresetId,'near','0.1.0');
 if(!a||!m||m.sha256!==S.hostNearSha256||m.byteLength!==S.hostNearBytes||m.placementMode!=='floor'||m.presetId!==S.hostPresetId||m.revision!=='0.1.0'||m.lod!=='near'||m.dimensionsMm.width!==1226||m.dimensionsMm.depth!==876||m.dimensionsMm.height!==1200||t.length!==1)return null;
 const ty=t[0]!,assigned=d.assets.filter(x=>x.id===a.id);
 if(ty.assetModelId!==a.id||ty.manufacturer!==f.manufacturer||ty.model!==f.model||ty.width!==f.width||ty.depth!==f.depth||ty.height!==f.height||assigned.length!==1||d.assets.filter(x=>x.storageKey===a.storageKey).length!==1||assigned[0]!.storageKey!==a.storageKey||assigned[0]!.mimeType!==a.mimeType||assigned[0]!.byteLength!==a.byteLength)return null;
 const x=gridMm(f.x),y=gridMm(f.y),rot=f.rotation;
 if(x===null||y===null||(rot!==0&&rot!==90&&rot!==180&&rot!==270))return null;
 return {fixtureId:f.id,levelId,pose:{xMm:x,yMm:y,rotationDeg:rot,widthMm:1226,depthMm:876,heightMm:1200}};
}
export function kzShelfSnapshotHostChoicesV1(d:FloorplanDocument,levelId:string,selectedId:string):{anchor:Omit<Host,'front'|'rear'>;others:{id:string;label:string}[];axis:'x'|'y'}|null{
 try{
  if(d.app!=='floorplan'||d.version!==4||!ID.test(levelId)||!ID.test(selectedId))return null;
  const f=d.fixtures.find(x=>x.id===selectedId),anchor=f?host(d,f,levelId):null;if(!anchor)return null;
  const axis: 'x'|'y'=anchor.pose.rotationDeg===90||anchor.pose.rotationDeg===270?'x':'y';
  const others=d.fixtures.flatMap(x=>{
   if(x.id===selectedId)return [];
   const q=host(d,x,levelId);if(!q)return [];
   const normal=q.pose.rotationDeg===90||q.pose.rotationDeg===270?'x':'y';if(normal!==axis)return [];
   return [{id:x.id,label:'X '+q.pose.xMm+' / Y '+q.pose.yMm+' mm'}];
  });return {anchor,others,axis};
 }catch{return null;}
}
function admit(d:FloorplanDocument,r:KzShelfSnapshotSelection):Request['hosts']|null{
 try{
  if(!Array.isArray(r.hostIds)||r.hostIds.length!==2||r.hostIds[0]===r.hostIds[1]||!Array.isArray(r.counts)||r.counts.length!==2||r.counts.some(c=>!Array.isArray(c)||c.length!==2||!c.every(count))||r.counts.every(c=>c[0]+c[1]===0)||!finiteGrid(r.stationMm)||!finiteGrid(r.planningTargetWidthMm,1,100000)||!ID.test(d.project.id))return null;
  const a=kzShelfSnapshotHostChoicesV1(d,r.activeLevelId,r.hostIds[0]);if(!a||a.axis!==r.axis||!a.others.some(x=>x.id===r.hostIds[1]))return null;
  const f=d.fixtures.find(x=>x.id===r.hostIds[1]),b=f?host(d,f,r.activeLevelId):null;if(!b)return null;
  return [a.anchor,b].map((h,i)=>({...h,front:{count:r.counts[i]![0],topFlMm:null},rear:{count:r.counts[i]![1],topFlMm:null}})) as Request['hosts'];
 }catch{return null;}
}
function snapshot(d:FloorplanDocument){
 try{const cap=captureCanonicalDocument(d),canonical=walkthroughSourceCanonicalV1(d);if(!cap||canonical===null)return null;const raw=new TextEncoder().encode(cap.canonicalText);if(!raw.length||raw.length>A3_RECOVERY_CAPTURE_MAX)return null;return {text:cap.canonicalText,canonical,raw};}catch{return null;}
}
let lease:symbol|null=null;
/** The shelf is NOT a registered builtin. A real local Blob explicitly chosen
 * by the user is mandatory, and exact byte/hash checks are performed by the
 * pure comparator. Never import its test fixture or fetch an arbitrary file. */
export async function inspectKzShelfSnapshotV1(d:FloorplanDocument,request:KzShelfSnapshotSelection,shelfFile:Blob|null,isCurrent:()=>boolean):Promise<KzShelfSnapshotOutput>{
 if(lease!==null)return hold('busy');
 let current:(()=>boolean)|null=null;
 try{
  if(typeof isCurrent!=='function'||!isCurrent())return hold('stale-source');
  if(!shelfFile||shelfFile.size!==S.shelfNearBytes||typeof shelfFile.arrayBuffer!=='function')return hold('missing-shelf-file');
  const r=JSON.parse(JSON.stringify(request)) as KzShelfSnapshotSelection,hs=admit(d,r);if(!hs)return hold('invalid-host');
  const s=snapshot(d);if(!s)return hold('source-unconfirmed');
  const parsed=parseDocument(s.text),p=parsed?admit(parsed,r):null;
  if(!parsed||walkthroughSourceCanonicalV1(parsed)!==s.canonical||JSON.stringify(p)!==JSON.stringify(hs))return hold('snapshot-parser-mismatch');
  current=()=>{try{const now=snapshot(d);return isCurrent()&&JSON.stringify(request)===JSON.stringify(r)&&now?.text===s.text&&now.canonical===s.canonical;}catch{return false;}};
  if(!current())return hold('stale-source');const mine=Symbol();lease=mine;
  try{
   const rawNativeSha256=await recoverySha(s.text);if(!current())return hold('stale-source');
   const canonicalSha256=await recoverySha(s.canonical);if(!current())return hold('stale-source');
   const asset=builtinAssetForPreset(S.hostPresetId,'near','0.1.0');if(!asset)return hold('invalid-assignment');
   const hostBlob=await getBuiltinAssetBlob(asset.storageKey);if(!current())return hold('stale-source');
   if(!hostBlob||hostBlob.type!=='model/gltf-binary'||hostBlob.size!==S.hostNearBytes)return hold('asset-mismatch');
   const hostNear=new Uint8Array(await hostBlob.arrayBuffer());if(!current())return hold('stale-source');
   const shelfNear=new Uint8Array(await shelfFile.arrayBuffer());if(!current())return hold('stale-source');
   if(shelfNear.byteLength!==S.shelfNearBytes)return hold('asset-mismatch');
   const ref:Request={app:'floorplan-kz-optional-shelf-planning-reference',version:1,source:{projectId:d.project.id,documentVersion:4,profile:'native-v4-scene-no-view-time-sha256-v1',canonicalSha256,rawNativeSha256},shelfSku:S.shelfSku,hosts:hs,route:{axis:r.axis,stationMm:r.stationMm,planningTargetWidthMm:r.planningTargetWidthMm},state:'planning-reference-only'};
   const inspection=await inspectKzOptionalShelfPlanningV1(JSON.stringify(ref),d,{rawNative:s.raw,hostNear,shelfNear});if(!current())return hold('stale-source');
   if(!inspection.ok)return hold(inspection.issue==='asset-mismatch'?'asset-mismatch':inspection.issue==='stale-source'?'stale-source':inspection.issue==='invalid-route'?'invalid-route':'source-unconfirmed');
   return {...no,state:'reference-result',source:{kind:'current-in-memory-export-format-snapshot-not-import-original',canonicalSha256,rawNativeSha256,byteLength:s.raw.length},selection:r,inspection};
  }finally{if(lease===mine)lease=null;}
 }catch{return hold(current&&!current()?'stale-source':'source-unconfirmed');}
}
