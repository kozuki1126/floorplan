import type { Mbco4ePlanningReference } from '../lib/mbco4ePlanningReference';
const dimensions=(values:readonly number[])=>values.map((v,i)=>['W','D','H'][i]+v).join(' × ')+' mm';
const yen=(value:number)=>'¥'+value.toLocaleString('ja-JP');
/** Read-only candidate detail for an existing unresolved gap, without placement,
 * support, model loading, geometry, state transitions, quantities or cost mutations. */
export function Mbco4ePlanningDossier({reference:r}:{reference:Mbco4ePlanningReference}){
 const s=r.source;
 return <section data-role="mbco4e-source-dossier" data-scope={r.scope} data-admission="unregistered-reference-only" aria-label="MBCO-4E 未配置資料参考"
   style={{borderTop:'1px dashed var(--border)',paddingTop:8,marginTop:8,overflowWrap:'anywhere'}}>
  <strong>マルゼン MBCO-4E｜資料照合済み・配置未承認</strong>
  <p>公称ケース：{dimensions(s.nominalMm)}<br/>独立閉静止モデル参考：{dimensions(s.visualFixedReferenceMm)}（固定突起のみ）</p>
  <p>前65／右35／後上30 mm・後下35接続部は未実装、配管/コード等を含む実最外・据付範囲未確認。逆扉MBCO-4ELは別製品。</p>
  {r.originalReservationMm&&r.staticResidualMm&&<p data-role="mbco4e-static-residual">元予約 W1200 × D1200 mm と固定閉参考との差：余幅 {r.staticResidualMm[0]} mm／残奥行 {r.staticResidualMm[1]} mm。<strong>据付余裕ではありません。</strong></p>}
  <p data-role="mbco4e-maintenance-source">承認図06916：メンテ参考 左200／右300／後150 mm以上、前方開扉505 mm（別図）。</p>
  <p data-role="mbco4e-arithmetic-reference">公称＋個別資料寸法を単純加算した参考：{dimensions(r.maintenanceAndDoorArithmeticMm)}。
   {r.arithmeticShortfallMm&&<>元仮枠に対し幅{r.arithmeticShortfallMm[0]}／奥行{r.arithmeticShortfallMm[1]} mm不足の懸念。</>}
   {' '}開扉軌跡・作業通路・施工適合の計算ではありません。</p>
  <p data-role="mbco4e-reference-price">単体のメーカー標準価格（税抜・2026-12-25照合）：{yen(s.priceExTaxYen)}。送料・据付・見積未確認。<strong>概算/予算/設備数へ加算しません。</strong></p>
  <details><summary style={{boxSizing:'border-box',minHeight:44,padding:'11px 0',lineHeight:1.45,cursor:'pointer'}}>架台・ホイロとの公式組合せ資料（別方式）</summary>
   {r.standAlternatives.map(a=><div key={a.model} data-role="mbco4e-combination-reference" style={{paddingTop:6}}>
    <strong>MBCO-4E + {a.model}</strong><br/>
    公称組合せ {dimensions(a.catalogCombinationMm)}／単体公称高和 {a.constituentHeightSumMm} mm（差 {a.unresolvedDifferenceMm} mm）<br/>
    公式組合せ税抜 {yen(a.catalogCombinationPriceExTaxYen)}（排他的な方式参考・単体や架台との二重加算不可）
   </div>)}
   <p>MBK-4/MBKH-4Eは既存の単体参照。製品自重88kgは支持許可ではありません。支持面・接合・脚処理・熱源・給排水・荷重・安定・施工未確認。組合せを自動配置しません。</p>
  </details>
  <p><a href={s.officialProduct} target="_blank" rel="noreferrer" style={{color:'var(--accent-strong)'}}>メーカー製品・価格</a> ／ <a href={s.drawing} target="_blank" rel="noreferrer" style={{color:'var(--accent-strong)'}}>承認図06916</a> ／ <a href={s.combinationCatalog} target="_blank" rel="noreferrer" style={{color:'var(--accent-strong)'}}>公式組合せカタログ</a></p>
  <small>未配置／需要未充足。元予約・登録済み什器・図面・数量・価格・履歴は変更しません。材料・反射・実機能・設置・法令は未認証。</small>
 </section>;
}
