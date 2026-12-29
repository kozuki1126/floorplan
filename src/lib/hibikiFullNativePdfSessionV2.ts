import {captureCanonicalDocument} from './a3RecoveryCanonicalSource';
import {hibikiContinuationReferenceDesignWithoutUpdatedAtV2,inspectHibikiContinuationReferenceEligibilityV2,sameHibikiContinuationReferenceOwnershipV2,type HibikiContinuationReferenceScopeV2,type HibikiContinuationReferenceConsentV2,type HibikiContinuationReferenceRequestOutcomeV2} from './hibikiContinuationReferenceSessionV2';
import {deriveHibikiLinkedPrimaryFreshEvidenceV3,type HibikiDenseObserverV3,type HibikiLinkedPrimaryRendererV3} from './hibikiLinkedPrimaryReferenceV3';
import {prepareHibikiFullNativePdfPackageV2,HIBIKI_FULL_NATIVE_PDF_PACKAGE_V2_PINS as g,HIBIKI_FULL_NATIVE_PDF_MEMBER_PINS_V2 as MEMBERS,HIBIKI_FULL_NATIVE_PRIMARY_REFERENCE_V2 as PRIMARY} from './hibikiFullNativePdfPackageV2';
import {HIBIKI_LINKED_PRIMARY_V4_PINS as oldPin} from './hibikiLinkedPrimaryReferenceV4';
declare const __FLOORPLAN_PRIVATE_HIBIKI_FULL_NATIVE_PDF_V2__:boolean|undefined;
export const HIBIKI_FULL_NATIVE_PDF_PRIVATE_ENABLED_V2=typeof __FLOORPLAN_PRIVATE_HIBIKI_FULL_NATIVE_PDF_V2__!=='undefined'&&__FLOORPLAN_PRIVATE_HIBIKI_FULL_NATIVE_PDF_V2__===true;
const ARCHIVE_PIN=g.archiveSHA256;
const sha=async(b:Uint8Array)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new Uint8Array(b).buffer)),v=>v.toString(16).padStart(2,'0')).join('');
const same=(a:ReturnType<typeof captureCanonicalDocument>,b:ReturnType<typeof captureCanonicalDocument>)=>a!==null&&b!==null&&a.canonicalText===b.canonicalText&&a.ownShapeText===b.ownShapeText;
function sourceCurrent(scope:HibikiContinuationReferenceScopeV2){
 const source=scope.source;if(!source||source.epoch!==scope.replacementEpoch||scope.levelId!=='level_ground'||scope.viewMode!=='plan'||!scope.scopeAllowed||!same(source.capture,captureCanonicalDocument(source.native)))return false;
 const live=captureCanonicalDocument(scope.liveDocument);return !!live&&hibikiContinuationReferenceDesignWithoutUpdatedAtV2(live)===source.designText;
}
export type HibikiLinkedPrimaryRuntimeV4={observer:HibikiDenseObserverV3;renderer:HibikiLinkedPrimaryRendererV3};
type Prepare=typeof prepareHibikiFullNativePdfPackageV2;
/** Only used by dedicated private App action. Shared panel-level busy lease
 * blocks ordinary export and the existing table-only action in the same tick. */
