import type {UtilityReferenceLayerV1} from '../lib/utilityReferencePointLayerV1';
import {utilityReferenceVisibleV1} from '../lib/utilityReferencePointLayerV1';
import {formatLengthInput} from '../lib/units';
type Props={result:UtilityReferenceLayerV1;requestedScopeKey:string|null;onRequestScopeKey:(key:string|null)=>void};
const scope='平面図資料上の参考点・未接続・高さ不明';
export function UtilityReferenceDisclosureV1({result,requestedScopeKey,onRequestScopeKey}:Props){
 if(result.status==='not-applicable'||result.status==='hidden')return null;
 if(result.status==='not-assessed')return <small role="status" className="hint" data-role="utility-reference-hold">給湯／排水参考点：型番・設置条件未確認。接続は判断しません。</small>;
 if(result.status!=='reference-only')return null;
 const shown=utilityReferenceVisibleV1(result,requestedScopeKey);
 return <details className="model-reference-details" data-role="utility-reference-disclosure">
  <summary style={{minHeight:44}} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '||e.code==='Space')e.stopPropagation()}}>
   <strong>給湯・排水参考点 2</strong><small className="hint" data-role="utility-reference-scope">{scope}</small>
  </summary>
  <div className="model-reference-detail-body">
   <label style={{display:'flex',alignItems:'center',gap:8,minHeight:44}}>
    <input type="checkbox" checked={shown} onChange={e=>onRequestScopeKey(e.target.checked?result.scopeKey:null)}/>
    平面に参考点を表示
   </label>
   {result.points.map(p=><div key={p.id} data-role="utility-reference-coordinate">
    <strong>{p.label}</strong> X {formatLengthInput(p.x,'mm')} / Y {formatLengthInput(p.y,'mm')} mm
    <small className="hint">Z 未確認・接続先未確認</small>
   </div>)}
   <a href={result.sourceUrl} target="_blank" rel="noreferrer">{result.drawing}</a>
   <small className="hint">低倍率では点を非表示。給湯源・排水経路・設備接続・施工未確認。正本・出力・価格は変更しません。</small>
  </div>
 </details>;
}
/** Editor2D world-meter SVG group. Markers never participate in hit tests, labels, fit, snap, selection or export. */
export function UtilityReferencePlanLayerV1({result,requestedScopeKey,scale}:Omit<Props,'onRequestScopeKey'>&{scale:number}){
 if(!utilityReferenceVisibleV1(result,requestedScopeKey)||!Number.isFinite(scale)||scale<=0)return null;
 const [a,b]=result.points;if(!a||!b||Math.hypot(a.x-b.x,a.y-b.y)*scale<30)return null;
 return <g pointerEvents="none" aria-hidden="true" data-role="utility-reference-plan-layer">
  {result.points.map(p=><g key={p.id} data-role="utility-reference-marker">
   <circle cx={p.x} cy={p.y} r={5/scale} fill={p.kind==='water'?'#ad5a24':'#2469a3'} stroke="#fff" strokeWidth={1.5} vectorEffect="non-scaling-stroke"/>
   <text x={p.x+8/scale} y={p.y-7/scale} fontSize={12/scale} className="dimension-label" style={{strokeWidth:3/scale}}>{p.id}</text>
  </g>)}
 </g>;
}
