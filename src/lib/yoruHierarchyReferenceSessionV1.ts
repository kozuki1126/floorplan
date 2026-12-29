import type {FloorplanDocument} from '../types';
import {captureCanonicalDocument,recoverySha} from './a3RecoveryCanonicalSource';
import {buildPlanSvg} from './planSvg';
import {parseDocument} from './storage';
import {YORU_HIERARCHY_ORIGINAL_SVG_SHA256,YORU_HIERARCHY_CANONICAL_SHA256} from './a3YoruHierarchyReferenceV1';
import {prepareYoruHierarchyReferenceZipV1,YORU_HIERARCHY_REFERENCE_PIN_V1,YORU_HIERARCHY_ZIP_NAME_V1,YORU_HIERARCHY_MEMBER_NAMES_V1,yoruHierarchyShaBytesV1} from './yoruHierarchyReferenceZipV1';
const PROJECT='business-sample-fictional-ramen-yoru',LEVEL='level_ground',REVISION='2026-12-27T09:45:08.151Z';
type Capture=NonNullable<ReturnType<typeof captureCanonicalDocument>>;
const same=(a:Capture|null,b:Capture|null)=>a!==null&&b!==null&&a.canonicalText===b.canonicalText&&a.ownShapeText===b.ownShapeText;
export type YoruHierarchyReferenceSourceOriginV1='initial-restoration'|'confirmed-import'|'confirmed-snapshot-restore';
export type YoruHierarchyReferenceNativeSourceV1=Readonly<{native:FloorplanDocument;capture:Capture;designText:string;origin:YoruHierarchyReferenceSourceOriginV1;epoch:number;rawInput:string|null;revision:string}>;
/** Exclude ONLY volatile editor updatedAt in current-design comparison.
 * Exact authentic source canonical hash retains original revision and view settings. */
