import type {KzLinkedReservationReadout} from '../lib/kzLinkedReservationComparison';
const dims=(v:readonly number[])=>v.join(' × ')+' mm';
const yen=(v:number)=>v.toLocaleString('ja-JP')+' 円';
const signed=(v:number)=>v<0?'−'+Math.abs(v):v>0?'+'+v:'0';
const signedYen=(v:number)=>v<0?'−'+Math.abs(v).toLocaleString('ja-JP'):v>0?'+'+v.toLocaleString('ja-JP'):'0';
const linkStyle={color:'var(--accent-strong)',display:'inline-flex',alignItems:'center',minHeight:44,maxWidth:'100%',overflowWrap:'anywhere' as const};
const summaryStyle={boxSizing:'border-box' as const,minHeight:44,padding:'10px 0',lineHeight:1.45,cursor:'pointer'};
const tableStyle={width:'100%',tableLayout:'fixed' as const,borderCollapse:'collapse' as const,fontVariantNumeric:'tabular-nums',fontSize:'inherit',lineHeight:1.5};
const rowLabelStyle={textAlign:'left' as const,fontWeight:400,padding:'2px 4px 2px 0'};
const numberStyle={textAlign:'right' as const,whiteSpace:'nowrap' as const,padding:'2px 0'};
type Row={role:string;label:string;values:readonly(string|number)[]};
function MetricGrid({label,headings,rows}:{label:string;headings:readonly string[];rows:readonly Row[]}){
 return <table data-role="kz-link-metric-grid" aria-label={label} style={tableStyle}>
  <thead style={{color:'var(--text-dim)'}}><tr><th scope="col" style={rowLabelStyle}>{label}</th>{headings.map(h=><th key={h} scope="col" style={{textAlign:'right',whiteSpace:'nowrap'}}>{h}</th>)}</tr></thead>
  <tbody>{rows.map(row=><tr key={row.role} data-role={row.role}><th scope="row" style={rowLabelStyle}>{row.label}</th>{row.values.map((v,i)=><td key={i} data-kz-metric-column={headings[i]} style={numberStyle}>{v}</td>)}</tr>)}</tbody>
 </table>;
}
/** Source arithmetic only. Compact visible tables compare two exact heights;
 * source detail remains a separate, native, keyboard-operable disclosure. */
