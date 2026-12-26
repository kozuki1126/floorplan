import {useMemo,useRef,useState} from 'react';
import type {TenantEvidenceV1,TenantReferenceOwnerV1} from '../types';
import {sanitizeVentilationMountReferencesV1} from '../lib/ventilationMountReferencesV1';
import {
 inspectTenantServiceReferenceLinksV1,sanitizeTenantServiceReferenceLinkV1,
 type TenantServiceReferenceLinkV1,type TenantServiceReferenceReadout,type TenantServiceReferenceIssue,
 type TenantServiceReferenceSceneV1,type TenantAirReturnHandoffReferenceV1,
} from '../lib/tenantServiceReferenceCoordinationV1';
import {
 beginTenantServiceReferenceAuthoringV1,prepareTenantServiceReferenceAuthoringSaveV1,
 type TenantServiceReferenceAuthoringStateV1,type TenantServiceReferenceAuthoringSessionV1,type TenantServiceReferenceAuthoringIssue,
} from '../lib/tenantServiceReferenceAuthoringV1';
import {parseTenantServiceReferenceMetadataV1,sanitizeTenantAirReturnHandoffReferenceV1} from '../lib/tenantServiceReferenceMetadataV1';
import type {TenantServiceReferenceSaveCallbackV1} from '../lib/tenantServiceReferenceCommitV1';
import {buildTenantServiceReferenceAuditCsv} from '../lib/tenantServiceReferenceAuditCsv';
import {downloadBlob} from '../lib/exporters';
import './TenantServiceReferencePanel.css';

