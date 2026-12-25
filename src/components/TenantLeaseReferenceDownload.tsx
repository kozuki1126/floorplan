import {useId,useMemo,useRef,useState} from 'react';
import {downloadBlob} from '../lib/exporters';
import {buildTenantLeaseReferenceSvg,type TenantLeaseReferenceResult} from '../lib/tenantLeaseReferenceSvg';
import type {TenantConstraintAuditScene} from '../lib/tenantConstraintAuditV1';
import './TenantFrontageElevationDownload.css'; // shared standalone reference-card treatment

const LABEL='参考・施工申請不可';
const filePart=(id:string)=>id.replace(/[^a-zA-Z0-9_.-]/g,'_').slice(0,64);
type Ready=Extract<TenantLeaseReferenceResult,{ok:true}>&{filename:string};
export type TenantLeaseDownloadResult=Extract<TenantLeaseReferenceResult,{ok:false}>|Ready;
export function prepareTenantLeaseReferenceDownload(scene:TenantConstraintAuditScene):TenantLeaseDownloadResult{
 const r=buildTenantLeaseReferenceSvg(scene);if(!r.ok)return r;
 return {...r,filename:`tenant-lease_${filePart(r.contextId)}_${filePart(scene.activeLevelId)}_A3_1-${r.scale}_${LABEL}.svg`};
}
/** Explicit click only, recompute the live canonical source, never export a stale
 * preview or ordinary plan. An audit HOLD can accompany reference geometry, but
 * is never changed to a no-conflict result. */
export function downloadTenantLeaseReferenceSvg(scene:TenantConstraintAuditScene,save:(blob:Blob,name:string)=>void):TenantLeaseDownloadResult{
 const r=prepareTenantLeaseReferenceDownload(scene);if(r.ok)save(new Blob([r.svg],{type:'image/svg+xml;charset=utf-8'}),r.filename);return r;
}
function holdMessage(r:Extract<TenantLeaseDownloadResult,{ok:false}>):string{
 switch(r.issue){
  case 'not-applicable':return r.reason==='different-level'?'施設参照と現在階が一致しません。':'施設内テナント参照がありません。';
  case 'invalid-context':return '貸区画・共用部の参照データを確認してください。';
  case 'invalid-level':return '階参照または基準FLを確認してください。';
  case 'scale-hold':return 'A3 1:50・1:100・1:200の物理尺度で表示できません。';
  case 'sheet-content-hold':return 'A3 1枚に識別可能な参照形状・一覧を収められないため保留です。';
 }
}
export function TenantLeaseReferenceDownload({scene}:{scene:TenantConstraintAuditScene}){
 const id=useId(),live=useRef(scene);live.current=scene;
 const {context,activeLevelId,levels,fixtures,walls,ceilings,openings}=scene;
 const prepared=useMemo(()=>prepareTenantLeaseReferenceDownload({context,activeLevelId,levels,fixtures,walls,ceilings,openings}),[context,activeLevelId,levels,fixtures,walls,ceilings,openings]);
 const [feedback,setFeedback]=useState<{prepared:TenantLeaseDownloadResult;text:string}|null>(null);
 const save=()=>{try{const result=downloadTenantLeaseReferenceSvg(live.current,downloadBlob);setFeedback({prepared,text:result.ok?'参考SVGの保存を開始しました。':holdMessage(result)});}catch{setFeedback({prepared,text:'参考SVGの保存を開始できませんでした。もう一度お試しください。'});}};
 return <section className="tenant-frontage-svg-download" data-role="tenant-lease-reference-download" data-output-state={prepared.ok?'ready':'hold'} data-audit-state={prepared.ok?prepared.auditState:undefined} aria-label="独立A3貸区画・共用部協議図">
  <h4>貸区画・共用部協議図（A3）</h4>
  <p id={id} className="tenant-frontage-svg-warning">{LABEL}。貸主承認・法令・契約面積・有効通路幅は未確認です。通常平面図・正面展開・数量/費用書類とは別です。</p>
  {prepared.ok?<><p>1:{prepared.scale} ／ 実際のサイズで印刷</p>
   {prepared.omittedUtilityLocationCount>0&&<p>設備引込位置未確認 {prepared.omittedUtilityLocationCount}件：図示せず一覧に記載。</p>}
   {prepared.auditState==='hold'&&<p role="status" className="tenant-context-status">什器参考レビュー計算保留（未検査）。図上干渉なしとはみなしません。協議図は施設参照形状のみです。</p>}</>:<p role="status">{holdMessage(prepared)}（出力なし）</p>}
  <button type="button" className="tenant-context-toggle" aria-describedby={id} disabled={!prepared.ok} onClick={save}>協議図 A3参考SVGを保存</button>
  {feedback?.prepared===prepared&&<p role="status">{feedback.text}</p>}
  {prepared.ok&&<><p>図上の区画 {prepared.leaseReferenceAreaM2} m² ／ 共用 {prepared.commonReferenceAreaM2} m²<br/>契約・内法・売場面積とは別です。</p>
   {prepared.auditState!=='hold'&&<p>什器は図示せず参考レビュー件数のみ記載します。</p>}</>}
 </section>;
}
