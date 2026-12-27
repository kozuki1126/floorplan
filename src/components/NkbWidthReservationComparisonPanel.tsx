import type {NkbWidthReservationReadout} from '../lib/nkbWidthReservationComparison';
const signed=(n:number)=>n===0?'0':n<0?'−'+Math.abs(n):'+'+n;
/** One compact, closed-by-default source readout. No actions or document inputs. */
export function NkbWidthReservationComparisonPanel({readout:r}:{readout:NkbWidthReservationReadout}){
 return <details data-role="nkb-width-comparison" data-state={r.state} style={{borderTop:'1px dashed var(--border)',marginTop:6,minWidth:0,maxWidth:'100%',overflowWrap:'anywhere'}}>
  <summary style={{boxSizing:'border-box',minHeight:44,padding:'11px 0',lineHeight:1.45,cursor:'pointer',fontWeight:600,color:'var(--accent-strong)'}}>NKB 幅違い（公称比較）{r.state==='hold'?'・要確認':''}</summary>
  {r.state==='hold'?<p role="status" data-role="nkb-width-hold" style={{color:'var(--warn)',margin:'4px 0'}}>現図面との原本照合HOLD。公称差を表示しません。</p>:<>
   <p data-role="nkb-width-frame" style={{margin:'2px 0 6px',fontSize:11,color:'var(--text-dim)'}}>元仮枠 W{r.originalRectMm[2]} × D{r.originalRectMm[3]} mm／差＝仮枠−公称（W / D）</p>
   <ul data-role="nkb-width-rows" aria-label="製品別公称寸法と仮枠の差" style={{display:'grid',gap:4,margin:0,padding:0,listStyle:'none',minWidth:0}}>
    {r.rows.map(row=><li key={row.model} data-role="nkb-width-row" data-model={row.model} data-width-delta-mm={row.nominalResidualMm[0]} style={{border:'1px solid var(--border)',borderRadius:5,padding:'5px 6px',minWidth:0,fontVariantNumeric:'tabular-nums'}}>
     <div style={{display:'flex',justifyContent:'space-between',flexWrap:'wrap',gap:'2px 6px',alignItems:'baseline'}}><strong>{row.model}</strong><small style={{color:'var(--text-dim)'}}>引違扉 {row.sourceSlidingDoors}枚</small></div>
     <div data-role="nkb-width-dimensions" style={{fontSize:12}}>W{row.nominalMm[0]} × D{row.nominalMm[1]} × H{row.nominalMm[2]} mm</div>
     <div data-role="nkb-width-residual" style={{display:'flex',flexWrap:'wrap',alignItems:'baseline',gap:'2px 6px',color:row.nominalWidthComparison==='exceeds-frame-width'?'var(--warn)':'var(--text)'}}><strong>{signed(row.nominalResidualMm[0])} / {signed(row.nominalResidualMm[1])} mm</strong>{row.nominalWidthComparison==='exceeds-frame-width'&&<small>公称幅が仮枠より100mm大</small>}</div>
     <small data-role="nkb-width-registration" style={{color:'var(--text-dim)'}}>{row.state==='existing-registered-static-reference'?'既存登録・静止参考':'資料のみ・未登録'}</small>
    </li>)}
   </ul>
   <section data-role="bk93w-source-reference" aria-label="別形状 BK-93W 公称資料比較" style={{border:'1px solid var(--border)',borderRadius:5,padding:'5px 6px',marginTop:6,minWidth:0,fontSize:12,fontVariantNumeric:'tabular-nums'}}>
    <div style={{display:'flex',flexWrap:'wrap',justifyContent:'space-between',gap:'2px 6px',alignItems:'baseline'}}><strong>{r.bk93w.source.model}</strong><span>開放下段・3トレー</span></div>
    <div data-role="bk93w-nominal">W{r.bk93w.source.nominalMm[0]} × D{r.bk93w.source.nominalMm[1]} × H{r.bk93w.source.nominalMm[2]} mm</div>
    <div data-role="bk93w-residual"><strong>{signed(r.bk93w.nominalResidualMm[0])} / {signed(r.bk93w.nominalResidualMm[1])} mm</strong>（NKB-120：+200 / +50）</div>
    <div data-role="bk93w-trays">トレー {r.bk93w.source.trayOuterMm.join(' × ')}・前後縁 {r.bk93w.source.frontRearLipMm.join(' / ')}・{r.bk93w.source.adjustPitchMm}ピッチ mm</div>
    <div data-role="bk93w-status" style={{color:'var(--warn)'}}>原寸raw合格・全外観HOLD・未登録</div>
    <div style={{color:'var(--text-dim)'}}>実棚角・高さ・車輪最大出・支持・容量・価格は未確認。収納・機能同等ではありません。</div>
    <a href={r.bk93w.source.url} data-role="bk93w-source" target="_blank" rel="noreferrer" style={{display:'inline-flex',alignItems:'center',minHeight:44,maxWidth:'100%',padding:'0 4px',color:'var(--accent-strong)'}}>BK-93W メーカー資料</a>
   </section>
   <p data-role="nkb-width-warning" style={{fontSize:11,margin:'6px 0 2px',color:'var(--warn)'}}>公称差のみ。離隔・実配置・必要容量・支持・施工・価格は未確認。要求は未充足。</p>
   <a data-role="nkb-width-source" href={r.source.url} target="_blank" rel="noreferrer" style={{display:'inline-flex',alignItems:'center',minHeight:44,maxWidth:'100%',padding:'0 4px',color:'var(--accent-strong)'}}>メーカー寸法・型番資料</a>
  </>}
 </details>;
}
