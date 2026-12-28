import {useId} from 'react';
import type {ChangeEvent,CSSProperties} from 'react';
import type {CheckoutSupportPlanningInspectionV1,CheckoutSurfaceRoleV1} from '../lib/checkoutSupportPlanningRefV1';

type HostChoice={id:string;label:string};
type Selection={hostId:string;role:CheckoutSurfaceRoleV1};
/** Caller owns the reference-only selection and exact current source/pose context.
 * A context key MUST change on source replacement (including same-ID), level,
 * canonical/raw source, reference pose, or admitted evidence changes. Pending
 * or unverified source must have a null key. Neither a candidate nor the key
 * is proof; the inspection must come from inspectCheckoutSupportPlanningRefV1.
 * The future caller must drop obsolete asynchronous results before publishing.
 */
type BoundInspection={contextKey:string;selection:Selection;inspection:CheckoutSupportPlanningInspectionV1};
export type CheckoutSupportPlanningReferencePanelProps={
 hosts:readonly HostChoice[];selection:Selection;contextKey:string|null;
 readout:BoundInspection|null;pending:boolean;
 /** Reference-only UI selection, never a native fixture mutation. */
 onSelectionChange:(selection:Selection)=>void;
};
const roles=[['staff-main-exposed','スタッフ作業面 FL900 mm'],['customer-small-top','お客様側小天板 FL1100 mm']] as const;
const control:CSSProperties={boxSizing:'border-box',width:'100%',minWidth:0,minHeight:44};
const wrap:CSSProperties={overflowWrap:'anywhere',minWidth:0};
const issueText:Record<Extract<CheckoutSupportPlanningInspectionV1,{ok:false}>['issue'],string>={
 'invalid-sidecar':'参考入力未確認','unsupported-profile':'参考形式未対応','unknown-host':'対応カウンター未確認','unknown-device':'対応機器未確認',
 'source-unconfirmed':'原本未確認','stale-source':'原本変更・再照合が必要','invalid-host':'選択カウンター未確認','asset-mismatch':'モデル原本不一致',
 overhang:'投影はみ出し','height-outside-level':'階高の範囲外',
};
const format=(n:number):string=>{
 // Preserve the sign for sub-0.1mm residuals instead of presenting false zero.
 if(n!==0&&Math.abs(n)<0.1)return n<0?'−0.1未満（絶対値）':'+0.1未満';
 return (n<0?'−':'')+Math.abs(n).toLocaleString('ja-JP',{maximumFractionDigits:1,useGrouping:false});
};
function residual(name:string,first:number,second:number){
 const total=first+second;
 const sideOutside=first<0||second<0;
 return <div style={wrap}><small>{name}{total<0?'不足':'余り'}</small><br/><strong>{format(Math.abs(total))} mm</strong>{sideOutside&&<small> ・縁はみ出し</small>}</div>;
}
/** Standalone prototype. No native placement, sizing, load or volume authority. */
export function CheckoutSupportPlanningReferencePanel({hosts,selection,contextKey,readout,pending,onSelectionChange}:CheckoutSupportPlanningReferencePanelProps){
 const id=useId(), hostIds=new Set(hosts.map(x=>x.id));
 const validHosts=hosts.every(h=>h.id!==''&&h.label.trim()!=='')&&hostIds.size===hosts.length;
 const selected=validHosts&&hostIds.has(selection.hostId);
 const current=selected&&!pending&&!!contextKey&&readout?.contextKey===contextKey&&readout.selection.hostId===selection.hostId&&readout.selection.role===selection.role?readout.inspection:null;
 // Validator returns geometry only after source/evidence verification, including
 // geometric holds. Never reuse measurements from mismatched source or selection.
 const geometry=current?.geometry?.role===selection.role?current.geometry:undefined;
 const chooseHost=(e:ChangeEvent<HTMLSelectElement>)=>{
  const hostId=e.currentTarget.value;if(validHosts&&(hostId===''||hostIds.has(hostId)))onSelectionChange({...selection,hostId});
 };
 const status=!validHosts?'候補が不明':hosts.length===0?'対応カウンターなし':!selected?'カウンター未選択':pending?'原本照合中':!current?'未算定・原本照合が必要':
  current.ok?(geometry?'投影内（参考のみ）':'未算定・原本照合が必要'):issueText[current.issue];
 return <section aria-labelledby={id+'-heading'} aria-describedby={id+'-warning'} style={{...wrap,borderTop:'1px solid var(--border)',paddingTop:8,marginTop:8}} data-role="checkout-support-reference">
  <strong id={id+'-heading'}>POS載置の参考</strong>
  {validHosts&&hosts.length>0&&<>
   <label htmlFor={id+'-host'}>カウンター候補</label>
   <select id={id+'-host'} value={selected?selection.hostId:''} onChange={chooseHost} style={control}>
    <option value="">選択してください</option>
    {hosts.map(h=><option key={h.id} value={h.id}>{h.label}</option>)}
   </select>
   {selected&&<fieldset style={{border:0,padding:0,margin:'6px 0',minWidth:0}}>
    <legend>参考面</legend>
    {roles.map(([role,label])=><label key={role} style={{...wrap,display:'flex',alignItems:'center',gap:8,minHeight:44}}>
     <input type="radio" name={id+'-surface'} value={role} checked={selection.role===role} onChange={()=>onSelectionChange({...selection,role})}/>{label}
    </label>)}
   </fieldset>}
  </>}
  <p role="status" aria-live="polite" style={{margin:'6px 0'}}>{status}</p>
  {geometry&&<div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,112px),1fr))',gap:8}} data-role="checkout-support-reference-metrics">
   {residual('幅',geometry.marginsMm.left,geometry.marginsMm.right)}
   {residual('奥行',geometry.marginsMm.front,geometry.marginsMm.rear)}
  </div>}
  <p id={id+'-warning'} style={{margin:'6px 0'}}><strong>実載置未対応・荷重/施工未確認。</strong></p>
  {current&&geometry&&<details>
   <summary style={{...control,display:'list-item',padding:'11px 0',cursor:'pointer'}}>投影の詳細</summary>
   <p>機器外形 W359 × D280 × H419 mm。基準面 FL{format(geometry.baseFlMm)} mm／機器上端 FL{format(geometry.topFlMm)} mm。</p>
   <p>各縁の残寸（負ははみ出し）：左 {format(geometry.marginsMm.left)}／右 {format(geometry.marginsMm.right)}／前 {format(geometry.marginsMm.front)}／後 {format(geometry.marginsMm.rear)} mm。</p>
   {geometry.boundaryContact&&<p>投影境界に接触。余裕や安全を示しません。</p>}
   <p>二次元投影だけの参考。衝突・配線・操作・荷重・施工は未評価。配置・価格・通常出力には反映しません。</p>
  </details>}
 </section>;
}
