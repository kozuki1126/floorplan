import {useState} from 'react';
import {inspectTenantSignFitV1,listTenantSignSelectionsV1,tenantSignSourceTokenV1,type TenantSignSourceV1,type SignSelectionV1,type SignDraftV1} from '../lib/tenantSignFitReviewV1';
const key=(s:SignSelectionV1)=>JSON.stringify([s.edgeId,s.layoutId,s.signId]);
const statusLabel={'height-overflow':'高さ不足','no-height-margin':'高さ同値・余白なし','height-only-fits':'高さのみ収まる'} as const;
const show=(n:number)=>n.toLocaleString('ja-JP',{maximumFractionDigits:1});
const controls={minHeight:44,maxWidth:'100%'} as const;
type Selection={selected:SignSelectionV1;draft?:SignDraftV1};
/** Not imported by default App. No native save/export/placement callback or implicit binding. */
export function TenantSignFitReviewPanelV1({source,activeLevelId,enabled=false}:{source:TenantSignSourceV1;activeLevelId:string;enabled?:boolean}){
 const [choice,setChoice]=useState<Selection|null>(null);
 const [mode,setMode]=useState<SignDraftV1['kind']>('letter-height');
 const [value,setValue]=useState('');
 if(!enabled||!source.project.tenantContext)return null;
 const listed=listTenantSignSelectionsV1(source,activeLevelId,enabled);
 const stale=choice!==null&&choice.selected.sourceToken!==tenantSignSourceTokenV1(source,activeLevelId);
 const selected=stale?undefined:choice?.selected;
 const review=inspectTenantSignFitV1(source,activeLevelId,selected,stale?undefined:choice?.draft,enabled);
 const preview=review.state==='reference'?review.preview:null;
 return <section aria-label="テナントサイン寸法参考" data-role="tenant-sign-fit-review-private-v1">
  <h4>サイン寸法照合（参考）</h4>
  <p>店舗外観の文字条件と、選んだ概念枠を比較します。関連付け・保存はしません。</p>
  {listed.state==='current'?<label>比較する正面サイン
   <select style={controls} value={selected?key(selected):''} onChange={e=>{
    const s=listed.selections.find(v=>key(v)===e.currentTarget.value);
    setChoice(s?{selected:s}:null);setValue('');
   }}><option value="">選択して比較</option>{listed.selections.map(s=><option key={key(s)} value={key(s)}>{s.edgeId} / {s.signId}</option>)}</select>
  </label>:<p role="status">現状の正面資料から比較できる枠を確定できません。</p>}
  {stale&&<p role="status">原本が変わりました。比較対象を選び直してください。</p>}
  {review.state==='hold'&&selected&&<p role="status">照合保留：正面・出典・寸法を確認してください。</p>}
  {review.state==='reference'&&<>
   <div role="status"><strong>{statusLabel[review.original.status]}</strong>　枠 {show(review.original.heightMm)} mm / 文字指定 {show(review.original.letterHeightMm)} mm
    <p>高さ余り {show(review.original.remainingMm)} mm</p></div>
   <p>原本文字：{review.original.text}　外観帯指定 {show(review.original.bandHeightMm)} mm（別条件）</p>
   <p>正面枠 W{show(review.original.widthMm)} mm、FL{show(review.original.rect.bottomFlMm)}–{show(review.original.rect.topFlMm)} mm</p>
   <dl><dt>所有区分（参考）</dt><dd>{review.restrictions.owner==='shared'?'共用':'テナント'}・工事承認未確認</dd>
    <dt>高さ・共用・電気・消防</dt><dd>未確認。文字幅・字形・安全余白も未評価。</dd></dl>
   <details><summary style={controls}>明示的な寸法案を比較（保存なし）</summary>
    <label>変更対象<select style={controls} value={mode} onChange={e=>{const v=e.currentTarget.value;setMode(v==='frame-top-fl'?'frame-top-fl':'letter-height');setValue('');setChoice(s=>s?{selected:s.selected}:null);}}>
     <option value="letter-height">文字高さ（枠維持）</option><option value="frame-top-fl">枠の上端FL（文字・下端・幅維持）</option></select></label>
    <label>{mode==='letter-height'?'文字高さ mm':'枠上端 FL mm'}<input style={controls} type="text" inputMode="decimal" value={value}
     onChange={e=>{setValue(e.currentTarget.value);setChoice(s=>s?{selected:s.selected}:null);}} /></label>
    <button type="button" style={controls} disabled={!selected||!/^(?:[0-9]+(?:\.[0-9])?)$/.test(value)} onClick={()=>{if(selected)setChoice({selected,draft:{kind:mode,valueMm:Number(value)}});}}>寸法案を比較</button>
    <button type="button" style={controls} onClick={()=>{setChoice(s=>s?{selected:s.selected}:null);setValue('');}}>比較解除</button>
    {preview?.state==='hold'&&<p role="status">案は保留：寸法・正面要素との重なり・基準高さを確認してください。</p>}
    {preview?.state==='reference'&&<div role="status"><strong>仮案：{statusLabel[preview.status]}</strong><p>枠 {show(preview.heightMm)} / 文字 {show(preview.letterHeightMm)} / 余り {show(preview.remainingMm)} mm</p><p>FL {show(preview.rect.bottomFlMm)}–{show(preview.rect.topFlMm)}。取付・営業・法令未評価。</p></div>}
   </details>
   <HeightBars original={review.original} preview={preview?.state==='reference'?preview:undefined}/>
  </>}
 </section>;
}
/** Height-only diagram, same physical-mm ratio for all bars; viewport may resize uniformly.
 * No glyph width/typography, printing scale, physical fit or approval assertion. */
function HeightBars({original,preview}:{original:{heightMm:number;letterHeightMm:number};preview?:{heightMm:number;letterHeightMm:number}}){
 const scaleMax=Math.max(original.heightMm,original.letterHeightMm,preview?.heightMm??0,preview?.letterHeightMm??0,1);
 const h=(n:number)=>90*n/scaleMax;
 return <svg role="img" aria-label="原本と仮案の高さ比。文字そのものの字形や幅ではない。" viewBox="0 0 240 130" style={{width:'100%',maxWidth:340}}>
  <line x1={8} x2={232} y1={100} y2={100} stroke="currentColor"/>
  <rect x={18} y={100-h(original.heightMm)} width={38} height={h(original.heightMm)} fill="none" stroke="currentColor"/>
  <rect x={61} y={100-h(original.letterHeightMm)} width={38} height={h(original.letterHeightMm)} fill="#be8350"/>
  {preview&&<><rect x={141} y={100-h(preview.heightMm)} width={38} height={h(preview.heightMm)} fill="none" stroke="currentColor" strokeDasharray="3 2"/>
    <rect x={184} y={100-h(preview.letterHeightMm)} width={38} height={h(preview.letterHeightMm)} fill="#be8350" opacity={0.65}/></>}
  <text x={58} y={116} textAnchor="middle" fontSize={10} fill="currentColor">原本　枠/文字</text>
  {preview&&<text x={182} y={116} textAnchor="middle" fontSize={10} fill="currentColor">仮案　枠/文字</text>}
 </svg>;
}