export function yoruHierarchyReferenceDesignWithoutUpdatedAtV1(capture:Capture):string|null{
 try{const v=JSON.parse(capture.canonicalText);if(typeof v.updatedAt!=='string')return null;delete v.updatedAt;return JSON.stringify(v);}catch{return null}
}
export function captureYoruHierarchyReferenceNativeSourceV1(doc:FloorplanDocument,origin:YoruHierarchyReferenceSourceOriginV1,epoch:number,rawInput?:string):YoruHierarchyReferenceNativeSourceV1|null{
 try{
  if(!['initial-restoration','confirmed-import','confirmed-snapshot-restore'].includes(origin)||!Number.isSafeInteger(epoch)||epoch<0||doc?.app!=='floorplan'||doc.version!==4||doc.project.id!==PROJECT||doc.updatedAt!==REVISION||doc.levels.length!==1||doc.levels[0]!.id!==LEVEL)return null;
  if(origin==='confirmed-import'&&(typeof rawInput!=='string'||rawInput.length>2*1024*1024||rawInput.length===0))return null;
  if(origin!=='confirmed-import'&&rawInput!==undefined)return null;
  const capture=captureCanonicalDocument(doc);if(!capture)return null;
  if(rawInput!==undefined){const parsed=parseDocument(rawInput);if(!parsed||!same(capture,captureCanonicalDocument(parsed)))return null;}
  const native=structuredClone(doc);if(!same(capture,captureCanonicalDocument(native)))return null;
  const designText=yoruHierarchyReferenceDesignWithoutUpdatedAtV1(capture);if(!designText)return null;
  return Object.freeze({native,capture,designText,origin,epoch,rawInput:rawInput??null,revision:doc.updatedAt});
 }catch{return null;}
}
export type YoruHierarchyReferenceScopeV1=Readonly<{source:YoruHierarchyReferenceNativeSourceV1|null;liveDocument:FloorplanDocument;owner:object;presentOwner:object;replacementEpoch:number;levelId:string;levelGeneration:number;modeGeneration:number;interactionMode:'editing'|'viewing';viewMode:string;scopeAllowed:boolean;startAllowed:boolean}>;
const hold=(issue:string)=>({ok:false as const,issue});
function sourceCurrent(scope:YoruHierarchyReferenceScopeV1){
 const source=scope.source;
 if(!source||source.epoch!==scope.replacementEpoch||scope.levelId!==LEVEL||scope.viewMode!=='plan'||!scope.scopeAllowed||!same(source.capture,captureCanonicalDocument(source.native)))return false;
 const live=captureCanonicalDocument(scope.liveDocument);return !!live&&yoruHierarchyReferenceDesignWithoutUpdatedAtV1(live)===source.designText;
}
export async function inspectYoruHierarchyReferenceEligibilityV1(scope:YoruHierarchyReferenceScopeV1){
 try{
  if(!sourceCurrent(scope)||!scope.source)return hold('source-unconfirmed');
  const source=scope.source,liveBefore=captureCanonicalDocument(scope.liveDocument);
  const c=await recoverySha(source.capture.canonicalText);if(c!==YORU_HIERARCHY_CANONICAL_SHA256)return hold('source-canonical-not-pinned');
  const ordinary=buildPlanSvg(structuredClone(source.native),{levelId:LEVEL,drawingScaleMode:'jis',respectLayerVisibility:false});
  const o=await recoverySha(ordinary);if(o!==YORU_HIERARCHY_ORIGINAL_SVG_SHA256)return hold('source-ordinary-not-pinned');
  const inputRawSHA256=source.rawInput===null?null:await recoverySha(source.rawInput);
  if(!sourceCurrent(scope)||!same(liveBefore,captureCanonicalDocument(scope.liveDocument)))return hold('stale-source');
  return {ok:true as const,sourceCanonicalSHA256:c,sourceOrdinarySHA256:o,expectedReferenceSHA256:YORU_HIERARCHY_REFERENCE_PIN_V1,revision:source.revision,inputRawSHA256,origin:source.origin};
 }catch{return hold('eligibility-hold');}
}
export function sameYoruHierarchyReferenceOwnershipV1(a:YoruHierarchyReferenceScopeV1,b:YoruHierarchyReferenceScopeV1):boolean{
 return a.source===b.source&&a.liveDocument===b.liveDocument&&a.owner===b.owner&&a.presentOwner===b.presentOwner&&a.replacementEpoch===b.replacementEpoch&&a.levelId===b.levelId&&a.levelGeneration===b.levelGeneration&&a.modeGeneration===b.modeGeneration&&a.interactionMode===b.interactionMode&&a.viewMode===b.viewMode&&b.scopeAllowed;
}
export type YoruHierarchyReferenceConsentV1={title:string;message:string;impact:string;recovery:string;tone:'warning';confirmLabel:string};
export type YoruHierarchyReferenceRequestOutcomeV1={state:'saved'|'cancelled'|'hold'|'busy';message:string};
type Prepare=typeof prepareYoruHierarchyReferenceZipV1;
export function createYoruHierarchyReferenceActionControllerV1(deps:{enabled:boolean;readScope:()=>YoruHierarchyReferenceScopeV1;stillLive:(scope:YoruHierarchyReferenceScopeV1)=>boolean;confirm:(copy:YoruHierarchyReferenceConsentV1)=>Promise<boolean>;save:(blob:Blob,filename:string)=>void;prepare?:Prepare}){
 let pending:{cancelled:boolean}|null=null;
 const outcome=(state:YoruHierarchyReferenceRequestOutcomeV1['state'],message:string):YoruHierarchyReferenceRequestOutcomeV1=>({state,message});
 const request=async():Promise<YoruHierarchyReferenceRequestOutcomeV1>=>{
  if(!deps.enabled)return outcome('hold','整理参考図は利用できません');
  if(pending)return outcome('busy','整理参考図を処理中です');
  const expected=deps.readScope(),source=expected.source;
  if(!source||!expected.startAllowed||!expected.scopeAllowed||!deps.stillLive(expected)||!sourceCurrent(expected))return outcome('hold','元の設計を確認できません');
  const captured=captureCanonicalDocument(expected.liveDocument);if(!captured)return outcome('hold','現在の設計を確認できません');
  const token={cancelled:false};pending=token;
  const active=()=>pending===token&&!token.cancelled&&sameYoruHierarchyReferenceOwnershipV1(expected,deps.readScope())&&deps.stillLive(expected)&&sourceCurrent(expected)&&same(captured,captureCanonicalDocument(expected.liveDocument));
  try{
   const eligible=await inspectYoruHierarchyReferenceEligibilityV1(expected);
   if(!eligible.ok||!active()||!deps.readScope().startAllowed)return outcome('hold','元の設計と現在の設計が一致しません');
   const accepted=await deps.confirm({title:'整理参考図ZIPを書き出しますか？',message:'原本と現在の設計の一致を確認しました。5 出入口の平面番号は元図で未表示です。',impact:'A3 1:100の参考SVG・元図・原本記録のみ保存します（原本更新時刻：'+eligible.revision+'）。',recovery:'通常の書き出し・設計は変更しません。ネイティブPDF・施工・申請・規格適合は未認証です。',tone:'warning',confirmLabel:'参考ZIPを書き出す'});
   if(!accepted)return outcome('cancelled','参考ZIPをキャンセルしました');
   if(!active())return outcome('hold','設計または画面が変わりました。保存していません');
   const p=await(deps.prepare??prepareYoruHierarchyReferenceZipV1)(source.native,expected.levelId,true);
   if(!active()||!p.ok||p.filename!==YORU_HIERARCHY_ZIP_NAME_V1||p.mimeType!=='application/zip'||!p.zipCRC32Verified||p.nativePdfProduced||p.ordinarySourceChanged||p.publicExport||p.physicalAdmission||p.jisCertification)return outcome('hold','参考ZIPの照合に失敗しました。保存していません');
   const m=p.manifest;
   if(m.profile!=='yoru-hierarchy-reference-zip-v1'||m.source.projectId!==PROJECT||m.source.levelId!==LEVEL||m.source.revision!==eligible.revision||m.source.canonicalSHA256!==eligible.sourceCanonicalSHA256||m.source.ordinarySvgSHA256!==eligible.sourceOrdinarySHA256||m.reference.svgSHA256!==eligible.expectedReferenceSHA256||m.reference.scale!=='1:100'||!m.referenceSvgOnly||!m.sourceInverseVerified||!m.referenceManifest.inheritedMissingZone5Mark||!m.referenceManifest.missingZone5VisibleScheduleNote||!m.referenceManifest.sourceTitleWarningUnchanged||JSON.stringify(p.memberNames)!==JSON.stringify(YORU_HIERARCHY_MEMBER_NAMES_V1)||p.memberProofs.length!==4||JSON.stringify(p.memberProofs.map(x=>x.path))!==JSON.stringify(YORU_HIERARCHY_MEMBER_NAMES_V1)||p.memberProofs[2]?.sha256!==eligible.sourceOrdinarySHA256||p.memberProofs[3]?.sha256!==eligible.expectedReferenceSHA256)return outcome('hold','参考ZIPの収録内容を確認できません。保存していません');
   if(await yoruHierarchyShaBytesV1(p.archive)!==p.archiveSha256||!active())return outcome('hold','設計または画面が変わりました。保存していません');
   const blob=new Blob([new Uint8Array(p.archive)],{type:p.mimeType});if(!active())return outcome('hold','設計または画面が変わりました。保存していません');
   deps.save(blob,p.filename);return outcome('saved','整理参考図ZIPを書き出しました（施工・申請未認証）');
  }catch{return outcome('hold','整理参考図を書き出せませんでした');}
  finally{if(pending===token)pending=null;}
 };
 return {request,invalidate:()=>{if(pending)pending.cancelled=true;},isPending:()=>pending!==null};
}
