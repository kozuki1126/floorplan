import JSZip from 'jszip';
import type {CgGlbExportOptions,FloorplanDocument} from '../types';
import {MAX_GLB_ASSET_BYTES,validateGlbStructure} from './assetValidation';
import {inspectWalkthroughPlanV1,type WalkthroughSourceLinkV1} from './walkthroughPlanV1';
import {WALKTHROUGH_SIDECAR_MAX_BYTES,prepareWalkthroughSidecarDownload,type SidecarOwner,type WalkthroughSidecarRecord} from './walkthroughSidecarSessionV1';

/** W5a: editorial handoff only. No renderer, download, document/history write,
 * external GLB import or service. W5b must bind producer to the existing CG
 * export under its independent committed export-scope lease. */
export const WALKTHROUGH_PRODUCTION_PACKAGE_MAX_BYTES=MAX_GLB_ASSET_BYTES+WALKTHROUGH_SIDECAR_MAX_BYTES+512*1024;
const MANIFEST_MAX=256*1024;
export type WalkthroughPackageLeaseV1=Readonly<{owner:SidecarOwner;document:FloorplanDocument;record:WalkthroughSidecarRecord;eligible:boolean;generation:number}>;
export type WalkthroughPackageCgRequestV1=Readonly<{lease:WalkthroughPackageLeaseV1;source:Readonly<WalkthroughSourceLinkV1>;options:CgGlbExportOptions}>;
/** Returned by the private fresh CG producer, never an import API. An exact
 * request reference is required, but it is not a cryptographic trust token.
 * The caller must not wrap unrelated or historical blobs in a fresh receipt. */
export type WalkthroughPackageCgReceiptV1=Readonly<{request:WalkthroughPackageCgRequestV1;blob:Blob}>;
type Issue='stale-lease'|'source-not-current'|'invalid-policy'|'invalid-sidecar'|'cg-export-failed'|'cg-receipt-mismatch'|'invalid-glb'|'file-size'|'encode-failed';
type Artifact={path:string;bytes:number;sha256:string};
type CgMetadata={version:1;ceilingPolicy:CgGlbExportOptions['ceilingPolicy'];registeredCeilingIds:string[];includedCeilingIds:string[];removedPlanningRows:Array<{zoneId:string;role:'tint'|'kind-surface'}>;importedFixtureCount:number};
export type WalkthroughProductionManifestV1={
 app:'floorplan-walkthrough-production-package';version:1;
 scope:'editorial-production-input-only';provenance:'same-live-native-document-cg-request-v1';
 source:WalkthroughSourceLinkV1;
 cg:CgMetadata;
 coordinates:{profile:'floorplan-plan-mm-local-fl-to-gltf-y-up-m-v1';frontageM:number;depthM:number;levels:Array<{id:string;elevationM:number}>;gltfAxis:'X=planXmm/1000-frontageM/2;Y=levelElevationM+FLmm/1000;Z=planYmm/1000-depthM/2';yaw:'0=-Z;positive=+X';pitch:'positive=+Y'};
 plan:{id:string;durationSeconds:number;frameRate:number;aspect:{width:number;height:number};shotIds:string[]};
 files:{scene:Artifact&{jsonChunkSha256:string;binChunkSha256:string};sidecar:Artifact;readme:Artifact};
 limitations:{render:'not-assessed';collision:'not-assessed';doorState:'not-assessed';geometryQuality:'not-assessed';audio:'none';video:'none';binaryHashScope:'whole-GLB-and-JSON/BIN-chunks-including-materials'};
};
export type WalkthroughProductionPackageResultV1={ok:false;issue:Issue}|{ok:true;blob:Blob;filename:'walkthrough-production.zip';manifest:WalkthroughProductionManifestV1;archiveSha256:string;rendererAdmission:false};
const hold=(issue:Issue):WalkthroughProductionPackageResultV1=>({ok:false,issue});
const obj=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const arr=(v:unknown):unknown[]=>Array.isArray(v)?v:[];
const finite=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v);
const validIndex=(v:unknown,n:number):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=0&&v<n;
const idsEqual=(v:unknown,expected:readonly string[])=>Array.isArray(v)&&v.length===expected.length&&v.every((x,i)=>x===expected[i]);
const sameSource=(a:WalkthroughSourceLinkV1,b:WalkthroughSourceLinkV1)=>a.projectId===b.projectId&&a.documentVersion===b.documentVersion&&a.profile===b.profile&&a.sha256===b.sha256;
const policyValid=(v:unknown):v is CgGlbExportOptions['ceilingPolicy']=>v==='include-registered'||v==='omit-cutaway';
const encode=(s:string)=>new TextEncoder().encode(s).buffer;
const digest=async(b:ArrayBuffer|Uint8Array<ArrayBuffer>)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
const fixedDate=()=>new Date(1980,0,1,0,0,0,0);
const identity=(node:Record<string,unknown>,y:number)=>node.matrix===undefined&&
 (node.translation===undefined?y===0:JSON.stringify(node.translation)===JSON.stringify([0,y,0]))&&
 (node.rotation===undefined||JSON.stringify(node.rotation)===JSON.stringify([0,0,0,1]))&&
 (node.scale===undefined||JSON.stringify(node.scale)===JSON.stringify([1,1,1]));
