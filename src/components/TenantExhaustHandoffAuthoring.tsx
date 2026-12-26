import {useRef,useState} from 'react';
import {uid} from '../types';
import {sanitizeTenantContextV1} from '../lib/tenantContextV1';
import {beginTenantExhaustHandoff,prepareTenantExhaustHandoff,prepareTenantExhaustHandoffCommit,tenantExhaustHandoffScopeKey,type TenantExhaustHandoffDraft,type TenantExhaustHandoffPrepared,type TenantExhaustHandoffSaveCallback,type TenantExhaustHandoffSession,type TenantExhaustHandoffState,type TenantExhaustHandoffIssue} from '../lib/tenantExhaustHandoffAuthoringV1';
import './TenantExhaustHandoffAuthoring.css';
const blank=():TenantExhaustHandoffDraft=>({name:'',xMm:'',yMm:'',flMm:'',sourceLabel:'',sourceRef:'',recordedOn:''});
const labels:Record<TenantExhaustHandoffIssue,string>={'read-only':'閲覧中は記録不可','locked-level':'階がロック中','invalid-level':'現在階を確認','missing-context':'施設区画が未記録','invalid-context':'施設区画資料を確認','context-source-unknown':'区画の出典を確認','invalid-metadata':'既存参照の形式を確認','invalid-id':'IDを確認','id-conflict':'既存／旧参照IDと重複','stale-session':'参照が変わりました。開き直してください','invalid-draft':'名称、X/Y/FLの0.1mm入力を確認','source-required':'資料名・番号を入力','outside-lease':'区画外（この記録範囲外）','outside-level-fl':'現在階のFL範囲外','duplicate-location':'既存引渡し点と同じ位置','collection-limit-or-invalid':'資料日付・件数を確認','existing-reference-changed':'既存参照が変わるため保留','preview-changed':'確認した案と異なります'};
type Props={state:TenantExhaustHandoffState;onSave?:TenantExhaustHandoffSaveCallback;idFactory?:()=>string};
type Checked=Extract<TenantExhaustHandoffPrepared,{ok:true}>;
function Scoped({state,onSave,idFactory=()=>uid('exhaust-handoff')} : Props){
 const [open,setOpen]=useState(false);
 const [session,setSession]=useState<TenantExhaustHandoffSession|null>(null),[draft,setDraft]=useState(blank),[check,setCheck]=useState<Checked|null>(null),[notice,setNotice]=useState(''),[saving,setSaving]=useState(false);
 const live=useRef({state,session,draft,check,onSave,saving});live.current={state,session,draft,check,onSave,saving};
 const busyRef=useRef(false);
 const context=state.source.project.tenantContext!,level=state.source.levels.find(l=>l.id===state.activeLevelId);
 const issue=state.readOnly?'read-only':level?.locked?'locked-level':context.evidence.state==='unknown'?'context-source-unknown':null;
 function reset(){if(busyRef.current)return;setSession(null);setDraft(blank());setCheck(null);setNotice('');}
 function start(){if(issue||busyRef.current)return;const r=beginTenantExhaustHandoff(live.current.state,idFactory());if(!r.ok){setNotice(labels[r.issue]);return;}setSession(r.session);setDraft(blank());setCheck(null);setNotice('');}
 function change(k:keyof TenantExhaustHandoffDraft,v:string){setDraft(d=>({...d,[k]:v}));setCheck(null);setNotice('');}
 function verify(){const n=live.current;if(!n.session||busyRef.current)return;const r=prepareTenantExhaustHandoff(n.state,n.session,n.draft);setCheck(r.ok?r:null);setNotice(r.ok?'':labels[r.issue]);}
 const ready=!!session&&!!check&&prepareTenantExhaustHandoffCommit(state,session,draft,check.handoff).ok;
 async function save(){
  const n=live.current;if(busyRef.current||!n.session||!n.check||!n.onSave)return;
  const fresh=prepareTenantExhaustHandoffCommit(n.state,n.session,n.draft,n.check.handoff);if(!fresh.ok){setCheck(null);setNotice(labels[fresh.issue]);return;}
  busyRef.current=true;setSaving(true);
  try{const r=await n.onSave(n.session,n.draft,fresh.handoff);if(r.ok&&r.handoffId===fresh.handoff.id){setSession(null);setDraft(blank());setCheck(null);setNotice('引渡し参考を記録しました。');}else{setCheck(null);setNotice(r.ok?'記録結果を確認してください。':labels[r.issue]);}}
  catch{setCheck(null);setNotice('記録できませんでした。参照を確認してください。');}
  finally{busyRef.current=false;setSaving(false);}
 }
 return <details className="panel-disclosure tenant-exhaust-handoff-disclosure" data-role="tenant-exhaust-handoff-disclosure" onToggle={e=>{setOpen(e.currentTarget.open);if(!e.currentTarget.open)reset();}}>
  <summary onKeyDown={e=>{if(e.code==='Space')e.stopPropagation();}}><span>排気引渡し点を記録</span><span className="disclosure-summary-value">施設資料・参考</span></summary>
  {open&&<div className="tenant-exhaust-handoff-content">
   {!session&&<button className="secondary wide tenant-exhaust-handoff-action" type="button" disabled={!!issue||!onSave} onClick={start}>新規記録</button>}
   {issue&&<p role="status" className="hint">{labels[issue]}</p>}
   {session&&<section data-role="tenant-exhaust-handoff-form" aria-label="排気引渡し点の記録">
    <label>名称<input aria-label="排気引渡し点の名称" value={draft.name} maxLength={256} disabled={saving} onChange={e=>change('name',e.currentTarget.value)}/></label>
    <div className="tenant-exhaust-handoff-xyz">
     {(['xMm','yMm','flMm']as const).map((k,i)=><label key={k}>{['X (mm)','Y (mm)','階FL (mm)'][i]}<input aria-label={['排気引渡しX mm','排気引渡しY mm','排気引渡し階FL mm'][i]} inputMode="decimal" value={draft[k]} disabled={saving} onChange={e=>change(k,e.currentTarget.value)}/></label>)}
    </div>
    <label>施設資料名<input aria-label="排気引渡し施設資料名" value={draft.sourceLabel} maxLength={256} disabled={saving} onChange={e=>change('sourceLabel',e.currentTarget.value)}/></label>
    <label>資料番号・版<input aria-label="排気引渡し資料番号" value={draft.sourceRef} maxLength={256} disabled={saving} onChange={e=>change('sourceRef',e.currentTarget.value)}/></label>
    <details className="tenant-exhaust-handoff-extra"><summary>記録日（任意）</summary><input aria-label="排気引渡し資料日" type="date" value={draft.recordedOn} disabled={saving} onChange={e=>change('recordedOn',e.currentTarget.value)}/></details>
    <p className="tenant-exhaust-handoff-warning">所有者・容量 未記録／接続・施工 未評価</p>
    <div className="tenant-exhaust-handoff-row"><button className="secondary tenant-exhaust-handoff-action" type="button" disabled={saving||!!issue} onClick={verify}>記録内容を確認</button><button className="secondary tenant-exhaust-handoff-action" type="button" disabled={saving} onClick={reset}>取消</button></div>
    {check&&<div className="tenant-exhaust-handoff-preview" data-role="tenant-exhaust-handoff-preview" data-location-class={check.locationClass}>
     <strong>位置 {check.locationClass==='boundary'?'区画辺上':'区画内'}（資料参考）</strong><p>X {draft.xMm} ／ Y {draft.yMm} ／ {level?.name??'現在階'}基準 階FL {draft.flMm} mm</p><p>階FL0＝建物基準 {check.levelDatumMm} mm</p><p>容量未確認（0・無制限ではない）</p>
     <button type="button" className="secondary wide tenant-exhaust-handoff-action" disabled={!ready||saving||!onSave} onClick={()=>void save()}>{saving?'記録中…':'参考として記録'}</button>
    </div>}
   </section>}
   {notice&&<p role="status" className="hint">{notice}</p>}
  </div>}
 </details>;
}
/** Source changes remount local draft, no standalone placeholder. Pure checks and
 * App CAS gate remain authoritative; UI does not write project state itself. */
export function TenantExhaustHandoffAuthoring(props:Props){
 const s=props.state,context=sanitizeTenantContextV1(s.source.project.tenantContext);
 if(!context||context.levelId!==s.activeLevelId||s.source.levels.filter(l=>l.id===s.activeLevelId).length!==1)return null;
 return <Scoped key={tenantExhaustHandoffScopeKey(s)} {...props}/>;
}
