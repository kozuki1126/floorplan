import {BAKERY_NARROW_CHECKOUT_SOURCE as S,type BakeryNarrowCheckoutReadout} from '../lib/bakeryNarrowCheckoutComparison';
/** Kept separate from the original 6 checkout readouts. No normal model or price admission. */
export function BakeryNarrowCheckoutComparison({readout:r}:{readout:BakeryNarrowCheckoutReadout}){
 return <section data-role="bakery-narrow-checkout-comparison" data-state={r.state} aria-label="販売カウンター残幅比較"
 style={{borderTop:'1px dashed var(--border)',paddingTop:5,marginTop:5,overflowWrap:'anywhere'}}>
  <strong>販売カウンター残幅比較（未配置）</strong>
  {r.state==='hold'?<p role="status">現図面との原本照合HOLD。残寸・価格参考を表示しません。</p>:<>
   <div data-role="bakery-narrow-summary" style={{border:'1px solid var(--border)',borderRadius:5,padding:5,margin:'3px 0'}}>
    <small>黒平台 61-838-5-1</small><br/><strong>W900 D600 H900</strong><br/>
    <span>余幅100／残奥行50 mm</span><br/><span>参考 ¥72,000（税抜）</span>
   </div>
   <p data-role="bakery-narrow-height" style={{margin:'3px 0'}}>公称高さ差0 mm／元モデル H910 との差−10 mm</p>
   <p data-role="bakery-narrow-warning" style={{fontSize:11,margin:'3px 0'}}><strong>未配置・未充足／視覚HOLD・未登録。</strong>外形算術のみ。実据付・支持・通路・機能未確認。予算加算なし。</p>
   <details data-role="bakery-narrow-details">
    <summary style={{boxSizing:'border-box',minHeight:44,padding:'11px 0',lineHeight:1.45,cursor:'pointer'}}>寸法・価格の根拠／調整前の確認事項</summary>
    <p>原本の残余仮枠 W1000×D650 mm。元の黒平台 <a href={S.originalUrl} target="_blank" rel="noreferrer">{S.originalSku}</a> は公称 W1200 D600 H900。1台の幅200 mm不足。元原本既存2台・元100 mm間隔は変更しません。</p>
    <p>別製品 <a href={S.url} target="_blank" rel="noreferrer">{S.sku}</a> は公称 W900 D600 H900、天板30 mm、収納855×577×647、引出し2、オープン標準棚なし。閉参考原寸の検証3LOD合格、外観は視覚HOLD。<a href={S.sourceDrawing} target="_blank" rel="noreferrer">メーカー寸法図</a></p>
    <p>仮に新たな10 mm間隔を取ると幅残90 mm。任意の算術仮定で、メーカー推奨間隔・施工余裕・調整部材ではありません。位置・必要台数は未確定。</p>
    <p>既存黒平台公称H900と候補H900の差0、原本のモデルH910との差−10 mm。実天面高・アジャスターによる調整・連結・荷重・開閉は未確認です。</p>
    <p>メーカー税抜本体参考 ¥72,000、既存SKU参考 ¥80,000との差−¥8,000（2026-12-26）。送料・組立・施工・見積別。既存概算、数量、メーカー参考小計、通常出力を変更しません。</p>
   </details>
  </>}
 </section>;
}