const validIdList=(xs:readonly string[])=>xs.every(x=>typeof x==='string'&&x.length>0&&x.trim()===x)&&new Set(xs).size===xs.length;

export function walkthroughPackageLeaseIsCurrentV1(issued:WalkthroughPackageLeaseV1,current:WalkthroughPackageLeaseV1|null,replacementEpoch:number):boolean{
 return current===issued&&issued.eligible&&Number.isSafeInteger(issued.generation)&&issued.generation>=0&&Number.isSafeInteger(replacementEpoch)&&replacementEpoch>=0&&
 issued.owner.replacementEpoch===replacementEpoch&&issued.owner.projectId===issued.document.project.id&&issued.record.plan.source.projectId===issued.owner.projectId;
}
type ParsedCg={metadata:CgMetadata;jsonBytes:Uint8Array<ArrayBuffer>;binBytes:Uint8Array<ArrayBuffer>};
/** Structural and metadata admission only. Existing CG producer owns detailed
 * physical/fixture roster checks. Do not claim mesh/collision certification. */
function parseCgArtifact(bytes:ArrayBuffer,document:FloorplanDocument,policy:CgGlbExportOptions['ceilingPolicy']):ParsedCg|null{
 const structure=validateGlbStructure(bytes);if(structure.chunkCount!==2||!structure.hasBinaryChunk)return null;
 const v=new DataView(bytes),jsonLength=v.getUint32(12,true),binOffset=20+jsonLength,binLength=v.getUint32(binOffset,true);
 if(v.getUint32(binOffset+4,true)!==0x004e4942||binLength===0||binOffset+8+binLength!==bytes.byteLength)return null;
 const j=structure.json,nodes=arr(j.nodes),scenes=arr(j.scenes),meshes=arr(j.meshes),accessors=arr(j.accessors);
 if(!validIndex(j.scene??0,scenes.length)||!nodes.length||!meshes.length||!accessors.length)return null;
 const scene=scenes[(j.scene??0) as number];if(!obj(scene)||!Array.isArray(scene.nodes)||scene.nodes.length!==1||!validIndex(scene.nodes[0],nodes.length))return null;
 const rootIndex=scene.nodes[0],root=nodes[rootIndex];
 if(!obj(root)||root.name!=='Floorplan_DetailedExportModel'||!identity(root,0)||!obj(root.extras))return null;
 const meta=root.extras;
 if(meta.units!=='meters'||meta.exportQuality!=='detailed'||meta.viewportIndependent!==true||meta.projectName!==document.project.name||meta.storeType!==document.project.storeType||
 !finite(meta.importedFixtureCount)||!Number.isSafeInteger(meta.importedFixtureCount)||meta.importedFixtureCount<0||meta.importedFixtureCount>document.fixtures.length||!obj(meta.cgExport))return null;
 if(nodes.filter(n=>obj(n)&&obj(n.extras)&&Object.hasOwn(n.extras,'cgExport')).length!==1)return null;
 const cg=meta.cgExport,registered=document.ceilings.map(c=>c.id),included=policy==='include-registered'?registered:[];
 if(cg.version!==1||cg.ceilingPolicy!==policy||!validIdList(registered)||!idsEqual(cg.registeredCeilingIds,registered)||!idsEqual(cg.includedCeilingIds,included)||!Array.isArray(cg.removedPlanningRows))return null;
 const zones=document.zones.map(z=>z.id);if(!validIdList(zones))return null;
 const removed:CgMetadata['removedPlanningRows']=[],pairs=new Set<string>();
 for(const row of cg.removedPlanningRows){
  if(!obj(row)||Object.keys(row).length!==2||typeof row.zoneId!=='string'||!zones.includes(row.zoneId)||(row.role!=='tint'&&row.role!=='kind-surface'))return null;
  const key=JSON.stringify([row.zoneId,row.role]);if(pairs.has(key))return null;pairs.add(key);removed.push({zoneId:row.zoneId,role:row.role});
 }
 if(zones.some(id=>!pairs.has(JSON.stringify([id,'tint']))))return null;
 const levelIds=document.levels.map(l=>l.id);if(!levelIds.length||!validIdList(levelIds)||document.levels.some(l=>!finite(l.elevation)||!finite(l.height)||l.height<=0))return null;
 const childIds=arr(root.children),levelsSeen=new Set<string>();
 for(const id of childIds){
  if(!validIndex(id,nodes.length))return null;
  const child=nodes[id];if(!obj(child))return null;
  const extra=child.extras,levelRoot=typeof child.name==='string'&&child.name.startsWith('Level_Model_');
  if(!obj(extra)||!Object.hasOwn(extra,'levelId')){if(levelRoot)return null;continue;}
  const level=document.levels.find(l=>l.id===extra.levelId);
  if(!level||(Object.hasOwn(extra,'levelElevation')&&extra.levelElevation!==level.elevation))return null;
  // Imported fixture roots are also direct children carrying levelId and
  // levelElevation; they are not level-coordinate roots (actual CG evidence).
  if(!levelRoot)continue;
  if(Object.keys(extra).length!==2||extra.levelElevation!==level.elevation||levelsSeen.has(level.id)||!identity(child,level.elevation))return null;
  levelsSeen.add(level.id);
 }
 if(levelsSeen.size!==levelIds.length)return null;
 // At least one reachable POSITION primitive, reject cyclic/repeated hierarchy
 // and unknown mesh references. This is not a full glTF accessor geometry audit.
 let geometry=false;const stack=[rootIndex],seen=new Set<number>();
 while(stack.length){
  const i=stack.pop()!;if(seen.has(i))return null;seen.add(i);
  const n=nodes[i];if(!obj(n))return null;
  if(n.mesh!==undefined){
   if(!validIndex(n.mesh,meshes.length))return null;const mesh=meshes[n.mesh];if(!obj(mesh)||!Array.isArray(mesh.primitives))return null;
   for(const primitive of mesh.primitives){if(!obj(primitive)||!obj(primitive.attributes)||!validIndex(primitive.attributes.POSITION,accessors.length))continue;
    const position=accessors[primitive.attributes.POSITION];if(obj(position)&&position.type==='VEC3'&&position.componentType===5126&&finite(position.count)&&Number.isSafeInteger(position.count)&&position.count>0)geometry=true;
   }
  }
  if(n.children!==undefined&&!Array.isArray(n.children))return null;
  for(const next of arr(n.children)){if(!validIndex(next,nodes.length))return null;stack.push(next);}
 }
 if(!geometry)return null;
 return {metadata:{version:1,ceilingPolicy:policy,registeredCeilingIds:[...registered],includedCeilingIds:[...included],removedPlanningRows:removed,importedFixtureCount:meta.importedFixtureCount},jsonBytes:new Uint8Array(bytes,20,jsonLength),binBytes:new Uint8Array(bytes,binOffset+8,binLength)};
}
const README='floorplan 動画制作パック（参考）\n\nscene.cg.glb: CG用3Dモデル（m、glTF Y-up）\nwalkthrough.floorplan-walkthrough.json: 別動画計画（mm、秒、階ローカルFL）\nmanifest.json: 原本・ファイルSHA256、天井方針、座標変換\n\n動画・音声は未生成。描画品質、衝突、扉状態、施工は未検証です。BINハッシュは形状・画像等を含む実バイトであり、形状のみの同一性証明ではありません。原本の照合は同じfloorplan設計データを使用してください。\n';

