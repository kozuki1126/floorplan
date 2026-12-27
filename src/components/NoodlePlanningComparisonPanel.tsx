import type {NoodleComparisonRow,NoodlePlanningComparison} from '../lib/noodlePlanningComparison';
import {noodleCombustibleReference} from '../lib/noodleCombustibleReference';
import {NoodleCombustibleReferencePanel} from './NoodleCombustibleReferencePanel';

const summaryStyle={boxSizing:'border-box' as const,minHeight:44,padding:'10px 0',lineHeight:1.45,cursor:'pointer'};
const signed=(v:number)=>v<0?'−'+Math.abs(v):v>0?'+'+v:'0';
const modelState={
 'raw-pass-visual-hold':'原寸参考形状合格／外観HOLD・未登録',
 'source-only':'資料のみ・未登録',
 'manual-reference-hold':'独立参考候補・登録HOLD',
 'registered-reference-not-equivalent':'既存参考登録・同等未判定',
} as const;
const linkStyle={color:'var(--accent-strong)',display:'inline-flex',alignItems:'center',minHeight:44,maxWidth:'100%',overflowWrap:'anywhere' as const};
function body(r:NoodleComparisonRow){
 const s=r.source;
 const lift=s.lift==='manual'?'手動・自動なし':s.liftArrangement==='rear-pair'?'自動・2籠同時':'自動・側面リフト';
 return <article key={s.sku} data-noodle-sku={s.sku} style={{border:'1px solid var(--border)',borderRadius:5,padding:6,margin:'5px 0',minWidth:0,overflowWrap:'anywhere'}}>
  <strong>{s.sku}</strong><br/>
  <span data-role="noodle-source-nominal">{s.nominalBodyMm.join(' × ')} mm</span><br/>
  <span data-role="noodle-source-function">{s.heatSource==='electric'?'電気':'ガス'}／{lift}／{s.baskets}籠・{s.tankLitres} L</span><br/>
  <span data-role="noodle-actual-difference">公称差 W {signed(r.nominalDifferenceMm[0])}／D {signed(r.nominalDifferenceMm[1])} mm</span>
  <div data-role="noodle-reference-heights" style={{marginTop:4}}>BG上端 {s.backGuardTopMm} mm／{s.drawnRaisedReferenceTopMm!==null?`図示リフト上端 ${s.drawnRaisedReferenceTopMm} mm`:s.lift==='manual'?'リフトなし・給水管上端未確認':'図示リフト上端 未寸法'}
   {s.fixedExhaustTopReferenceMm!==null&&`／排気筒 ${s.fixedExhaustTopReferenceMm} mm`}<br/>
   扉前開き {s.sourceDoorFrontSwingMm===null?'未確認':`${s.sourceDoorFrontSwingMm} mm（別姿勢）`}
  </div>
  <small data-role="noodle-model-state" style={{display:'block',color:'var(--text)'}}>{modelState[s.modelState]}</small>
  <div style={{display:'flex',flexWrap:'wrap',gap:'0 10px'}}>
   <a href={s.sourceDrawing} target="_blank" rel="noreferrer" style={linkStyle}>図面 {s.sourceDrawingNo}</a>
   {s.sourceProduct&&<a href={s.sourceProduct} target="_blank" rel="noreferrer" style={linkStyle}>メーカー製品</a>}
  </div>
 </article>;
}
function synthetic(r:NoodleComparisonRow){
 return <li key={r.source.sku} data-noodle-example-sku={r.source.sku} style={{padding:'4px 0',minWidth:0,overflowWrap:'anywhere'}}>
  <strong>{r.source.sku}</strong><br/>
  公称差 W {signed(r.nominalDifferenceMm[0])}／D {signed(r.nominalDifferenceMm[1])} mm<br/>
  <span data-role="noodle-synthetic-requirement">{r.basketDifference===null?'籠数未設定':r.basketDifference<0?`${Math.abs(r.basketDifference)}籠不足`:`籠数差 ${signed(r.basketDifference)}`}／{r.automaticRequirement==='not-automatic'?'手動・自動条件不足':r.automaticRequirement==='matches-catalogue-class'?'自動（製品分類）':'自動条件未設定'}{r.source.liftArrangement==='rear-pair'?'・2籠同時':''}</span>
 </li>;
}
/** Optional manufacturer source comparison, no selection of substitute/authoring actions.
 * Synthetic requirement is explicitly isolated from original reservation evidence. */
export function NoodlePlanningComparisonPanel({readout:r}:{readout:NoodlePlanningComparison}){
 if(r.state==='hold')return <p data-role="noodle-planning-comparison" data-state="hold" role="status">現図との原本照合HOLD・比較を保留。</p>;
 const combustible=noodleCombustibleReference(r);
 return <section data-role="noodle-planning-comparison" data-state={r.state} aria-label="麺ゆで機の資料比較（未配置参考）" style={{marginTop:6,minWidth:0,overflowWrap:'anywhere'}}>
  <details data-role="noodle-comparison-details">
   <summary style={summaryStyle}><strong>麺ゆで機：寸法・方式比較（{r.actual.rows.length}機種）</strong></summary>
   <p data-role="noodle-actual-scenario" style={{margin:'4px 0'}}><strong>元の設計仮予約 {r.actual.scenario.nominalWidthDepthMm.join(' × ')} mm</strong><br/>マルゼン／公称本体 W×D×H、差は元枠−公称。設置余裕ではありません。自動・籠数・熱源・設備条件・昇降高さの現要求は未設定。</p>
   {combustible&&<NoodleCombustibleReferencePanel readout={combustible}/>}
   <div data-role="noodle-actual-source-rows" aria-label="元予約の比較">{r.actual.rows.map(body)}</div>
   <details data-role="noodle-synthetic-details" style={{marginTop:6,borderTop:'1px solid var(--border)'}}>
    <summary style={summaryStyle}><strong>合成例：{r.synthetic.scenario.nominalWidthDepthMm.join(' × ')} mm・自動{r.synthetic.scenario.minimumBaskets}籠以上</strong></summary>
    <p data-role="noodle-synthetic-scenario"><strong>現図の条件ではない仮想例</strong>。公称幅・奥行と自動分類・籠数の不足を別比較。熱源・設備条件は未評価。</p>
    <ul aria-label="合成例の比較" style={{paddingLeft:18,margin:'5px 0'}}>{r.synthetic.rows.map(synthetic)}</ul>
   </details>
   <small>図示昇降高さ・開扉は公称本体と別。製品の実占有、運転、施工、適合、設備条件は未認証。</small>
  </details>
  <small data-role="noodle-comparison-status" style={{color:'var(--warn)'}}>比較のみ・未配置／適合未判定</small>
 </section>;
}
