import {useRef,useState} from 'react';
import {uid,type TenantUtilityHandoffV1} from '../types';
import {sanitizeTenantContextV1} from '../lib/tenantContextV1';
import {beginTenantUtilityReference,prepareTenantUtilityReference,prepareTenantUtilityReferenceCommit,tenantUtilityReferenceScopeKey,type TenantUtilityReferenceDraft,type TenantUtilityReferencePrepared,type TenantUtilityReferenceSession,type TenantUtilityReferenceState,type TenantUtilityReferenceIssue,type NonExhaustUtilityKind} from '../lib/tenantUtilityReferenceAuthoringV1';
import './TenantUtilityReferenceAuthoring.css';

export type TenantUtilityReferenceSaveResult={ok:true;handoffId:string}|{ok:false;issue:TenantUtilityReferenceIssue};
export type TenantUtilityReferenceSaveCallback=(session:TenantUtilityReferenceSession,draft:TenantUtilityReferenceDraft,checked:TenantUtilityHandoffV1)=>Promise<TenantUtilityReferenceSaveResult>;
const blank=():TenantUtilityReferenceDraft=>({name:'',kind:'',locationMode:'',xMm:'',yMm:'',flMm:'',capacityMode:'',capacityValue:'',capacityUnit:'',sourceLabel:'',sourceRef:'',recordedOn:''});
const kinds:Record<NonExhaustUtilityKind,string>={power:'電気',water:'給水',drain:'排水',gas:'ガス',refrigerant:'冷媒',data:'通信'};
const labels:Record<TenantUtilityReferenceIssue,string>={'read-only':'閲覧中は記録不可','locked-level':'階がロック中','invalid-level':'現在階を確認','missing-context':'施設区画が未記録','invalid-context':'施設区画資料を確認','context-source-unknown':'区画の出典を確認','invalid-metadata':'既存参照の形式を確認','invalid-id':'IDを確認','id-conflict':'既存／旧参照IDと重複','stale-session':'参照が変わりました。開き直してください','invalid-draft':'名称・座標・階FLの0.1mm入力を確認','source-required':'資料名・番号を入力','utility-kind-required':'種類を選択','location-state-required':'位置の資料状態を選択','capacity-state-required':'容量の資料状態を選択','invalid-capacity':'資料容量値・単位を確認（未確認なら空欄）','outside-level-fl':'現在階のFL範囲外','outside-lease':'区画外（この記録範囲外）','duplicate-location':'同じ位置の引渡し資料を記録済み','duplicate-source':'同じ資料内容を記録済み','collection-limit-or-invalid':'資料日付・件数を確認','existing-reference-changed':'既存参照が変わるため保留','preview-changed':'確認した案と異なります'};
type Props={state:TenantUtilityReferenceState;onSave?:TenantUtilityReferenceSaveCallback;idFactory?:()=>string};
type Checked=Extract<TenantUtilityReferencePrepared,{ok:true}>;
function Scoped({state,onSave,idFactory=()=>uid('utility-reference')}:Props){
 const [session,setSession]=useState<TenantUtilityReferenceSession|null>(null),[draft,setDraft]=useState(blank),[check,setCheck]=useState<Checked|null>(null),[notice,setNotice]=useState(''),[saving,setSaving]=useState(false);
 const live=useRef({state,session,draft,check,onSave});live.current={state,session,draft,check,onSave};
 const busy=useRef(false);
 const context=state.source.project.tenantContext!,level=state.source.levels.find(l=>l.id===state.activeLevelId);
 const issue=state.readOnly?'read-only':level?.locked?'locked-level':context.evidence.state==='unknown'?'context-source-unknown':null;
 function reset(){if(busy.current)return;setSession(null);setDraft(blank());setCheck(null);setNotice('');}
 function start(){if(issue||busy.current)return;const r=beginTenantUtilityReference(live.current.state,idFactory());if(!r.ok){setNotice(labels[r.issue]);return;}setSession(r.session);setDraft(blank());setCheck(null);setNotice('');}
 function change<K extends keyof TenantUtilityReferenceDraft>(k:K,v:TenantUtilityReferenceDraft[K]){setDraft(d=>({...d,[k]:v,...(k==='kind'?{locationMode:'',xMm:'',yMm:'',flMm:'',capacityMode:'',capacityValue:'',capacityUnit:''}:{}),...(k==='locationMode'?{xMm:'',yMm:'',flMm:''}:{}),...(k==='capacityMode'?{capacityValue:'',capacityUnit:''}:{})}));setCheck(null);setNotice('');}
 function verify(){const n=live.current;if(!n.session||busy.current)return;const r=prepareTenantUtilityReference(n.state,n.session,n.draft);setCheck(r.ok?r:null);setNotice(r.ok?'':labels[r.issue]);}
 const ready=!!session&&!!check&&prepareTenantUtilityReferenceCommit(state,session,draft,check.handoff).ok;
 async function save(){
  const n=live.current;if(busy.current||!n.session||!n.check||!n.onSave)return;
  const fresh=prepareTenantUtilityReferenceCommit(n.state,n.session,n.draft,n.check.handoff);if(!fresh.ok){setCheck(null);setNotice(labels[fresh.issue]);return;}
  busy.current=true;setSaving(true);
  try{const r=await n.onSave(n.session,n.draft,fresh.handoff);if(r.ok&&r.handoffId===fresh.handoff.id){setSession(null);setDraft(blank());setCheck(null);setNotice('');}else{setCheck(null);setNotice(r.ok?'記録結果を確認してください。':labels[r.issue]);}}
  catch{setCheck(null);setNotice('記録できませんでした。参照を確認してください。');}
  finally{busy.current=false;setSaving(false);}
 }
 return <div className="tenant-utility-reference-authoring" data-role="tenant-utility-reference-authoring">
  {!session&&<button type="button" className="secondary wide tenant-utility-reference-action" disabled={!!issue||!onSave} onClick={start}>新規設備参照</button>}
  {issue&&<p role="status" className="hint">{labels[issue]}</p>}
  {session&&<section data-role="tenant-utility-reference-form" aria-label="設備引渡し参照の記録">
   <label>名称<input aria-label="設備参照の名称" value={draft.name} maxLength={256} disabled={saving} onChange={e=>change('name',e.currentTarget.value)}/></label>
   <label>種類<select aria-label="設備参照の種類" value={draft.kind} disabled={saving} onChange={e=>change('kind',e.currentTarget.value as TenantUtilityReferenceDraft['kind'])}><option value="">選択</option>{Object.entries(kinds).map(([v,label])=><option key={v} value={v}>{label}</option>)}</select></label>
   <label>位置の資料状態<select aria-label="設備参照位置資料状態" value={draft.locationMode} disabled={saving} onChange={e=>change('locationMode',e.currentTarget.value as TenantUtilityReferenceDraft['locationMode'])}><option value="">選択</option><option value="documented">資料値</option><option value="unknown">未確認</option></select></label>
   {draft.locationMode==='documented'&&<div className="tenant-utility-reference-grid">
    {(['xMm','yMm','flMm']as const).map((k,i)=><label key={k}>{['X (mm)','Y (mm)',(level?.name??'現在階')+' FL (mm)'][i]}<input aria-label={['設備参照X mm','設備参照Y mm','設備参照階FL mm'][i]} inputMode="decimal" value={draft[k]} disabled={saving} onChange={e=>change(k,e.currentTarget.value)}/></label>)}
   </div>}
   {draft.locationMode==='unknown'&&<p className="tenant-utility-reference-note">位置未確認（図示なし）</p>}
   <label>容量の資料状態<select aria-label="設備参照容量資料状態" value={draft.capacityMode} disabled={saving} onChange={e=>change('capacityMode',e.currentTarget.value as TenantUtilityReferenceDraft['capacityMode'])}><option value="">選択</option><option value="documented">資料値</option><option value="unknown">未確認</option></select></label>
   {draft.capacityMode==='documented'&&<div className="tenant-utility-reference-grid"><label>資料容量値<input aria-label="設備参照容量値" inputMode="decimal" value={draft.capacityValue} disabled={saving} onChange={e=>change('capacityValue',e.currentTarget.value)}/></label><label>単位（資料）<input aria-label="設備参照容量単位" value={draft.capacityUnit} maxLength={256} disabled={saving} onChange={e=>change('capacityUnit',e.currentTarget.value)}/></label></div>}
   {draft.capacityMode==='unknown'&&<p className="tenant-utility-reference-note">容量未確認（0・無制限ではない）</p>}
   <label>施設資料名<input aria-label="設備参照施設資料名" value={draft.sourceLabel} maxLength={256} disabled={saving} onChange={e=>change('sourceLabel',e.currentTarget.value)}/></label>
   <label>資料番号・版<input aria-label="設備参照資料番号" value={draft.sourceRef} maxLength={256} disabled={saving} onChange={e=>change('sourceRef',e.currentTarget.value)}/></label>
   <details className="tenant-utility-reference-extra"><summary>確認日（任意）</summary><input aria-label="設備参照資料日" type="date" value={draft.recordedOn} disabled={saving} onChange={e=>change('recordedOn',e.currentTarget.value)}/></details>
   <p className="tenant-utility-reference-warning">資料参照のみ／接続・容量評価・承認は未確認</p>
   <div className="tenant-utility-reference-row"><button type="button" className="secondary tenant-utility-reference-action" disabled={saving||!!issue} onClick={verify}>確認</button><button type="button" className="secondary tenant-utility-reference-action" disabled={saving} onClick={reset}>取消</button></div>
   {check&&<div className="tenant-utility-reference-preview" data-role="tenant-utility-reference-preview" data-location-state={check.handoff.location===null?'unknown':'documented'} data-capacity-state={check.handoff.capacity===null?'unknown':'documented'}>
    <strong>{kinds[check.handoff.kind as NonExhaustUtilityKind]??'種類未確認'} ／ 資料参考</strong>
    {check.handoff.location?<p>X {draft.xMm} ／ Y {draft.yMm} mm<br/>{level?.name??'現在階'}基準 FL {draft.flMm} mm</p>:<p>位置未確認（図示なし）</p>}
    <p>階FL0＝建物基準 {check.levelDatumMm} mm</p>
    <p>{check.handoff.capacity===null?'容量未確認（0・無制限ではない）':'資料容量 '+String(check.handoff.capacity.value)+' '+check.handoff.capacity.unit}</p>
    <button type="button" className="secondary wide tenant-utility-reference-action" disabled={!ready||saving||!onSave} onClick={()=>void save()}>{saving?'記録中…':'参考として記録'}</button>
   </div>}
  </section>}
  {notice&&<p role="status" className="hint">{notice}</p>}
 </div>;
}
/** The parent utility-reference native disclosure mounts this component only
 * while open. Source/level/lock changes remount the scoped draft, never restore. */
export function TenantUtilityReferenceAuthoring(props:Props){
 const s=props.state,context=sanitizeTenantContextV1(s.source.project.tenantContext);
 if(!context||context.levelId!==s.activeLevelId||s.source.levels.filter(l=>l.id===s.activeLevelId).length!==1)return null;
 return <Scoped key={tenantUtilityReferenceScopeKey(s)} {...props}/>;
}