export async function prepareWalkthroughProductionPackageV1(input:{
 issued:WalkthroughPackageLeaseV1;getCurrent:()=>WalkthroughPackageLeaseV1|null;getReplacementEpoch:()=>number;ceilingPolicy:unknown;
 requestFreshCg:(request:WalkthroughPackageCgRequestV1)=>Promise<WalkthroughPackageCgReceiptV1>;
}):Promise<WalkthroughProductionPackageResultV1>{
 const {issued,getCurrent,getReplacementEpoch,requestFreshCg}=input;
 const document=issued.document,record=issued.record,generation=issued.generation,owner={...issued.owner};
 const current=()=>{try{return issued.document===document&&issued.record===record&&issued.generation===generation&&issued.owner.projectId===owner.projectId&&issued.owner.replacementEpoch===owner.replacementEpoch&&walkthroughPackageLeaseIsCurrentV1(issued,getCurrent(),getReplacementEpoch());}catch{return false;}};
 if(!current())return hold('stale-lease');
 const policy=input.ceilingPolicy;if(!policyValid(policy))return hold('invalid-policy');
 if(record.sourceState!=='current'||record.rendererAdmission!==false)return hold('source-not-current');
 if(!finite(document.project.frontage)||document.project.frontage<=0||!finite(document.project.depth)||document.project.depth<=0)return hold('source-not-current');
 let checked:Awaited<ReturnType<typeof inspectWalkthroughPlanV1>>;
 try{checked=await inspectWalkthroughPlanV1(record.plan,document);}catch{return hold(current()?'source-not-current':'stale-lease');}
 if(!current())return hold('stale-lease');
 if(!checked.ok)return hold('invalid-sidecar');
 if(checked.sourceState!=='current'||checked.rendererAdmission!==false||!sameSource(checked.plan.source,record.plan.source))return hold('source-not-current');
 const plan=checked.plan;
 const file=prepareWalkthroughSidecarDownload(plan,owner,current);
 if(!file.ok)return hold(file.issue==='stale-session'?'stale-lease':file.issue==='file-size'?'file-size':'invalid-sidecar');
 if(!current())return hold('stale-lease');
 const planBytes=encode(file.file.json);if(planBytes.byteLength>WALKTHROUGH_SIDECAR_MAX_BYTES)return hold('file-size');
 const request:WalkthroughPackageCgRequestV1=Object.freeze({lease:issued,source:Object.freeze({...plan.source}),options:Object.freeze({ceilingPolicy:policy})});
 let receipt:WalkthroughPackageCgReceiptV1;
 try{receipt=await requestFreshCg(request);}catch{return hold(current()?'cg-export-failed':'stale-lease');}
 if(!current())return hold('stale-lease');
 if(!receipt||receipt.request!==request||!(receipt.blob instanceof Blob))return hold('cg-receipt-mismatch');
 const blob=receipt.blob;if(blob.type!=='model/gltf-binary')return hold('invalid-glb');
 if(blob.size<=0||blob.size>MAX_GLB_ASSET_BYTES)return hold('file-size');
 let bytes:ArrayBuffer,parsed:ParsedCg|null;
 try{bytes=await blob.arrayBuffer();if(!current())return hold('stale-lease');if(bytes.byteLength!==blob.size)return hold('invalid-glb');parsed=parseCgArtifact(bytes,document,policy);}catch{return hold(current()?'invalid-glb':'stale-lease');}
 if(!parsed)return hold('invalid-glb');
 // Reinspect after async producer; pointer checks alone do not excuse an
 // accidental in-place native/record mutation. Never update the accepted plan.
 const sameLiveSource=async()=>{try{const rechecked=await inspectWalkthroughPlanV1(record.plan,document);return current()&&record.sourceState==='current'&&record.rendererAdmission===false&&rechecked.ok&&rechecked.sourceState==='current'&&sameSource(rechecked.plan.source,plan.source)&&JSON.stringify(rechecked.plan)===JSON.stringify(plan);}catch{return false;}};
 if(!await sameLiveSource())return hold(current()?'source-not-current':'stale-lease');
 const readme=encode(README);
 try{
  const [glbSha,jsonSha,binSha,sidecarSha,readmeSha]=await Promise.all([digest(bytes),digest(parsed.jsonBytes),digest(parsed.binBytes),digest(planBytes),digest(readme)]);
  if(!current())return hold('stale-lease');
  const manifest:WalkthroughProductionManifestV1={
   app:'floorplan-walkthrough-production-package',version:1,scope:'editorial-production-input-only',provenance:'same-live-native-document-cg-request-v1',
   source:{...plan.source},cg:parsed.metadata,
   coordinates:{profile:'floorplan-plan-mm-local-fl-to-gltf-y-up-m-v1',frontageM:document.project.frontage,depthM:document.project.depth,levels:document.levels.map(l=>({id:l.id,elevationM:l.elevation})),gltfAxis:'X=planXmm/1000-frontageM/2;Y=levelElevationM+FLmm/1000;Z=planYmm/1000-depthM/2',yaw:'0=-Z;positive=+X',pitch:'positive=+Y'},
   plan:{id:plan.id,durationSeconds:checked.durationSeconds,frameRate:plan.frameRate,aspect:{...plan.aspect},shotIds:plan.shots.map(s=>s.id)},
   files:{scene:{path:'scene.cg.glb',bytes:bytes.byteLength,sha256:glbSha,jsonChunkSha256:jsonSha,binChunkSha256:binSha},sidecar:{path:'walkthrough.floorplan-walkthrough.json',bytes:planBytes.byteLength,sha256:sidecarSha},readme:{path:'README.txt',bytes:readme.byteLength,sha256:readmeSha}},
   limitations:{render:'not-assessed',collision:'not-assessed',doorState:'not-assessed',geometryQuality:'not-assessed',audio:'none',video:'none',binaryHashScope:'whole-GLB-and-JSON/BIN-chunks-including-materials'},
  };
  const manifestBytes=encode(JSON.stringify(manifest,null,2)+'\n');if(manifestBytes.byteLength>MANIFEST_MAX)return hold('file-size');
  const zip=new JSZip(),options={date:fixedDate(),createFolders:false,unixPermissions:0o100644};
  zip.file('manifest.json',manifestBytes,options);zip.file(manifest.files.scene.path,bytes,options);zip.file(manifest.files.sidecar.path,planBytes,options);zip.file(manifest.files.readme.path,readme,options);
  const archiveBytes=await zip.generateAsync({type:'arraybuffer',compression:'STORE',platform:'UNIX'});
  if(!current())return hold('stale-lease');
  if(archiveBytes.byteLength>WALKTHROUGH_PRODUCTION_PACKAGE_MAX_BYTES)return hold('file-size');
  const archiveSha256=await digest(archiveBytes);
  if(!await sameLiveSource())return hold(current()?'source-not-current':'stale-lease');
  if(!current())return hold('stale-lease');
  return {ok:true,blob:new Blob([archiveBytes],{type:'application/zip'}),filename:'walkthrough-production.zip',manifest,archiveSha256,rendererAdmission:false};
 }catch{return hold(current()?'encode-failed':'stale-lease');}
}