const SERVICE_SAVE_NOTICE='参考記録を保存しました（接続未設計）。元に戻すで取り消せます。';
/** Mobile undo guidance is explanatory only; no history action or data write. */
export function TenantServiceSaveNotice({notice}:{notice:string}){
 if(!notice)return null;
 return <><p role="status">{notice}</p>{notice===SERVICE_SAVE_NOTICE&&<p className="tsr-mobile-undo-hint" data-role="tenant-service-mobile-undo-hint">小さい画面では編集パネルを閉じ、画面上部の「元に戻す」で取り消せます。</p>}</>;
}
const owners={landlord:'貸主',tenant:'テナント',shared:'共用',unknown:'所有未確認'} as const;
const utility={power:'電気',water:'給水',drain:'排水',gas:'ガス',exhaust:'排気（一般還気とは別）',refrigerant:'冷媒',data:'通信'} as const;
const status={'reference-only':'参照ID・資料一致（参考）',unknown:'未確認事項あり',stale:'旧参照・再確認', 'needs-confirmation':'参照確認が必要',hold:'確認保留','not-applicable':'現在階の対象外'} as const;
const issues:Record<TenantServiceReferenceIssue,string>={
 'invalid-structure':'形式不正','duplicate-link':'同一参照・ID重複','complexity-limit':'確認上限超過',standalone:'独立店舗','different-level':'別階','invalid-context':'施設参照不正','invalid-level':'階参照不正','foreign-project':'別プロジェクト','foreign-tenant':'別区画','foreign-level':'階不一致',
 'source-missing':'引渡しID未確認','source-ambiguous':'引渡しID重複','source-kind-mismatch':'引渡し種別不一致','invalid-air-return-source':'還気資料不正',
 'target-missing':'対象参照なし','target-ambiguous':'対象ID重複','target-invalid':'対象参照不正','target-host-mismatch':'指定ホスト不一致','mount-hold':'既存GVFR取付参考が保留',
 uncaptured:'参照未記録','fingerprint-mismatch':'参照記録と現状不一致','context-evidence-unknown':'施設出典未確認','handoff-evidence-unknown':'引渡し出典未確認','handoff-location-unknown':'引渡し位置未確認','source-owner-unknown':'引渡し所有未確認','target-owner-unknown':'対象所有未確認','target-evidence-unknown':'対象資料未確認','link-evidence-unknown':'取り合い資料未確認',
};
const authorIssues:Record<TenantServiceReferenceAuthoringIssue,string>={
 'read-only':'閲覧中・編集保護','locked-level':'階ロック','locked-host':'対象ホストロック','invalid-level':'階参照不正','invalid-context':'施設参照不正','other-level':'別階の施設参照','invalid-collection':'既存参照集の形式不正','invalid-id':'参照ID不正','id-conflict':'参照ID重複','complexity-limit':'確認上限超過','stale-session':'編集中に参照条件が変わりました。案を閉じて再入力してください。','invalid-draft':'必須項目未入力／形式不正','identity-changed':'区画・階・ID変更','existing-record-immutable':'既存参照は保持・変更不可','reference-not-ready':'対象参照と現状が不一致','duplicate-link':'同一参照は既に存在します','source-not-verified':'資料・所有・位置の未確認事項があります。候補を記録できません。',
};
export type EvidenceInput={state:''|'unknown'|'reference';label:string;documentRef:string;recordedOn:string};
type OwnerInput=TenantReferenceOwnerV1|'';
export type ServiceDraftInput={
 sourceKind:''|'utility-handoff'|'air-return-handoff';sourceId:string;sourceOwner:OwnerInput;
 targetKind:''|'wall-location-reference'|'opening-location-reference'|'gvfr-mount-reference';targetId:string;hostWallId:string;targetOwner:OwnerInput;
 targetEvidence:EvidenceInput;linkEvidence:EvidenceInput;
};
const blankEvidence=():EvidenceInput=>({state:'',label:'',documentRef:'',recordedOn:''});
export const blankServiceDraft=():ServiceDraftInput=>({sourceKind:'',sourceId:'',sourceOwner:'',targetKind:'',targetId:'',hostWallId:'',targetOwner:'',targetEvidence:blankEvidence(),linkEvidence:blankEvidence()});
const evidence=(d:EvidenceInput):TenantEvidenceV1|null=>d.state==='unknown'?{state:'unknown'}:d.state==='reference'&&d.label.trim()===d.label&&d.label!==''?{state:'reference',label:d.label,...(d.documentRef?{documentRef:d.documentRef}:{}),...(d.recordedOn?{recordedOn:d.recordedOn}:{})}:null;
function airOptions(scene:TenantServiceReferenceSceneV1):TenantAirReturnHandoffReferenceV1[]{
 // Only list explicit source records in existing scope; authoritative P3a resolver
 // validates complete structure/evidence and duplicates. Never derive from exhaust.
 const raw=scene.airReturnHandoffs;
 if(!Array.isArray(raw)||raw.length>64)return [];
 return raw.map(sanitizeTenantAirReturnHandoffReferenceV1).filter((a):a is TenantAirReturnHandoffReferenceV1=>a!==null&&a.tenantId===scene.context?.id&&a.levelId===scene.activeLevelId);
}
function uniqueness<T>(rows:readonly T[],key:(x:T)=>string,id:string):T|null{const found=rows.filter(x=>key(x)===id);return found.length===1?found[0]:null;}
/** No automatic source, host, owner, evidence, target or identity assignment. */
export function makeServiceDraftLink(session:TenantServiceReferenceAuthoringSessionV1,input:ServiceDraftInput,scene:TenantServiceReferenceSceneV1):TenantServiceReferenceLinkV1|null{
 const linkEvidence=evidence(input.linkEvidence),targetEvidence=evidence(input.targetEvidence);
 if(!input.sourceKind||!input.sourceId||!input.targetKind||!input.targetId||!input.targetOwner||!linkEvidence||!targetEvidence)return null;
 const common={schemaVersion:1 as const,id:session.linkId,projectId:session.projectId,tenantId:session.tenantId,levelId:session.levelId,evidence:linkEvidence,fingerprint:null};
 const targetOwner=input.targetOwner,sourceOwner=input.sourceOwner;
 if(input.sourceKind==='utility-handoff'){
  const h=uniqueness(scene.context?.utilityHandoffs??[],a=>a.id,input.sourceId);
  if(!h||!sourceOwner)return null;
  const source={kind:'utility-handoff' as const,handoffId:h.id,utilityKind:h.kind,owner:sourceOwner};
  if(input.targetKind==='wall-location-reference')return {...common,source,target:{kind:input.targetKind,wallId:input.targetId,owner:targetOwner,evidence:targetEvidence}};
  if(input.targetKind==='opening-location-reference'&&input.hostWallId)return {...common,source,target:{kind:input.targetKind,openingId:input.targetId,hostWallId:input.hostWallId,owner:targetOwner,evidence:targetEvidence}};
  return null;
 }
 if(input.targetKind!=='gvfr-mount-reference'||!uniqueness(airOptions(scene),a=>a.id,input.sourceId))return null;
 return {...common,source:{kind:'air-return-handoff',handoffId:input.sourceId},target:{kind:input.targetKind,mountId:input.targetId,owner:targetOwner,evidence:targetEvidence}};
}
const targetId=(link:TenantServiceReferenceLinkV1)=>link.target.kind==='wall-location-reference'?link.target.wallId:link.target.kind==='opening-location-reference'?link.target.openingId:link.target.mountId;
const targetName={'wall-location-reference':'壁の位置参照','opening-location-reference':'既存開口の位置参照（設備穴ではない）','gvfr-mount-reference':'一般還気口 GVFR 取付参考'} as const;
const sourceName=(link:TenantServiceReferenceLinkV1)=>link.source.kind==='utility-handoff'?utility[link.source.utilityKind]:'一般還気引渡し参考';
function evidenceLabel(e:unknown){
 if(!e||typeof e!=='object'||!('state' in e)||e.state!=='reference'||!('label' in e)||typeof e.label!=='string')return '出典未確認';
 return '資料参照：'+e.label+'（外部再検証なし）';
}
function OwnerSelect({label,value,onChange}:{label:string;value:OwnerInput;onChange:(v:OwnerInput)=>void}){
 return <label>{label}<select aria-label={label} value={value} onChange={e=>onChange(e.target.value as OwnerInput)}><option value="">明示選択</option>{Object.entries(owners).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>;
}
function EvidenceFields({caption,value,onChange}:{caption:string;value:EvidenceInput;onChange:(v:EvidenceInput)=>void}){
 return <fieldset className="tsr-evidence"><legend>{caption}</legend>
  <label>出典状態<select aria-label={caption+' 出典状態'} value={value.state} onChange={e=>onChange({...value,state:e.target.value as EvidenceInput['state']})}><option value="">明示選択</option><option value="unknown">未確認（候補記録不可）</option><option value="reference">資料参照</option></select></label>
  {value.state==='reference'&&<><label>資料名<input aria-label={caption+' 資料名'} value={value.label} maxLength={256} onChange={e=>onChange({...value,label:e.target.value})}/></label>
   <label>資料番号・URL（任意）<input aria-label={caption+' 資料番号'} value={value.documentRef} maxLength={256} onChange={e=>onChange({...value,documentRef:e.target.value})}/></label>
   <label>記録日（任意）<input aria-label={caption+' 記録日'} type="date" value={value.recordedOn} onChange={e=>onChange({...value,recordedOn:e.target.value})}/></label></>}
 </fieldset>;
}
/** Compact stored list; details remain keyboard-operable and retain every original field. */
export function TenantServiceReferenceReadoutCard({link,row,expandedByDefault=false}:{link:TenantServiceReferenceLinkV1;row:TenantServiceReferenceReadout;expandedByDefault?:boolean}){
 return <article className="tsr-row" data-role="tenant-service-reference-row" data-link-id={link.id} data-state={row.state}>
  <strong>{sourceName(link)} → {targetName[link.target.kind]}</strong>
  <span className="tsr-status" data-state={row.state}>{status[row.state]}</span>
  <p className="tsr-link-id">ID {link.id}</p>
  <p className="tsr-key-ids"><span>引渡し {link.source.handoffId}</span><span>対象 {targetId(link)}</span></p>
  {row.issues.length>0&&<p className="tsr-issue-summary">要確認 {row.issues.length} 件 ／ {issues[row.issues[0]]}{row.issues.length>1?' ほか':''}</p>}
  {row.state==='stale'&&<p>元の参照を保持しています。再関連付けは行いません。</p>}
  <details className="tsr-row-detail" data-role="tenant-service-reference-detail" open={expandedByDefault||undefined}>
   <summary>参照詳細（所有・根拠・確認事項）</summary>
   <dl><dt>引渡し参照ID</dt><dd>{link.source.handoffId} ／ {row.sourceOwner?owners[row.sourceOwner]:link.source.kind==='utility-handoff'?owners[link.source.owner]+'（記録値）':'所有未確認'}</dd>
    <dt>対象参照ID</dt><dd>{targetId(link)} ／ {owners[link.target.owner]}（記録値）{link.target.kind==='opening-location-reference'&&<><br/>壁ID {link.target.hostWallId}</>}</dd>
    <dt>記録の根拠</dt><dd>{evidenceLabel(link.evidence)}</dd><dt>対象の根拠</dt><dd>{evidenceLabel(link.target.evidence)}</dd></dl>
   {row.issues.length>0&&<ul aria-label="未確認・不一致事項">{row.issues.map((issue,i)=><li key={i}>{issues[issue]}</li>)}</ul>}
   <p>取付・接続未設計 ／ 容量未評価 ／ 法令・貸主承認未判定</p>
  </details>
 </article>;
}
/** Stored source metadata is reported even if its tenant/level no longer exists. */
export function TenantServiceReferenceAirSourceCard({source,contextId,activeLevelId}:{source:TenantAirReturnHandoffReferenceV1;contextId:string|null;activeLevelId:string}){
 const current=source.tenantId===contextId&&source.levelId===activeLevelId;
 const unknown=source.owner==='unknown'||source.evidence.state==='unknown'||source.location===null;
 const p=source.location,mm=(m:number)=>Math.round(m*10000)/10;
 return <article className="tsr-row" data-role="tenant-air-return-source-row" data-state={!current?'out-of-scope':unknown?'unknown':'reference-only'} data-source-id={source.id}>
  <strong>一般還気引渡し参考 ／ {source.id}</strong><span className="tsr-status" data-state={!current?'out-of-scope':unknown?'unknown':'reference-only'}>{!current?'区画・階が異なる（元記録保持）':unknown?'未確認事項あり':'資料記録あり（参考）'}</span>
  <p className="tsr-muted">位置（記録階基準）</p>
  {p?<p className="tsr-coord"><span>X {mm(p.x)} mm</span><span>Y {mm(p.y)} mm</span><span>FL {mm(p.flM)} mm</span></p>:<p>位置未確認（FL 0とはみなしません）</p>}
  <details className="tsr-row-detail" data-role="tenant-air-return-source-detail"><summary>所属・所有・出典詳細</summary>
   <dl><dt>所属参照ID</dt><dd>{source.tenantId} ／ {source.levelId}</dd><dt>所有</dt><dd>{owners[source.owner]}（記録値）</dd><dt>出典</dt><dd>{evidenceLabel(source.evidence)}</dd></dl>
   <p>一般還気の資料参照のみ。容量未評価・接続未設計・承認未判定。</p>
  </details>
 </article>;
}
type ServiceFilter='all'|'review'|'reference-only';
export function tenantServiceReferencePage(rows:readonly TenantServiceReferenceReadout[],filter:ServiceFilter,requestedPage:number){
 const effective=rows.length>6?filter:'all',all=rows.map((row,index)=>({row,index}));
 const entries=all.filter(({row})=>effective==='all'||(effective==='reference-only'?row.state==='reference-only':row.state!=='reference-only'));
 const pages=Math.max(1,Math.ceil(entries.length/6)),page=Math.min(pages-1,Math.max(0,Number.isFinite(requestedPage)?Math.floor(requestedPage):0));
 return {effective,entries:entries.slice(page*6,(page+1)*6),total:entries.length,pages,page,reviewCount:all.filter(({row})=>row.state!=='reference-only').length};
}
type InputsKey=readonly unknown[];
const snapshot=(s:TenantServiceReferenceAuthoringStateV1):InputsKey=>[s.readOnly,s.links,s.scene.projectId,s.scene.activeLevelId,s.scene.context,s.scene.levels,s.scene.walls,s.scene.openings,s.scene.ceilings,s.scene.ventilationMountReferences,s.scene.airReturnHandoffs];
const sameInputs=(a:InputsKey,b:InputsKey)=>a.length===b.length&&a.every((x,i)=>Object.is(x,b[i]));
/** A detached saved-record worksheet; read-only/locked views may export, and
 * the existing authoring callbacks are never invoked. Rebuild on every click. */
export function downloadTenantServiceAuditCsv(state:TenantServiceReferenceAuthoringStateV1,save:typeof downloadBlob=downloadBlob){
 const r=buildTenantServiceReferenceAuditCsv(state.scene,state.links);
 if(r.ok)save(new Blob([r.csv],{type:'text/csv;charset=utf-8'}),r.filename);
 return r;
}
export function TenantServiceAuditCsvAction({state,pending=false}:{state:TenantServiceReferenceAuthoringStateV1;pending?:boolean}){
 const inputs=snapshot(state);
 const prepared=useMemo(()=>buildTenantServiceReferenceAuditCsv(state.scene,state.links),[state.links,state.scene.context,state.scene.projectId,state.scene.activeLevelId,state.scene.levels,state.scene.walls,state.scene.openings,state.scene.ceilings,state.scene.airReturnHandoffs,state.scene.ventilationMountReferences]);
 const [feedback,setFeedback]=useState<{inputs:InputsKey;text:string}|null>(null);
 const live=useRef({state,pending});live.current={state,pending};
 const save=()=>{
  if(live.current.pending)return;
  const now=live.current.state,stamp=snapshot(now);
  try{const r=downloadTenantServiceAuditCsv(now);setFeedback({inputs:stamp,text:r.ok?'参考CSVの保存を開始しました。':'参照データ確認保留：'+r.issue});}
  catch{setFeedback({inputs:stamp,text:'参考CSVを保存できませんでした。'});}
 };
 return <>
  <button type="button" data-role="tenant-service-audit-csv" disabled={pending||!prepared.ok} title="保存済み引渡し資料・参照の全件（別階含む）。未保存案・接続設計・数量・価格は含みません。" data-admission={prepared.ok?'ready':prepared.issue} onClick={save}>設備照合表CSV（参考）</button>
  {!prepared.ok?<p role="status">CSV確認保留：{prepared.issue}</p>:feedback&&sameInputs(feedback.inputs,inputs)?<p role="status">{feedback.text}</p>:null}
 </>;
}
type DraftCheck={kind:'ok';rawDraft:TenantServiceReferenceLinkV1;link:TenantServiceReferenceLinkV1;row:TenantServiceReferenceReadout;inputs:InputsKey}|{kind:'fail';text:string;row?:TenantServiceReferenceReadout;inputs:InputsKey};
/** Verification remains a detached candidate; only App's fresh commit gate may save. */
export function verifyTenantServiceDraftV1(state:TenantServiceReferenceAuthoringStateV1,session:TenantServiceReferenceAuthoringSessionV1,input:ServiceDraftInput):DraftCheck{
 const inputs=snapshot(state),d=makeServiceDraftLink(session,input,state.scene);
 if(!d)return {kind:'fail',text:'引渡し・対象・所有・資料を明示してください。',inputs};
 const r=prepareTenantServiceReferenceAuthoringSaveV1(state,session,d);
 return r.ok?{kind:'ok',rawDraft:d,link:r.link,row:r.readout,inputs}:{kind:'fail',text:authorIssues[r.issue]+(r.referenceIssue?' ／ '+issues[r.referenceIssue]:''),row:r.readout,inputs};
}
export function tenantServiceSaveRequestV1(state:TenantServiceReferenceAuthoringStateV1,session:TenantServiceReferenceAuthoringSessionV1|null,input:ServiceDraftInput,check:DraftCheck|null,available:boolean,pending:boolean){
 const scene=state.scene,level=scene.levels.filter(l=>l.id===scene.activeLevelId);
 if(!available||pending||state.readOnly||!scene.context||level.length!==1||level[0].locked||scene.context.levelId!==scene.activeLevelId||!session||check?.kind!=='ok'||!sameInputs(check.inputs,snapshot(state)))return null;
 const fresh=makeServiceDraftLink(session,input,scene);
 if(!fresh||JSON.stringify(fresh)!==JSON.stringify(check.rawDraft)||check.link.id!==session.linkId||check.link.fingerprint===null)return null;
 return {session,rawDraft:check.rawDraft,checkedLink:check.link};
}
export function TenantServiceReferencePanel({state,onSave}:{state:TenantServiceReferenceAuthoringStateV1;onSave?:TenantServiceReferenceSaveCallbackV1}){
 const x=state.scene,c=x.context,[visible,setVisible]=useState(false),[page,setPage]=useState(0),[filter,setFilter]=useState<ServiceFilter>('all');
 const startRef=useRef<HTMLButtonElement>(null),draftHeading=useRef<HTMLHeadingElement>(null),inFlight=useRef(false);
 const [saving,setSaving]=useState(false);
 const [session,setSession]=useState<TenantServiceReferenceAuthoringSessionV1|null>(null),[input,setInput]=useState<ServiceDraftInput>(blankServiceDraft),[check,setCheck]=useState<DraftCheck|null>(null),[notice,setNotice]=useState('');
 const currentInputs=snapshot(state);
 const audit=useMemo(()=>visible?inspectTenantServiceReferenceLinksV1(state.links,x):null,[visible,state.links,x.context,x.projectId,x.activeLevelId,x.levels,x.walls,x.openings,x.ceilings,x.airReturnHandoffs,x.ventilationMountReferences]);
 const sourceCollection=useMemo(()=>parseTenantServiceReferenceMetadataV1(x.airReturnHandoffs===undefined?{}:{tenantAirReturnHandoffReferencesV1:x.airReturnHandoffs}),[x.airReturnHandoffs]);
 if(!c&&state.links===undefined&&x.airReturnHandoffs===undefined)return null;
 const level=x.levels.filter(l=>l.id===x.activeLevelId);
 const disabled=state.readOnly||!c||level.length!==1||!!level[0]?.locked||c.levelId!==x.activeLevelId;
 const links=audit?.ok&&Array.isArray(state.links)?state.links.map(sanitizeTenantServiceReferenceLinkV1):[];
 const rows=audit?.ok?audit.rows:[],view=tenantServiceReferencePage(rows,filter,page);
 const utilitySources=c?.utilityHandoffs??[],returnSources=airOptions(x),mounts=sanitizeVentilationMountReferencesV1(x.ventilationMountReferences);
 const selectedUtility=uniqueness(utilitySources,a=>a.id,input.sourceId),selectedAir=uniqueness(returnSources,a=>a.id,input.sourceId);
 const activeWalls=x.walls.filter(w=>w.levelId===x.activeLevelId&&w.phase!=='demolish');
 const activeOpenings=x.openings.filter(o=>activeWalls.some(w=>w.id===o.hostWallId));
 const selectedOpening=uniqueness(activeOpenings,o=>o.id,input.targetId);
 function change(v:ServiceDraftInput){setInput(v);setCheck(null);setNotice('');}
 function start(){
  const r=beginTenantServiceReferenceAuthoringV1(state,{kind:'create',linkId:'service-link-'+crypto.randomUUID()});
  if(!r.ok){setNotice(authorIssues[r.issue]);return;}
  setSession(r.session);setInput(blankServiceDraft());setCheck(null);setNotice('');requestAnimationFrame(()=>draftHeading.current?.focus());
 }
 function closeDraft(){if(inFlight.current)return;setSession(null);setInput(blankServiceDraft());setCheck(null);setNotice('');requestAnimationFrame(()=>startRef.current?.focus());}
 function verify(){if(session&&!inFlight.current)setCheck(verifyTenantServiceDraftV1(state,session,input));}
 const saveRequest=tenantServiceSaveRequestV1(state,session,input,check,!!onSave,saving);
 async function save(){
  if(!onSave)return;
  const request=tenantServiceSaveRequestV1(state,session,input,check,true,inFlight.current);
  if(!request)return;
  inFlight.current=true;setSaving(true);
  try{
   const receipt=await onSave(request.session,request.rawDraft,request.checkedLink);
   if(receipt.ok&&receipt.linkId===request.checkedLink.id){
    inFlight.current=false;closeDraft();setNotice(SERVICE_SAVE_NOTICE);
   }else{
    // Never close or claim success on a wrong/stale/missing receipt. A fresh
    // explicit verification is required to retry; preserve the user's draft.
    const text=receipt.ok?'保存結果の参照IDが一致しません。現在の記録を確認してください。':(receipt.issue==='preview-changed'?'確認済み案と現状が一致しません。再確認してください。':authorIssues[receipt.issue])+(receipt.referenceIssue?' ／ '+issues[receipt.referenceIssue]:'');
    setCheck({kind:'fail',text,row:receipt.ok?undefined:receipt.readout,inputs:currentInputs});
   }
  }catch{setCheck({kind:'fail',text:'保存結果を確認できません。現在の記録を確認してください。',inputs:currentInputs});}
  finally{inFlight.current=false;setSaving(false);}
 }
 const sourceReady=input.sourceKind==='utility-handoff'?!!selectedUtility:!!selectedAir;
 const resultStale=check&&!sameInputs(check.inputs,currentInputs);
 return <section className="tsr-panel" data-role="tenant-service-reference-panel" aria-label="施設設備の取り合い参考" onKeyDown={e=>e.stopPropagation()}>
  <button type="button" disabled={saving} aria-expanded={visible} onClick={()=>{setVisible(v=>!v);setPage(0);setFilter('all');setSession(null);setCheck(null);setNotice('');}}>施設設備取り合い参考 ／ {visible?'表示中':'開く'}</button>
  {visible&&<>
   <p className="tsr-notice">資料・IDの対応確認のみ。接続、空調容量、配管、設備穴、施工、法令、貸主承認は未判定です。一般還気は厨房排気の代替ではありません。</p>
   <p>{!c?'施設区画情報なし（元記録を保持し、新規案作成不可）':c.levelId===x.activeLevelId?'現在階の施設参照':'別階の施設参照（新規案作成不可）'}</p>
   <TenantServiceAuditCsvAction state={state} pending={saving}/>
   {sourceCollection.ok?<details className="tsr-source-list"><summary>独立一般還気引渡し資料（{sourceCollection.metadata.tenantAirReturnHandoffReferencesV1?.length??0} 件）</summary>
    {(sourceCollection.metadata.tenantAirReturnHandoffReferencesV1??[]).length?(sourceCollection.metadata.tenantAirReturnHandoffReferencesV1??[]).map(a=><TenantServiceReferenceAirSourceCard key={a.id} source={a} contextId={c?.id??null} activeLevelId={x.activeLevelId}/>):<p>独立一般還気資料なし（還気設備が不要・接続済みという意味ではありません）。</p>}
   </details>:<p role="status">一般還気資料の形式不正。元データは変更しません。</p>}
   {audit&&!audit.ok?<p role="status">既存参照保留：{issues[audit.issue]}。データの削除はしません。</p>:<>
    <p role="status">記録済み参照 {rows.length} 件 ／ 要確認等 {view.reviewCount} 件 ／ 未保存案は件数に含めません。</p>
    {rows.length===0&&<p>記録済みの明示関係なし（設備・接続が不要という意味ではありません）。</p>}
    {rows.length>6&&<label>参照の絞り込み<select aria-label="参照の絞り込み" value={view.effective} onChange={e=>{setFilter(e.target.value as ServiceFilter);setPage(0);}}><option value="all">すべて</option><option value="review">要確認等</option><option value="reference-only">一致（参考）</option></select></label>}
    {view.entries.map(({row,index})=>{const link=links[index];return link?<TenantServiceReferenceReadoutCard key={link.id} link={link} row={row}/>:null;})}
    {rows.length>0&&view.total===0&&<p>該当する記録なし。</p>}
    {view.pages>1&&<nav className="tsr-pages" aria-label="取り合い参照ページ"><button type="button" disabled={view.page===0} onClick={()=>setPage(view.page-1)}>前へ</button><span>{view.page+1} / {view.pages}</span><button type="button" disabled={view.page===view.pages-1} onClick={()=>setPage(view.page+1)}>次へ</button></nav>}
   </>}
   {!session&&<button ref={startRef} type="button" disabled={disabled||audit?.ok===false} onClick={start}>{onSave?'新規参照の下書き':'新規参照の下書き（保存なし）'}</button>}
   <TenantServiceSaveNotice notice={notice}/>
   {session&&<section className="tsr-draft" data-role="tenant-service-reference-draft" aria-label="未保存の取り合い参考案" aria-busy={saving}>
    <header className="tsr-draft-sticky"><h3 ref={draftHeading} tabIndex={-1}>新規取り合い参考案（未保存）</h3><button type="button" disabled={saving} onClick={closeDraft}>下書きを閉じる（保存なし）</button></header><p>出典・所有は入力した参照資料の区分です。外部承認ではありません。</p>
    {disabled&&<p role="alert">階・閲覧状態が変わりました。確認できません。</p>}
    <fieldset disabled={disabled||saving} className="tsr-fields">
     <label>引渡し種別<select aria-label="引渡し種別" value={input.sourceKind} onChange={e=>change({...blankServiceDraft(),sourceKind:e.target.value as ServiceDraftInput['sourceKind']})}><option value="">明示選択</option><option value="utility-handoff">設備引渡し（電気・給排水等）</option><option value="air-return-handoff">一般還気引渡し（独立資料）</option></select></label>
     {input.sourceKind&&<label>引渡しID<select aria-label="引渡しID" value={input.sourceId} onChange={e=>change({...input,sourceId:e.target.value,sourceOwner:'',targetKind:'',targetId:'',hostWallId:'',targetOwner:'',targetEvidence:blankEvidence(),linkEvidence:blankEvidence()})}><option value="">明示選択</option>{input.sourceKind==='utility-handoff'?utilitySources.map((h,i)=><option key={i} value={h.id}>{h.name} ／ {utility[h.kind]} ／ {h.id}</option>):returnSources.map((h,i)=><option key={i} value={h.id}>一般還気 ／ {h.id}</option>)}</select></label>}
     {input.sourceKind==='utility-handoff'&&selectedUtility&&<><p>{evidenceLabel(selectedUtility.evidence)} ／ {selectedUtility.location?'位置資料あり':'位置未確認'}</p><OwnerSelect label="引渡し所有（資料参照）" value={input.sourceOwner} onChange={v=>change({...input,sourceOwner:v})}/></>}
     {input.sourceKind==='air-return-handoff'&&selectedAir&&<p>{owners[selectedAir.owner]??'所有未確認'} ／ {evidenceLabel(selectedAir.evidence)} ／ {selectedAir.location?'位置資料あり':'位置未確認'}</p>}
     {sourceReady&&<label>対象参照種別<select aria-label="対象参照種別" value={input.targetKind} onChange={e=>change({...input,targetKind:e.target.value as ServiceDraftInput['targetKind'],targetId:'',hostWallId:'',targetOwner:'',targetEvidence:blankEvidence(),linkEvidence:blankEvidence()})}><option value="">明示選択</option>{input.sourceKind==='utility-handoff'?<><option value="wall-location-reference">壁の位置参照</option><option value="opening-location-reference">既存開口の位置参照（設備穴ではない）</option></>:<option value="gvfr-mount-reference">一般還気口の取付参考</option>}</select></label>}
     {input.targetKind&&<label>対象参照ID<select aria-label="対象参照ID" value={input.targetId} onChange={e=>change({...input,targetId:e.target.value,hostWallId:'',targetOwner:'',targetEvidence:blankEvidence(),linkEvidence:blankEvidence()})}><option value="">明示選択</option>{input.targetKind==='wall-location-reference'?activeWalls.map((w,i)=><option key={i} value={w.id}>{w.name} ／ {w.id}</option>):input.targetKind==='opening-location-reference'?activeOpenings.map((o,i)=><option key={i} value={o.id}>{o.name} ／ {o.id}</option>):mounts.ok?(mounts.references??[]).filter(m=>m.projectId===x.projectId&&m.levelId===x.activeLevelId).map((m,i)=><option key={i} value={m.id}>{m.product.model} ／ {m.id}</option>):null}</select></label>}
     {input.targetKind==='opening-location-reference'&&selectedOpening&&<label>対象開口のホスト壁ID（明示指定）<small>開口の記録壁ID：{selectedOpening.hostWallId}。設備用の穿孔ではありません。</small><select aria-label="対象開口のホスト壁ID" value={input.hostWallId} onChange={e=>change({...input,hostWallId:e.target.value,targetOwner:'',targetEvidence:blankEvidence(),linkEvidence:blankEvidence()})}><option value="">明示選択</option>{activeWalls.map((w,i)=><option key={i} value={w.id}>{w.name} ／ {w.id}</option>)}</select></label>}
     {input.targetId&&<><OwnerSelect label="対象所有（資料参照）" value={input.targetOwner} onChange={v=>change({...input,targetOwner:v})}/><EvidenceFields caption="対象資料" value={input.targetEvidence} onChange={v=>change({...input,targetEvidence:v})}/><EvidenceFields caption="取り合い資料" value={input.linkEvidence} onChange={v=>change({...input,linkEvidence:v})}/></>}
     <button type="button" disabled={!makeServiceDraftLink(session,input,x)} onClick={verify}>参考案の一致を確認（保存なし）</button>
    </fieldset>
    {check&&resultStale&&<p className="tsr-error" role="alert">参照条件が変わりました。旧確認結果は無効です。案を閉じて再入力してください。</p>}
    {check&&!resultStale&&(check.kind==='ok'?<section data-role="tenant-service-reference-preview"><p role="status">資料参照案の確認結果（未保存・接続未設計）</p><TenantServiceReferenceReadoutCard row={check.row} link={check.link} expandedByDefault/></section>:<section className="tsr-error" role="alert"><strong>確認保留（未保存）</strong><p>{check.text}</p>{check.row?.issues.map((issue,i)=><p key={i}>{issues[issue]}</p>)}</section>)}
    {onSave&&check?.kind==='ok'&&<button type="button" className="tsr-save" disabled={!saveRequest||saving} onClick={()=>void save()}>{saving?'参考記録を保存中…':'参考記録として保存（接続未設計）'}</button>}
   </section>}
  </>}
 </section>;
}
