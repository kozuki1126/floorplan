import {INTRAC_NSVD2680_SOURCE as S,type IntracNsvd2680Readout} from '../lib/intracNsvd2680CheckoutComparison';
const sourceLinkStyle={color:'var(--accent-strong)',display:'inline-flex',alignItems:'center',minHeight:44,minWidth:44,maxWidth:'100%',overflowWrap:'anywhere' as const,boxSizing:'border-box' as const};
export function IntracNsvd2680CheckoutComparison({readout:r}:{readout:IntracNsvd2680Readout}){
 return <section data-role="intrac-nsvd2680-checkout-comparison" data-state={r.state} aria-label="コンベヤーレジ原寸比較"
 style={{borderTop:'1px dashed var(--border)',paddingTop:5,marginTop:5,overflowWrap:'anywhere'}}>
  <strong>レジ原寸比較（未配置）</strong>
  {r.state==='hold'?<p role="status">原本照合HOLD。寸法比較を表示しません。</p>:<>
   <div style={{border:'1px solid var(--border)',borderRadius:5,padding:5,margin:'3px 0'}} data-role="intrac-nsvd2680-summary">
    <small>INTRAC QUADRA NSVD 2680 R</small><br/><strong>図面全体 W2680 D1150 H870</strong><br/>
    <strong style={{color:'var(--warn)'}}>奥行350 mm不足（−350 mm）</strong><br/>
    主帯 D575／横棚 +575 mm
   </div>
   <p data-role="intrac-nsvd2680-warning" style={{fontSize:11,margin:'3px 0'}}><strong>未配置・未充足／視覚HOLD・未登録。</strong>実据付・通路未確認。価格未確認、予算加算なし。</p>
   <details data-role="intrac-nsvd2680-details">
    <summary style={{boxSizing:'border-box',minHeight:44,padding:'11px 0',lineHeight:1.45,cursor:'pointer'}}>原寸・不足の根拠</summary>
    <p>元仮枠 W2800×D800。主帯 W2680×D575 だけの算術差は余幅120・残奥行225 mm。R図で横棚を含むと残奥行 −350 mm。横棚を省いて適合とは判定しません。</p>
    <p>公式区画 N1305・S350・V1025 mm。ベルト実長、スキャナ準備穴、横棚高さ・支持、作業空間は未確認または参考推定。</p>
    <p><a href={S.url} target="_blank" rel="noreferrer" style={sourceLinkStyle}>{S.sku}</a> ／ <a href={S.drawing} target="_blank" rel="noreferrer" style={sourceLinkStyle}>メーカー図面</a> ／ <a href={S.features} target="_blank" rel="noreferrer" style={sourceLinkStyle}>部位資料</a>。静止原寸3LOD検証済、外観HOLD。図面外包絡の比較であり実設置・必要通路・稼働・法令・必要数を証明しません。通常数量・概算・出力は変更しません。</p>
   </details>
  </>}
 </section>;
}
