import type { SamplePlanningGap, SamplePlanningReferenceV1, StoreProject } from '../types';
import { drawablePlanningGap, planningGapRect, type PlanningReferenceStatus } from '../lib/planningReservationReference';
import {mbco4ePlanningReference} from '../lib/mbco4ePlanningReference';
import {Mbco4ePlanningDossier} from './Mbco4ePlanningDossier';
import {mbco4eAssemblyPlanningReadout} from '../lib/mbco4eAssemblyPlanningReadout';
import {checkoutReservationComparison} from '../lib/checkoutReservationComparison';
import {CheckoutReservationComparison} from './CheckoutReservationComparison';

export interface PlanningReservationDisplay {
 reference: SamplePlanningReferenceV1;
 status: PlanningReferenceStatus;
 selectedKey: string|null;
}
export function planningGapLabel(g:SamplePlanningGap):string{
 const ids=g.backlogIds.join(' / ');
 const dimensions=g.rectMm? `X${g.rectMm[0]} Y${g.rectMm[1]} W${g.rectMm[2]} D${g.rectMm[3]} mm` : '位置・寸法未確定';
 return `未配置・${g.label}、${g.priority}、台帳参照 ${ids||'なし'}、${dimensions}`;
}
/** Distinct visual-only world-space layer: not a fixture, selection, fit or export entity. */
export function PlanningReservationOverlay({display,project,activeLevelId,scale}:{display:PlanningReservationDisplay;project:StoreProject;activeLevelId:string;scale:number}){
 const {reference,status,selectedKey}=display;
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
 </g>;
}
export function PlanningReservationPanel({reference,status,project,activeLevelId,visible,selectedKey,onToggle,onSelect}:{reference:SamplePlanningReferenceV1;status:PlanningReferenceStatus;project:StoreProject;activeLevelId:string;visible:boolean;selectedKey:string|null;onToggle:()=>void;onSelect:(key:string)=>void}){
 const selected=reference.gaps.find(g=>g.key===selectedKey);
 const mbcoReference=selected?mbco4ePlanningReference(reference,selected):null;
 const assemblyReadout=selected&&mbcoReference?mbco4eAssemblyPlanningReadout(reference,selected,project,status,activeLevelId):null;
 const checkoutComparison=selected?checkoutReservationComparison(reference,selected,project,status,activeLevelId):null;
 const sameLevel=reference.origin.sourceLevelId===activeLevelId;
 const statusText=status==='source-level-missing'?'元の階が現図にありません・元予約参考（要確認）':status==='edited-layout'?'レイアウト編集済・元予約参考（要確認）':'元サンプル予約・参考';
 return <section aria-label="未配置予約の参照" data-role="planning-reservation-panel" className="planning-reservation-panel"
  onKeyDown={event=>{if(event.key==='Escape'&&visible){event.preventDefault();onToggle();}event.stopPropagation();}}>
  <button type="button" aria-pressed={visible} aria-label={`未配置予約（${reference.gaps.length}）`} onClick={onToggle} className="planning-reservation-toggle">
   未配置予約（{reference.gaps.length}）{visible?' ／ 表示中':' ／ OFF'}
  </button>
  {visible&&<>
   <p role="status" style={{fontSize:12,margin:'8px 0',color:status==='original-layout'?'var(--text)':'var(--warn)'}}>{statusText}{!sameLevel?'・元の階以外は図示しません':''}</p>
   <p style={{fontSize:11,margin:'6px 0'}}>破線＝未配置の保存参照。製品寸法・確定位置・数量・価格・施工条件ではありません。</p>
   <p style={{fontSize:11,margin:'6px 0'}}>出典：{reference.origin.sampleId} ／ {reference.origin.sourceVersion}（出典未再検証）</p>
   <ul aria-label="未配置予約一覧" style={{padding:0,listStyle:'none',display:'grid',gap:5,margin:'8px 0'}}>
    {reference.gaps.map(g=><li key={g.key}>
     <button type="button" aria-pressed={g.key===selectedKey} aria-label={planningGapLabel(g)} onClick={()=>onSelect(g.key)} className="planning-reservation-row">
      <strong>{g.priority}　{g.label}</strong><br/><small>未配置・{g.backlogIds.join(' / ')||'台帳ID未設定'}<br/>{g.rectMm?`W${g.rectMm[2]} × D${g.rectMm[3]} mm（参考）`:'位置・寸法未確定'}</small>
     </button>
    </li>)}
   </ul>
   {!!reference.planningMemos?.length&&<section aria-label="予約数に含めない計画参考メモ" data-role="planning-reference-memos" style={{borderTop:'1px dashed var(--border)',marginTop:10,paddingTop:8}}>
    <strong>計画参考メモ（未配置予約数・設備充足判定と別）</strong>
    {reference.planningMemos.map(m=><article key={m.key} data-memo-key={m.key} data-state={m.state} style={{fontSize:12,margin:'8px 0',padding:6,border:'1px solid var(--border)',borderRadius:5}}>
     <strong>{m.label}</strong><p>{m.detail}</p>
     {!!m.backlogIds?.length&&<small>参照ID：{m.backlogIds.join(' / ')}（需要充足の認定なし）</small>}
    </article>)}
   </section>}
   {selected&&<div data-role="planning-reservation-detail" aria-label="選択した未配置予約の詳細" style={{border:'1px solid var(--border)',borderRadius:6,padding:8,fontSize:12}}>
    <strong>{selected.label}・未配置</strong>
    <p>台帳参照ID：{selected.backlogIds.join(' / ')||'なし'}（連携リンク未設定）</p>
    {selected.rectMm?<><p>元予約：X {selected.rectMm[0]} / Y {selected.rectMm[1]} mm<br/>W {selected.rectMm[2]} × D {selected.rectMm[3]} mm</p>
     {!drawablePlanningGap(selected,reference,project,activeLevelId,status)&&<p>元の位置は現階に図示できません・要確認。</p>}</>:<p>位置・寸法未確定（図示なし）</p>}
    {selected.sizeBasis&&<p>{selected.sizeBasis}</p>}
    {selected.candidateReference&&<p>参考候補：{selected.candidateReference.label}（登録・配置なし）</p>}
    <p>必要製品寸法・不足寸法：未確定</p>
    {mbcoReference&&<Mbco4ePlanningDossier reference={mbcoReference} assemblyReadout={assemblyReadout}/>}
    {checkoutComparison&&<CheckoutReservationComparison readout={checkoutComparison}/>}
    <p>{selected.reason}</p>
   </div>}
  </>}
 </section>;
}
