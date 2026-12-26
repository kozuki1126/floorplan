import type {Mbco5eReservationReadout} from '../lib/mbco5eReservationComparison';
import {mbcoCatalogPairSyntheticExample,type MbcoCatalogPairReservationReadout} from '../lib/mbcoCatalogPairComparison';
const signed=(v:number)=>v<0?'−'+Math.abs(v):v>0?'+'+v:'0';
const dims=(v:readonly number[])=>v.join(' × ')+' mm';
const yen=(v:number)=>v.toLocaleString('ja-JP')+' 円';
const diff=(v:readonly number[])=>v.map(signed).join('／')+' mm';
const summaryStyle={boxSizing:'border-box' as const,minHeight:44,padding:'10px 0',lineHeight:1.45,cursor:'pointer'};
const linkStyle={color:'var(--accent-strong)',display:'inline-flex',alignItems:'center',minHeight:44,maxWidth:'100%',overflowWrap:'anywhere' as const};
const cardStyle={borderBottom:'1px solid var(--border)',margin:'4px 0',padding:'6px 0',minWidth:0,overflowWrap:'anywhere' as const};
/** Only one additional native disclosure, nested in the existing dossier.
 * Source-only comparison, no authoring controls or geometry/budget changes. */
export function MbcoCatalogComparison({readout:r,pairReadout:p}:{readout:Mbco5eReservationReadout;pairReadout?:MbcoCatalogPairReservationReadout|null}){
 if(r.state==='hold'||p?.state==='hold'||(r.state==='source-no-assembly-frame'&&p?.state!=='source-catalog-pairs-no-frame')||(r.state==='source-arithmetic-only'&&p?.state==='source-catalog-pairs-no-frame'))return <p data-role="mbco-catalog-comparison" data-state="hold" role="status">現図との原本照合HOLD・比較を保留。</p>;
 if(r.state==='source-arithmetic-only'){
  const five=r.rows.find(x=>x.model==='MBCO-5E')!;
  return <section data-role="mbco-catalog-comparison" data-state={r.state} aria-label="4Eと5Eの資料寸法比較" style={{minWidth:0,overflowWrap:'anywhere'}}>
   <details data-role="mbco-catalog-comparison-details">
    <summary style={summaryStyle} onKeyDown={e=>{if(e.code==='Space')e.stopPropagation();}}><strong>4E／5E 寸法比較（参考）</strong></summary>
    <p data-role="mbco-oven-original-frame" style={{margin:'4px 0'}}>元の焼成予約 {dims(r.originalRectMm.slice(2))}。差は仮枠−個別資料寸法。</p>
    {r.rows.map(row=>{
     const is4=row.model==='MBCO-4E',tray=is4?r.source4.traySourceMm:r.source5.traySourceMm;
     return <article key={row.model} data-mbco-oven-stock={row.model} style={cardStyle}>
      <strong>{row.model}</strong><br/>
      <span data-role="mbco-oven-tray">欧州天板 {dims(tray)} × {is4?4:r.source5.shelfRails}枚（資料）</span><br/>
      <span data-role="mbco-oven-nominal">公称 {dims(row.nominalMm)}／差 {diff(row.nominalResidualMm)}</span><br/>
      <span data-role="mbco-oven-closed">{is4?'独立閉参考':'旧承認図の固定投影加算'} {dims(row.closedReferenceProjectionMm)}／差 {diff(row.closedReferenceResidualMm)}</span><br/>
      <span data-role="mbco-oven-maintenance">公称＋保守図 左{row.sourceMaintenanceMm.left}／右{row.sourceMaintenanceMm.right} mm：幅{row.nominalMaintenanceWidthMm}・差{signed(row.nominalMaintenanceWidthResidualMm)} mm。後{row.sourceMaintenanceMm.rear} mmは別。</span><br/>
      <span data-role="mbco-oven-open">公称＋前方開図{row.sourceFrontOpenProjectionMm} mm：D{row.nominalOpenDrawingDepthMm}・差{signed(row.nominalOpenDrawingDepthResidualMm)} mm（別図）。</span><br/>
      <small data-role="mbco-oven-state">{is4?'独立参考モデル・未登録':'資料のみ・未登録、実最外未確認'}</small><br/>
      <span data-role="mbco-oven-price">資料税抜 {yen(row.priceExTaxYen)}（{is4?r.source4.source.observedDate:r.source5.observedDate}）</span>
     </article>;
    })}
    <p data-role="mbco-oven-source-boundary" style={{margin:'4px 0'}}>5E投影は2017年2月図06918の右25／前65／後35 mmの加算。現型実最大・配管・作業空間・支持未確認。4E/5Eは別型番、逆扉同等未判定。台数・概算へ加算しません。</p>
    <div style={{display:'flex',flexWrap:'wrap',gap:'0 10px'}}>
     <a href={r.source5.productUrl} style={linkStyle} target="_blank" rel="noreferrer">メーカー仕様・価格</a>
     <a href={r.source5.oldDrawingUrl} style={linkStyle} target="_blank" rel="noreferrer">5E旧承認図06918</a>
    </div>
   </details>
   <small data-role="mbco-catalog-status" style={{display:'block',color:'var(--warn)'}}>5E 保守図幅差 {signed(five.nominalMaintenanceWidthResidualMm)}／開図奥行差 {signed(five.nominalOpenDrawingDepthResidualMm)} mm・適合未判定</small>
  </section>;
 }
 if(p?.state!=='source-catalog-pairs-no-frame')return null;
 // Only 3 exact original assembly rows; no source frame is synthesized.
 return <section data-role="mbco-catalog-comparison" data-state={p.state} aria-label="4Eと5Eの組合せ資料比較" style={{minWidth:0,overflowWrap:'anywhere'}}>
  <details data-role="mbco-catalog-comparison-details">
   <summary style={summaryStyle} onKeyDown={e=>{if(e.code==='Space')e.stopPropagation();}}><strong>4E／5E 組合せ比較（参考）</strong></summary>
   <p data-role="mbco-pair-no-source-frame" style={{margin:'4px 0'}}>元の組合せ予約：位置・寸法未確定。別の焼成予約を転用せず、元予約に対する差は算出しません。</p>
   {(['4E','5E']as const).map(k=>{
    const a=p.pairs[k];
    return <article key={k} data-mbco-pair-stock={k} style={cardStyle}>
     <strong>{a.oven} ＋ {a.proofer}</strong><br/>
     <span data-role="mbco-pair-tray">欧州天板 {dims(a.ovenTrayFootprintMm)}：オーブン{a.ovenTrayCount}枚／ホイロ{a.prooferTrayCount}枚（資料）</span><br/>
     <span data-role="mbco-pair-nominal">公式組合せ公称 {dims(a.catalogNominalPairExteriorMm)}</span><br/>
     <span data-role="mbco-pair-height-difference">単体公称高和 {a.standaloneHeightSumMm} mm／公称差 {signed(a.catalogHeightMinusStandaloneSumMm)} mm（脚処理・支持未確認）</span><br/>
     <span data-role="mbco-pair-price">資料税抜組合せ {yen(a.catalogPairPriceExTaxYen)}（単体価格和 {yen(a.separatelyListedPriceSumExTaxYen)} と同額、二重加算不可）</span>
    </article>;
   })}
   <p data-role="mbco-pair-catalog-scope" style={{margin:'4px 0'}}>2026年7月版カタログの指定2組のみ。写真は4E組合せ、5E組合せの実写未確認。実占有・取付・給排水・荷重・開扉未確認。</p>
   <div data-role="mbco-pair-synthetic-scope" aria-label="合成例・元予約とは無関係" style={{border:'1px dashed var(--border-strong)',borderRadius:5,padding:6,margin:'6px 0',minWidth:0}}>
    <strong>合成例（元予約と無関係）</strong>
    <p style={{margin:'4px 0'}}>仮のW・D・Hから公式公称／単体高和を引く算術。配置・適合・調整の判定ではありません。</p>
    {(['synthetic-1600','synthetic-1680']as const).map(k=>{
     const f=mbcoCatalogPairSyntheticExample(k)!;
     return <article key={k} data-mbco-pair-synthetic={k} style={cardStyle}>
      <strong>合成枠 {dims(f.frameMm)}</strong>
      {f.rows.map(a=><div key={a.key} data-mbco-synthetic-pair={a.key}>{a.key}：公式公称差 {diff(a.catalogNominalResidualMm)}／単体高和との差 {signed(a.standaloneHeightSumResidualMm)} mm</div>)}
     </article>;
    })}
   </div>
   <small data-role="mbco-pair-price-boundary">資料価格は{p.source.observedDate}照合・税抜JPY。見積・送料・施工未確認。設備数・概算・元予約へ加算しません。</small><br/>
   <a href={p.source.pairPage} style={linkStyle} target="_blank" rel="noreferrer">メーカー組合せ資料 p25</a>
  </details>
  <small data-role="mbco-catalog-status" style={{display:'block',color:'var(--warn)'}}>元予約寸法なし・組合せ支持／適合未判定</small>
 </section>;
}
