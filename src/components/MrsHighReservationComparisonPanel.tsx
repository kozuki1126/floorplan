import {fs63FreezerComparison} from '../lib/fs63FreezerComparison';
import type {MrsHighArithmeticRow,MrsHighReservationReadout} from '../lib/mrsHighReservationComparison';

const summaryStyle={boxSizing:'border-box' as const,minHeight:44,padding:'10px 0',lineHeight:1.45,cursor:'pointer'};
const linkStyle={color:'var(--accent-strong)',display:'inline-flex',alignItems:'center',minHeight:44,maxWidth:'100%',overflowWrap:'anywhere' as const};
const signed=(n:number)=>n<0?'−'+Math.abs(n):n>0?'+'+n:'0';
const yen=(n:number)=>n.toLocaleString('ja-JP')+' 円';
type Ready=Extract<MrsHighReservationReadout,{state:'source-arithmetic-only'}>;
type Stock=Ready['stocks'][keyof Ready['stocks']];
function stock(s:Stock,proof:Ready['source']['model120Proof']){
 return <article key={s.key} data-mrs-high-stock={s.key} style={{border:'1px solid var(--border)',borderRadius:5,padding:6,margin:'5px 0',minWidth:0,overflowWrap:'anywhere'}}>
  <strong>{s.sku}</strong><br/>
  <span data-role="mrs-high-stock-nominal">公称 {s.nominalMm.join(' × ')} mm</span><br/>
  <span data-role="mrs-high-stock-closed">閉図 {s.closedDrawingMm.join(' × ')} mm</span><br/>
  <span>資料上 {s.doorCount}扉・{s.shelfCount}棚・{s.catalogCapacityL} L</span><br/>
  <small data-role="mrs-high-stock-state">{s.modelState==='raw-visual-hold'?'未登録・形状検証PASS／外観HOLD':'資料のみ・未登録'}</small><br/>
  {s.key==='120'&&<><small data-role="mrs-high-120-proof" title={`v${proof.revision} 原寸raw合格・正面/斜めグリル局所のみ合格、旧v0.1.0 native resource HOLD・新v0.1.2実描画未到達。通常登録なし。`}>グリル局所PASS／旧native HOLD・新未試験</small><br/></>}
  <span data-role="mrs-high-stock-price">資料税抜 {yen(s.sourcePriceExTaxYen)}</span>
  <div style={{display:'flex',flexWrap:'wrap',gap:'0 10px'}}>
   <a href={s.productUrl} target="_blank" rel="noreferrer" style={linkStyle}>製品資料 {s.sku}</a>
   <a href={s.drawingUrl} target="_blank" rel="noreferrer" style={linkStyle}>寸法図 {s.sku}</a>
  </div>
 </article>;
}
function arithmetic(row:MrsHighArithmeticRow,primary:boolean){
 return <article key={row.keys.join('+')} data-mrs-high-combination={row.keys.join('+')} style={{borderBottom:'1px solid var(--border)',padding:'6px 0',minWidth:0,overflowWrap:'anywhere'}}>
  <strong>{row.keys.join(' + ')}（寸法加算のみ）</strong><br/>
  <span data-role="mrs-high-combined-width">幅合計 {row.sumWidthMm} mm</span><br/>
  <span data-role="mrs-high-nominal-residual">公称差 長手 {signed(row.nominalWidthDepthDifferenceMm[0])}／奥行 {signed(row.nominalWidthDepthDifferenceMm[1])} mm</span><br/>
  <span data-role="mrs-high-closed-residual">閉図差 長手 {signed(row.closedWidthDepthDifferenceMm[0])}／奥行 {signed(row.closedWidthDepthDifferenceMm[1])} mm</span><br/>
  {primary&&<><span data-role="mrs-high-hypothetical-gap">仮の間隔 {row.hypotheticalTotalMm} mm（メーカー指定ではない）／長手差 {signed(row.hypotheticalWidthDifferenceMm)} mm</span><br/></>}
  <span data-role="mrs-high-price-sum">資料税抜価格の算術計 {yen(row.separateSourcePricesExTaxYen)}</span>
 </article>;
}
function fs63Reference(r:Ready){
 const f=fs63FreezerComparison(r);
 if(f.state==='hold')return null;
 const s=f.source,w=f.widthArithmetic;
 return <article data-role="fs63-freezer-reference" data-state={f.state} aria-label="FS-63BT3 別型番参考" style={{borderTop:'1px solid var(--border)',marginTop:8,paddingTop:6,minWidth:0,overflowWrap:'anywhere'}}>
  <strong>FS-63BT3（別型番・未登録／外観HOLD）</strong><br/>
  <span data-role="fs63-nominal-closed">公称 {s.nominalMm.join(' × ')}／閉図 {s.closedDrawingMm.join(' × ')} mm（取手35含む）</span><br/>
  <span data-role="fs63-closed-difference">単体閉図差 長手 {signed(f.closedDifferenceMm[0])}／奥行 {signed(f.closedDifferenceMm[1])} mm</span><br/>
  <span data-role="fs63-open-difference" style={{color:'var(--warn)'}}>開図D {s.illustratedOpenDepthMm}：奥行差 {signed(f.illustratedOpenDepthDifferenceMm)} mm・開閉未判定</span><br/>
  <span data-role="fs63-width-arithmetic">幅の加算のみ {w.count} × 625＝{w.widthMm} mm／余 {signed(w.residualMm)} mm。仮20mm間隔（指定外）計{w.hypotheticalBetweenMm} mm／差 {signed(w.hypotheticalResidualMm)} mm</span><br/>
  <small>開図横+4、調整H1940 mmは別。資料の周囲約10mm注記は設置必要寸法の確定値ではない。扉軌跡・通路・排熱・配線・設置は未判定。</small><br/>
  <small>資料 −20℃（周囲30℃）、定格266 L／冷却内容積401 L。アイスクリーム除外。標準AC100V＋三相200V、単相仕様別。性能・電源回路・置換未確認。</small><br/>
  <small data-role="fs63-price">資料税抜 {yen(s.sourcePriceExTaxYen)}／受注生産（{s.priceObservedOn}確認）。見積・数量・費用に加算なし。</small><br/>
  <a href={s.productUrl} target="_blank" rel="noreferrer" style={linkStyle}>製品資料 FS-63BT3</a>{' '}
  <a href={s.drawingUrl} target="_blank" rel="noreferrer" style={linkStyle}>寸法図 D40385（{s.drawingDate}）</a>
 </article>;
}

