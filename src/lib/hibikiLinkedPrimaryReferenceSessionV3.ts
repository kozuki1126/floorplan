import {captureCanonicalDocument} from './a3RecoveryCanonicalSource';
import {hibikiContinuationReferenceDesignWithoutUpdatedAtV2,inspectHibikiContinuationReferenceEligibilityV2,sameHibikiContinuationReferenceOwnershipV2,type HibikiContinuationReferenceScopeV2,type HibikiContinuationReferenceConsentV2,type HibikiContinuationReferenceRequestOutcomeV2} from './hibikiContinuationReferenceSessionV2';
import {deriveHibikiLinkedPrimaryFreshEvidenceV3,prepareHibikiLinkedPrimaryReferenceZipV3,type HibikiDenseObserverV3,type HibikiLinkedPrimaryRendererV3} from './hibikiLinkedPrimaryReferenceV3';
declare const __FLOORPLAN_PRIVATE_HIBIKI_LINKED_PRIMARY_V3__:boolean|undefined;
export const HIBIKI_LINKED_PRIMARY_PRIVATE_ENABLED_V3=typeof __FLOORPLAN_PRIVATE_HIBIKI_LINKED_PRIMARY_V3__!=='undefined'&&__FLOORPLAN_PRIVATE_HIBIKI_LINKED_PRIMARY_V3__===true;
const ARCHIVE_PIN='c02bc90df4eb4a6f2927a5a25fdb46c1026706e6ffdfc9ba3a68146cd786227f';
const MEMBERS=[
 ['README.txt',427,'d989fb4f0121b126bd3b80f35fc243ff8341410535e0cf2654c6015895af4406','a7503a53'],
 ['manifest.json',52157,'6262b87ca0111305c82e5d632b510587c8d8e42576718b6d41c818d4cb365c4d','15a2dfe5'],
 ['sheets/FP-01.svg',137387,'d2a4486ed577c112e7aaffdaabeff13bc841658b2533b7bf146aa7548272f9ae','098d427b'],
 ['sheets/FP-01-Z01.svg',19475,'aca0260bed132c5a6fe2f69225d48d21e11d954ad2720f3db13c39c3cc8cbd1b','cf6c3d11'],
 ['sheets/FP-01-O01.svg',27925,'e1792003961a17f2ff1d3ed233d840325ccb3b5bc3cba8d413180bc08ac0b27f','f9de06e5'],
] as const;
const sha=async(b:Uint8Array)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new Uint8Array(b).buffer)),v=>v.toString(16).padStart(2,'0')).join('');
const same=(a:ReturnType<typeof captureCanonicalDocument>,b:ReturnType<typeof captureCanonicalDocument>)=>a!==null&&b!==null&&a.canonicalText===b.canonicalText&&a.ownShapeText===b.ownShapeText;
function sourceCurrent(scope:HibikiContinuationReferenceScopeV2){
 const source=scope.source;if(!source||source.epoch!==scope.replacementEpoch||scope.levelId!=='level_ground'||scope.viewMode!=='plan'||!scope.scopeAllowed||!same(source.capture,captureCanonicalDocument(source.native)))return false;
 const live=captureCanonicalDocument(scope.liveDocument);return !!live&&hibikiContinuationReferenceDesignWithoutUpdatedAtV2(live)===source.designText;
}
export type HibikiLinkedPrimaryRuntimeV3={observer:HibikiDenseObserverV3;renderer:HibikiLinkedPrimaryRendererV3};
type Prepare=typeof prepareHibikiLinkedPrimaryReferenceZipV3;
/** Only used by dedicated private App action. Shared panel-level busy lease
 * blocks ordinary export and the existing table-only action in the same tick. */
