import type {KzLinkedReservationReadout} from '../lib/kzLinkedReservationComparison';
const dims=(v:readonly number[])=>v.join(' × ')+' mm';
const yen=(v:number)=>v.toLocaleString('ja-JP')+' 円';
const signed=(v:number)=>v<0?'−'+Math.abs(v):v>0?'+'+v:'0';
const signedYen=(v:number)=>v<0?'−'+Math.abs(v).toLocaleString('ja-JP'):v>0?'+'+v.toLocaleString('ja-JP'):'0';
const linkStyle={color:'var(--accent-strong)',display:'inline-flex',alignItems:'center',minHeight:44,maxWidth:'100%',overflowWrap:'anywhere' as const};
const cardStyle={borderBottom:'1px solid var(--border)',margin:'4px 0',padding:'6px 0',minWidth:0,overflowWrap:'anywhere' as const};
/** Catalog arithmetic only; no placement, join editing, quantity, estimate or fit. */
export function KzLinkedReservationComparisonPanel({readout:r}:{readout:KzLinkedReservationReadout}){
 if(r.state==='hold')return <p data-role="kz-linked-comparison" data-state="hold" role="status">現図との原本照合HOLD・比較を保留。</p>;
 const mini=r.scope==='mini-endcap-no-frame';
 return <section data-role="kz-linked-comparison" data-state={r.state} aria-label="KZ連結の資料比較（参考）" style={{marginTop:6,minWidth:0,overflowWrap:'anywhere'}}>
  <details data-role="kz-linked-details">
   <summary style={{boxSizing:'border-box',minHeight:44,padding:'10px 0',lineHeight:1.45,cursor:'pointer'}} onKeyDown={e=>{if(e.code==='Space')e.stopPropagation();}}><strong>KZ 連結寸法比較（参考）</strong></summary>
   <p data-role="kz-linked-no-frame" style={{margin:'4px 0'}}>元予約は位置・寸法未確定。{mini?'エンド部材は別要求で未解決。':'両面ゴンドラ・連結部材の資料参考。'}仮枠への適合差は算出しません。</p>
   <p data-role="kz-linked-family" style={{margin:'4px 0'}}>ストア・エキスプレス KZ両面ネット黒 W90cm。同一高さの指定型番の資料算術のみ。連結単独では使用できない旨が公式資料に記載。</p>
   {r.rows.map(row=>{
    const b=r.stocks[row.bodySku as keyof typeof r.stocks],l=r.stocks[row.linkSku as keyof typeof r.stocks];
    return <article key={row.heightMm} data-kz-link-height={row.heightMm} style={cardStyle}>
     <strong>H{row.heightMm} mm・同一高さ</strong><br/>
     <span data-role="kz-link-body">本体 {b.sku}：{dims(b.nominalMm)}／資料税抜 {yen(row.bodySourcePriceExTaxYen)}</span><br/>
     <span data-role="kz-link-component">連結 {l.sku}：{dims(l.nominalMm)}／資料税抜 {yen(row.linkSourcePriceExTaxYen)}（未登録・単独不可）</span><br/>
     <span data-role="kz-link-joined-nominal">本体＋連結 公称加算 {dims(row.nominalBodyPlusLinkMm)}</span><br/>
     <span data-role="kz-link-two-body-nominal">独立本体2つ 公称加算 {dims(row.nominalTwoBodiesMm)}</span><br/>
     <span data-role="kz-link-width-difference">公称幅差 {signed(row.nominalWidthDifferenceMm)} mm（実連結寸法ではない）</span><br/>
     <span data-role="kz-link-price-difference">資料税抜価格の算術計：本体＋連結 {yen(row.bodyPlusLinkSourcePriceSumExTaxYen)}／独立本体2つ {yen(row.twoBodySourcePriceSumExTaxYen)}・差 {signedYen(row.sourcePriceDifferenceExTaxYen)} 円</span>
     <div style={{display:'flex',flexWrap:'wrap',gap:'0 10px'}}>
      <a href={b.sourceUrl} target="_blank" rel="noreferrer" style={linkStyle}>本体資料 {b.sku}</a>
      <a href={l.sourceUrl} target="_blank" rel="noreferrer" style={linkStyle}>連結資料 {l.sku}</a>
     </div>
    </article>;
   })}
   <p data-role="kz-link-source-boundary" style={{margin:'4px 0'}}>資料：床板D400×2、ネットピッチ50、スリット芯888 mm。組立模式図あり（p3–4）。接合爪・開口・板厚・締結実寸は未確認。混高・ボード・エンドの適合は対象外。</p>
   <p data-role="kz-link-shelf-hold" style={{margin:'4px 0',color:'var(--warn)'}}>別棚BL-049（61-27-11-6）は既存柱参考形状との干渉HOLD（6 mm）。実取付・荷重未認証、比較に含めません。</p>
   <div style={{display:'flex',flexWrap:'wrap',gap:'0 10px'}}>
    <a href={r.source.dimensionTableUrl} target="_blank" rel="noreferrer" style={linkStyle}>公式寸法表</a>
    <a href={r.source.assemblyManual+'#page=4'} target="_blank" rel="noreferrer" style={linkStyle}>公式組立資料（模式図）</a>
   </div>
   <small data-role="kz-link-price-boundary">資料価格は{r.source.observedDate}照合・税抜。数量例は算術のみ、送料・施工・見積未確認。現図の数量・概算・予約へ加算なし。</small>
  </details>
  <small data-role="kz-linked-status" style={{display:'block',color:'var(--warn)'}}>{mini?'実接合未確認・エンド未解決':'実接合・設置適合未判定'}</small>
 </section>;
}
