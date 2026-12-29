import type {FloorplanDocument} from '../types';
import {captureCanonicalDocument,recoverySha} from './a3RecoveryCanonicalSource';
import {buildPlanSvg} from './planSvg';
import {parseDocument} from './storage';
import {prepareContinuationScheduleReferenceZipV2} from './continuationScheduleReferenceZipV2';
import {ORDINARY_CONTINUATION_HOLD_V1} from './continuationScheduleReferenceZipV1';

const PROJECT='fictional-mini-super-hibiki-20261227',LEVEL='level_ground',REVISION='2026-12-27T09:00:00.000Z';
const SOURCE_PIN='4f75a0c03c8c32809a973ccb5f258bdc26f847709778c1661032c82e2081839c';
const ARCHIVE_PIN='555ae7f236df1ddbe1cdda1806076badce754add8a592093fd953ae695df1fef';
const MEMBER_PINS=[
 ['README.txt',645,'664047abbb958625e9b4317ee432e1efb045afbd4a54cf9e404e149b08367465','54ce1f36'],
 ['manifest.json',43502,'82fef6ac72db485e99ffb42dab82c313843e01cba1888af9c478f326a682a33e','ed60f6d7'],
 ['sheets/A-01-Z01.svg',19348,'80fc91346e144c59910bedc22899d81f439ed63ab7370cdca17a462444f619c4','86eacbdd'],
 ['sheets/A-01-O01.svg',25510,'5b394b63a3bd18bdd9cb03d39bc80960240eae73007fb1a4b84d0dd7b9759e77','c2e1f3ac'],
] as const;
const archiveSHA=async(b:Uint8Array)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new Uint8Array(b).buffer)),v=>v.toString(16).padStart(2,'0')).join('');
type Capture=NonNullable<ReturnType<typeof captureCanonicalDocument>>;
const same=(a:Capture|null,b:Capture|null)=>a!==null&&b!==null&&a.canonicalText===b.canonicalText&&a.ownShapeText===b.ownShapeText;
export type HibikiContinuationReferenceSourceOriginV2='initial-restoration'|'confirmed-import'|'confirmed-snapshot-restore';
export type HibikiContinuationReferenceNativeSourceV2=Readonly<{native:FloorplanDocument;capture:Capture;designText:string;origin:HibikiContinuationReferenceSourceOriginV2;epoch:number;rawInput:string|null;revision:string}>;
/** Unlike a neutral walkthrough fingerprint, this comparison excludes ONLY the
 * volatile editor serialization timestamp. It retains view settings and every
 * other canonical field. It never rewrites the authentic source revision. */
export function hibikiContinuationReferenceDesignWithoutUpdatedAtV2(capture:Capture):string|null{
 try{const value=JSON.parse(capture.canonicalText);if(typeof value.updatedAt!=='string')return null;delete value.updatedAt;return JSON.stringify(value);}catch{return null}
}
/** Call only at an actual initial native restoration, approved import, or
 * approved snapshot restoration. No synthetic sample lookup/timestamp rewrite.
 * An imported raw string must independently parse to the supplied native doc. */
