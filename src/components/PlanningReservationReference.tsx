import type { SamplePlanningGap, SamplePlanningReferenceV1, StoreProject, FloorplanDocument } from '../types';
import {readPlanningAssetCause} from '../lib/planningAssetCauseReadoutV1';
import {PlanningAssetCauseReadout} from './PlanningAssetCauseReadout';
import { drawablePlanningGap, planningGapRect, sanitizePlanningReference, type PlanningReferenceStatus } from '../lib/planningReservationReference';
import {mbco4ePlanningReference} from '../lib/mbco4ePlanningReference';
import {Mbco4ePlanningDossier} from './Mbco4ePlanningDossier';
import {Mbco4eDimensionalPreviewPanel} from './Mbco4eDimensionalPreviewPanel';
import {mbco4eAssemblyPlanningReadout} from '../lib/mbco4eAssemblyPlanningReadout';
import {mbco5eReservationComparison} from '../lib/mbco5eReservationComparison';
import {mbcoCatalogPairReservationReadout} from '../lib/mbcoCatalogPairComparison';
import {checkoutReservationComparison} from '../lib/checkoutReservationComparison';
import {CheckoutReservationComparison} from './CheckoutReservationComparison';
import type {CheckoutPlacementPreviewControls} from './CheckoutPlacementPreviewPanel';
import type {CheckoutPlacementTrial} from '../lib/checkoutPlacementTrial';
import {spf120PlanningReadout} from '../lib/spf120PlanningReadout';
import {Spf120PlanningDossier} from './Spf120PlanningDossier';
import {noodlePlanningComparison} from '../lib/noodlePlanningComparison';
import {NoodlePlanningComparisonPanel} from './NoodlePlanningComparisonPanel';
import {checkoutLongRunComparison} from '../lib/checkoutLongRunComparison';
import {CheckoutLongRunComparisonPanel} from './CheckoutLongRunComparisonPanel';
import {bakeryNarrowCheckoutComparison} from '../lib/bakeryNarrowCheckoutComparison';
import {BakeryNarrowCheckoutComparison} from './BakeryNarrowCheckoutComparison';
import {apparelLg90CheckoutComparison} from '../lib/apparelLg90CheckoutComparison';
import {ApparelLg90CheckoutComparison} from './ApparelLg90CheckoutComparison';
import {tempoOakReservationComparison} from '../lib/tempoOakReservationComparison';
import {TempoOakReservationComparisonPanel} from './TempoOakReservationComparisonPanel';
import {intracNsvd2680CheckoutComparison} from '../lib/intracNsvd2680CheckoutComparison';
import {IntracNsvd2680CheckoutComparison} from './IntracNsvd2680CheckoutComparison';
import {mrsHighReservationComparison} from '../lib/mrsHighReservationComparison';
import {MrsHighReservationComparisonPanel} from './MrsHighReservationComparisonPanel';
import {nkbWidthReservationComparison} from '../lib/nkbWidthReservationComparison';
import {NkbWidthReservationComparisonPanel} from './NkbWidthReservationComparisonPanel';
import {NkbPlacementTrialPanel,type NkbPlacementTrialControls} from './NkbPlacementTrialPanel';
import type {Nkb120PlacementTrial} from '../lib/nkb120PlacementTrial';
import {kzLinkedReservationComparison} from '../lib/kzLinkedReservationComparison';
import {KzLinkedReservationComparisonPanel} from './KzLinkedReservationComparisonPanel';
import {bl008ChilledReservationComparison} from '../lib/bl008ChilledReservationComparison';
import {Bl008ChilledReservationComparisonPanel} from './Bl008ChilledReservationComparisonPanel';
import {sar350PreviewRoute1,type Sar350PlacementPreviewControls} from './Sar350PlacementPreviewPanel';
import type {Sar350PlacementTrial} from '../lib/sar350PlacementTrial';
import {Sar450PlanningReferencePanel} from './Sar450PlanningReferencePanel';

