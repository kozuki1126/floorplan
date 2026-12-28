import type {CheckoutPlacementTrial,CheckoutTrialRotation} from '../lib/checkoutPlacementTrial';
export interface CheckoutPlacementPreviewControls{
 readOnly:boolean;rotation:CheckoutTrialRotation;trial:CheckoutPlacementTrial|null;
 onRotation:(rotation:CheckoutTrialRotation)=>void;onPreview:()=>void;onCancel:()=>void;
}
const action={boxSizing:'border-box' as const,minHeight:44,maxWidth:'100%',padding:'6px 8px'};
const sign=(v:number)=>v>0?'+'+v:String(v).replace('-','−');
/** Existing registered single SKU, local visual preview only; deliberately no commit callback. */
export function CheckoutPlacementPreviewPanel({controls:c}:{controls:CheckoutPlacementPreviewControls}){
 const candidate=c.trial?.candidate,ready=c.trial?.state==='preview-only';
 return <section data-role="checkout-placement-preview" aria-label="61-830-18-1 仮配置" style={{borderTop:'1px dashed var(--border)',marginTop:6,paddingTop:6,minWidth:0}}>
  <strong>61-830-18-1　仮配置</strong>
  <div style={{display:'flex',gap:4,flexWrap:'wrap',alignItems:'center',marginTop:4}}>
   <label htmlFor="checkout-preview-rotation">角度</label>
   <select id="checkout-preview-rotation" aria-label="レジ仮配置角度" data-role="checkout-preview-rotation" value={c.rotation} disabled={c.readOnly} onChange={e=>c.onRotation(Number(e.currentTarget.value) as CheckoutTrialRotation)}
    style={{...action,minWidth:70,background:'var(--bg-input)',color:'var(--text)',border:'1px solid var(--border-strong)',borderRadius:8,colorScheme:'dark'}}>
    {[0,90,180,270].map(a=><option key={a} value={a}>{a}°</option>)}
   </select>
   <button type="button" data-role="checkout-preview-show" className="secondary" disabled={c.readOnly} onClick={c.onPreview} style={action}>仮配置を見る</button>
  </div>
  {c.trial&&<div data-role="checkout-preview-result" data-state={c.trial.state} aria-live="polite" style={{display:'grid',gap:3,padding:'5px 0',fontVariantNumeric:'tabular-nums'}}>
   {candidate&&<>
    <strong data-role="checkout-preview-residual" style={{color:ready?'var(--text)':'var(--warn)'}}>残 {sign(candidate.residualMm[0])} / {sign(candidate.residualMm[1])} mm</strong>
    <span data-role="checkout-preview-interference">{ready?'図上の干渉 0件':c.trial.state==='hold'&&c.trial.reason==='outside-or-touching-reservation'?'仮枠超過':c.trial.inspection?.blocked.length?'干渉・接触 '+c.trial.inspection.blocked.length+'件':'配置要確認'}</span>
    <span>矢印：スタッフ側（作業面 FL900）</span>
   </>}
   {!candidate&&<span role="status" style={{color:'var(--warn)'}}>元図面・配置条件の照合HOLD</span>}
   {candidate&&<span>候補1台・未計上</span>}
  </div>}
  <small style={{display:'block',color:'var(--warn)',margin:'4px 0'}}>仮配置のみ。要求充足・支持・通路・施工未確認。</small>
  {c.trial&&<button type="button" data-role="checkout-preview-cancel" className="secondary" onClick={c.onCancel} style={action}>仮配置を消す</button>}
 </section>;
}