export function captureHibikiContinuationReferenceNativeSourceV2(doc:FloorplanDocument,origin:HibikiContinuationReferenceSourceOriginV2,epoch:number,rawInput?:string):HibikiContinuationReferenceNativeSourceV2|null{
 try{
  if(!['initial-restoration','confirmed-import','confirmed-snapshot-restore'].includes(origin)||!Number.isSafeInteger(epoch)||epoch<0||doc?.app!=='floorplan'||doc.version!==4||doc.project.id!==PROJECT||doc.updatedAt!==REVISION||doc.levels.length!==1||doc.levels[0]!.id!==LEVEL)return null;
  if(origin==='confirmed-import'&&(typeof rawInput!=='string'||rawInput.length>2*1024*1024||rawInput.length===0))return null;
  if(origin!=='confirmed-import'&&rawInput!==undefined)return null;
  const capture=captureCanonicalDocument(doc);if(!capture)return null;
  if(rawInput!==undefined){const parsed=parseDocument(rawInput);if(!parsed||!same(capture,captureCanonicalDocument(parsed)))return null;}
  const native=structuredClone(doc),cloned=captureCanonicalDocument(native);
  if(!same(capture,cloned))return null;
  const designText=hibikiContinuationReferenceDesignWithoutUpdatedAtV2(capture);if(!designText)return null;
  return Object.freeze({native,capture,designText,origin,epoch,rawInput:rawInput??null,revision:doc.updatedAt});
 }catch{return null}
}
export type HibikiContinuationReferenceScopeV2=Readonly<{
 source:HibikiContinuationReferenceNativeSourceV2|null;liveDocument:FloorplanDocument;
 owner:object;presentOwner:object;replacementEpoch:number;levelId:string;
 levelGeneration:number;modeGeneration:number;interactionMode:'editing'|'viewing';
 viewMode:string;scopeAllowed:boolean;startAllowed:boolean;
}>;
const hold=(issue:string)=>({ok:false as const,issue});
function sourceCurrent(scope:HibikiContinuationReferenceScopeV2){
 const source=scope.source;
 if(!source||source.epoch!==scope.replacementEpoch||scope.levelId!==LEVEL||scope.viewMode!=='plan'||!scope.scopeAllowed||!same(source.capture,captureCanonicalDocument(source.native)))return false;
 const live=captureCanonicalDocument(scope.liveDocument);
 return !!live&&hibikiContinuationReferenceDesignWithoutUpdatedAtV2(live)===source.designText;
}
/** No full action work until source and current design match. The original ordinary dense HOLD is independently reproduced from authentic revision.
 * No UI may report ready based merely on matching project name/ID. */
