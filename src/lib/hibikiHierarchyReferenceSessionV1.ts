import {captureCanonicalDocument} from './a3RecoveryCanonicalSource';
import {hibikiContinuationReferenceDesignWithoutUpdatedAtV2,inspectHibikiContinuationReferenceEligibilityV2,sameHibikiContinuationReferenceOwnershipV2,type HibikiContinuationReferenceScopeV2,type HibikiContinuationReferenceConsentV2,type HibikiContinuationReferenceRequestOutcomeV2} from './hibikiContinuationReferenceSessionV2';
import {deriveHibikiLinkedPrimaryFreshEvidenceV3,type HibikiDenseObserverV3,type HibikiLinkedPrimaryRendererV3} from './hibikiLinkedPrimaryReferenceV3';
import {prepareHibikiLinkedPrimaryReferenceZipV4,HIBIKI_LINKED_PRIMARY_V4_PINS as g,HIBIKI_LINKED_PRIMARY_V4_MEMBER_PINS as MEMBERS} from './hibikiLinkedPrimaryReferenceV4';
import {prepareHibikiHierarchyReferenceV1} from './hibikiHierarchyReferenceV1';
import {HIBIKI_H1_SOURCE_PINS} from './hibikiHierarchySourceDataV1';
declare const __FLOORPLAN_PRIVATE_HIBIKI_HIERARCHY_V1__:boolean|undefined;
export const HIBIKI_HIERARCHY_PRIVATE_ENABLED_V1=typeof __FLOORPLAN_PRIVATE_HIBIKI_HIERARCHY_V1__!=='undefined'&&__FLOORPLAN_PRIVATE_HIBIKI_HIERARCHY_V1__===true;
const ARCHIVE_PIN=g.newArchive;
const sha=async(b:Uint8Array)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new Uint8Array(b).buffer)),v=>v.toString(16).padStart(2,'0')).join('');
const same=(a:ReturnType<typeof captureCanonicalDocument>,b:ReturnType<typeof captureCanonicalDocument>)=>a!==null&&b!==null&&a.canonicalText===b.canonicalText&&a.ownShapeText===b.ownShapeText;
function sourceCurrent(scope:HibikiContinuationReferenceScopeV2){
 const source=scope.source;if(!source||source.epoch!==scope.replacementEpoch||scope.levelId!=='level_ground'||scope.viewMode!=='plan'||!scope.scopeAllowed||!same(source.capture,captureCanonicalDocument(source.native)))return false;
 const live=captureCanonicalDocument(scope.liveDocument);return !!live&&hibikiContinuationReferenceDesignWithoutUpdatedAtV2(live)===source.designText;
}
export type HibikiLinkedPrimaryRuntimeV4={observer:HibikiDenseObserverV3;renderer:HibikiLinkedPrimaryRendererV3};
type Prepare=typeof prepareHibikiLinkedPrimaryReferenceZipV4;
const H1_ARCHIVE_SHA="a51addebcabdf2d35fc3029cf4c19efaea8938954bba655a6efcf737887b67c5";
const H1_ARCHIVE_BYTES=263567;
const H1_MEMBERS=[
  [
    "README.txt",
    951,
    "317ca5ccc4816731ec495b43031f2d4e01d32f151bded3c88316ad855c64d3ce",
    "75b42c33"
  ],
  [
    "manifest.json",
    77501,
    "2f896f51c4859e3d98edfe4ac5304c7fcbf7de445506787859bb25a2408b73ed",
    "10d9c57a"
  ],
  [
    "sheets/FP-01.svg",
    137155,
    "ea8cacff4a9b3b9ef22b0700359f9b6a896d550ce70a6da10c3dadbccf25e56b",
    "0488ad20"
  ],
  [
    "sheets/FP-01-Z01.svg",
    19475,
    "aca0260bed132c5a6fe2f69225d48d21e11d954ad2720f3db13c39c3cc8cbd1b",
    "cf6c3d11"
  ],
  [
    "sheets/FP-01-O01.svg",
    27925,
    "e1792003961a17f2ff1d3ed233d840325ccb3b5bc3cba8d413180bc08ac0b27f",
    "f9de06e5"
  ]
] as const;

