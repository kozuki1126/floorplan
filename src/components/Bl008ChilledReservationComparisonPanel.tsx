import {bl008ChilledReservationComparison} from '../lib/bl008ChilledReservationComparison';
import {Sar350PlacementPreviewPanel,type Sar350PlacementPreviewControls} from './Sar350PlacementPreviewPanel';
type Readout=NonNullable<ReturnType<typeof bl008ChilledReservationComparison>>;
const signed=(n:number)=>n===0?'0':n<0?'−'+Math.abs(n):'+'+n;
const yen=(n:number)=>'¥'+n.toLocaleString('ja-JP');
const delta=(p:readonly [number,number])=>signed(p[0])+' / '+signed(p[1])+' mm';
/** Source-only comparison within existing selected reservation. Not placement, totals or registration. */
export function Bl008ChilledReservationComparisonPanel({readout:r,previewControls}:{readout:Readout;previewControls?:Sar350PlacementPreviewControls}){
 return <><details data-role="bl008-chilled-comparison" data-state={r.state} style={{borderTop:'1px dashed var(--border)',marginTop:6,minWidth:0,maxWidth:'100%',overflowWrap:'anywhere'}}>
  <summary style={{boxSizing:'border-box',minHeight:44,padding:'11px 0',lineHeight:1.45,cursor:'pointer',fontWeight:600,color:'var(--accent-strong)'}}>既登録冷蔵ケース（寸法比較）{r.state==='hold'?'・要確認':''}</summary>
  {r.state==='hold'?<p role="status" data-role="bl008-hold" style={{color:'var(--warn)',margin:'4px 0'}}>原本照合HOLD。寸法差を表示しません。</p>:<>
   <p data-role="bl008-scope" style={{fontSize:11,color:'var(--text-dim)',margin:'2px 0 6px'}}>{r.scope==='island-reference-not-deli-equivalent'?'島型・惣菜用途の適合未確認':'多段壁面・冷凍ケースとは別'}／元仮枠 W{r.originalRectMm[2]} × D{r.originalRectMm[3]} mm</p>
   <ul data-role="bl008-rows" aria-label="原寸の幅加算比較（仮定）" style={{display:'grid',gap:4,margin:0,padding:0,listStyle:'none',minWidth:0}}>
    {r.rows.map((row,i)=>{
     const keys=[...new Set(row.keys)];
     const modelMath=keys.map(k=>r.stocks[k].sku+' × '+row.keys.filter(x=>x===k).length).join(' ＋ ');
     return <li key={i} data-role="bl008-row" style={{border:'1px solid var(--border)',borderRadius:5,padding:'5px 6px',minWidth:0,fontVariantNumeric:'tabular-nums'}}>
      <strong data-role="bl008-math">{modelMath}</strong><div data-role="bl008-total-dim" style={{fontSize:12}}>幅和 {row.sumWidthMm} × 最大D{row.maxDepthMm} × 最大H{row.maxHeightMm} mm</div>
      <div data-role="bl008-nominal-difference">公称差（W / D） <strong>{delta(row.nominalDifferenceMm)}</strong></div>
      {row.hypotheticalBetweenUnitsCount>0&&<div data-role="bl008-hypothetical-difference" style={{fontSize:11,color:'var(--text-dim)'}}>仮20mm間隔 × {row.hypotheticalBetweenUnitsCount}：{delta(row.hypotheticalDifferenceMm)}</div>}
      <div data-role="bl008-price" style={{fontSize:11,color:'var(--text-dim)'}}>メーカー税抜参考和 {yen(row.separateSourcePricesExTaxYen)}</div>
     </li>;
    })}
   </ul>
   <p data-role="bl008-warning" style={{fontSize:11,margin:'6px 0 2px',color:'var(--warn)'}}>幅加算の比較のみ。台数・配置・冷却・用途・離隔・施工は未確認。見積・要求充足には反映しません。</p>
   {Object.values(r.stocks).filter(stock=>r.rows.some(row=>row.keys.some(k=>r.stocks[k]===stock))).map(stock=><a key={stock.sku} data-role="bl008-source" href={stock.productUrl} target="_blank" rel="noreferrer" style={{display:'flex',alignItems:'center',minHeight:44,maxWidth:'100%',padding:'0 4px',color:'var(--accent-strong)',fontSize:11}}>{stock.sku}　W{stock.referenceMm[0]}×D{stock.referenceMm[1]}×H{stock.referenceMm[2]} mm・{yen(stock.sourcePriceExTaxYen)}税抜</a>)}
  </>}
 </details>
 {r.state==='source-arithmetic-only'&&r.scope==='open-front-multistage-reference'&&previewControls&&<Sar350PlacementPreviewPanel controls={previewControls}/>}
 </>;
}