export function KzLinkedReservationComparisonPanel({readout:r}:{readout:KzLinkedReservationReadout}){
 if(r.state==='hold')return <p data-role="kz-linked-comparison" data-state="hold" role="status">現図との原本照合HOLD・比較を保留。</p>;
 const mini=r.scope==='mini-endcap-no-frame',a=r.rows[0],b=r.rows[1];
 return <section data-role="kz-linked-comparison" data-state={r.state} aria-label="KZ連結の資料比較（参考）" style={{marginTop:6,minWidth:0,overflowWrap:'anywhere'}}>
  <small data-role="kz-linked-status" style={{display:'block',color:'var(--warn)'}}>{mini?'実接合未確認・エンド未解決':'実接合・設置適合未判定'}</small>
  <details data-role="kz-linked-details">
   <summary style={summaryStyle} onKeyDown={e=>{if(e.code==='Space')e.stopPropagation();}}><strong>KZ 連結寸法比較（参考）</strong></summary>
   <p data-role="kz-linked-no-frame" style={{margin:'4px 0'}}>元予約は位置・寸法未確定。{mini?'エンド部材は別要求で未解決。':'両面ゴンドラ・連結部材の資料参考。'}仮枠への適合差は算出しません。</p>
   <div data-role="kz-link-visible-scope" style={{margin:'4px 0'}}>KZ両面ネット黒 W90cm、同一H1200／1650 mmのみ。<strong>連結単独不可。</strong></div>
   <div style={{border:'1px solid var(--border)',borderRadius:5,padding:6,margin:'5px 0',minWidth:0}}>
    <strong>同一高さの公称加算</strong>
    <div data-role="kz-link-common-stock-dimensions">本体 W926／連結 W900 mm</div>
    <MetricGrid label="公称（mm）" headings={['W','D']} rows={[
     {role:'kz-link-joined-nominal',label:'本体＋連結',values:a.nominalBodyPlusLinkMm.slice(0,2)},
     {role:'kz-link-two-body-nominal',label:'独立本体2つ',values:a.nominalTwoBodiesMm.slice(0,2)},
    ]}/>
    <p data-role="kz-link-width-difference" style={{margin:'4px 0 0'}}>公称幅差 <strong style={{whiteSpace:'nowrap'}}>{signed(a.nominalWidthDifferenceMm)} mm</strong>（実連結寸法ではない）</p>
   </div>
   <div style={{border:'1px solid var(--border)',borderRadius:5,padding:6,margin:'5px 0',minWidth:0}}>
    <strong>資料価格の算術</strong>
    <MetricGrid label="税抜（円）" headings={['H1200','H1650']} rows={[
     {role:'kz-link-source-price-joined',label:'本体＋連結',values:[a.bodyPlusLinkSourcePriceSumExTaxYen.toLocaleString('ja-JP'),b.bodyPlusLinkSourcePriceSumExTaxYen.toLocaleString('ja-JP')]},
     {role:'kz-link-source-price-independent',label:'独立本体2つ',values:[a.twoBodySourcePriceSumExTaxYen.toLocaleString('ja-JP'),b.twoBodySourcePriceSumExTaxYen.toLocaleString('ja-JP')]},
     {role:'kz-link-source-price-difference',label:'資料差',values:[signedYen(a.sourcePriceDifferenceExTaxYen),signedYen(b.sourcePriceDifferenceExTaxYen)]},
    ]}/>
    <div data-role="kz-link-visible-price-boundary">算術例のみ・数量／概算へ加算なし。</div>
   </div>
   <p data-role="kz-link-shelf-hold" style={{margin:'4px 0',color:'var(--warn)'}}>別棚BL-049（61-27-11-6）は既存柱参考形状との干渉HOLD（6 mm）。実取付・荷重未認証、比較に含めません。</p>
   <div data-role="kz-link-visible-uncertainty" style={{color:'var(--warn)'}}>接合爪・締結・設置未確認。混高／ボード／エンド対象外。</div>
   <details data-role="kz-link-source-details" style={{borderTop:'1px solid var(--border)',marginTop:4}}>
    <summary style={summaryStyle} onKeyDown={e=>{if(e.code==='Space')e.stopPropagation();}}><strong>型番・出典・詳細条件</strong></summary>
    <p data-role="kz-linked-family" style={{margin:'4px 0'}}>ストア・エキスプレス KZ両面ネット黒 W90cm。同一高さの指定型番の資料算術のみ。連結単独では使用できない旨が公式資料に記載。</p>
    {r.rows.map(row=>{
     const b=r.stocks[row.bodySku as keyof typeof r.stocks],l=r.stocks[row.linkSku as keyof typeof r.stocks];
     return <article key={row.heightMm} data-kz-link-height={row.heightMm} style={{borderBottom:'1px solid var(--border)',margin:'4px 0',padding:'6px 0',minWidth:0}}>
      <strong>H{row.heightMm} mm・同一高さ</strong><br/>
      <span data-role="kz-link-body">本体 {b.sku}：{dims(b.nominalMm)}／資料税抜 {yen(row.bodySourcePriceExTaxYen)}</span><br/>
      <span data-role="kz-link-component">連結 {l.sku}：{dims(l.nominalMm)}／資料税抜 {yen(row.linkSourcePriceExTaxYen)}（未登録・単独不可）</span>
      <div style={{display:'flex',flexWrap:'wrap',gap:'0 10px'}}>
       <a href={b.sourceUrl} target="_blank" rel="noreferrer" style={linkStyle}>本体資料 {b.sku}</a>
       <a href={l.sourceUrl} target="_blank" rel="noreferrer" style={linkStyle}>連結資料 {l.sku}</a>
      </div>
     </article>;
    })}
    {a.bodySku==='61-651-3-1'&&a.linkSku==='61-651-4-1'&&a.heightMm===1200&&b.bodySku==='61-651-3-4'&&b.linkSku==='61-651-4-4'&&b.heightMm===1650&&<p data-role="kz-link-model-reference" data-model-state="local-static-visual-reference-only" data-reference-raw-sha256="7d51340c68d0f58226f7af352eb77c68605d54b00dae687b108d479a2bd8f028" data-reference-front-sha256="5251e1af104bcec6399cec35f843aeacf3afec74154b74a357a53aa4500fddcb" data-reference-oblique-sha256="eac6c062fc3ea550f4597086b2fa0d78f221ce0c998eca518815dd10831025df" data-reference-h1650-raw-sha256="79ff04d8b3ee5157f6a135b6cd3c2b76622f0351d2a3a0e601ae4d10b79d94f1" data-reference-h1650-front-sha256="6f97884a3c66e25dabc67a8e38619348f341df57213de3fbbd30a85d0017da76" data-reference-h1650-oblique-sha256="9d9b5fcc3ac87951f720e04110c9206f513ac045689ee197c3476db9bd87f82a" style={{margin:'4px 0'}}>H1200／1650：局所描画確認（公称W900／モデルW899.8、仮連結W1826・隙間0.2 mm）。実接合・施工未確認。</p>}
    <p data-role="kz-link-source-boundary" style={{margin:'4px 0'}}>資料：床板D400×2、ネットピッチ50、スリット芯888 mm。組立模式図あり（p3–4）。接合爪・開口・板厚・締結実寸は未確認。混高・ボード・エンドの適合は対象外。</p>
    <div style={{display:'flex',flexWrap:'wrap',gap:'0 10px'}}><a href={r.source.dimensionTableUrl} target="_blank" rel="noreferrer" style={linkStyle}>公式寸法表</a><a href={r.source.assemblyManual+'#page=4'} target="_blank" rel="noreferrer" style={linkStyle}>公式組立資料（模式図）</a></div>
    <div data-role="kz-link-price-boundary">資料価格は{r.source.observedDate}照合・税抜。数量例は算術のみ、送料・施工・見積未確認。現図の数量・概算・予約へ加算なし。</div>
   </details>
  </details>
 </section>;
}
