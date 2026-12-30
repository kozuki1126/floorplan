import type {DirectionalApplianceAdvisoryV4} from '../lib/directionalApplianceAdvisoryV4';
import {DirectionalApplianceAdvisoryDisclosureV3} from './DirectionalApplianceAdvisoryDisclosureV3';
const rlabel={closed:'本体','authored-front':'設計前面余裕（入力値）','authored-side-left':'設計側面余裕（左・入力値）','authored-side-right':'設計側面余裕（右・入力値）'} as const;
const block={'floor-boundary':'床輪郭外','wall-projection':'壁投影','other-floor-fixture':'他床什器','obstacle':'障害物'} as const;
export function DirectionalApplianceAdvisoryDisclosureV4({result}:{result:DirectionalApplianceAdvisoryV4}){
 if(result.status!=='authored-review'&&result.status!=='authored-no-positive-overlap'&&result.status!=='authored-not-assessed')return <DirectionalApplianceAdvisoryDisclosureV3 result={result}/>;
 return <details className="model-reference-details" data-role="directional-author-band-v4" data-status={result.status}>
  <summary style={{minHeight:44,overflowWrap:'anywhere'}} onKeyDown={event=>{if(event.key==='Enter'||event.key===' '||event.code==='Space')event.stopPropagation()}}>
   <strong>{result.summary}</strong><small style={{display:'block'}}>設計入力の2D参考／メーカー・法令値ではありません／施工・安全未確認</small>
   {result.status!=='authored-not-assessed'&&result.hits.length>0&&<small style={{display:'block'}} data-role="directional-author-band-flags">{[result.flags.closed?'本体':null,result.flags.authoredFront?'前面入力帯':null,result.flags.authoredSide?'側面入力帯':null,result.flags.boundary?'床輪郭外':null,result.flags.wall?'壁投影':null].filter(Boolean).join(' ／ ')}</small>}
  </summary>
  <div className="model-reference-detail-body" style={{overflowWrap:'anywhere'}}>
   {result.status==='authored-not-assessed'?<p>{result.reason}</p>:<>
    <p><strong>{result.product.model}</strong> ／ 正面 {result.frontDirection}</p>
    <p>{result.product.frontKind==='open-display'?'前面開放（ヒンジ扉なし）':'ヒンジ扉なし'}。メーカー前方最小値・給排気必要寸法：未確認（0mmとは見なしません）。</p>
    <p>前面余裕 {result.authoredReference.frontMm}mm ／ 側面余裕 {result.authoredReference.sideMm}mm（現在の設計入力のみ）</p>
    <p><a href={result.product.sourceUrl} target="_blank" rel="noopener noreferrer">{result.product.sourceLabel}</a></p>
    <p>{result.product.note}</p>
    {result.product.frontKind==='dedicated-handwash'&&<small className="hint" data-role="handwash-utility-guidance">給排水口径の資料不一致は、別表示「専用手洗い器・給排水参考」（utility V3）で確認してください。ここでは口径・接続を判定しません。</small>}
    {result.hits.length?<ul aria-label="設計入力参考帯の重なり">{result.hits.map(h=><li key={JSON.stringify([h.region,h.kind,h.id])}>{rlabel[h.region]} ／ {block[h.kind]}：{h.label||h.id}（{h.overlapAreaMm2.toLocaleString('ja-JP',{maximumFractionDigits:2})}mm²）</li>)}</ul>:<p>限定した静的比較に正面積の重なりなし。使用可能・実動線・施工可・安全とは判定しません。</p>}
    <small>面積は個別の図面投影比較。合計・安全距離ではありません。微小接触閾値0.01mm²。</small>
   </>}
   <p>{result.scope}</p>
  </div>
 </details>;
}
