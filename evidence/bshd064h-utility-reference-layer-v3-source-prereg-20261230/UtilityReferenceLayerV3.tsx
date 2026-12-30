import type {UtilityReferenceLayerV3} from '../lib/utilityReferencePointLayerV3';
import {handwashReferenceVisibleV3} from '../lib/utilityReferencePointLayerV3';
import {UtilityReferenceDisclosureV2,UtilityReferencePlanLayerV2} from './UtilityReferenceLayerV2';
import {formatLengthInput} from '../lib/units';
type Props={result:UtilityReferenceLayerV3;requestedScopeKey:string|null;onRequestScopeKey:(key:string|null)=>void};
const mm=(v:number)=>formatLengthInput(v,'mm');
export function UtilityReferenceDisclosureV3({result,requestedScopeKey,onRequestScopeKey}:Props){
 if(result.status==='handwash-not-assessed')return <small role="status" className="hint" data-role="handwash-utility-reference-hold">専用手洗い器：型番・原寸・設置条件未確認。給排水の接続は判断しません。</small>;
 if(result.status!=='handwash-reference-only')return <UtilityReferenceDisclosureV2 result={result} requestedScopeKey={requestedScopeKey} onRequestScopeKey={onRequestScopeKey}/>;
 const shown=handwashReferenceVisibleV3(result,requestedScopeKey),p=result.point;
 return <details className="model-reference-details" data-role="handwash-utility-reference-disclosure">
  <summary style={{minHeight:44}} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '||e.code==='Space')e.stopPropagation()}}>
   <strong>専用手洗い器・給排水参考</strong><small className="hint">排水25A／50A資料不一致・口径未確定・未接続</small>
  </summary>
  <div className="model-reference-detail-body">
   <label style={{display:'flex',alignItems:'center',gap:8,minHeight:44}}><input type="checkbox" checked={shown} onChange={e=>onRequestScopeKey(e.target.checked?result.scopeKey:null)}/>平面に排水参考点を表示</label>
   <div data-role="handwash-drain-coordinate"><strong>排水図面参考：</strong>X {mm(p.officialX)} / Y {mm(p.officialY)} mm</div>
   <div data-role="handwash-cg-proxy-coordinate">CG閉近似：X {mm(p.cgProxyX)} / Y {mm(p.cgProxyY)} mm（局所前方30 mm）</div>
   <small className="hint">メーカー資料を基準。排水Z・実配管未確認。口径：公式Web25A／カタログ・図面50A（選択未確定）。</small>
   <div data-role="handwash-supply-datum"><strong>給水図面参照（表示のみ）</strong><div>局所幅中央 X300 mm、図面FL970 mm。平面Y不明のため給水点は生成しません。</div><small>資料15A／G1/2、実給水種・接続先未確認。</small></div>
   <div><a href={result.officialPageUrl} target="_blank" rel="noreferrer">公式製品表</a> ／ <a href={result.sourceUrl} target="_blank" rel="noreferrer">公式カタログp2</a> ／ <a href={result.drawingUrl} target="_blank" rel="noreferrer">{result.drawing}（メーカー作成・販売店掲載）</a></div>
   <small className="hint">● 図面排水点／○ CG近似。低倍率では一部非表示。設計・モデル・通常出力・価格は変更なし。衛生・施工・運用未確認。</small>
  </div>
 </details>;
}
export function UtilityReferencePlanLayerV3({result,requestedScopeKey,scale}:Omit<Props,'onRequestScopeKey'>&{scale:number}){
 if(result.status==='handwash-not-assessed')return null;
 if(result.status!=='handwash-reference-only')return <UtilityReferencePlanLayerV2 result={result} requestedScopeKey={requestedScopeKey} scale={scale}/>;
 if(!handwashReferenceVisibleV3(result,requestedScopeKey)||!Number.isFinite(scale)||scale<50)return null;
 const p=result.point;
 return <g pointerEvents="none" aria-hidden="true" data-role="handwash-utility-plan-layer">
   <circle data-role="handwash-utility-official-point" cx={p.officialX} cy={p.officialY} r={5/scale} fill="#2469a3" stroke="#fff" strokeWidth={1.5} vectorEffect="non-scaling-stroke"/>
   {Math.hypot(p.officialX-p.cgProxyX,p.officialY-p.cgProxyY)*scale>=12&&<circle data-role="handwash-utility-cg-proxy-point" cx={p.cgProxyX} cy={p.cgProxyY} r={5/scale} fill="none" stroke="#b96024" strokeWidth={1.8} vectorEffect="non-scaling-stroke"/>}
   <text x={p.officialX+8/scale} y={p.officialY-7/scale} fontSize={12/scale} className="dimension-label" style={{strokeWidth:3/scale}}>D</text>
 </g>;
}
