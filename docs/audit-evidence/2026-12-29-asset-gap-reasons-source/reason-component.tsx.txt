import type {PlanningAssetCauseReadout as CauseReadout,PlanningAssetCauseRow} from '../lib/planningAssetCauseReadoutV1';

const label:Record<PlanningAssetCauseRow['cause'],string>={
 'registered-not-placed':'登録候補・現階0',
 'placed-records':'配置記録あり',
 'generated-unregistered-reference':'生成証跡・台帳未登録',
 'source-pending':'資料待ち・生成未確認',
 'support-review':'支持条件の検討',
 'unconfirmed':'未照合'
};
export function PlanningAssetCauseReadout({readout}:{readout:CauseReadout}){
 const groups=readout.rows.reduce<Record<string,number>>((counts,row)=>({...counts,[row.cause]:(counts[row.cause]??0)+1}),{});
 const summary=Object.entries(groups).map(([cause,n])=>label[cause as PlanningAssetCauseRow['cause']]+' '+n).join(' / ');
 return <details data-role="planning-asset-cause-readout" style={{margin:'7px 0'}} onKeyDown={event=>{
  if(event.key==='Escape'&&event.currentTarget.open){event.preventDefault();event.stopPropagation();event.currentTarget.open=false;event.currentTarget.querySelector('summary')?.focus();}
 }}>
  <summary style={{boxSizing:'border-box',minHeight:44,padding:'10px 0',lineHeight:1.45,cursor:'pointer',overflowWrap:'anywhere'}}>
   候補現況（{readout.rows.length}） <small>{summary}</small>
  </summary>
  <ul aria-label="元予約の候補現況" style={{paddingLeft:18,margin:'3px 0'}}>
   {readout.rows.map(row=><li key={row.backlogId} data-cause={row.cause} style={{margin:'4px 0'}}>
    <strong>{row.backlogId}{row.model?' '+row.model:''}</strong>：{label[row.cause]}
    {row.placementCount!==null&&row.placementCount>0&&<> {row.placementCount}件（登録情報一致 {row.linkedCount}件）</>}
    {row.otherLevelCount!==null&&row.otherLevelCount>0&&<>・他階 {row.otherLevelCount}件</>}
    {row.visualHold&&<>・過去の視覚HOLD記録</>}
    {row.historicalOcclusion&&<>・過去の正面遮蔽記録</>}
   </li>)}
  </ul>
  <small>台帳照合は限定範囲。元予約は充足未判定。{readout.fixtureLayer==='hidden-setting'?'什器レイヤーOFF。':'什器レイヤーON。'} 実描画・視認性未確認。</small>
 </details>;
}
