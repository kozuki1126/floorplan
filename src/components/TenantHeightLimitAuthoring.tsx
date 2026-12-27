import {useRef,useState} from 'react';
import {uid,type TenantHeightLimitV1} from '../types';
import {sanitizeTenantContextV1} from '../lib/tenantContextV1';
import {beginTenantHeightLimit,prepareTenantHeightLimit,prepareTenantHeightLimitCommit,tenantHeightLimitScopeKey,type TenantHeightLimitDraft,type TenantHeightLimitPrepared,type TenantHeightLimitSession,type TenantHeightLimitState,type TenantHeightLimitIssue} from '../lib/tenantHeightLimitAuthoringV1';
import './TenantHeightLimitAuthoring.css';

export type TenantHeightLimitSaveResult={ok:true;referenceId:string}|{ok:false;issue:TenantHeightLimitIssue};
export type TenantHeightLimitSaveCallback=(session:TenantHeightLimitSession,draft:TenantHeightLimitDraft,checked:TenantHeightLimitV1)=>Promise<TenantHeightLimitSaveResult>;
const blank=():TenantHeightLimitDraft=>({name:'',xMm:'',yMm:'',widthMm:'',depthMm:'',limitMode:'',maxFlMm:'',sourceLabel:'',sourceRef:'',recordedOn:''});
const labels:Record<TenantHeightLimitIssue,string>={'read-only':'閲覧中は記録不可','locked-level':'階がロック中','invalid-level':'現在階を確認','missing-context':'施設区画が未記録','invalid-context':'施設区画資料を確認','context-source-unknown':'区画の出典を確認','invalid-metadata':'既存参照の形式を確認','invalid-id':'IDを確認','id-conflict':'既存／旧参照IDと重複','stale-session':'参照が変わりました。開き直してください','invalid-draft':'名称・寸法・階FLの0.1mm入力を確認','source-required':'資料名・番号を入力','limit-state-required':'資料値または未確認を選択','outside-level-fl':'現在階のFL範囲外','outside-lease':'区画外（この記録範囲外）','duplicate-region':'既存の高さ条件と同じ領域','collection-limit-or-invalid':'資料日付・件数を確認','existing-reference-changed':'既存参照が変わるため保留','preview-changed':'確認した案と異なります'};
type Props={state:TenantHeightLimitState;onSave?:TenantHeightLimitSaveCallback;idFactory?:()=>string};
type Checked=Extract<TenantHeightLimitPrepared,{ok:true}>;
function Scoped({state,onSave,idFactory=()=>uid('height-limit')} : Props){
 const [open,setOpen]=useState(false);
 const [session,setSession]=useState<TenantHeightLimitSession|null>(null),[draft,setDraft]=useState(blank),[check,setCheck]=useState<Checked|null>(null),[notice,setNotice]=useState(''),[saving,setSaving]=useState(false);
 const live=useRef({state,session,draft,check,onSave});live.current={state,session,draft,check,onSave};
 const busyRef=useRef(false);
 const context=state.source.project.tenantContext!,level=state.source.levels.find(l=>l.id===state.activeLevelId);
 const issue=state.readOnly?'read-only':level?.locked?'locked-level':context.evidence.state==='unknown'?'context-source-unknown':null;
 function reset(){if(busyRef.current)return;setSession(null);setDraft(blank());setCheck(null);setNotice('');}
 function start(){if(issue||busyRef.current)return;const r=beginTenantHeightLimit(live.current.state,idFactory());if(!r.ok){setNotice(labels[r.issue]);return;}setSession(r.session);setDraft(blank());setCheck(null);setNotice('');}
 function change<K extends keyof TenantHeightLimitDraft>(k:K,v:TenantHeightLimitDraft[K]){setDraft(d=>({...d,[k]:v,...(k==='limitMode'?{maxFlMm:''}:{})}));setCheck(null);setNotice('');}
 function verify(){const n=live.current;if(!n.session||busyRef.current)return;const r=prepareTenantHeightLimit(n.state,n.session,n.draft);setCheck(r.ok?r:null);setNotice(r.ok?'':labels[r.issue]);}
 const ready=!!session&&!!check&&prepareTenantHeightLimitCommit(state,session,draft,check.reference).ok;
 async function save(){
  const n=live.current;if(busyRef.current||!n.session||!n.check||!n.onSave)return;
  const fresh=prepareTenantHeightLimitCommit(n.state,n.session,n.draft,n.check.reference);if(!fresh.ok){setCheck(null);setNotice(labels[fresh.issue]);return;}
  busyRef.current=true;setSaving(true);
  try{const r=await n.onSave(n.session,n.draft,fresh.reference);if(r.ok&&r.referenceId===fresh.reference.id){setSession(null);setDraft(blank());setCheck(null);setNotice('高さ条件参考を記録しました。');}else{setCheck(null);setNotice(r.ok?'記録結果を確認してください。':labels[r.issue]);}}
  catch{setCheck(null);setNotice('記録できませんでした。参照を確認してください。');}
  finally{busyRef.current=false;setSaving(false);}
 }
 return <details className="panel-disclosure tenant-height-limit-disclosure" data-role="tenant-height-limit-disclosure" onToggle={e=>{setOpen(e.currentTarget.open);if(!e.currentTarget.open)reset();}}>
  <summary onKeyDown={e=>{if(e.code==='Space')e.stopPropagation();}}><span>部分高さ条件を記録</span><span className="disclosure-summary-value">施設資料・参考</span></summary>
  {open&&<div className="tenant-height-limit-content">
   {!session&&<button className="secondary wide tenant-height-limit-action" type="button" disabled={!!issue||!onSave} onClick={start}>新規高さ条件</button>}
   {issue&&<p role="status" className="hint">{labels[issue]}</p>}
   {session&&<section data-role="tenant-height-limit-form" aria-label="部分高さ条件の記録">
    <label>名称<input aria-label="高さ条件の名称" value={draft.name} maxLength={256} disabled={saving} onChange={e=>change('name',e.currentTarget.value)}/></label>
    <p className="tenant-height-limit-note">矩形の始点 X/Y・図面 +X/+Y</p>
    <div className="tenant-height-limit-rect">
     {(['xMm','yMm','widthMm','depthMm']as const).map((k,i)=><label key={k}>{['X (mm)','Y (mm)','W (mm)','D (mm)'][i]}<input aria-label={['高さ条件X mm','高さ条件Y mm','高さ条件W mm','高さ条件D mm'][i]} inputMode="decimal" value={draft[k]} disabled={saving} onChange={e=>change(k,e.currentTarget.value)}/></label>)}
    </div>
    <label>上限FLの資料状態<select aria-label="高さ上限資料状態" value={draft.limitMode} disabled={saving} onChange={e=>change('limitMode',e.currentTarget.value as TenantHeightLimitDraft['limitMode'])}><option value="">明示選択</option><option value="documented">資料値</option><option value="unknown">未確認</option></select></label>
    {draft.limitMode==='documented'&&<label>{level?.name??'現在階'}基準 上限階FL (mm)<input aria-label="高さ上限階FL mm" inputMode="decimal" value={draft.maxFlMm} disabled={saving} onChange={e=>change('maxFlMm',e.currentTarget.value)}/></label>}
    {draft.limitMode==='unknown'&&<p className="tenant-height-limit-note">上限未確認（無制限ではない）</p>}
    <label>施設資料名<input aria-label="高さ条件施設資料名" value={draft.sourceLabel} maxLength={256} disabled={saving} onChange={e=>change('sourceLabel',e.currentTarget.value)}/></label>
    <label>資料番号・版<input aria-label="高さ条件資料番号" value={draft.sourceRef} maxLength={256} disabled={saving} onChange={e=>change('sourceRef',e.currentTarget.value)}/></label>
    <details className="tenant-height-limit-extra"><summary>記録日（任意）</summary><input aria-label="高さ条件資料日" type="date" value={draft.recordedOn} disabled={saving} onChange={e=>change('recordedOn',e.currentTarget.value)}/></details>
    <p className="tenant-height-limit-warning">責任区分・施工 未確認／天井・梁は生成しません</p>
    <div className="tenant-height-limit-row"><button className="secondary tenant-height-limit-action" type="button" disabled={saving||!!issue} onClick={verify}>記録内容を確認</button><button className="secondary tenant-height-limit-action" type="button" disabled={saving} onClick={reset}>取消</button></div>
    {check&&<div className="tenant-height-limit-preview" data-role="tenant-height-limit-preview" data-limit-state={check.reference.maxFlM===null?'unknown':'documented'}>
     <strong>区画内矩形（資料参考）</strong><p>X {draft.xMm} ／ Y {draft.yMm} mm<br/>W {draft.widthMm} × D {draft.depthMm} mm</p>
     <p>{level?.name??'現在階'}基準 {check.reference.maxFlM===null?'上限未確認（無制限ではない）':'上限階FL '+draft.maxFlMm+' mm'}</p><p>階FL0＝建物基準 {check.levelDatumMm} mm</p>
     <button type="button" className="secondary wide tenant-height-limit-action" disabled={!ready||saving||!onSave} onClick={()=>void save()}>{saving?'記録中…':'参考として記録'}</button>
    </div>}
   </section>}
   {notice&&<p role="status" className="hint">{notice}</p>}
  </div>}
 </details>;
}
/** No standalone/other level placeholder. Changed source remounts the draft;
 * actual persistence is the separate App CAS transaction only. */
export function TenantHeightLimitAuthoring(props:Props){
 const s=props.state,context=sanitizeTenantContextV1(s.source.project.tenantContext);
 if(!context||context.levelId!==s.activeLevelId||s.source.levels.filter(l=>l.id===s.activeLevelId).length!==1)return null;
 return <Scoped key={tenantHeightLimitScopeKey(s)} {...props}/>;
}
