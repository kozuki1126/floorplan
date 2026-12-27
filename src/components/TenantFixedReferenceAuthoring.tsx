import {useRef,useState} from 'react';
import {uid,type TenantFixedReferenceV1} from '../types';
import {sanitizeTenantContextV1} from '../lib/tenantContextV1';
import {beginTenantFixedReference,prepareTenantFixedReference,prepareTenantFixedReferenceCommit,tenantFixedReferenceScopeKey,type TenantFixedReferenceDraft,type TenantFixedReferencePrepared,type TenantFixedReferenceSession,type TenantFixedReferenceState,type TenantFixedReferenceIssue} from '../lib/tenantFixedReferenceAuthoringV1';
import './TenantFixedReferenceAuthoring.css';

export type TenantFixedReferenceSaveResult={ok:true;referenceId:string}|{ok:false;issue:TenantFixedReferenceIssue};
export type TenantFixedReferenceSaveCallback=(session:TenantFixedReferenceSession,draft:TenantFixedReferenceDraft,checked:TenantFixedReferenceV1)=>Promise<TenantFixedReferenceSaveResult>;
const blank=():TenantFixedReferenceDraft=>({name:'',kind:'',owner:'',xMm:'',yMm:'',widthMm:'',depthMm:'',extentMode:'',bottomFlMm:'',topFlMm:'',sourceLabel:'',sourceRef:'',recordedOn:''});
const kinds:Record<TenantFixedReferenceV1['kind'],string>={column:'柱',shaft:'シャフト',beam:'梁',ceiling:'天井',partition:'間仕切り',other:'その他'};
const labels:Record<TenantFixedReferenceIssue,string>={'read-only':'閲覧中は記録不可','locked-level':'階がロック中','invalid-level':'現在階を確認','missing-context':'施設区画が未記録','invalid-context':'施設区画資料を確認','context-source-unknown':'区画の出典を確認','invalid-metadata':'既存参照の形式を確認','invalid-id':'IDを確認','id-conflict':'既存／旧参照IDと重複','stale-session':'参照が変わりました。開き直してください','invalid-draft':'名称・寸法・階FLの0.1mm入力を確認','source-required':'資料名・番号を入力','fixed-kind-required':'種類を選択','landlord-source-required':'資料で貸主所有を確認','extent-state-required':'上下FLの資料値または未確認を選択','invalid-fl-order':'下端FL < 上端FL','outside-level-fl':'現在階のFL範囲外','outside-lease':'区画外（この記録範囲外）','duplicate-reference':'同じ種類・範囲・上下FLを記録済み','collection-limit-or-invalid':'資料日付・件数を確認','existing-reference-changed':'既存参照が変わるため保留','preview-changed':'確認した案と異なります'};
type Props={state:TenantFixedReferenceState;onSave?:TenantFixedReferenceSaveCallback;idFactory?:()=>string};
type Checked=Extract<TenantFixedReferencePrepared,{ok:true}>;
function Scoped({state,onSave,idFactory=()=>uid('fixed-reference')}:Props){
 const [session,setSession]=useState<TenantFixedReferenceSession|null>(null),[draft,setDraft]=useState(blank),[check,setCheck]=useState<Checked|null>(null),[notice,setNotice]=useState(''),[saving,setSaving]=useState(false);
 const live=useRef({state,session,draft,check,onSave});live.current={state,session,draft,check,onSave};
 const busy=useRef(false);
 const context=state.source.project.tenantContext!,level=state.source.levels.find(l=>l.id===state.activeLevelId);
 const issue=state.readOnly?'read-only':level?.locked?'locked-level':context.evidence.state==='unknown'?'context-source-unknown':null;
 function reset(){if(busy.current)return;setSession(null);setDraft(blank());setCheck(null);setNotice('');}
 function start(){if(issue||busy.current)return;const r=beginTenantFixedReference(live.current.state,idFactory());if(!r.ok){setNotice(labels[r.issue]);return;}setSession(r.session);setDraft(blank());setCheck(null);setNotice('');}
 function change<K extends keyof TenantFixedReferenceDraft>(k:K,v:TenantFixedReferenceDraft[K]){setDraft(d=>({...d,[k]:v,...(k==='extentMode'?{bottomFlMm:'',topFlMm:''}:{})}));setCheck(null);setNotice('');}
 function verify(){const n=live.current;if(!n.session||busy.current)return;const r=prepareTenantFixedReference(n.state,n.session,n.draft);setCheck(r.ok?r:null);setNotice(r.ok?'':labels[r.issue]);}
 const ready=!!session&&!!check&&prepareTenantFixedReferenceCommit(state,session,draft,check.reference).ok;
 async function save(){
  const n=live.current;if(busy.current||!n.session||!n.check||!n.onSave)return;
  const fresh=prepareTenantFixedReferenceCommit(n.state,n.session,n.draft,n.check.reference);if(!fresh.ok){setCheck(null);setNotice(labels[fresh.issue]);return;}
  busy.current=true;setSaving(true);
  try{const r=await n.onSave(n.session,n.draft,fresh.reference);if(r.ok&&r.referenceId===fresh.reference.id){setSession(null);setDraft(blank());setCheck(null);setNotice('');}else{setCheck(null);setNotice(r.ok?'記録結果を確認してください。':labels[r.issue]);}}
  catch{setCheck(null);setNotice('記録できませんでした。参照を確認してください。');}
  finally{busy.current=false;setSaving(false);}
 }
 return <div className="tenant-fixed-authoring" data-role="tenant-fixed-authoring">
  {!session&&<button type="button" className="secondary wide tenant-fixed-action" disabled={!!issue||!onSave} onClick={start}>新規固定参照</button>}
  {issue&&<p role="status" className="hint">{labels[issue]}</p>}
  {session&&<section data-role="tenant-fixed-form" aria-label="貸主固定参照の記録">
   <label>名称<input aria-label="固定参照の名称" value={draft.name} maxLength={256} disabled={saving} onChange={e=>change('name',e.currentTarget.value)}/></label>
   <label>種類<select aria-label="固定参照の種類" value={draft.kind} disabled={saving} onChange={e=>change('kind',e.currentTarget.value as TenantFixedReferenceDraft['kind'])}><option value="">選択</option>{Object.entries(kinds).map(([v,label])=><option key={v} value={v}>{label}</option>)}</select></label>
   <label>所有（資料）<select aria-label="固定参照の所有" value={draft.owner} disabled={saving} onChange={e=>change('owner',e.currentTarget.value as TenantFixedReferenceDraft['owner'])}><option value="">確認してください</option><option value="landlord">貸主（資料確認）</option></select></label>
   <div className="tenant-fixed-grid">
    {(['xMm','yMm','widthMm','depthMm']as const).map((k,i)=><label key={k}>{['X (mm)','Y (mm)','W (mm)','D (mm)'][i]}<input aria-label={['固定参照X mm','固定参照Y mm','固定参照W mm','固定参照D mm'][i]} inputMode="decimal" value={draft[k]} disabled={saving} onChange={e=>change(k,e.currentTarget.value)}/></label>)}
   </div>
   <label>上下FLの資料状態<select aria-label="固定参照上下FL資料状態" value={draft.extentMode} disabled={saving} onChange={e=>change('extentMode',e.currentTarget.value as TenantFixedReferenceDraft['extentMode'])}><option value="">選択</option><option value="documented">資料値</option><option value="unknown">未確認</option></select></label>
   {draft.extentMode==='documented'&&<div className="tenant-fixed-grid"><label>{level?.name??'現在階'} 下端FL (mm)<input aria-label="固定参照下端階FL mm" inputMode="decimal" value={draft.bottomFlMm} disabled={saving} onChange={e=>change('bottomFlMm',e.currentTarget.value)}/></label><label>{level?.name??'現在階'} 上端FL (mm)<input aria-label="固定参照上端階FL mm" inputMode="decimal" value={draft.topFlMm} disabled={saving} onChange={e=>change('topFlMm',e.currentTarget.value)}/></label></div>}
   {draft.extentMode==='unknown'&&<p className="tenant-fixed-note">上下FL未確認（無制限ではない）</p>}
   <label>施設資料名<input aria-label="固定参照施設資料名" value={draft.sourceLabel} maxLength={256} disabled={saving} onChange={e=>change('sourceLabel',e.currentTarget.value)}/></label>
   <label>資料番号・版<input aria-label="固定参照資料番号" value={draft.sourceRef} maxLength={256} disabled={saving} onChange={e=>change('sourceRef',e.currentTarget.value)}/></label>
   <details className="tenant-fixed-extra"><summary>確認日（任意）</summary><input aria-label="固定参照資料日" type="date" value={draft.recordedOn} disabled={saving} onChange={e=>change('recordedOn',e.currentTarget.value)}/></details>
   <p className="tenant-fixed-warning">資料参照のみ／実障害物・施工承認ではありません</p>
   <div className="tenant-fixed-row"><button type="button" className="secondary tenant-fixed-action" disabled={saving||!!issue} onClick={verify}>確認</button><button type="button" className="secondary tenant-fixed-action" disabled={saving} onClick={reset}>取消</button></div>
   {check&&<div className="tenant-fixed-preview" data-role="tenant-fixed-preview" data-extent-state={check.reference.bottomFlM===null?'unknown':'documented'}>
    <strong>{kinds[check.reference.kind]} ／ 貸主（資料）</strong><p>X {draft.xMm} ／ Y {draft.yMm} mm<br/>W {draft.widthMm} × D {draft.depthMm} mm</p>
    <p>{level?.name??'現在階'}基準 {check.reference.bottomFlM===null?'上下FL未確認':'FL '+draft.bottomFlMm+' ～ '+draft.topFlMm+' mm'}</p><p>階FL0＝建物基準 {check.levelDatumMm} mm</p>
    <button type="button" className="secondary wide tenant-fixed-action" disabled={!ready||saving||!onSave} onClick={()=>void save()}>{saving?'記録中…':'参考として記録'}</button>
   </div>}
  </section>}
  {notice&&<p role="status" className="hint">{notice}</p>}
 </div>;
}
/** The parent fixed-reference native disclosure mounts this component only
 * while open. Source/level/lock changes remount the scoped draft, never restore. */
export function TenantFixedReferenceAuthoring(props:Props){
 const s=props.state,context=sanitizeTenantContextV1(s.source.project.tenantContext);
 if(!context||context.levelId!==s.activeLevelId||s.source.levels.filter(l=>l.id===s.activeLevelId).length!==1)return null;
 return <Scoped key={tenantFixedReferenceScopeKey(s)} {...props}/>;
}