/** Read-only source comparison. Closed drawing vs open drawing is not
 * a door sweep or installation envelope. Never author fixtures or budget. */
export function MrsHighReservationComparisonPanel({readout:r}:{readout:MrsHighReservationReadout}){
 if(r.state==='hold')return <p data-role="mrs-high-reservation-comparison" data-state="hold" role="status">現図との原本照合HOLD・比較を保留。</p>;
 const main=r.rows[0],cvs=r.scope==='cvs-rotated-long-axis';
 return <section data-role="mrs-high-reservation-comparison" data-state={r.state} aria-label="冷凍リーチインの比較（参考）" style={{marginTop:6,minWidth:0,overflowWrap:'anywhere'}}>
  <details data-role="mrs-high-details">
   <summary style={summaryStyle} onKeyDown={e=>{if(e.code==='Space')e.stopPropagation();}}><strong>冷凍リーチイン比較（参考）</strong></summary>
   <p data-role="mrs-high-original-scope" style={{margin:'4px 0'}}><strong>元の仮予約 W {r.originalRectMm[2]} × D {r.originalRectMm[3]} mm</strong><br/>
    比較の長手 × 奥行 {r.comparisonRunDepthMm.join(' × ')} mm{cvs?'（原本の軸を90°読み替えた算術のみ、配置回転ではない）':'（原本の軸）'}。</p>
   <p data-role="mrs-high-envelope-boundary" style={{margin:'4px 0'}}>公称D {r.source.nominalDepthMm}／閉図D {r.source.closedDrawingDepthMm} mm（本体600＋背50＋前93.5）。H1900 mm、資料の調整範囲 {r.source.adjustableHeightRangeMm.join('–')} mm。</p>
   <p data-role="mrs-high-open-boundary" style={{margin:'4px 0',color:'var(--warn)'}}>右扉開図110°：D {r.source.illustratedOpenRightDoorDepthMm}／横 {r.source.illustratedOpenSideProjectionMm} mm。閉図との差ではなく仮枠の奥行差 {signed(main.illustratedOpenDepthDifferenceMm)} mm。扉軌跡・必要空間・開閉安全は未判定。</p>
   <div data-role="mrs-high-primary-arithmetic">{arithmetic(main,true)}</div>
   <div data-role="mrs-high-single-arithmetic" aria-label="単体の寸法差">{r.rows.slice(1).map(row=>arithmetic(row,false))}</div>
   <div data-role="mrs-high-stocks" aria-label="各製品資料"><strong>{r.source.manufacturer}／別型番3種</strong>
    {(['060','120','180'] as const).map(k=>stock(r.stocks[k],r.source.model120Proof))}
   </div>
   <p data-role="mrs-high-low-separate" style={{margin:'5px 0'}}>既存参考登録 {r.source.relatedRegisteredLowModel.sku}（閉参考 {r.source.relatedRegisteredLowModel.closedReferenceMm.join(' × ')} mm）は低型の別SKU。同等・置換未判定。</p>
   <small data-role="mrs-high-source-caveats">図面 {r.source.drawingDate} R2。120・180型写真はR2ページに関連付けられたR1名画像で、実機外観は未確証。ケーブル等は閉図外形に含めない。設置・電源・冷却・容量要件は未確認。</small><br/>
   <a href={r.source.listUrl} target="_blank" rel="noreferrer" style={linkStyle}>メーカー型番・価格一覧</a><br/>
   <small data-role="mrs-high-price-boundary">資料価格は{r.source.priceObservedOn}の税抜表示。見積・送料・設置条件は未確認。現図の数量・費用・設計変更への加算なし。</small>
   {fs63Reference(r)}
  </details>
  <small data-role="mrs-high-status" style={{display:'block',color:'var(--warn)',lineHeight:1.4}}>閉図差 長手 {signed(main.closedWidthDepthDifferenceMm[0])}／奥行 {signed(main.closedWidthDepthDifferenceMm[1])} mm<br/>開図奥行差 {signed(main.illustratedOpenDepthDifferenceMm)} mm・適合／開閉未判定</small>
 </section>;
}
