import type { DirectionalApplianceAdvisoryV2, ReferenceHit } from '../lib/directionalApplianceAdvisoryV2';
const regionLabel:Record<ReferenceHit['region'],string>={
 closed:'閉時本体', 'open-front':'開扉前方参考', 'open-side-left':'開扉側方参考（左）',
 'open-side-right':'開扉側方参考（右）','source-airflow-front':'メーカー正面給排気参考帯',
 'authored-front':'設計前面余裕（入力値）','authored-side-left':'設計側面余裕（左・入力値）','authored-side-right':'設計側面余裕（右・入力値）'
};
const blockerLabel:Record<ReferenceHit['kind'],string>={'floor-boundary':'床輪郭外','wall-projection':'壁投影','other-floor-fixture':'他床什器','obstacle':'障害物'};
const mm=(v:number|null)=>v===null?'未評価':v.toLocaleString('ja-JP',{maximumFractionDigits:2})+'mm';
/** Dormant presentation only. One selected-asset disclosure; no commit callback,
 * auto-rotation, geometry inference/renderer or data/price side effect. */
export function DirectionalApplianceAdvisoryDisclosureV2({result}:{result:DirectionalApplianceAdvisoryV2}){
 if(result.status==='not-applicable')return null;
 const unknown=result.status==='not-assessed';
 return <details className="model-reference-details" data-role="directional-appliance-advisory" data-status={result.status}>
  <summary style={{minHeight:44,overflowWrap:'anywhere'}} onKeyDown={event=>{if(event.key==='Enter'||event.key===' '||event.code==='Space')event.stopPropagation();}}>
   <strong>{result.summary}</strong>
   <small style={{display:'block'}}>設計上の2D参考／開閉・放熱・実動線・施工・安全未確認</small>
  </summary>
  <div className="model-reference-detail-body" style={{overflowWrap:'anywhere'}}>
   {unknown?<p>{result.reason}</p>:<>
     <p><strong>{result.product.model}</strong> ／ 正面 {result.frontDirection}</p>
     <p>公称D{result.product.nominalDepthMm} ／ 閉時登録D{result.product.closedDepthMm}mm</p>
     {result.product.openDepthMm===null?<p>引戸等の操作範囲：未評価（0mmと見なしません）</p>:<p>出典の開時D{result.product.openDepthMm}mm／前方増分{mm(result.manufacturerFrontExtraMm)}{result.product.documentedSideProjectionMm===null?'／側方操作範囲：未評価（0mmと見なしません）':<>／側方図示{mm(result.product.documentedSideProjectionMm)}を左右に保守的に反映</>}</p>}
     {result.manufacturerAirflowFrontMm!==null&&<p>メーカー正面給排気：{mm(result.manufacturerAirflowFrontMm)}以上の図面参考帯（閉時登録外形前面から全幅保守比較、空気挙動や合適を証明しません）</p>}
     <p>前面余裕 {mm(result.authoredReference.frontMm)} ／ 側面余裕 {mm(result.authoredReference.sideMm)}（現設計入力、メーカー・法令値ではありません）</p>
     <p><a href={result.product.sourceUrl} target="_blank" rel="noopener noreferrer">出典 {result.product.drawing}</a></p>
     <p>{result.product.referenceNote}</p>
     {result.hits.length>0?<ul aria-label="参考範囲の重なり">{result.hits.map(h=>
       <li key={JSON.stringify([h.region,h.kind,h.id])}>{regionLabel[h.region]} ／ {blockerLabel[h.kind]}：{h.label||h.id}（{h.overlapAreaMm2.toLocaleString('ja-JP',{maximumFractionDigits:2})}mm²）</li>
     )}</ul>:<p>この限定範囲で正面積の重なりなし。必要条件の充足・通行可能・施工可とは判定しません。</p>}
     <small>面積は個別比較。重複する帯や対象の合計ではありません。微小接触判定閾値0.01mm²。</small>
   </>}
   <p>{result.scope}</p>
  </div>
 </details>;
}
