import {useState} from 'react';
import {sar450PlanningReference,type Bl008Readout} from '../lib/sar450PlanningReference';
import actualStudio from '../../assets/reference-previews/sar450tvc-b1-oblique.png';
const signed=(n:number)=>n===0?'0':n<0?'−'+Math.abs(n):'+'+n;
export function Sar450PlanningReferencePanel({readout}:{readout:Bl008Readout}){
 const [show,setShow]=useState(false);
 const r=sar450PlanningReference(readout);if(!r)return null;
 const p=r.proof;const wd=(v:readonly[number,number])=>signed(v[0])+' / '+signed(v[1])+' mm';
 return <details data-role="sar450-planning-reference" style={{borderTop:'1px dashed var(--border)',marginTop:6,minWidth:0,maxWidth:'100%',overflowWrap:'anywhere'}}>
  <summary style={{minHeight:44,padding:'11px 0',boxSizing:'border-box',cursor:'pointer',fontWeight:600}}>SAR-450TVC 未登録寸法参考</summary>
  <p role="status" data-role="sar450-hold" style={{margin:'2px 0',color:'var(--warn)'}}>寸法計画の参考・外観未承認</p>
  <div data-role="sar450-nominal">公称 W1190×D600×H1500 mm<br/>メーカー必要設置高さ1520 mm（資料値）</div>
  <div data-role="sar450-math">7台仮定・幅8330／奥行600 mm<br/>公称差（W / D）{wd(r.nominalDifferenceMm)}<br/>仮20 mm × 6間隔：{wd(r.hypothetical20mmDifferenceMm)}</div>
  <p style={{fontSize:11,margin:'6px 0'}}>容量合算2394 L／税抜参考和 ¥10,479,000（見積外）<br/>台数・配置・冷却等価・離隔・施工・要求充足は未確認。</p>
  {r.mixed&&<section data-role="sar450-mixed-arithmetic" aria-label="独立7台の混在寸法算術" style={{borderTop:'1px dashed var(--border)',padding:'5px 0',fontSize:12,minWidth:0,fontVariantNumeric:'tabular-nums'}}>
   <strong>{r.mixed.wideSku}×6 ＋ {r.mixed.narrowSku}×1（仮定）</strong>
   <div>幅{r.mixed.widthSumMm} ＋ 仮20×6 = {r.mixed.widthWithHypotheticalSpacingMm} mm</div>
   <div>残（W / D） <strong>{wd(r.mixed.hypotheticalDifferenceMm)}</strong></div>
   <div>容量合算{r.mixed.effectiveLitresArithmetic} L（350×9比 {signed(r.mixed.effectiveLitresDifferenceVsNine350)} L／等価未確認）</div>
   <div>税抜参考和 ¥{r.mixed.separateSourcePriceSumExTaxYen.toLocaleString('ja-JP')}（見積外）</div>
  </section>}
  <button style={{minHeight:44,maxWidth:'100%'}} data-role="sar450-observation-toggle" type="button" aria-expanded={show} onClick={()=>setShow(x=>!x)}>{show?'静止検証画像を閉じる':'静止検証画像を見る（3D操作なし）'}</button>
  {show&&<figure style={{margin:'4px 0',maxWidth:'100%'}} data-role="sar450-static-evidence"><img alt="SAR-450TVC 原寸参考候補のBlender実検証斜め静止画像。外観未承認。" src={actualStudio} width={600} height={600} style={{display:'block',width:'100%',height:'auto',maxWidth:320}}/><figcaption>実検証静止画・ライブ3Dではありません。原寸生GLB 3608tri / 5draw、外観HOLD、登録なし。</figcaption></figure>}
  <a href={p.sourceUrl} target="_blank" rel="noreferrer" style={{minHeight:44,display:'flex',alignItems:'center'}}>メーカー製品・価格資料</a><a href={p.sourceDrawing} target="_blank" rel="noreferrer" style={{minHeight:44,display:'flex',alignItems:'center'}}>メーカー寸法図</a>
 </details>;
}
