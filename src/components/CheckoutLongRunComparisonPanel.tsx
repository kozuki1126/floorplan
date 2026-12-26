import type {CheckoutLongArithmeticRow,CheckoutLongRunReadout} from '../lib/checkoutLongRunComparison';
import {CheckoutCustomPlateReferenceEntry,type CheckoutCustomPlateEntryContext} from './CheckoutCustomPlateReferenceDialog';

const summaryStyle={boxSizing:'border-box' as const,minHeight:44,padding:'10px 0',lineHeight:1.45,cursor:'pointer'};
const signed=(x:number)=>x<0?'−'+Math.abs(x):x>0?'+'+x:'0';
const yen=(x:number)=>x.toLocaleString('ja-JP')+' 円';
const kind={ 'smalltop-open':'小天板・オープン','flat-open':'平台・オープン','flat-stand':'平台・台型'} as const;
const visual={ 'reference-restrictions':'登録参考・外観制約あり','HOLD':'外観HOLD','not-modelled':'資料のみ'} as const;
const linkStyle={color:'var(--accent-strong)',display:'inline-flex',alignItems:'center',minHeight:44,maxWidth:'100%',overflowWrap:'anywhere' as const};
type Ready=Extract<CheckoutLongRunReadout,{state:'source-arithmetic-only'}>;
type Stock=Ready['stocks'][keyof Ready['stocks']];
function stock(s:Stock){
 const h=s.modelReferenceMm?s.modelReferenceMm[2]-s.nominalMm[2]:null;
 return <article key={s.key} data-long-checkout-stock={s.key} style={{border:'1px solid var(--border)',borderRadius:5,padding:6,margin:'5px 0',minWidth:0,overflowWrap:'anywhere'}}>
  <strong>{s.key}　{s.sku}</strong><br/>
  <span>{s.finish==='white'?'白':'黒'}／{kind[s.productType]}</span><br/>
  <span data-role="long-checkout-nominal">公称 {s.nominalMm.join(' × ')} mm</span><br/>
  <span data-role="long-checkout-heights">作業天板H {s.sourceWorktopHeightMm===null?'未確認':s.sourceWorktopHeightMm+' mm'}{s.sourceSmalltopDepthMm!==null&&`／客側小天板D ${s.sourceSmalltopDepthMm} mm`}
   {h!==null&&h!==0&&<><br/>参考モデルH {s.modelReferenceMm![2]} mm（公称差 {signed(h)} mm、実調整ではない）</>}
  </span><br/>
  <small data-role="long-checkout-source-state">{s.modelState==='registered-reference'?'既存参考登録':s.modelState==='raw-visual-hold'?'未登録の独立候補':'未登録'}／{visual[s.visualState]}</small><br/>
  <span data-role="long-checkout-source-price">資料税抜 {yen(s.sourcePriceExTaxYen)}</span>
  <div style={{display:'flex',flexWrap:'wrap',gap:'0 10px'}}>
   <a href={s.productUrl} target="_blank" rel="noreferrer" style={linkStyle}>製品資料 {s.sku}</a>
   {s.drawingUrl&&<a href={s.drawingUrl} target="_blank" rel="noreferrer" style={linkStyle}>寸法図 {s.sku}</a>}
  </div>
 </article>;
}
function arithmetic(row:CheckoutLongArithmeticRow){
 return <article key={row.sourceStockKeys.join('')} data-long-checkout-combination={row.sourceStockKeys.join('')} style={{borderBottom:'1px solid var(--border)',padding:'6px 0',minWidth:0,overflowWrap:'anywhere'}}>
  <strong>{row.sourceStockKeys.join(' + ')}（寸法加算のみ）</strong><br/>
  <span data-role="long-checkout-combined-nominal">公称合計W {row.sumWidthMm}／最大D {row.maxDepthMm} mm</span><br/>
  最大公称H {row.maxNominalOverallHeightMm} mm（連続天板高ではない）<br/>
  <span data-role="long-checkout-zero-joint">継ぎ目0の差 W {signed(row.nominalDifferenceMm[0])}／D {signed(row.nominalDifferenceMm[1])} mm</span><br/>
  <span data-role="long-checkout-hypothetical-joint">仮の継ぎ目 {row.hypotheticalJointEachMm} mm × {row.hypotheticalJointCount}（計{row.hypotheticalJointTotalMm} mm）／想定W {row.widthWithHypotheticalJointsMm} mm・幅差 {signed(row.widthDifferenceWithHypotheticalJointsMm)} mm</span><br/>
  {!row.containsSmalltop&&<small style={{display:'block'}}>小天板なし・同等未判定</small>}
  <span data-role="long-checkout-price-sum">資料税抜価格の算術計 {yen(row.separateSourcePricesExTaxYen)}</span>
 </article>;
}
/** Optional reference only: no authoring action, no quantity/cost integration,
 * no actual arrangement, coupled fixture or physical-fit claim. */
export function CheckoutLongRunComparisonPanel({readout:r,customPlateContext}:{readout:CheckoutLongRunReadout;customPlateContext?:CheckoutCustomPlateEntryContext}){
 if(r.state==='hold')return <p data-role="checkout-long-run-comparison" data-state="hold" role="status">現図との原本照合HOLD・比較を保留。</p>;
 const main=r.rows[0];
 return <section data-role="checkout-long-run-comparison" data-state={r.state} aria-label="長尺カウンターの公称寸法比較（参考）" style={{marginTop:6,minWidth:0,overflowWrap:'anywhere'}}>
  <details data-role="checkout-long-run-details">
   <summary style={summaryStyle}><strong>長尺カウンター比較（参考）</strong></summary>
   <p data-role="long-checkout-original-scope" style={{margin:'4px 0'}}><strong>元の仮予約 W {r.gapMm[2]} × D {r.gapMm[3]} mm</strong><br/>差は仮予約−製品公称。組合せは寸法の加算例で、連結・端部・作業空間は未確認。</p>
   <div data-role="long-checkout-primary-arithmetic">{arithmetic(main)}{customPlateContext&&r.scope==='bakery-3500'&&<CheckoutCustomPlateReferenceEntry context={customPlateContext}/>}</div>
   <p data-role="long-checkout-joint-boundary" style={{margin:'5px 0'}}>仮の継ぎ目はメーカー指定ではありません。0の差も設置可能を意味しません。</p>
   <div data-role="long-checkout-primary-stock" aria-label="主比較の製品資料">
    <strong>{r.source.manufacturer}／実在する別型番 A・B・C</strong>
    {main.sourceStockKeys.map(k=>stock(r.stocks[k]))}
   </div>
   <details data-role="long-checkout-alternatives" style={{marginTop:6,borderTop:'1px solid var(--border)'}}>
    <summary style={summaryStyle}><strong>別の加算例（{r.rows.length-1}件）</strong></summary>
    <div aria-label="別加算例">{r.rows.slice(1).map(x=>arithmetic(x))}</div>
    <div data-role="long-checkout-alternative-stock"><strong>追加の製品資料 D・E・F</strong>
     {(['D','E','F'] as const).map(k=>stock(r.stocks[k]))}
    </div>
    <a href={r.source.variantTableUrl} target="_blank" rel="noreferrer" style={linkStyle}>メーカーのサイズ・型番表</a>
   </details>
   <small data-role="long-checkout-price-boundary">資料価格は{r.source.priceObservedOn}の税抜表示、見積・送料・設置条件は未確認。現図の数量・費用・設計変更への加算なし。</small>
  </details>
  <small data-role="checkout-long-run-status" style={{color:'var(--warn)'}}>寸法比較のみ・連結／適合未判定</small>
 </section>;
}
