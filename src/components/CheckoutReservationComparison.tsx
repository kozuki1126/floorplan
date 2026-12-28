import {CHECKOUT_COMPARISON_SOURCES as S,type CheckoutReservationReadout} from '../lib/checkoutReservationComparison';
import {CheckoutPlacementPreviewPanel,type CheckoutPlacementPreviewControls} from './CheckoutPlacementPreviewPanel';
const yen=(v:number)=>'¥'+v.toLocaleString('ja-JP');
/** Compact read-only decision aid within selected unresolved reservation. */
export function CheckoutReservationComparison({readout:r,previewControls}:{readout:CheckoutReservationReadout;previewControls?:CheckoutPlacementPreviewControls}){
 return <section data-role="checkout-reservation-comparison" data-state={r.state} aria-label="既製レジカウンター比較"
 style={{borderTop:'1px dashed var(--border)',paddingTop:8,marginTop:8,overflowWrap:'anywhere'}}>
  <strong>既製カウンター比較（未配置）</strong>
  {r.state==='hold'?<p role="status">現図面との原本照合HOLD。残寸・組合せ・価格参考を表示しません。</p>:<>
   <div data-role="checkout-reference-summary" style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,130px),1fr))',gap:6,margin:'8px 0'}}>
    <div style={{border:'1px solid var(--border)',borderRadius:5,padding:6}}>
     <small>BL005 小天板・白</small><br/><strong>W1200 D600 H1100</strong><br/><small>作業面 900 mm</small><br/><span data-role="checkout-reference-price">{yen(r.oneSmalltopPriceExTaxYen)}</span>
    </div>
    <div style={{border:'1px solid var(--border)',borderRadius:5,padding:6}}>
     <small>BL006 平台・黒</small><br/><strong>W1200 D600 H900</strong><br/><small>モデル H910 mm（+10）</small><br/><span data-role="checkout-reference-price">{yen(r.oneFlatPriceExTaxYen)}</span>
    </div>
   </div>
   {r.scope==='cvs'?<p data-role="checkout-residual">1台の外形差：<strong>余幅500／残奥行50 mm</strong>。小天板と平台の単体価格差 {yen(r.onePriceDeltaYen)}。</p>:
    <p data-role="checkout-residual">3台の閉外形差：<strong>余幅0／残奥行50 mm</strong>。10 mm×2の仮間隔を置くと <strong>20 mm不足</strong>。混在参考 {yen(r.cafeMixedPriceExTaxYen!)}。</p>}
   <p data-role="checkout-reference-warning" style={{fontSize:11}}><strong>未配置・未充足。</strong>外形算術のみ。実据付・支持・通路・レジ機能未確認。参考価格は税抜・予算加算なし。</p>
   {r.scope==='cvs'&&previewControls&&<CheckoutPlacementPreviewPanel controls={previewControls}/>}
   <details data-role="checkout-comparison-details">
    <summary style={{boxSizing:'border-box',minHeight:44,padding:'11px 0',lineHeight:1.45,cursor:'pointer'}}>寸法・価格の根拠／調整前の確認事項</summary>
    <p>BL005：<a href={S.smalltop.url} target="_blank" rel="noreferrer">{S.smalltop.sku}</a>、小天板D200・H1100／スタッフ面H900。収納公称 W1156×D579×H648、天板厚30。小天板を平台と混同しません。</p>
    <p>BL006：<a href={S.flat.url} target="_blank" rel="noreferrer">{S.flat.sku}</a>、公称 H900 と既登録閉参考 H910 の差10 mm。収納公称 W1155×D577×H647、天板厚30。作業面の同一高さ調整・施工・部材互換は未確認。</p>
    {r.scope==='cvs'?<p>残幅500 mmに別製品 <a href={S.width600Option.url} target="_blank" rel="noreferrer">{S.width600Option.sku}</a>（公称W600 D600 H900、未採用参考）を加えると幅100 mm不足。切断・縮尺・隙間埋め部材の自動追加はしません。</p>:
     <p>1台なら余幅2400／残奥行50 mm。3台幅合計3600 mm、10 mm間隔2箇所は<strong>任意の算術仮定</strong>で、メーカー推奨ではありません。平台2+小天板1の参考 {yen(r.cafeMixedPriceExTaxYen!)}、平台3 {yen(r.cafeFlatOnlyPriceExTaxYen!)}、小天板3 {yen(r.cafeSmalltopOnlyPriceExTaxYen!)}。排他的な案で合算しません。</p>}
    <p>価格はメーカー公式商品ページの税抜本体表示（2026-12-26）。送料・組立・施工・見積別。既存概算、メーカー参考小計、数量、通常出力を変更しません。</p>
    <p>BL005とBL006の天面実効奥行・機器支持・連結寸法、配線・隣接隙間、作業/来客動線を認証するものではありません。提供/会計機能の構成や必要台数は別設計。</p>
   </details>
  </>}
 </section>;
}