export const HIBIKI_H1_ACTION_FILENAME="FP-01-図面案内-整理参考図-H1.zip";
/** Only used by dedicated private App action. Shared panel-level busy lease
 * blocks ordinary export and the existing table-only action in the same tick. */
export function createHibikiHierarchyReferenceActionControllerV1(deps:{enabled:boolean;readScope:()=>HibikiContinuationReferenceScopeV2;stillLive:(scope:HibikiContinuationReferenceScopeV2)=>boolean;runtime:HibikiLinkedPrimaryRuntimeV4;confirm:(copy:HibikiContinuationReferenceConsentV2)=>Promise<boolean>;save:(blob:Blob,filename:string)=>void;prepare?:Prepare;prepareH1?:typeof prepareHibikiHierarchyReferenceV1}){
 let pending:{cancelled:boolean}|null=null;
 const outcome=(state:HibikiContinuationReferenceRequestOutcomeV2['state'],message:string):HibikiContinuationReferenceRequestOutcomeV2=>({state,message});
 const request=async():Promise<HibikiContinuationReferenceRequestOutcomeV2>=>{
  if(!deps.enabled)return outcome('hold','整理参考図ZIPは利用できません');
  if(pending)return outcome('busy','整理参考図ZIPを処理中です');
  const expected=deps.readScope(),source=expected.source;
  if(!source||!expected.startAllowed||!expected.scopeAllowed||!deps.stillLive(expected)||!sourceCurrent(expected))return outcome('hold','元の設計を確認できません');
  const captured=captureCanonicalDocument(expected.liveDocument);if(!captured)return outcome('hold','現在の設計を確認できません');
  const token={cancelled:false};pending=token;
  const active=()=>pending===token&&!token.cancelled&&sameHibikiContinuationReferenceOwnershipV2(expected,deps.readScope())&&deps.stillLive(expected)&&sourceCurrent(expected)&&same(captured,captureCanonicalDocument(expected.liveDocument));
  try{
   const eligible=await inspectHibikiContinuationReferenceEligibilityV2(expected);
   if(!eligible.ok||!active()||!deps.readScope().startAllowed)return outcome('hold','元の設計と現在の設計が一致しません');
   const accepted=await deps.confirm({title:'整理参考図ZIPを書き出しますか？',message:'原本と現在の設計の一致を確認しました。図面案内と日本語ゾーン表記を整理した参考本図 FP-01（1:100）、原本と同じ続き表2枚（NTS）を別名で保存します。',impact:'原本更新時刻：'+eligible.revision+'。通常の単一図面出力は保留のままです。',recovery:'通常の書き出し・設計、従来の改訂4資料は変更しません。SVG参考図のみ。施工・申請・規格適合は未認証です。',tone:'warning',confirmLabel:'3枚の整理参考ZIPを書き出す'});
   if(!accepted)return outcome('cancelled','参考ZIPをキャンセルしました');
   if(!active())return outcome('hold','設計または画面が変わりました。保存していません');
   const evidence=await deriveHibikiLinkedPrimaryFreshEvidenceV3(source.native,deps.runtime.observer,true);
   if(!evidence.ok||!active())return outcome('hold','原本の平面描画を確認できません。保存していません');
   const p=await(deps.prepare??prepareHibikiLinkedPrimaryReferenceZipV4)(source.native,evidence.evidence,true,deps.runtime.renderer);
   if(!active()||!p.ok||p.archiveSha256!==ARCHIVE_PIN||p.archive.length!==g.archiveBytes||p.filename!==g.filename||p.mimeType!=='application/zip'||!p.referencePageSetComplete||!p.primaryReferenceRendered||p.drawingSetComplete||p.publicExport||p.physicalAdmission||p.jisCertification)return outcome('hold','3枚の参考ZIPを照合できません。保存していません');
   const m=p.manifest;
   if(m.source.documentSHA256!==eligible.sourceCanonicalSHA256||m.source.revision!==eligible.revision||m.source.levelId!==expected.levelId||m.primary.sheetNumber!=='FP-01'||m.primary.scale!=='1:100'||m.profile!=='hibiki-linked-primary-reference-zip-v4'||m.primary.sha256!==g.newPrimary||m.primary.correctedCommonPrefixSHA!==g.newPrefix||m.referenceRevision.number!==4||m.referenceRevision.previousArchiveSHA256!==g.oldArchive||m.continuation.length!==2||m.sourceRowCount!==16||m.counts.nativeZones!==9||m.counts.nativeOpenings!==7||m.ordinaryPrimaryHold!==eligible.ordinaryHold||!m.primaryReferenceRendered||!m.referencePageSetComplete||m.drawingSetComplete||m.publicExport||m.physicalAdmission||m.jisCertification||JSON.stringify(p.memberProofs.map(x=>[x.path,x.bytes,x.sha256,x.crc32]))!==JSON.stringify(MEMBERS))return outcome('hold','参考ZIPの収録内容を確認できません。保存していません');
   if(await sha(p.archive)!==ARCHIVE_PIN||!active())return outcome('hold','設計または画面が変わりました。保存していません');
   // H1 is derived only from freshly produced, fully checked V4 bytes and the
   // same authentic native source; never from a static cached package.
   const h1=await(deps.prepareH1??prepareHibikiHierarchyReferenceV1)(p.archive,source.capture.canonicalText,true);
   if(!h1.ok||!active()||h1.archiveSHA256!==H1_ARCHIVE_SHA||h1.archive.length!==H1_ARCHIVE_BYTES||!h1.referencePageSetComplete||h1.drawingSetComplete||h1.nativePdfProduced||h1.publicExport||h1.physicalAdmission||h1.jisCertification||h1.ordinaryPrimaryHold!==eligible.ordinaryHold)return outcome('hold','整理参考ZIPを照合できません。保存していません');
   if(h1.manifest.sourceV4ArchiveSHA256!==ARCHIVE_PIN||h1.manifest.source.documentSHA256!==eligible.sourceCanonicalSHA256||h1.manifest.source.documentSHA256!==HIBIKI_H1_SOURCE_PINS.sourceCanonicalSHA256||h1.manifest.source.revision!==eligible.revision||h1.manifest.source.levelId!==expected.levelId||h1.manifest.sourceRowCount!==16||h1.manifest.counts.nativeZones!==9||h1.manifest.counts.nativeOpenings!==7||!h1.manifest.unchangedContinuationBytes||!h1.manifest.exactSourceInverse||h1.manifest.geometryOrDimensionsEdited||JSON.stringify(h1.memberProofs.map(x=>[x.path,x.bytes,x.sha256,x.crc32]))!==JSON.stringify(H1_MEMBERS))return outcome('hold','整理参考ZIPの内容を確認できません。保存していません');
   if(await sha(h1.archive)!==H1_ARCHIVE_SHA||!active())return outcome('hold','設計または画面が変わりました。保存していません');
   const blob=new Blob([new Uint8Array(h1.archive)],{type:'application/zip'});
   if(!active())return outcome('hold','設計または画面が変わりました。保存していません');
   deps.save(blob,HIBIKI_H1_ACTION_FILENAME);return outcome('saved','図面案内・整理参考ZIP（SVG）を書き出しました（施工未認証）');
  }catch{return outcome('hold','整理参考図ZIPを書き出せませんでした')}
  finally{if(pending===token)pending=null;}
 };
 return {request,invalidate:()=>{if(pending)pending.cancelled=true;},isPending:()=>pending!==null};
}
