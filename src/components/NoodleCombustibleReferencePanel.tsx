import type {NoodleCombustibleReference} from '../lib/noodleCombustibleReference';
const signed=(v:number)=>v<0?'−'+Math.abs(v):v>0?'+'+v:'0';
const summaryStyle={boxSizing:'border-box' as const,minHeight:44,padding:'10px 0',lineHeight:1.45,cursor:'pointer'};
export function NoodleCombustibleReferencePanel({readout:r}:{readout:NoodleCombustibleReference}){
 return <details data-role="noodle-combustible-reference" data-state={r.state} style={{borderTop:'1px solid var(--border)',margin:'4px 0',minWidth:0,overflowWrap:'anywhere'}}>
  <summary style={summaryStyle}><strong>図面の離隔条件（壁材未確認）</strong></summary>
  {r.state==='hold'?<p role="status">原資料照合HOLD・算術表示なし。</p>:<>
   <p data-role="noodle-combustible-assumption" style={{margin:'4px 0',color:'var(--warn)'}}>両側・後方が図面の可燃物等条件と仮定。現壁材・熱源・接続未確認。正差・0も設置可ではない。</p>
   <small>本体＋側方×2＋後方の公称算術／差＝元枠−資料算術（W / D）</small>
   <ul data-role="noodle-combustible-rows" style={{listStyle:'none',padding:0,margin:'4px 0',display:'grid',gap:4}}>
    {r.rows.map(x=><li key={x.source.sku} data-noodle-combustible-sku={x.source.sku} style={{border:'1px solid var(--border)',borderRadius:5,padding:'4px 6px',minWidth:0,fontVariantNumeric:'tabular-nums'}}>
     <strong>{x.source.sku}</strong><br/>
     <span data-role="noodle-combustible-material-mm">側各{x.source.sideEachMm}／後{x.source.rearMm} mm</span><br/>
     <span data-role="noodle-combustible-body-mm">W{x.assumedBodyPlusSideRearMm[0]} × D{x.assumedBodyPlusSideRearMm[1]} mm</span><br/>
     <strong data-role="noodle-combustible-difference" style={{color:x.nominalFrameDifferenceMm.some(v=>v<0)?'var(--warn)':'var(--text)'}}>{signed(x.nominalFrameDifferenceMm[0])} / {signed(x.nominalFrameDifferenceMm[1])} mm</strong><br/>
     <a data-role="noodle-combustible-source" href={x.source.sourceDrawing} target="_blank" rel="noreferrer" style={{display:'inline-flex',alignItems:'center',minHeight:44,maxWidth:'100%',color:'var(--accent-strong)'}}>図面 {x.source.drawingNo}</a>
    </li>)}
   </ul>
   <small>前開き・上方フード・実施工条件は別。実離隔・運転・設置を認証しない。</small>
  </>}
 </details>;
}