export interface PlanningReservationDisplay {
 reference: SamplePlanningReferenceV1;
 status: PlanningReferenceStatus;
 selectedKey: string|null;
 nkbTrial?:Nkb120PlacementTrial;
 checkoutTrial?:CheckoutPlacementTrial;
 sar350Trial?:Sar350PlacementTrial;
}
export function planningGapLabel(g:SamplePlanningGap):string{
 const ids=g.backlogIds.join(' / ');
 const dimensions=g.rectMm? `X${g.rectMm[0]} Y${g.rectMm[1]} W${g.rectMm[2]} D${g.rectMm[3]} mm` : '位置・寸法未確定';
 return `未配置・${g.label}、${g.priority}、台帳参照 ${ids||'なし'}、${dimensions}`;
}
/** Distinct visual-only world-space layer: not a fixture, selection, fit or export entity. */
export function PlanningReservationOverlay({display,project,activeLevelId,scale}:{display:PlanningReservationDisplay;project:StoreProject;activeLevelId:string;scale:number}){
 const {reference,status,selectedKey}=display;
 const nkbTrial=display.nkbTrial,nkbCandidate=nkbTrial?.candidate;
 const checkoutTrial=display.checkoutTrial,checkoutCandidate=checkoutTrial?.candidate;
 const sar350Trial=display.sar350Trial,sar350Candidate=sar350Trial?.candidate;
 const color=status==='original-layout'?'#087ea0':'#68776f';
 return <g data-role="planning-reservation-overlay" data-reference-status={status} pointerEvents="none" aria-hidden="true">
  {reference.gaps.map(g=>{
   if(!drawablePlanningGap(g,reference,project,activeLevelId,status))return null;
   const r=planningGapRect(g)!;const selected=g.key===selectedKey;
   const label='未配置 '+g.backlogIds.join('/');
   const showLabel=selected&&r.width*scale>=Math.max(94,label.length*9+12)&&r.depth*scale>=25;
   return <g key={g.key} data-gap-key={g.key} data-reference-state="unplaced-reference" data-rect-mm={g.rectMm!.join(',')}>
    <rect data-role="planning-reservation-outline" x={r.x} y={r.y} width={r.width} height={r.depth}
     fill="none" stroke={color} strokeWidth={selected?2.5:1.65} strokeDasharray="4 3" vectorEffect="non-scaling-stroke"/>
    {showLabel&&<text x={r.x+r.width/2} y={r.y+r.depth/2} dominantBaseline="central" textAnchor="middle" fontSize={10/scale} fontWeight={700} fill={color} style={{paintOrder:'stroke fill',stroke:'#f9fbf7',strokeWidth:3/scale}}>{label}</text>}
   </g>;
  })}
  {sar350Trial&&sar350Candidate&&status==='original-layout'&&sar350Candidate.levelId===activeLevelId&&sar350Candidate.gapKey===selectedKey&&sar350Candidate.sourceVersion===reference.origin.sourceVersion&&(()=>{
   const c=sar350Candidate,ready=sar350Trial.state==='preview-only',route=sar350PreviewRoute1(reference,sar350Trial);
   const cx=c.centerMm[0]/1000,cy=c.centerMm[1]/1000,nx=c.frontNormal[0],ny=c.frontNormal[1],color=ready?'#087ea0':'#b45309';
   return <g data-role="sar350-preview-ghost" data-state={sar350Trial.state} aria-hidden="true" pointerEvents="none">
    {route&&<rect data-role="sar350-preview-source-route1" data-rect-mm={route.join(',')} x={route[0]/1000} y={route[1]/1000} width={route[2]/1000} height={route[3]/1000} fill="none" stroke="#68776f" strokeDasharray="3 5" strokeWidth={1.5} vectorEffect="non-scaling-stroke"/>}
    <polygon data-role="sar350-preview-outline" points={c.outline.map(p=>p.x+','+p.y).join(' ')} fill={color} fillOpacity={0.12} stroke={color} strokeDasharray="6 3" strokeWidth={2} vectorEffect="non-scaling-stroke"/>
    <line data-role="sar350-preview-front-arrow" x1={cx} y1={cy} x2={cx+nx*.24} y2={cy+ny*.24} stroke={color} strokeWidth={2} vectorEffect="non-scaling-stroke"/>
    <polyline points={[[cx+nx*.17-ny*.045,cy+ny*.17+nx*.045],[cx+nx*.24,cy+ny*.24],[cx+nx*.17+ny*.045,cy+ny*.17-nx*.045]].map(p=>p.join(',')).join(' ')} fill="none" stroke={color} strokeWidth={2} vectorEffect="non-scaling-stroke"/>
   </g>;
  })()}
  {checkoutTrial&&checkoutCandidate&&status==='original-layout'&&checkoutCandidate.levelId===activeLevelId&&checkoutCandidate.gapKey===selectedKey&&(()=>{
   const c=checkoutCandidate,ready=checkoutTrial.state==='preview-only';
   const cx=c.centerMm[0]/1000,cy=c.centerMm[1]/1000,nx=c.staffSideNormal[0],ny=c.staffSideNormal[1],color=ready?'#087ea0':'#b45309';
   return <g data-role="checkout-preview-ghost" data-state={checkoutTrial.state} aria-hidden="true" pointerEvents="none">
    <polygon data-role="checkout-preview-outline" points={c.outline.map(p=>p.x+','+p.y).join(' ')} fill={color} fillOpacity={0.12} stroke={color} strokeDasharray="6 3" strokeWidth={2} vectorEffect="non-scaling-stroke"/>
    <line data-role="checkout-preview-staff-arrow" x1={cx} y1={cy} x2={cx+nx*.24} y2={cy+ny*.24} stroke={color} strokeWidth={2} vectorEffect="non-scaling-stroke"/>
    <polyline points={[[cx+nx*.17-ny*.045,cy+ny*.17+nx*.045],[cx+nx*.24,cy+ny*.24],[cx+nx*.17+ny*.045,cy+ny*.17-nx*.045]].map(p=>p.join(',')).join(' ')} fill="none" stroke={color} strokeWidth={2} vectorEffect="non-scaling-stroke"/>
   </g>;
  })()}
  {nkbTrial&&nkbCandidate&&status==='original-layout'&&nkbCandidate.levelId===activeLevelId&&nkbCandidate.gapKey===selectedKey&&(()=>{
   const c=nkbCandidate,ready=nkbTrial.state==='preview-only';
   const cx=c.centerMm[0]/1000,cy=c.centerMm[1]/1000,nx=c.frontNormal[0],ny=c.frontNormal[1],color=ready?'#087ea0':'#b45309';
   return <g data-role="nkb-trial-ghost" data-state={nkbTrial.state} aria-hidden="true" pointerEvents="none">
    <polygon points={c.outline.map(p=>p.x+','+p.y).join(' ')} fill={color} fillOpacity={0.12} stroke={color} strokeDasharray="6 3" strokeWidth={2} vectorEffect="non-scaling-stroke"/>
    <line x1={cx} y1={cy} x2={cx+nx*.24} y2={cy+ny*.24} stroke={color} strokeWidth={2} vectorEffect="non-scaling-stroke"/>
    <polyline points={[ [cx+nx*.17-ny*.045,cy+ny*.17+nx*.045],[cx+nx*.24,cy+ny*.24],[cx+nx*.17+ny*.045,cy+ny*.17-nx*.045] ].map(p=>p.join(',')).join(' ')} fill="none" stroke={color} strokeWidth={2} vectorEffect="non-scaling-stroke"/>
    <text x={cx} y={cy-.06} textAnchor="middle" fontSize={10/scale} fill={color} fontWeight={700} style={{paintOrder:'stroke fill',stroke:'#f9fbf7',strokeWidth:2.5/scale}}>{ready?'NKB-120 仮':'枠超過／要確認'}</text>
   </g>;
  })()}
 </g>;
}
export function PlanningReservationPanel({reference,status,project,activeLevelId,visible,selectedKey,onToggle,onSelect,nkbTrialControls,checkoutPreviewControls,sar350PreviewControls,mbcoDocument}:{reference:SamplePlanningReferenceV1;status:PlanningReferenceStatus;project:StoreProject;activeLevelId:string;visible:boolean;selectedKey:string|null;onToggle:()=>void;onSelect:(key:string)=>void;nkbTrialControls?:NkbPlacementTrialControls;checkoutPreviewControls?:CheckoutPlacementPreviewControls;sar350PreviewControls?:Sar350PlacementPreviewControls;mbcoDocument?:FloorplanDocument}){
 const selected=reference.gaps.find(g=>g.key===selectedKey);
 const candidateCauses=visible&&selected&&mbcoDocument?.project.id===project.id?readPlanningAssetCause(mbcoDocument,reference,selected.key,activeLevelId):null;
 const mbcoReference=selected?mbco4ePlanningReference(reference,selected):null;
 const assemblyReadout=selected&&mbcoReference?mbco4eAssemblyPlanningReadout(reference,selected,project,status,activeLevelId):null;
 const catalogComparison=selected&&mbcoReference?mbco5eReservationComparison(reference,selected,project,status,activeLevelId):null;
 const pairReadout=selected&&mbcoReference?mbcoCatalogPairReservationReadout(reference,selected,project,status,activeLevelId):null;
 const checkoutComparison=selected?checkoutReservationComparison(reference,selected,project,status,activeLevelId):null;
 const spfReference=selected?spf120PlanningReadout(reference,selected,project,status,activeLevelId):null;
 const noodleReference=selected?noodlePlanningComparison(reference,selected,project,status,activeLevelId):null;
 const longCheckoutReference=selected?checkoutLongRunComparison(reference,selected,project,status,activeLevelId):null;
 const bakeryNarrow=selected?bakeryNarrowCheckoutComparison(reference,selected,project,status,activeLevelId):null;
 const apparelLg90=selected?apparelLg90CheckoutComparison(reference,selected,project,status,activeLevelId):null;
 const tempoOakReference=selected?tempoOakReservationComparison(reference,selected,project,status,activeLevelId):null;
 const intracNsvd2680=selected?intracNsvd2680CheckoutComparison(reference,selected,project,status,activeLevelId):null;
 const mrsHighReference=selected?mrsHighReservationComparison(reference,selected,project,status,activeLevelId):null;
 const nkbWidthReference=selected?nkbWidthReservationComparison(reference,selected,project,status,activeLevelId):null;
 const kzLinkedReference=selected?kzLinkedReservationComparison(reference,selected,project,status,activeLevelId):null;
 const bl008ChilledReference=selected?bl008ChilledReservationComparison(reference,selected,project,status,activeLevelId):null;
 const sameLevel=reference.origin.sourceLevelId===activeLevelId;
 const statusText=status==='source-level-missing'?'元の階が現図にありません・元予約参考（要確認）':status==='edited-layout'?'レイアウト編集済・元予約参考（要確認）':'元サンプル予約・参考';
 return <section aria-label="未配置予約の参照" data-role="planning-reservation-panel" className="planning-reservation-panel"
  onKeyDown={event=>{if(event.key==='Escape'&&visible){event.preventDefault();onToggle();}event.stopPropagation();}}>
  <button type="button" aria-pressed={visible} aria-label={`未配置予約（${reference.gaps.length}）`} onClick={onToggle} className="planning-reservation-toggle">
   未配置予約（{reference.gaps.length}）{visible?' ／ 表示中':' ／ OFF'}
  </button>
  {visible&&<>
   <p data-role="planning-reservation-status" role="status" style={{fontSize:12,margin:'8px 0',color:status==='original-layout'?'var(--text)':'var(--warn)'}}>{statusText}{!sameLevel?'・元の階以外は図示しません':''}</p>
   <label data-role="planning-reservation-selector-label" style={{display:'block',fontSize:12,margin:'6px 0 8px'}}>
    <span data-role="planning-reservation-selector-caption" style={{display:'block',marginBottom:3}}>予約を選択（{reference.gaps.length}）</span>
    <select data-role="planning-reservation-select" aria-label={`未配置予約の選択（${reference.gaps.length}）`}
      value={selected?.key??''} onChange={event=>{const key=event.currentTarget.value;if(key&&reference.gaps.some(g=>g.key===key)&&key!==selected?.key)onSelect(key);}}
      style={{boxSizing:'border-box',width:'100%',maxWidth:'100%',minHeight:44,fontSize:12,background:'var(--bg-input)',color:'var(--text)',border:'1px solid var(--border-strong)',borderRadius:7,colorScheme:'dark'}}>
     <option value="" disabled>未配置予約を選択</option>
     {reference.gaps.map(g=><option key={g.key} value={g.key}>{g.priority}　{g.label}{g.rectMm?`（W${g.rectMm[2]}×D${g.rectMm[3]}）`:'（位置未確定）'}</option>)}
    </select>
   </label>
   {selected&&<div data-role="planning-reservation-detail" aria-label="選択した未配置予約の詳細" style={{border:'1px solid var(--border)',borderRadius:6,padding:8,fontSize:12,overflowWrap:'anywhere'}}>
    <strong>{selected.priority}　{selected.label}・元未配置予約</strong>
    {selected.rectMm?<p data-role="planning-reservation-frame" style={{margin:'5px 0'}}>元仮枠 W {selected.rectMm[2]} × D {selected.rectMm[3]} mm（参考）</p>:<p style={{margin:'5px 0'}}>位置・寸法未確定（図示なし）</p>}
    {!!selected.rectMm&&!drawablePlanningGap(selected,reference,project,activeLevelId,status)&&<p>元の位置は現階に図示できません・要確認。</p>}
    {selected.candidateReference&&!spfReference&&<p>参考候補：{selected.candidateReference.label}（元記録：登録・配置なし）</p>}
    {candidateCauses&&<PlanningAssetCauseReadout readout={candidateCauses}/>}
    {spfReference&&<Spf120PlanningDossier key={reference.origin.sourceVersion+':'+selected.key} readout={spfReference}/>}
    {noodleReference&&<NoodlePlanningComparisonPanel key={reference.origin.sourceVersion+':'+selected.key} readout={noodleReference}/>}
    {longCheckoutReference&&<CheckoutLongRunComparisonPanel key={reference.origin.sourceVersion+':'+selected.key} readout={longCheckoutReference} customPlateContext={mbcoDocument&&mbcoDocument.project.id===project.id&&JSON.stringify(mbcoDocument.project.planningReference)===JSON.stringify(sanitizePlanningReference(reference))?{document:mbcoDocument,visible,activeLevelId,selectedGapKey:selected.key}:undefined}/>}
    {mbcoReference&&mbcoDocument&&mbcoDocument.project.id===project.id&&JSON.stringify(mbcoDocument.project.planningReference)===JSON.stringify(sanitizePlanningReference(reference))&&selected&&(selected.key==='oven'||selected.key==='oven-proofer-assembly')&&<Mbco4eDimensionalPreviewPanel key={reference.origin.sourceVersion+':'+selected.key+':'+activeLevelId} document={mbcoDocument} activeLevelId={activeLevelId} gapKey={selected.key}/>}
    {mbcoReference&&<Mbco4ePlanningDossier reference={mbcoReference} assemblyReadout={assemblyReadout} catalogComparison={catalogComparison} pairReadout={pairReadout}/>}
    {checkoutComparison&&<CheckoutReservationComparison readout={checkoutComparison} previewControls={checkoutComparison.state==='source-arithmetic-only'&&checkoutComparison.scope==='cvs'?checkoutPreviewControls:undefined}/>}
    {bakeryNarrow&&<BakeryNarrowCheckoutComparison readout={bakeryNarrow}/>}
    {apparelLg90&&<ApparelLg90CheckoutComparison readout={apparelLg90}/>}
    {tempoOakReference&&<TempoOakReservationComparisonPanel key={reference.origin.sourceVersion+':'+selected.key+':'+tempoOakReference.state} readout={tempoOakReference}/>}
    {intracNsvd2680&&<IntracNsvd2680CheckoutComparison readout={intracNsvd2680}/>}
    {mrsHighReference&&<MrsHighReservationComparisonPanel key={reference.origin.sourceVersion+':'+selected.key} readout={mrsHighReference}/>}
    {nkbWidthReference&&<NkbWidthReservationComparisonPanel key={reference.origin.sourceVersion+':'+selected.key+':'+nkbWidthReference.state} readout={nkbWidthReference}/>}
    {nkbTrialControls&&nkbWidthReference&&<NkbPlacementTrialPanel controls={nkbTrialControls}/>}
    {kzLinkedReference&&<KzLinkedReservationComparisonPanel key={reference.origin.sourceVersion+':'+selected.key+':'+kzLinkedReference.state} readout={kzLinkedReference}/>}
    {bl008ChilledReference&&<Bl008ChilledReservationComparisonPanel key={reference.origin.sourceVersion+':'+selected.key+':'+bl008ChilledReference.state} readout={bl008ChilledReference} previewControls={bl008ChilledReference.state==='source-arithmetic-only'&&bl008ChilledReference.scope==='open-front-multistage-reference'?sar350PreviewControls:undefined}/>}
    {bl008ChilledReference&&<Sar450PlanningReferencePanel key={'sar450:'+reference.origin.sourceVersion+':'+selected.key+':'+bl008ChilledReference.state} readout={bl008ChilledReference}/>}
    <details data-role="planning-reservation-selected-source">
     <summary style={{boxSizing:'border-box',minHeight:44,padding:'11px 0',lineHeight:1.45,cursor:'pointer'}}>元予約の座標・資料</summary>
     <p>台帳参照ID：{selected.backlogIds.join(' / ')||'なし'}（連携リンク未設定）</p>
     {selected.rectMm&&<p>元予約：X {selected.rectMm[0]} / Y {selected.rectMm[1]} mm<br/>W {selected.rectMm[2]} × D {selected.rectMm[3]} mm</p>}
     {selected.sizeBasis&&<p>{selected.sizeBasis}</p>}
     <p>必要製品寸法・不足寸法：未確定</p><p>{selected.reason}</p>
    </details>
   </div>}
   <details data-role="planning-reservation-list" style={{marginTop:8}}>
    <summary style={{boxSizing:'border-box',minHeight:44,padding:'11px 0',lineHeight:1.45,cursor:'pointer'}}>予約一覧（{reference.gaps.length}）・詳細</summary>
    <ul aria-label="未配置予約一覧" style={{padding:0,listStyle:'none',display:'grid',gap:5,margin:'6px 0'}}>
     {reference.gaps.map(g=><li key={g.key}>
      <button type="button" aria-pressed={g.key===selectedKey} aria-label={planningGapLabel(g)} onClick={()=>onSelect(g.key)} className="planning-reservation-row">
       <strong>{g.priority}　{g.label}</strong><br/><small>未配置・{g.backlogIds.join(' / ')||'台帳ID未設定'}<br/>{g.rectMm?`W${g.rectMm[2]} × D${g.rectMm[3]} mm（参考）`:'位置・寸法未確定'}</small>
      </button>
     </li>)}
    </ul>
   </details>
   {!!reference.planningMemos?.length&&<details data-role="planning-reservation-memo-list">
    <summary style={{boxSizing:'border-box',minHeight:44,padding:'11px 0',lineHeight:1.45,cursor:'pointer'}}>計画参考メモ（{reference.planningMemos.length}）</summary>
    <section aria-label="予約数に含めない計画参考メモ" data-role="planning-reference-memos">
     <strong>計画参考メモ（未配置予約数・設備充足判定と別）</strong>
     {reference.planningMemos.map(m=><article key={m.key} data-memo-key={m.key} data-state={m.state} style={{fontSize:12,margin:'8px 0',padding:6,border:'1px solid var(--border)',borderRadius:5}}>
      <strong>{m.label}</strong><p>{m.detail}</p>
      {!!m.backlogIds?.length&&<small>参照ID：{m.backlogIds.join(' / ')}（需要充足の認定なし）</small>}
     </article>)}
    </section>
   </details>}
   <details data-role="planning-reservation-origin">
    <summary style={{boxSizing:'border-box',minHeight:44,padding:'11px 0',lineHeight:1.45,cursor:'pointer'}}>破線・出典について</summary>
    <p style={{fontSize:11,margin:'6px 0'}}>破線＝未配置の保存参照。製品寸法・確定位置・数量・価格・施工条件ではありません。</p>
    <p style={{fontSize:11,margin:'6px 0',overflowWrap:'anywhere'}}>出典：{reference.origin.sampleId} ／ {reference.origin.sourceVersion}（出典未再検証）</p>
   </details>
  </>}
 </section>;
}