export function createHibikiFullNativePdfActionControllerV2(deps:{enabled:boolean;readScope:()=>HibikiContinuationReferenceScopeV2;stillLive:(scope:HibikiContinuationReferenceScopeV2)=>boolean;runtime:HibikiLinkedPrimaryRuntimeV4;loadFont:(signal:AbortSignal)=>Promise<ArrayBuffer>;confirm:(copy:HibikiContinuationReferenceConsentV2)=>Promise<boolean>;save:(blob:Blob,filename:string)=>void;prepare?:Prepare}){
 let pending:{cancelled:boolean;abort:AbortController}|null=null;
 const outcome=(state:HibikiContinuationReferenceRequestOutcomeV2['state'],message:string):HibikiContinuationReferenceRequestOutcomeV2=>({state,message});
 const request=async():Promise<HibikiContinuationReferenceRequestOutcomeV2>=>{
  if(!deps.enabled)return outcome('hold','平面図・続き表ZIPは利用できません');
  if(pending)return outcome('busy','平面図・続き表ZIPを処理中です');
  const expected=deps.readScope(),source=expected.source;
  if(!source||!expected.startAllowed||!expected.scopeAllowed||!deps.stillLive(expected)||!sourceCurrent(expected))return outcome('hold','元の設計を確認できません');
  const captured=captureCanonicalDocument(expected.liveDocument);if(!captured)return outcome('hold','現在の設計を確認できません');
  const token={cancelled:false,abort:new AbortController()};pending=token;
  const active=()=>pending===token&&!token.cancelled&&sameHibikiContinuationReferenceOwnershipV2(expected,deps.readScope())&&deps.stillLive(expected)&&sourceCurrent(expected)&&same(captured,captureCanonicalDocument(expected.liveDocument));
  try{
   const eligible=await inspectHibikiContinuationReferenceEligibilityV2(expected);
   if(!eligible.ok||!active()||!deps.readScope().startAllowed)return outcome('hold','元の設計と現在の設計が一致しません');
   const accepted=await deps.confirm({title:'平面図・続き表PDF3枚を書き出しますか？',message:'原本と現在の設計の一致を確認しました。本図PDF（1:100）と続き表PDF2枚（NTS）、原本SVG3枚を参考ZIPに保存します。本図PDFは固定範囲の独立検証済みですが、施工・申請用ではありません。',impact:'原本更新時刻：'+eligible.revision+'。通常の単一図面出力は保留のままです。',recovery:'通常の書き出し・設計は変更しません。施工・申請・規格適合は未認証です。',tone:'warning',confirmLabel:'PDF3枚の参考ZIPを書き出す'});
   if(!accepted)return outcome('cancelled','参考ZIPをキャンセルしました');
   if(!active())return outcome('hold','設計または画面が変わりました。保存していません');
   const evidence=await deriveHibikiLinkedPrimaryFreshEvidenceV3(source.native,deps.runtime.observer,true);
   if(!evidence.ok||!active())return outcome('hold','原本の平面描画を確認できません。保存していません');
   const font=await deps.loadFont(token.abort.signal);if(!active()||token.abort.signal.aborted)return outcome('hold','設計または画面が変わりました。保存していません');
   const p=await(deps.prepare??prepareHibikiFullNativePdfPackageV2)(source.native,evidence.evidence,font,true,deps.runtime.renderer);
   if(!active()||!p.ok||p.archiveSha256!==ARCHIVE_PIN||p.archive.length!==g.archiveBytes||p.filename!==g.filename||!p.primaryNativePdf||p.mimeType!=='application/zip'||!p.referencePageSetComplete||!p.primaryReferenceRendered||p.drawingSetComplete||p.publicExport||p.physicalAdmission||p.jisCertification)return outcome('hold','3枚の参考ZIPを照合できません。保存していません');
   const m=p.manifest;
   if(m.source.documentSHA256!==eligible.sourceCanonicalSHA256||m.source.revision!==eligible.revision||m.source.levelId!==expected.levelId||m.primary.sheetNumber!=='FP-01'||m.primary.scale!=='1:100'||m.profile!=='hibiki-linked-primary-reference-v4-native-all-pdf-v2'||m.primary.sha256!==oldPin.newPrimary||m.primary.correctedCommonPrefixSHA!==oldPin.newPrefix||m.referencePackage.sourceV4ArchiveSHA256!==oldPin.newArchive||!m.referencePackage.primaryNativePdf||m.referencePackage.wholePrimaryReferenceApproved||!m.referencePackage.wholePrimaryPlanNativeImplemented||JSON.stringify(m.referencePackage.nativePrimaryPdf)!==JSON.stringify(PRIMARY)||!m.referencePackage.continuationNativePdf||m.referencePackage.nativeContinuationPdfs.length!==2||m.continuation.length!==2||m.sourceRowCount!==16||m.counts.nativeZones!==9||m.counts.nativeOpenings!==7||m.ordinaryPrimaryHold!==eligible.ordinaryHold||!m.primaryReferenceRendered||!m.referencePageSetComplete||m.drawingSetComplete||m.publicExport||m.physicalAdmission||m.jisCertification||JSON.stringify(p.memberProofs.map(x=>[x.path,x.bytes,x.sha256,x.crc32]))!==JSON.stringify(MEMBERS))return outcome('hold','参考ZIPの収録内容を確認できません。保存していません');
   if(await sha(p.archive)!==ARCHIVE_PIN||!active())return outcome('hold','設計または画面が変わりました。保存していません');
   const blob=new Blob([new Uint8Array(p.archive)],{type:p.mimeType});
   if(!active())return outcome('hold','設計または画面が変わりました。保存していません');
   deps.save(blob,p.filename);return outcome('saved','本図・続き表PDF3枚ZIPを書き出しました（参考・施工未認証）');
  }catch{return outcome('hold','平面図・続き表ZIPを書き出せませんでした')}
  finally{if(pending===token)pending=null;}
 };
 return {request,invalidate:()=>{if(pending){pending.cancelled=true;pending.abort.abort();}},isPending:()=>pending!==null};
}
