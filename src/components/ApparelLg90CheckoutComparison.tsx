import {APPAREL_LG90_SOURCE as S,type ApparelLg90CheckoutReadout} from '../lib/apparelLg90CheckoutComparison';
export function ApparelLg90CheckoutComparison({readout:r}:{readout:ApparelLg90CheckoutReadout}){
 return <section data-role="apparel-lg90-checkout-comparison" data-state={r.state} aria-label="会計カウンター残幅比較"
 style={{borderTop:'1px dashed var(--border)',paddingTop:5,marginTop:5,overflowWrap:'anywhere'}}>
  <strong>会計残幅比較（未配置）</strong>
  {r.state==='hold'?<p role="status">原本照合HOLD。寸法・価格比較を表示しません。</p>:<>
   <div style={{border:'1px solid var(--border)',borderRadius:5,padding:5,margin:'3px 0'}} data-role="apparel-lg90-summary">
    <small>石山製作所 LG90-60RA</small><br/><strong>W600 D600 H900</strong><br/>作業面 H750／上端 H900（作業面ではない）<br/>余幅0／残奥行0 mm・参考 ¥125,800（税抜）
   </div>
   <p data-role="apparel-lg90-warning" style={{fontSize:11,margin:'3px 0'}}><strong>未配置・未充足／視覚HOLD・未登録。</strong>機能同等・実据付・支持・通路未確認。予算加算なし。</p>
   <details data-role="apparel-lg90-details">
    <summary style={{boxSizing:'border-box',minHeight:44,padding:'11px 0',lineHeight:1.45,cursor:'pointer'}}>寸法・機能・価格の根拠</summary>
    <p>元残余仮枠 W600×D600。既存幅1200は幅600 mm不足。零残寸は設置余裕や開閉・サービス空間ではありません。</p>
    {r.scope==='smalltop-existing'?<p>元 <a href={S.smalltopUrl} target="_blank" rel="noreferrer">{S.smalltopSku}</a> はスタッフ面H900・小天板H1100。候補の作業面は−150 mm、上端は−200 mm。残るBL007切欠き要件を代替しません。</p>:<p>元 <a href={S.cutawayUrl} target="_blank" rel="noreferrer">{S.cutawaySku}</a> は作業面H900/750。候補の低面H750・上端H900は高さ数値のみ一致。上端は第二作業面ではなく、切欠きの機能・BL005小天板を代替しません。</p>}
    <p><a href={S.url} target="_blank" rel="noreferrer">{S.sku}</a> ／ <a href={S.drawing} target="_blank" rel="noreferrer">メーカー寸法図</a>：天板厚28、鍵引出1、棚1、閉客面、別売ガードなし。閉参考原寸3LOD検証済み、外観はHOLD。実最大占有・作業量は未確認。</p>
    <p>メーカー税抜本体参考 ¥125,800（2026-12-26）、受注生産。送料・施工・見積別。通常の概算・数量・出力を変更しません。</p>
   </details>
  </>}
 </section>;
}
