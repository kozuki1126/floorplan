import type {SamplePlanningReferenceV1} from '../types';
import type {Sar350PlacementTrial,Sar350TrialRotation} from '../lib/sar350PlacementTrial';
import {BL008_ORIGINS} from '../lib/bl008ChilledReservationComparison';
import type {BusinessSampleManifest} from '../lib/businessSampleDocument';
import linked from '../../assets/samples/business-samples-linked.json?raw';
import receiving from '../../assets/samples/mini-super-mpr3-receiving-trial.json?raw';
import bagging from '../../assets/samples/mini-super-rcs612n-bagging-trial.json?raw';
import island from '../../assets/samples/mini-super-sar-es90fu-island-trial.json?raw';
const sources:readonly BusinessSampleManifest[]=[
 ...(JSON.parse(linked)as {scenes:BusinessSampleManifest[]}).scenes.filter(s=>s.id==='convenience'||s.id==='mini-super'),
 ...[receiving,bagging,island].map(s=>JSON.parse(s)as BusinessSampleManifest),
];
/** Exact source route outline, not obstacle authoring and not a service aisle requirement. */
export function sar350PreviewRoute1(reference:SamplePlanningReferenceV1,trial:Sar350PlacementTrial){
 const c=trial.candidate,id=reference.origin.sampleId;
 if(!c||c.gapKey!=='chilled'||c.levelId!==reference.origin.sourceLevelId||c.sourceVersion!==reference.origin.sourceVersion||!Object.hasOwn(BL008_ORIGINS,id)||reference.origin.sourceVersion!==BL008_ORIGINS[id as keyof typeof BL008_ORIGINS].version)return null;
 if(trial.state==='hold'&&!['outside-or-touching-reservation','source-run-front-orientation','interference-touch-or-separation'].includes(trial.reason))return null;
 const source=sources.find(s=>s.id===id),route=source?.routes.filter(r=>r.key==='route1');
 return route?.length===1?route[0]!.rectMm:null;
}
export interface Sar350PlacementPreviewControls{
 readOnly:boolean;rotation:Sar350TrialRotation;trial:Sar350PlacementTrial|null;
 onRotation:(rotation:Sar350TrialRotation)=>void;onPreview:()=>void;onCancel:()=>void;
}
const action={boxSizing:'border-box' as const,minHeight:44,maxWidth:'100%',padding:'6px 8px'};
const sign=(v:number)=>v>0?'+'+v:String(v).replace('-','−');
export function Sar350PlacementPreviewPanel({controls:c}:{controls:Sar350PlacementPreviewControls}){
 const candidate=c.trial?.candidate,ready=c.trial?.state==='preview-only';
 const routeDistance=ready?c.trial?.inspection?.checks.find(r=>r.id==='route:route1')?.distanceMm:null;
 return <section data-role="sar350-placement-preview" aria-label="SAR-350TVC 単体仮配置" style={{borderTop:'1px dashed var(--border)',marginTop:6,paddingTop:6,minWidth:0}}>
  <strong>SAR-350TVC　1台仮配置</strong>
  <div style={{display:'flex',gap:4,flexWrap:'wrap',alignItems:'center',marginTop:4}}>
   <label htmlFor="sar350-preview-rotation">角度</label>
   <select id="sar350-preview-rotation" aria-label="冷蔵ケース仮配置角度" data-role="sar350-preview-rotation" value={c.rotation} disabled={c.readOnly}
    onChange={e=>c.onRotation(Number(e.currentTarget.value) as Sar350TrialRotation)} style={{...action,minWidth:70,background:'var(--bg-input)',color:'var(--text)',border:'1px solid var(--border-strong)',borderRadius:8,colorScheme:'dark'}}>
    {[0,90,180,270].map(a=><option key={a} value={a}>{a===180?'180° 元動線側':a+'°'}</option>)}
   </select>
   <button type="button" data-role="sar350-preview-show" className="secondary" disabled={c.readOnly} onClick={c.onPreview} style={action}>仮配置を見る</button>
  </div>
  {c.trial&&<div data-role="sar350-preview-result" data-state={c.trial.state} aria-live="polite" style={{display:'grid',gap:3,padding:'5px 0',fontVariantNumeric:'tabular-nums'}}>
   {candidate&&<>
    <strong data-role="sar350-preview-residual" style={{color:ready?'var(--text)':'var(--warn)'}}>残 {sign(candidate.residualMm[0])} / {sign(candidate.residualMm[1])} mm</strong>
    <span data-role="sar350-preview-interference">{ready?'図上の干渉 0件':c.trial.state==='hold'&&c.trial.reason==='outside-or-touching-reservation'?'仮枠超過':c.trial.state==='hold'&&c.trial.reason==='source-run-front-orientation'?'向きHOLD：元動線側180°のみ':c.trial.inspection?.blocked.length?'干渉・接触 '+c.trial.inspection.blocked.length+'件':'配置要確認'}</span>
    {typeof routeDistance==='number'&&<span data-role="sar350-preview-route-distance">元動線1まで {routeDistance.toFixed(0)} mm（図上）</span>}
    <span>矢印：前開口 ／ 候補1台・未計上</span>
   </>}
   {!candidate&&<span role="status" style={{color:'var(--warn)'}}>元図面・配置条件の照合HOLD</span>}
  </div>}
  <small style={{display:'block',color:'var(--warn)',margin:'4px 0'}}>180°は元図の向き参考。冷却・実通路・施工・要求充足は未確認。</small>
  {c.trial&&<button type="button" data-role="sar350-preview-cancel" className="secondary" onClick={c.onCancel} style={action}>仮配置を消す</button>}
 </section>;
}