export async function inspectHibikiContinuationReferenceEligibilityV2(scope:HibikiContinuationReferenceScopeV2){
 try{
  if(!sourceCurrent(scope)||!scope.source)return hold('source-unconfirmed');
  const source=scope.source;
  const liveBefore=captureCanonicalDocument(scope.liveDocument);
  const c=await recoverySha(source.capture.canonicalText);if(c!==SOURCE_PIN)return hold('source-canonical-not-pinned');
  let held=false;
  try{buildPlanSvg(structuredClone(source.native),{levelId:LEVEL});}catch(e){if(e instanceof Error&&e.message===ORDINARY_CONTINUATION_HOLD_V1)held=true;else return hold('ordinary-plan-other-hold');}
  if(!held)return hold('ordinary-single-sheet-not-held');
  const rawSHA=source.rawInput===null?null:await recoverySha(source.rawInput);
  if(!sourceCurrent(scope)||!same(liveBefore,captureCanonicalDocument(scope.liveDocument)))return hold('stale-source');
  return {ok:true as const,sourceCanonicalSHA256:c,ordinaryHold:ORDINARY_CONTINUATION_HOLD_V1,expectedArchiveSHA256:ARCHIVE_PIN,revision:source.revision,inputRawSHA256:rawSHA,origin:source.origin};
 }catch{return hold('eligibility-hold')}
}
export function sameHibikiContinuationReferenceOwnershipV2(a:HibikiContinuationReferenceScopeV2,b:HibikiContinuationReferenceScopeV2):boolean{
 return a.source===b.source&&a.liveDocument===b.liveDocument&&a.owner===b.owner&&a.presentOwner===b.presentOwner&&a.replacementEpoch===b.replacementEpoch&&a.levelId===b.levelId&&a.levelGeneration===b.levelGeneration&&a.modeGeneration===b.modeGeneration&&a.interactionMode===b.interactionMode&&a.viewMode===b.viewMode&&b.scopeAllowed;
}
export type HibikiContinuationReferenceConsentV2={title:string;message:string;impact:string;recovery:string;tone:'warning';confirmLabel:string};
export type HibikiContinuationReferenceRequestOutcomeV2={state:'saved'|'cancelled'|'hold'|'busy';message:string};
type Prepare=typeof prepareContinuationScheduleReferenceZipV2;
export function createHibikiContinuationReferenceActionControllerV2(deps:{enabled:boolean;readScope:()=>HibikiContinuationReferenceScopeV2;stillLive:(scope:HibikiContinuationReferenceScopeV2)=>boolean;confirm:(copy:HibikiContinuationReferenceConsentV2)=>Promise<boolean>;save:(blob:Blob,filename:string)=>void;prepare?:Prepare}){
 let pending:{cancelled:boolean}|null=null;
 const outcome=(state:HibikiContinuationReferenceRequestOutcomeV2['state'],message:string):HibikiContinuationReferenceRequestOutcomeV2=>({state,message});
 const request=async():Promise<HibikiContinuationReferenceRequestOutcomeV2>=>{
  if(!deps.enabled)return outcome('hold','続き表ZIPは利用できません');
  if(pending)return outcome('busy','続き表ZIPを処理中です');
  const expected=deps.readScope(),source=expected.source;
  if(!source||!expected.startAllowed||!expected.scopeAllowed||!deps.stillLive(expected)||!sourceCurrent(expected))return outcome('hold','元の設計を確認できません');
  const capturedLive=captureCanonicalDocument(expected.liveDocument);
  if(!capturedLive)return outcome('hold','現在の設計を確認できません');
  const token={cancelled:false};pending=token;
  const active=()=>pending===token&&!token.cancelled&&sameHibikiContinuationReferenceOwnershipV2(expected,deps.readScope())&&deps.stillLive(expected)&&sourceCurrent(expected)&&same(capturedLive,captureCanonicalDocument(expected.liveDocument));
  try{
   const eligible=await inspectHibikiContinuationReferenceEligibilityV2(expected);
   if(!eligible.ok||!active())return outcome('hold','元の設計と現在の設計が一致しません');
   if(!deps.readScope().startAllowed)return outcome('hold','他の操作を完了してから再実行してください');
   const accepted=await deps.confirm({title:'全幅続き表ZIPを書き出しますか？',message:'原本の設計と現在の設計の一致を確認しました。本図 A-01 は生成しません。',impact:'ゾーン・開口の続き表のみ保存します（原本更新時刻：'+eligible.revision+'）。',recovery:'通常の書き出し・設計は変更しません。規格適合・施工・申請は未認証です。',tone:'warning',confirmLabel:'続き表ZIPを書き出す'});
   if(!accepted)return outcome('cancelled','続き表ZIPをキャンセルしました');
   if(!active())return outcome('hold','設計または画面が変わりました。保存していません');
   const prepared=await(deps.prepare??prepareContinuationScheduleReferenceZipV2)(source.native,expected.levelId,true);
   if(!active()||!prepared.ok||prepared.archiveSha256!==eligible.expectedArchiveSHA256||prepared.filename!=='A-01-全幅続き表のみ-参考.zip'||prepared.mimeType!=='application/zip'||!prepared.zipCRC32Verified||prepared.primaryPlanRendered||prepared.drawingSetComplete||prepared.publicExport||prepared.physicalAdmission||prepared.jisCertification)return outcome('hold','続き表ZIPの照合に失敗しました。保存していません');
   const m=prepared.manifest;
   if(m.source.documentSHA256!==eligible.sourceCanonicalSHA256||m.source.projectId!==PROJECT||m.source.levelId!==LEVEL||m.source.revision!==eligible.revision||m.primary.file!==null||m.primary.state!=='ordinary-single-sheet-hold'||m.primary.reason!==eligible.ordinaryHold||m.continuationPageCount!==2||m.counts.nativeZones!==9||m.counts.nativeOpenings!==7||m.counts.derivedOpeningReferences!==0||m.primaryPlanRendered||m.drawingSetComplete||m.publicExport||m.physicalAdmission||m.jisCertification||prepared.archive.length!==89453||JSON.stringify(prepared.memberProofs.map(x=>[x.path,x.bytes,x.sha256,x.crc32]))!==JSON.stringify(MEMBER_PINS)||JSON.stringify(prepared.memberNames)!==JSON.stringify(MEMBER_PINS.map(x=>x[0])))return outcome('hold','続き表ZIPの収録内容を確認できません。保存していません');
   if(await archiveSHA(prepared.archive)!==eligible.expectedArchiveSHA256||!active())return outcome('hold','設計または画面が変わりました。保存していません');
   const blob=new Blob([new Uint8Array(prepared.archive)],{type:prepared.mimeType});
   if(!active())return outcome('hold','設計または画面が変わりました。保存していません');
   deps.save(blob,prepared.filename);
   return outcome('saved','全幅続き表ZIPを書き出しました（本図未生成・施工未認証）');
  }catch{return outcome('hold','続き表ZIPを書き出せませんでした')}
  finally{if(pending===token)pending=null}
 };
 return {request,invalidate:()=>{if(pending)pending.cancelled=true;},isPending:()=>pending!==null};
}
