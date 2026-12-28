import JSZip from 'jszip';
import {verifyWalkthroughEmbeddedResourcesV4} from './walkthroughEmbeddedResourcesV4';
import type {CgGlbExportOptions,FloorplanDocument} from '../types';
import {MAX_GLB_ASSET_BYTES,validateGlbStructure} from './assetValidation';
import {inspectWalkthroughPlanV1,walkthroughSourceCanonicalV1,type WalkthroughSourceLinkV1} from './walkthroughPlanV1';
import {prepareWalkthroughSidecarDownload,type SidecarOwner,type WalkthroughSidecarRecord} from './walkthroughSidecarSessionV1';

/** Source-only candidate, NOT wired to the current app. New profile, never
 * reinterprets legacy v1, stable v2 or private offline v3. No renderer/job. */
export type PassiveHandoffLeaseV4=Readonly<{document:FloorplanDocument;owner:SidecarOwner;record:WalkthroughSidecarRecord;generation:number;eligible:boolean}>;
export type PassiveHandoffRequestV4=Readonly<{lease:PassiveHandoffLeaseV4;source:WalkthroughSourceLinkV1;options:CgGlbExportOptions}>;
export type PassiveHandoffReceiptV4=Readonly<{request:PassiveHandoffRequestV4;blob:Blob}>;
type Input={issued:PassiveHandoffLeaseV4;getCurrent:()=>PassiveHandoffLeaseV4|null;getEpoch:()=>number;requestFresh: (request:PassiveHandoffRequestV4)=>Promise<PassiveHandoffReceiptV4>};
type Hold={ok:false;issue:'stale'|'source-not-current'|'passive-targetless'|'fresh-cg'|'cg-structure'|'size'|'zip'};
const hold=(issue:Hold['issue']):Hold=>({ok:false,issue});
const obj=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const list=(v:unknown):unknown[]=>Array.isArray(v)?v:[];
const idsEqual=(v:unknown,expected:readonly string[])=>Array.isArray(v)&&v.length===expected.length&&v.every((x,i)=>x===expected[i]);
const sha=async (b:ArrayBuffer)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
const enc=(s:string)=>new TextEncoder().encode(s).buffer;
const options:CgGlbExportOptions=Object.freeze({ceilingPolicy:'include-registered',ceilingSurfacePolicy:'passive-registered-white'});
const README='floorplan 動画制作素材（CG参考・標準白天井）\n設計正本のcanonical参照、現在の別撮影計画、同一出力操作のCG用GLBのみ。\n動画、音声、衝突、扉状態、描画品質、施工は未検証。再生・レンダリングは実施しません。\nsource.canonical.floorplan.json は原本照合用の正規化参照（表示設定と時刻を中立化）、通常設計バックアップではありません。\n';
export function passiveHandoffLeaseCurrentV4(issued:PassiveHandoffLeaseV4,current:PassiveHandoffLeaseV4|null,epoch:number):boolean{
 return current===issued&&issued.eligible&&Number.isSafeInteger(issued.generation)&&issued.generation>=0&&issued.owner.replacementEpoch===epoch&&issued.owner.projectId===issued.document.project.id&&issued.record.plan.source.projectId===issued.owner.projectId;
}
export function passiveTargetIdsV4(document:FloorplanDocument):string[]{
 const def=document.materials.find(x=>x.id==='mat_ceiling_white'&&x.category==='ceiling');
 return def?document.ceilings.filter(c=>c.materialId===def.id).map(c=>c.id):[];
}
function checkMetadata(bytes:ArrayBuffer,doc:FloorplanDocument,targets:string[]){
 const checked=validateGlbStructure(bytes);if(checked.chunkCount!==2||!checked.hasBinaryChunk)return null;
 const j=checked.json,nodes=list(j.nodes),scenes=list(j.scenes),index=j.scene??0;
 if(typeof index!=='number'||!Number.isSafeInteger(index)||index<0||index>=scenes.length)return null;
 const sc=scenes[index];if(!obj(sc)||!Array.isArray(sc.nodes)||sc.nodes.length!==1||typeof sc.nodes[0]!=='number')return null;
 const root=nodes[sc.nodes[0]];if(!obj(root)||root.name!=='Floorplan_DetailedExportModel'||!obj(root.extras))return null;
 const meta=root.extras;if(meta.units!=='meters'||meta.viewportIndependent!==true||meta.exportQuality!=='detailed'||meta.projectName!==doc.project.name||meta.storeType!==doc.project.storeType||meta.importedFixtureCount!==doc.fixtures.length||!obj(meta.cgExport))return null;
 const cg=meta.cgExport,registered=doc.ceilings.map(c=>c.id);
 if(cg.version!==1||cg.ceilingPolicy!=='include-registered'||!idsEqual(cg.registeredCeilingIds,registered)||!idsEqual(cg.includedCeilingIds,registered)||Object.hasOwn(cg,'binarySerializationPolicy')||Object.hasOwn(cg,'tenantAuthoredReference')||!obj(cg.passiveCeiling))return null;
 // First pilot is all registered/builtin Near. No proxy/substitution or unknown boundary admitted by this narrow candidate.
 const pass=cg.passiveCeiling;if(Object.keys(pass).length!==3||pass.policy!=='passive-registered-white'||!idsEqual(pass.changedCeilingIds,targets)||!idsEqual(pass.untouchedCeilingIds,registered.filter(id=>!targets.includes(id))))return null;
 if(nodes.filter(n=>obj(n)&&obj(n.extras)&&Object.hasOwn(n.extras,'cgExport')).length!==1)return null;
 const imported=nodes.filter((n):n is Record<string,unknown>=>obj(n)&&obj(n.extras)&&n.extras.importedAssetTransformAuditVersion==='imported-fixture-transform-v1');
 const seen=new Set<string>();
 for(const node of imported){
  const e=node.extras as Record<string,unknown>,id=e.selectableId;
  if(typeof id!=='string'||seen.has(id)||e.importedAssetVerifiedLod!=='near'||typeof e.importedAssetVerifiedSha256!=='string')return null;
  const f=doc.fixtures.find(x=>x.id===id),t=f&&doc.fixtureTypes.find(x=>x.id===f.fixtureTypeId),a=t&&doc.assets.find(x=>x.id===t.assetModelId);
  if(!f||!a||!a.storageKey.startsWith('builtin:')||e.importedAssetId!==a.id||!a.storageKey.endsWith(e.importedAssetVerifiedSha256.slice(0,12)))return null;
  seen.add(id);
 }
 if(seen.size!==doc.fixtures.length)return null;
 const v=new DataView(bytes),n=v.getUint32(12,true),binOffset=20+n,len=v.getUint32(binOffset,true);
 if(binOffset+8+len!==bytes.byteLength||v.getUint32(binOffset+4,true)!==0x004e4942||len===0)return null;
 const binChunk=bytes.slice(binOffset+8),resources=verifyWalkthroughEmbeddedResourcesV4(j,binChunk);if(!resources)return null;
 return {cg,fixtureCount:seen.size,jsonChunk:bytes.slice(20,20+n),binChunk,resources};
}
/** Narrow passive pilot. Caller must own committed export scope, exclusive
 * token, native snapshot/accepted record and revalidate after every await.
 * Exact request reference is a code boundary, not cryptographic attestation. */
