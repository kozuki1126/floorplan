import {TEMPO_STOCK,type TempoOakReservationReadout} from '../lib/tempoOakReservationComparison';
const signed=(n:number)=>n>0?'+'+n:n<0?'−'+Math.abs(n):'0';
const dims=(v:readonly number[])=>v.join(' × ');
const delta=(v:readonly number[])=>v.map(signed).join(' / ')+' mm';
const price=(n:number)=>'¥'+n.toLocaleString('ja-JP');
/** One default-closed disclosure; no controls that mutate ordinary state. */
export function TempoOakReservationComparisonPanel({readout:r}:{readout:TempoOakReservationReadout}){
 return <details data-role="tempo-oak-comparison" data-state={r.state} style={{borderTop:'1px dashed var(--border)',marginTop:6}}>
  <summary style={{boxSizing:'border-box',minHeight:44,padding:'10px 0',lineHeight:1.4,cursor:'pointer',overflowWrap:'anywhere'}}>
   {r.state==='hold'?'TEMPO 木目：原本照合HOLD':<><strong>TEMPO 木目・未採用</strong><br/><small>荷物棚込 W / D 差 {delta(r.occupiedClosedResidualMm)} ／ 視覚HOLD</small></>}
  </summary>
  {r.state==='hold'?<small role="status">原本と照合できないため数値を表示しません。</small>:<>
   <div style={{border:'1px solid var(--border)',borderRadius:5,padding:6,margin:'4px 0'}}>
    <strong>仮の組合せ：{r.scope==='apparel'?'600 × 1':r.scope==='cvs'?'1100 ＋ 600':'1100 × 3'}</strong>
    <div data-role="tempo-body">本体 W/D/H {dims(r.bodyMm)} mm<br/>差 W/D {delta(r.bodyResidualMm)}</div>
    <div data-role="tempo-occupied"><strong>荷物棚込 W/D/H {dims(r.occupiedClosedMm)} mm</strong><br/>差 W/D {delta(r.occupiedClosedResidualMm)}</div>
    <small data-role="tempo-joint">仮10 mm間隔 × {r.hypotheticalJointCount}：余幅 {signed(r.residualWidthWithHypotheticalJointMm)} mm（任意仮定）</small>
    <div data-role="tempo-heights">スタッフ面 832 ／ 小天板上端 1000 mm</div>
    <div data-role="tempo-price">メーカー直販・税込参考和 {price(r.separateDirectListedPriceIncTaxYen)}（予算外）</div>
   </div>
   <small data-role="tempo-warning"><strong>未配置・未充足・視覚HOLD。</strong>台数・連結・動線・レジ機能・据付未確認。荷物棚を省略して適合とは判定しません。</small>
   <div>{Array.from(new Set(r.skus)).map(sku=>{const p=TEMPO_STOCK[sku];return <div key={sku} data-role="tempo-source"><a href={p.productUrl} target="_blank" rel="noreferrer">{sku}</a>{' ／ '}<a href={p.drawingUrl} target="_blank" rel="noreferrer">寸法図</a>{' ／ '}<a href={p.priceUrl} target="_blank" rel="noreferrer">{price(p.priceIncTaxYen)} 税込</a></div>;})}</div>
   <small>出典価格 2026-12-26。送料・組立・施工・見積は別。</small>
  </>}
 </details>;
}