export function createHibikiLinkedPrimaryReferenceActionControllerV3(deps:{enabled:boolean;readScope:()=>HibikiContinuationReferenceScopeV2;stillLive:(scope:HibikiContinuationReferenceScopeV2)=>boolean;runtime:HibikiLinkedPrimaryRuntimeV3;confirm:(copy:HibikiContinuationReferenceConsentV2)=>Promise<boolean>;save:(blob:Blob,filename:string)=>void;prepare?:Prepare}){
 let pending:{cancelled:boolean}|null=null;
 const outcome=(state:HibikiContinuationReferenceRequestOutcomeV2['state'],message:string):HibikiContinuationReferenceRequestOutcomeV2=>({state,message});
 const request=async():Promise<HibikiContinuationReferenceRequestOutcomeV2>=>{
  if(!deps.enabled)return outcome('hold','平面図・続き表ZIPは利用できません');
  if(pending)return outcome('busy','平面図・続き表ZIPを処理中です');
  const expected=deps.readScope(),source=expected.source;
  if(!source||!expected.startAllowed||!expected.scopeAllowed||!deps.stillLive(expected)||!sourceCurrent(expected))return outcome('hold','元の設計を確認できません');
  const captured=captureCanonicalDocument(expected.liveDocument);if(!captured)return outcome('hold','現在の設計を確認できません');
  const token={cancelled:false};pending=token;
  const active=()=>pending===token&&!token.cancelled&&sameHibikiContinuationReferenceOwnershipV2(expected,deps.readScope())&&deps.stillLive(expected)&&sourceCurrent(expected)&&same(captured,captureCanonicalDocument(expected.liveDocument));
  try{
   const eligible=await inspectHibikiContinuationReferenceEligibilityV2(expected);
   if(!eligible.ok||!active()||!deps.readScope().startAllowed)return outcome('hold','元の設計と現在の設計が一致しません');
   const accepted=await deps.confirm({title:'平面図＋続き表ZIPを書き出しますか？',message:'原本と現在の設計の一致を確認しました。参考本図 FP-01（1:100）と続き表2枚を保存します。',impact:'原本更新時刻：'+eligible.revision+'。通常の単一図面出力は保留のままです。',recovery:'通常の書き出し・設計は変更しません。施工・申請・規格適合は未認証です。',tone:'warning',confirmLabel:'3枚の参考ZIPを書き出す'});
   if(!accepted)return outcome('cancelled','参考ZIPをキャンセルしました');
   if(!active())return outcome('hold','設計または画面が変わりました。保存していません');
   const evidence=await deriveHibikiLinkedPrimaryFreshEvidenceV3(source.native,deps.runtime.observer,true);
   if(!evidence.ok||!active())return outcome('hold','原本の平面描画を確認できません。保存していません');
   const p=await(deps.prepare??prepareHibikiLinkedPrimaryReferenceZipV3)(source.native,evidence.evidence,true,deps.runtime.renderer);
   if(!active()||!p.ok||p.archiveSha256!==ARCHIVE_PIN||p.archive.length!==237931||p.filename!=='FP-01-平面図・続き表-参考.zip'||p.mimeType!=='application/zip'||!p.referencePageSetComplete||!p.primaryReferenceRendered||p.drawingSetComplete||p.publicExport||p.physicalAdmission||p.jisCertification)return outcome('hold','3枚の参考ZIPを照合できません。保存していません');
   const m=p.manifest;
   if(m.source.documentSHA256!==eligible.sourceCanonicalSHA256||m.source.revision!==eligible.revision||m.source.levelId!==expected.levelId||m.primary.sheetNumber!=='FP-01'||m.primary.scale!=='1:100'||m.continuation.length!==2||m.sourceRowCount!==16||m.counts.nativeZones!==9||m.counts.nativeOpenings!==7||m.ordinaryPrimaryHold!==eligible.ordinaryHold||!m.primaryReferenceRendered||!m.referencePageSetComplete||m.drawingSetComplete||m.publicExport||m.physicalAdmission||m.jisCertification||JSON.stringify(p.memberProofs.map(x=>[x.path,x.bytes,x.sha256,x.crc32]))!==JSON.stringify(MEMBERS))return outcome('hold','参考ZIPの収録内容を確認できません。保存していません');
   if(await sha(p.archive)!==ARCHIVE_PIN||!active())return outcome('hold','設計または画面が変わりました。保存していません');
   const blob=new Blob([new Uint8Array(p.archive)],{type:p.mimeType});
   if(!active())return outcome('hold','設計または画面が変わりました。保存していません');
   deps.save(blob,p.filename);return outcome('saved','平面図＋続き表ZIPを書き出しました（参考・施工未認証）');
  }catch{return outcome('hold','平面図・続き表ZIPを書き出せませんでした')}
  finally{if(pending===token)pending=null;}
 };
 return {request,invalidate:()=>{if(pending)pending.cancelled=true;},isPending:()=>pending!==null};
}