export async function prepareWalkthroughPassiveHandoffV4(input:Input){
 const {issued,getCurrent,getEpoch,requestFresh}=input;
 const active=()=>{try{return passiveHandoffLeaseCurrentV4(issued,getCurrent(),getEpoch());}catch{return false;}};
 if(!active())return hold('stale');
 if(issued.record.sourceState!=='current')return hold('source-not-current');
 const checked=await inspectWalkthroughPlanV1(issued.record.plan,issued.document);
 if(!active())return hold('stale');
 if(!checked.ok||checked.sourceState!=='current')return hold('source-not-current');
 const targets=passiveTargetIdsV4(issued.document);if(!targets.length)return hold('passive-targetless');
 const canon=walkthroughSourceCanonicalV1(issued.document);
 if(!canon)return hold('source-not-current');
 const canonicalBytes=enc(canon);if(await sha(canonicalBytes)!==checked.plan.source.sha256)return hold('source-not-current');
 if(!active())return hold('stale');
 const plan=prepareWalkthroughSidecarDownload(checked.plan,issued.owner,active);
 if(!plan.ok)return hold('stale');
 const planBytes=enc(plan.file.json),readme=enc(README);
 const request:PassiveHandoffRequestV4=Object.freeze({lease:issued,source:Object.freeze({...checked.plan.source}),options});
 let receipt:PassiveHandoffReceiptV4;
 try{receipt=await requestFresh(request);}catch{return hold(active()?'fresh-cg':'stale')}
 if(!active())return hold('stale');
 if(!receipt||receipt.request!==request||!(receipt.blob instanceof Blob)||receipt.blob.size<=0||receipt.blob.size>MAX_GLB_ASSET_BYTES)return hold('fresh-cg');
 let bytes:ArrayBuffer,meta:ReturnType<typeof checkMetadata>;
 try{bytes=await receipt.blob.arrayBuffer();meta=checkMetadata(bytes,issued.document,targets);}catch{return hold(active()?'cg-structure':'stale')}
 if(!active())return hold('stale');
 if(!meta||bytes.byteLength!==receipt.blob.size)return hold('cg-structure');
 if(canonicalBytes.byteLength>2*1024*1024||planBytes.byteLength>512*1024)return hold('size');
 const artifacts=await Promise.all([sha(bytes),sha(meta.jsonChunk),sha(meta.binChunk),sha(canonicalBytes),sha(planBytes),sha(readme)]);
 if(!active())return hold('stale');
 const manifest={
  app:'floorplan-walkthrough-production-package',version:4,scope:'live-passive-editorial-input-only',provenance:'same-live-native-document-passive-cg-request-v1',
  source:checked.plan.source,
  cg:{...meta.cg,importedFixtureCount:meta.fixtureCount},resources:meta.resources,
  coordinates:{profile:'floorplan-plan-mm-local-fl-to-gltf-y-up-m-v1',frontageM:issued.document.project.frontage,depthM:issued.document.project.depth,levels:issued.document.levels.map(x=>({id:x.id,elevationM:x.elevation}))},
  plan:{id:checked.plan.id,frameRate:checked.plan.frameRate,durationSeconds:checked.durationSeconds,shotIds:checked.plan.shots.map(x=>x.id),aspect:checked.plan.aspect},
  files:{scene:{path:'scene.cg.glb',bytes:bytes.byteLength,sha256:artifacts[0],jsonChunkSha256:artifacts[1],binChunkSha256:artifacts[2]},canonical:{path:'source.canonical.floorplan.json',bytes:canonicalBytes.byteLength,sha256:artifacts[3]},sidecar:{path:'walkthrough.floorplan-walkthrough.json',bytes:planBytes.byteLength,sha256:artifacts[4]},readme:{path:'README.txt',bytes:readme.byteLength,sha256:artifacts[5]}},
  limitations:{render:'not-assessed',collision:'not-assessed',doorState:'not-assessed',geometryQuality:'not-assessed',audio:'none',video:'none',canonicalSourceIsNotOriginalBackup:true,stableGlbByteReproducibility:'not-assessed',privatePackagingProps:'not-included'},
  rendererAdmission:false,videoAdmission:false,qualityAdmission:false
 };
 const zip=new JSZip(),date=new Date(Date.UTC(1980,0,1,0,0,0,0)),cfg={date,createFolders:false,unixPermissions:0o100644} as const;
 try{
  zip.file('manifest.json',JSON.stringify(manifest,null,2)+'\n',cfg);
  zip.file('scene.cg.glb',bytes,cfg);
  zip.file('source.canonical.floorplan.json',canonicalBytes,cfg);
  zip.file('walkthrough.floorplan-walkthrough.json',planBytes,cfg);
  zip.file('README.txt',readme,cfg);
  const blob=await zip.generateAsync({type:'blob',compression:'STORE',platform:'UNIX'});
  if(!active())return hold('stale');
  const archiveSha256=await sha(await blob.arrayBuffer());
  if(!active())return hold('stale');
  return {ok:true as const,blob,filename:'walkthrough-production-passive-reference-v4.zip',manifest,archiveSha256,rendererAdmission:false as const,videoAdmission:false as const};
 }catch{return hold(active()?'zip':'stale')}
}
