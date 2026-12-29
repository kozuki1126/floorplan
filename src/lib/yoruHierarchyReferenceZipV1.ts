import JSZip from 'jszip';
import type {FloorplanDocument} from '../types';
import {captureCanonicalDocument,recoverySha} from './a3RecoveryCanonicalSource';
import {buildPlanSvg} from './planSvg';
import {deriveA3YoruHierarchyReferenceV1,restoreA3YoruHierarchyReferenceV1,YORU_HIERARCHY_ORIGINAL_SVG_SHA256,YORU_HIERARCHY_CANONICAL_SHA256} from './a3YoruHierarchyReferenceV1';
declare const __FLOORPLAN_PRIVATE_YORU_HIERARCHY_REFERENCE_V1__:boolean|undefined;
export const YORU_HIERARCHY_REFERENCE_ENABLED_V1=typeof __FLOORPLAN_PRIVATE_YORU_HIERARCHY_REFERENCE_V1__!=='undefined'&&__FLOORPLAN_PRIVATE_YORU_HIERARCHY_REFERENCE_V1__===true;
export const YORU_HIERARCHY_REFERENCE_PIN_V1='3c0bd4bb80c8d8a69afd8826854be68491fe69ad760dbf7e84a3b0a5869fd2e4';
export const YORU_HIERARCHY_ZIP_NAME_V1='YORU-FP-01-整理参考図.zip';
export const YORU_HIERARCHY_MEMBER_NAMES_V1=['README.txt','manifest.json','source/YORU-FP-01-original.svg','reference/YORU-FP-01-hierarchy-reference.svg'] as const;
const fail=(issue:string)=>({ok:false as const,issue,nativePdfProduced:false as const,ordinarySourceChanged:false as const,publicExport:false as const,jisCertification:false as const,physicalAdmission:false as const});
const same=(a:ReturnType<typeof captureCanonicalDocument>,b:ReturnType<typeof captureCanonicalDocument>)=>a!==null&&b!==null&&a.canonicalText===b.canonicalText&&a.ownShapeText===b.ownShapeText;
const bytes=(s:string)=>new TextEncoder().encode(s),exact=(a:Uint8Array,b:Uint8Array)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
export const yoruHierarchyShaBytesV1=async(b:Uint8Array)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new Uint8Array(b).buffer)),v=>v.toString(16).padStart(2,'0')).join('');
const crc32Hex=(data:Uint8Array)=>{let c=0xffffffff;for(const b of data){c^=b;for(let j=0;j<8;j++)c=(c>>>1)^((c&1)?0xedb88320:0);}return ((c^0xffffffff)>>>0).toString(16).padStart(8,'0');};
const README='夜凪麺房 FP-01 整理参考図ZIP（試験）\n\nA3 420×297mm・尺度1:100。元の平面図と、ゾーン名称・表・建具表を整理した参考SVGを別名で収録します。\n設計・寸法・識別子・原本の名称／仕様コード・警告は変更していません。5 出入口の平面番号は元図で未表示であり、参照図にも新規追加していません。\n原本ID・数値・仕様コードは付属manifest.jsonに保持します。本ZIPは原本のバックアップではありません。\n通常のSVG/PDF/ZIP出力を置き換えません。ネイティブPDF、JIS適合、施工・申請、実印刷は未認証です。参考用の試作資料です。\n';
/** Pure deterministic source-bound private reference ZIP. No app state writes,
 * no native PDF or ordinary export replacement. The caller must also recheck
 * actual source ownership and consent immediately before save. */
