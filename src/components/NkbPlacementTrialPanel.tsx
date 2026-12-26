import type {Nkb120PlacementTrial,NkbTrialRotation} from '../lib/nkb120PlacementTrial';
export interface NkbPlacementTrialControls {
 readOnly:boolean;
 rotation:NkbTrialRotation;
 trial:Nkb120PlacementTrial|null;
 pending:boolean;
 notice:string|null;
 onRotation:(rotation:NkbTrialRotation)=>void;
 onPreview:()=>void;
 onCancel:()=>void;
 onCommit:()=>void;
}
const action={boxSizing:'border-box' as const,minHeight:44,maxWidth:'100%',padding:'6px 8px'};
const sign=(v:number)=>v>0?'+'+v:String(v).replace('-','−');
export function NkbPlacementTrialPanel({controls:c}:{controls:NkbPlacementTrialControls}){
 const candidate=c.trial?.candidate;
 const ready=c.trial?.state==='preview-only';
 return <section data-role="nkb-placement-trial" aria-label="NKB-120 試験配置" style={{borderTop:'1px dashed var(--border)',marginTop:6,paddingTop:6,minWidth:0}}>
  <strong>NKB-120 試験配置</strong>
  <div style={{display:'flex',gap:4,flexWrap:'wrap',alignItems:'center',marginTop:4}}>
   <label htmlFor="nkb-trial-rotation">角度</label>
   <select id="nkb-trial-rotation" aria-label="NKB-120 試験配置角度" data-role="nkb-trial-rotation" value={c.rotation} disabled={c.readOnly||c.pending}
    onChange={e=>c.onRotation(Number(e.currentTarget.value) as NkbTrialRotation)} style={{...action,minWidth:70,background:'var(--bg-input)',color:'var(--text)',border:'1px solid var(--border-strong)',borderRadius:8,colorScheme:'dark'}}>
    {[0,90,180,270].map(a=><option key={a} value={a}>{a}°</option>)}
   </select>
   <button type="button" data-role="nkb-trial-preview" className="secondary" disabled={c.readOnly||c.pending} onClick={c.onPreview} style={action}>配置を試す</button>
  </div>
  {candidate&&<div data-role="nkb-trial-result" data-state={c.trial?.state} aria-live="polite" style={{display:'grid',gap:3,padding:'5px 0',fontVariantNumeric:'tabular-nums'}}>
   <span>1200 × 600 × 1500 mm</span>
   <strong data-role="nkb-trial-residual" style={{color:ready?'var(--text)':'var(--warn)'}}>残 {sign(candidate.residualMm[0])} / {sign(candidate.residualMm[1])} mm</strong>
   <span data-role="nkb-trial-interference">{ready?'図面干渉 0件':c.trial?.state==='hold'&&c.trial.reason==='outside-or-touching-reservation'?'仮枠超過・追加不可':c.trial?.inspection?.blocked.length?'干渉・接触 '+c.trial.inspection.blocked.length+'件':'配置要確認'}</span>
   <span>価格 見積必要 ｜ 候補1台・未計上</span>
  </div>}
  {c.trial?.state==='hold'&&!candidate&&<p role="status" style={{color:'var(--warn)',margin:'4px 0'}}>元図面の照合・配置条件を確認してください。</p>}
  <small style={{display:'block',color:'var(--warn)',margin:'4px 0'}}>試験配置・要求充足／施工未確認</small>
  {c.trial&&<div style={{display:'flex',gap:4,flexWrap:'wrap'}}>
   <button type="button" data-role="nkb-trial-cancel" className="secondary" onClick={c.onCancel} style={action} disabled={c.pending}>取消</button>
   <button type="button" data-role="nkb-trial-commit" className="primary" onClick={c.onCommit} style={action} disabled={c.readOnly||c.pending||!ready}>{c.pending?'追加中':'この位置で試験追加'}</button>
  </div>}
  {c.notice&&<p role="status" data-role="nkb-trial-notice" style={{margin:'4px 0'}}>{c.notice}</p>}
 </section>;
}
