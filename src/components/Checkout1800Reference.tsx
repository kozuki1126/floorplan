import type {FloorplanDocument} from '../types';
import {checkout1800Reference} from '../lib/checkout1800Reference';
const mm=(v:readonly number[])=>v.join('×')+' mm';
const sign=(n:number)=>n>0?'+'+n:n<0?'−'+Math.abs(n):'±0';
/** Read only, scoped to the exact original built-in reservation; no reference
 * sidecar or document authoring. Native disclosure closed initially. */
export function Checkout1800Reference({doc,levelId}:{doc:Readonly<FloorplanDocument>;levelId:string}){
 const r=checkout1800Reference(doc,levelId);
 if(!r)return null;
 if(r.state==='hold')return <p data-role="checkout-1800-source-reference" data-state="hold" className="drw-muted" role="status">W1800レジ台：元図との照合HOLD</p>;
 const s=r.stock,b=r.box;
 return <section data-role="checkout-1800-source-reference" data-state={r.state} data-scope={r.scope} aria-label="W1800レジ台の未登録寸法資料">
  <details className="drw-result-details">
   <summary onKeyDown={e=>{if(e.code==='Space')e.stopPropagation();}} style={{boxSizing:'border-box',minHeight:44,padding:'10px 0',overflowWrap:'anywhere'}}>W1800レジ台・資料参考</summary>
   <div className="drw-result">
    <header><h3>{s.sku}</h3><strong className="drw-badge">未登録・視覚HOLD</strong></header>
    <p className="drw-maker-line">{s.maker}／白・小天板・引出し3</p>
    <dl className="drw-summary-grid">
     <div data-reference-summary="closed-dimensions"><dt>公称・閉モデル W×D×H</dt><dd><strong>{mm(s.nominalMm)}</strong><small>実最大・開閉未確認</small></dd></div>
     <div><dt>元仮予約 W×D</dt><dd><strong>{mm(r.reservationMm)}</strong><small>{r.gapLabel}</small></dd></div>
     <div><dt>仮予約−公称 W / D</dt><dd><strong>{r.differenceMm.map(sign).join(' / ')} mm</strong><small>{r.scope==='negative'?'公称幅超過':r.scope==='secondary'?'別機能・同等未判定':'単体寸法差・適合未判定'}</small></dd></div>
     <div data-reference-summary="reference-price"><dt>資料税抜・通常積算と別</dt><dd><strong>{s.sourcePriceExTaxYen.toLocaleString('ja-JP')} 円</strong><small>{s.priceObservedOn}</small></dd></div>
    </dl>
    {r.hypotheticalCafeTwoWidthDifferenceMm!==null&&<p className="drw-muted">仮に2台の公称幅加算=3600 mm・差0。接合、隙間、設置、台数は未判定。</p>}
    <p className="drw-warn">未配置・未充足。施工、支持、荷重、作業面、実占有は未確認。</p>
    <details className="drw-result-details">
     <summary onKeyDown={e=>{if(e.code==='Space')e.stopPropagation();}} style={{boxSizing:'border-box',minHeight:44,padding:'10px 0'}}>収納寸法・資料</summary>
     <dl className="drw-rows">
      <div><dt>左＋中の連続収納（棚2）</dt><dd>{mm(s.sourceLeftBayMm)}</dd></div>
      <div><dt>右収納（棚1）</dt><dd>{mm(s.sourceRightBayMm)}</dd></div>
      <div><dt>客側小天板D</dt><dd>{s.sourceSmalltopDepthMm} mm</dd></div>
      <div><dt>スタッフ天板FL</dt><dd>資料未確認／モデル推定900 mm</dd></div>
      <div><dt>仮の箱 W×D×H</dt><dd>{mm(b.boxMm)}</dd></div>
      <div><dt>左＋中公称収納−仮箱</dt><dd>{b.leftDifferenceMm.map(sign).join(' / ')} mm</dd></div>
      <div><dt>右公称収納−仮箱</dt><dd>{b.rightDifferenceMm.map(sign).join(' / ')} mm</dd></div>
     </dl>
     <p className="drw-muted">公称収納との寸法差のみ。棚高さ、挿入・開閉、収納適合は未確認。</p>
     <p><a href={s.sourceUrl} target="_blank" rel="noreferrer" style={{display:'inline-flex',alignItems:'center',minHeight:44,color:'var(--accent-strong)'}}>メーカー製品資料</a></p>
     <p className="drw-muted">資料価格は見積・送料・施工費別。原寸3LOD検証済／外観HOLD。数量・配置・通常出力は変えません。</p>
    </details>
   </div>
  </details>
 </section>;
}
