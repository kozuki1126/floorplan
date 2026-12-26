import {deriveTenantShellDimensionReadout} from '../lib/tenantShellDimensionReadout';
const fmt=(n:number)=>n.toLocaleString('ja-JP',{maximumFractionDigits:1,useGrouping:false});
export function TenantShellDimensionReadout({source}:{source:Parameters<typeof deriveTenantShellDimensionReadout>[0]}){
 const r=deriveTenantShellDimensionReadout(source);
 if(r.state==='hidden')return null;
 if(r.state==='hold')return <p data-role="tenant-shell-dimension-readout" data-state="hold" className="hint" role="status">通常3D外皮の形状対応未確認</p>;
 const pair=(a:number,b:number)=>fmt(a)+'→'+fmt(b);
 return <details className="panel-block" key={source.selection.type+':'+source.selection.id+':'+r.levelId} data-role="tenant-shell-dimension-readout" data-state="difference">
  <summary style={{minHeight:44,cursor:'pointer',alignContent:'center'}}><strong>通常3D外皮との差</strong> <span className="hint">{source.selection.type==='opening'?'開口上部'+pair(r.registeredLintelMm,r.normalLintelMm):'厚'+pair(r.registeredThicknessMm,r.normalThicknessMm)+'・高'+pair(r.registeredHeightMm,r.normalHeightMm)} mm</span></summary>
  <p className="hint">登録壁 → 通常3D外皮基準（mm）</p>
  <div>厚 {pair(r.registeredThicknessMm,r.normalThicknessMm)}／高 {pair(r.registeredHeightMm,r.normalHeightMm)} mm</div>
  <div>開口上部 {pair(r.registeredLintelMm,r.normalLintelMm)} mm</div>
  <p className="hint">開口 {fmt(r.openingWidthMm)}×{fmt(r.openingHeightMm)} mm／階基準 {fmt(r.datumMm)} mm</p>
  <p className="hint">図面は登録壁、通常3D・GLBは外皮参考表現。施工・通過可否未確認。</p>
 </details>;
}
