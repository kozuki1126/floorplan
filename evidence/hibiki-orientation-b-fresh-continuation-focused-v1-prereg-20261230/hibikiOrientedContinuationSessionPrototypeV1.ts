import {captureCanonicalDocument,recoverySha} from './a3RecoveryCanonicalSource';
import {hibikiContinuationReferenceDesignWithoutUpdatedAtV2,sameHibikiContinuationReferenceOwnershipV2,type HibikiContinuationReferenceScopeV2,type HibikiContinuationReferenceConsentV2,type HibikiContinuationReferenceRequestOutcomeV2} from './hibikiContinuationReferenceSessionV2';
import {qualifyHibikiOrientedContinuationTablesV1,HIBIKI_ORIENTED_TABLES_SOURCE_V1 as P} from './hibikiOrientedContinuationTablesV1';
type Scope=HibikiContinuationReferenceScopeV2;
type Source=NonNullable<Scope['source']>;
const same=(a:ReturnType<typeof captureCanonicalDocument>,b:ReturnType<typeof captureCanonicalDocument>)=>a!==null&&b!==null&&a.canonicalText===b.canonicalText&&a.ownShapeText===b.ownShapeText;
function sourceCurrent(scope:Scope):scope is Scope&{source:Source}{
 const s=scope.source;if(!s||s.origin!=='confirmed-import'||typeof s.rawInput!=='string'||s.epoch!==scope.replacementEpoch||s.revision!==P.revision||scope.levelId!==P.levelId||scope.viewMode!=='plan'||!scope.scopeAllowed||!same(s.capture,captureCanonicalDocument(s.native)))return false;
 const live=captureCanonicalDocument(scope.liveDocument);
 // An editor-produced serialization timestamp may be volatile. Do not rewrite
 // the imported native revision. All other canonical design fields must match.
 return !!live&&hibikiContinuationReferenceDesignWithoutUpdatedAtV2(live)===s.designText&&hibikiContinuationReferenceDesignWithoutUpdatedAtV2(s.capture)===s.designText;
}
export async function inspectHibikiOrientedTableEligibilityV1(scope:Scope){
 try{
  if(!sourceCurrent(scope))return {ok:false as const,issue:'confirmed-import-current-hold'};
  const s=scope.source,live=captureCanonicalDocument(scope.liveDocument),raw=s.rawInput!;
  if(await recoverySha(raw)!==P.candidateRawSHA256||await recoverySha(s.capture.canonicalText)!==P.candidateCanonicalSHA256||!sourceCurrent(scope)||!same(live,captureCanonicalDocument(scope.liveDocument)))return {ok:false as const,issue:'candidate-current-hold'};
  return {ok:true as const,sourceCanonicalSHA256:P.candidateCanonicalSHA256,sourceRevision:P.revision,rawSHA256:P.candidateRawSHA256};
 }catch{return {ok:false as const,issue:'candidate-eligibility-hold'}}
}
const FILE='A-01-ひびき市場-冷凍ケース方向修正-続き表のみ-参考.zip';
/** Source-only independent private session; no export panel/App import.
 * Parent must supply the existing ownership/epoch guard and the panel busy lease.
 * Old H1 and original table controller stay untouched. */
export function createHibikiOrientedTableActionControllerV1(deps:{enabled:boolean;readScope:()=>Scope;stillLive:(scope:Scope)=>boolean;confirm:(copy:HibikiContinuationReferenceConsentV2)=>Promise<boolean>;save:(blob:Blob,filename:string)=>void}){
 let pending:{cancelled:boolean}|null=null;
 const result=(state:HibikiContinuationReferenceRequestOutcomeV2['state'],message:string):HibikiContinuationReferenceRequestOutcomeV2=>({state,message});
 async function request():Promise<HibikiContinuationReferenceRequestOutcomeV2>{
  if(!deps.enabled)return result('hold','方向修正・続き表ZIPは利用できません');
  if(pending)return result('busy','方向修正・続き表ZIPを処理中です');
  const expected=deps.readScope();if(!expected.startAllowed||!deps.stillLive(expected)||!sourceCurrent(expected))return result('hold','修正原本と現在設計を確認できません');
  const s=expected.source,before=captureCanonicalDocument(expected.liveDocument);
  const token={cancelled:false};pending=token;
  const active=()=>{const now=deps.readScope();return pending===token&&!token.cancelled&&sameHibikiContinuationReferenceOwnershipV2(expected,now)&&deps.stillLive(expected)&&sourceCurrent(now)&&same(before,captureCanonicalDocument(now.liveDocument));};
  try{
   const eligible=await inspectHibikiOrientedTableEligibilityV1(expected);
   if(!eligible.ok||!active()||!deps.readScope().startAllowed)return result('hold','修正原本を照合できません');
   const accepted=await deps.confirm({title:'方向修正・続き表ZIPを書き出しますか？',message:'確認済みの冷凍ケース方向修正原本から、ゾーン・開口の続き表2枚だけを新たに生成します。本図は出力しません。',impact:'修正原本更新時刻：'+eligible.sourceRevision+'。通常出力の保留は維持します。',recovery:'修正原本・旧H1・通常出力は変更しません。施工・申請・規格適合は未認証です。',tone:'warning',confirmLabel:'方向修正・参考続き表ZIPを書き出す'});
   if(!accepted)return result('cancelled','方向修正・続き表ZIPをキャンセルしました');
   if(!active())return result('hold','設計または画面が変わりました。保存していません');
   const qualified=await qualifyHibikiOrientedContinuationTablesV1(s.native,s.rawInput!,true);
   if(!qualified.ok||!active()||qualified.filename!==FILE||qualified.receipt.sourceCanonicalSHA256!==P.candidateCanonicalSHA256||qualified.receipt.sourceRawSHA256!==P.candidateRawSHA256||qualified.receipt.sourceRevision!==P.revision||!qualified.receipt.repeatGeneratedByteExact||!qualified.receipt.previousH1ArchiveNotUsed||qualified.primaryPlanRendered||qualified.drawingSetComplete||qualified.publicExport||qualified.physicalAdmission||qualified.jisCertification)return result('hold','修正原本の続き表を確認できません。保存していません');
   const blob=new Blob([new Uint8Array(qualified.archive)],{type:'application/zip'});
   if(!active())return result('hold','設計または画面が変わりました。保存していません');
   deps.save(blob,FILE);return result('saved','方向修正・続き表ZIPを書き出しました（本図未生成・施工未認証）');
  }catch{return result('hold','方向修正・続き表ZIPを書き出せませんでした')}
  finally{if(pending===token)pending=null;}
 }
 return {request,invalidate:()=>{if(pending)pending.cancelled=true;},isPending:()=>pending!==null};
}