export async function prepareYoruHierarchyReferenceZipV1(nativeSnapshot:FloorplanDocument,levelId:string,enabled=YORU_HIERARCHY_REFERENCE_ENABLED_V1){
 if(enabled!==true)return fail('private-disabled');
 try{
  const before=captureCanonicalDocument(nativeSnapshot);if(!before||levelId!=='level_ground'||nativeSnapshot.project.id!=='business-sample-fictional-ramen-yoru'||nativeSnapshot.updatedAt!=='2026-12-27T09:45:08.151Z'||nativeSnapshot.levels.length!==1||nativeSnapshot.levels[0]?.id!==levelId)return fail('source-contract-hold');
  const clone=structuredClone(nativeSnapshot),captured=captureCanonicalDocument(clone);if(!same(before,captured))return fail('source-clone-hold');
  const current=()=>same(before,captureCanonicalDocument(nativeSnapshot))&&same(captured,captureCanonicalDocument(clone));
  // This is the exact ordinary canonical jsonBlob text, not walkthrough's
  // timestamp/view-normalized source. The authentic source revision is kept.
  const canonical=before.canonicalText;if(await recoverySha(canonical)!==YORU_HIERARCHY_CANONICAL_SHA256||!current())return fail('source-canonical-hold');
  const ordinary=buildPlanSvg(clone,{levelId,drawingScaleMode:'jis',respectLayerVisibility:false});
  if(await recoverySha(ordinary)!==YORU_HIERARCHY_ORIGINAL_SVG_SHA256||!current())return fail('source-ordinary-hold');
  const ref=await deriveA3YoruHierarchyReferenceV1(ordinary,canonical,true);
  if(!ref.ok||!current())return fail('reference-source-hold');
  if(ref.manifest.referenceSvgSHA256!==YORU_HIERARCHY_REFERENCE_PIN_V1||ref.manifest.sourceDocumentSHA256!==YORU_HIERARCHY_CANONICAL_SHA256||ref.manifest.sourceSvgSHA256!==YORU_HIERARCHY_ORIGINAL_SVG_SHA256||ref.manifest.sourceRevision!==clone.updatedAt||ref.manifest.sourceNativeCounts.zones!==5||ref.manifest.sourceNativeCounts.openings!==3||!ref.manifest.inheritedMissingZone5Mark||!ref.manifest.missingZone5VisibleScheduleNote||!ref.manifest.sourceTitleWarningUnchanged||!ref.manifest.inverseSourceByteExact||!ref.manifest.manifestRequired)return fail('reference-contract-hold');
  if(await restoreA3YoruHierarchyReferenceV1(ref.referenceSvg,ref.edits,ref.manifest.referenceSvgSHA256)!==ordinary||!current())return fail('reference-inverse-hold');
  const entries=[{name:YORU_HIERARCHY_MEMBER_NAMES_V1[0],text:README},{name:YORU_HIERARCHY_MEMBER_NAMES_V1[2],text:ordinary},{name:YORU_HIERARCHY_MEMBER_NAMES_V1[3],text:ref.referenceSvg}];
  const payloadProofs:Array<{path:string;bytes:number;sha256:string;crc32:string}>=[];for(const e of entries){const b=bytes(e.text);payloadProofs.push({path:e.name,bytes:b.length,sha256:await shaBytesKeep(b),crc32:crc32Hex(b)});if(!current())return fail('stale-source');}
  const manifest={profile:'yoru-hierarchy-reference-zip-v1',source:{projectId:clone.project.id,levelId,revision:clone.updatedAt,canonicalSHA256:YORU_HIERARCHY_CANONICAL_SHA256,ordinarySvgSHA256:YORU_HIERARCHY_ORIGINAL_SVG_SHA256},reference:{sheetNumber:'FP-01',paperMm:[420,297],scale:'1:100',svgSHA256:YORU_HIERARCHY_REFERENCE_PIN_V1},referenceManifest:ref.manifest,sourceInverseVerified:true,memberProofProfile:'detached-manifest-self-digest-and-crc32-v1',payloadProofs,referenceSvgOnly:true,sourceSnapshotIsNotBackup:true,nativePdfProduced:false,ordinarySourceChanged:false,physicalAdmission:false,jisCertification:false,publicExport:false};
  const members=[entries[0]!,{name:YORU_HIERARCHY_MEMBER_NAMES_V1[1],text:JSON.stringify(manifest,null,2)+'\n'},entries[1]!,entries[2]!];
  if(members.reduce((n,x)=>n+bytes(x.text).length,0)>4*1024*1024)return fail('package-budget-hold');
  const zip=new JSZip(),date=new Date(Date.UTC(1980,0,1)),cfg={date,createFolders:false,unixPermissions:0o100644} as const;
  for(const m of members)zip.file(m.name,bytes(m.text),cfg);
  const archive=await zip.generateAsync({type:'uint8array',compression:'STORE',platform:'UNIX'});
  if(!current()||archive.length===0||archive.length>4*1024*1024)return fail('archive-budget-hold');
  const reopened=await JSZip.loadAsync(archive,{checkCRC32:true});
  if(!current()||Object.keys(reopened.files).join('\n')!==YORU_HIERARCHY_MEMBER_NAMES_V1.join('\n'))return fail('archive-member-hold');
  const memberProofs:Array<{path:string;bytes:number;sha256:string;crc32:string}>=[];
  for(const m of members){const f=reopened.file(m.name);if(!f||f.dir)return fail('archive-member-hold');const restored=await f.async('uint8array'),b=bytes(m.text);if(!exact(restored,b)||!current())return fail('archive-restore-hold');memberProofs.push({path:m.name,bytes:restored.length,sha256:await shaBytesKeep(restored),crc32:crc32Hex(restored)});if(!current())return fail('stale-source');}
  if(memberProofs.filter(x=>x.path!=='manifest.json').some((v,i)=>JSON.stringify(v)!==JSON.stringify(payloadProofs[i])))return fail('archive-proof-hold');
  const archiveSha256=await shaBytesKeep(archive);if(!current())return fail('stale-source');
  return {ok:true as const,terminal:'YORU_HIERARCHY_PRIVATE_REFERENCE_ZIP_ONLY' as const,filename:YORU_HIERARCHY_ZIP_NAME_V1,mimeType:'application/zip' as const,archive,archiveSha256,memberNames:members.map(x=>x.name),memberProofs,zipCRC32Verified:true as const,manifest,nativePdfProduced:false as const,ordinarySourceChanged:false as const,physicalAdmission:false as const,jisCertification:false as const,publicExport:false as const};
 }catch{return fail('hierarchy-reference-zip-hold');}
}
const shaBytesKeep=yoruHierarchyShaBytesV1;
