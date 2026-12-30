import type {UtilityReferenceLayerV2} from '../lib/utilityReferencePointLayerV2';
import {sinkReferenceVisibleV2} from '../lib/utilityReferencePointLayerV2';
import {UtilityReferenceDisclosureV1,UtilityReferencePlanLayerV1} from './UtilityReferenceLayerV1';
import {formatLengthInput} from '../lib/units';
type Props={result:UtilityReferenceLayerV2;requestedScopeKey:string|null;onRequestScopeKey:(key:string|null)=>void};
const mm=(v:number)=>formatLengthInput(v,'mm');
export function UtilityReferenceDisclosureV2({result,requestedScopeKey,onRequestScopeKey}:Props){
 if(result.status==='sink-not-assessed')return <small role="status" className="hint" data-role="sink-utility-reference-hold">二槽シンク排水参考点：型番・原寸・設置条件未確認。接続・給水口は判断しません。</small>;
 if(result.status!=='sink-reference-only')return <UtilityReferenceDisclosureV1 result={result} requestedScopeKey={requestedScopeKey} onRequestScopeKey={onRequestScopeKey}/>;
 const shown=sinkReferenceVisibleV2(result,requestedScopeKey);
 return <details className="model-reference-details" data-role="sink-utility-reference-disclosure">
  <summary style={{minHeight:44}} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '||e.code==='Space')e.stopPropagation()}}>
   <strong>排水参考点 2</strong><small className="hint">図面とCG近似に30 mm差・未接続・給水口／高さ不明</small>
  </summary>
  <div className="model-reference-detail-body">
   <label style={{display:'flex',alignItems:'center',gap:8,minHeight:44}}><input type="checkbox" checked={shown} onChange={e=>onRequestScopeKey(e.target.checked?result.scopeKey:null)}/>平面に参考点を表示</label>
   {result.points.map(p=><div key={p.id} data-role="sink-utility-reference-coordinate">
    <strong>{p.label}</strong><div>メーカー図面：X {mm(p.officialX)} / Y {mm(p.officialY)} mm</div>
    <small>CG閉形状近似：X {mm(p.cgProxyX)} / Y {mm(p.cgProxyY)} mm（局所前方 30 mm）</small>
   </div>)}
   <a href={result.sourceUrl} target="_blank" rel="noreferrer">{result.drawing}</a>
   <small className="hint">● メーカー参考点／○ CG近似。低倍率ではCG点を省略。基準はメーカー図面。接続先・給水口・Z・配管施工は未確認。設計・モデル・通常出力・価格を変更しません。</small>
  </div>
 </details>;
}
export function UtilityReferencePlanLayerV2({result,requestedScopeKey,scale}:Omit<Props,'onRequestScopeKey'>&{scale:number}){
 if(result.status==='sink-not-assessed')return null;
 if(result.status!=='sink-reference-only')return <UtilityReferencePlanLayerV1 result={result} requestedScopeKey={requestedScopeKey} scale={scale}/>;
 if(!sinkReferenceVisibleV2(result,requestedScopeKey)||!Number.isFinite(scale)||scale<=0)return null;
 const [a,b]=result.points;if(!a||!b||Math.hypot(a.officialX-b.officialX,a.officialY-b.officialY)*scale<30)return null;
 return <g pointerEvents="none" aria-hidden="true" data-role="sink-utility-reference-plan-layer">
  {result.points.map(p=><g key={p.id}>
   <circle data-role="sink-utility-official-point" cx={p.officialX} cy={p.officialY} r={5/scale} fill="#2469a3" stroke="#fff" strokeWidth={1.5} vectorEffect="non-scaling-stroke"/>
   {Math.hypot(p.officialX-p.cgProxyX,p.officialY-p.cgProxyY)*scale>=12&&<circle data-role="sink-utility-cg-proxy-point" cx={p.cgProxyX} cy={p.cgProxyY} r={5/scale} fill="none" stroke="#b96024" strokeDasharray={`${2/scale} ${1/scale}`} strokeWidth={1.8} vectorEffect="non-scaling-stroke"/>}
   <text x={p.officialX+8/scale} y={p.officialY-7/scale} fontSize={12/scale} className="dimension-label" style={{strokeWidth:3/scale}}>{p.id}</text>
  </g>)}
 </g>;
}
