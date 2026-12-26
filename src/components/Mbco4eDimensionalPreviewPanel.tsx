import {useEffect,useId,useState} from 'react';
import type {FloorplanDocument} from '../types';
import {MBCO4E_PREVIEW_ROTATIONS,mbco4eDimensionalPreview,recheckMbco4eDimensionalPreview,type Mbco4eDimensionalPreview,type Mbco4ePreviewRequest} from '../lib/mbco4eDimensionalPreview';
import './Mbco4eDimensionalPreviewPanel.css';

type OvenResult=Extract<Mbco4eDimensionalPreview,{state:'oven-reference-preview'}>;
type ComboResult=Extract<Mbco4eDimensionalPreview,{state:'combo-height-reference'}>;
type Rect=readonly[number,number,number,number];
const signed=(n:number)=>n===0?'0':n<0?'−'+Math.abs(n):'+'+n;
const wd=(a:readonly[number,number])=>signed(a[0])+' / '+signed(a[1])+' mm';
const Warning=()=> <p className="mbco-dim-hold" role="status">寸法参考・支持／設置未確認</p>;
function OvenSchematic({result:r}:{result:OvenResult}){
 const reg=r.regions,frame=r.frameMm,span=reg.sourceSummedSpanBounds;
 const l=Math.min(frame[0],span[0])-70,t=Math.min(frame[1],span[1])-70;
 const w=Math.max(frame[0]+frame[2],span[0]+span[2])-l+70,d=Math.max(frame[1]+frame[3],span[1]+span[3])-t+70;
 const [cx,cy]=r.centerMm,[nx,ny]=r.frontNormal;
 const draw=(a:Rect,role:string,cls:string)=><rect key={role} x={a[0]} y={a[1]} width={a[2]} height={a[3]} data-role={role} className={cls} vectorEffect="non-scaling-stroke"/>;
 return <svg role="img" aria-label="原寸参考図。元仮枠、本体、固定参考外形、資料の個別メンテ範囲と前開き突出。実際の開扉軌跡や設置範囲ではありません。" data-role="mbco-dim-oven-diagram" viewBox={[l,t,w,d].join(' ')} className="mbco-dim-schematic">
  {draw(frame,'mbco-dim-frame','mbco-dim-frame')}
  {draw(reg.sourceLeftMaintenance,'mbco-dim-left-maintenance','mbco-dim-maintenance')}
  {draw(reg.sourceRightMaintenance,'mbco-dim-right-maintenance','mbco-dim-maintenance')}
  {draw(reg.sourceRearMaintenance,'mbco-dim-rear-maintenance','mbco-dim-maintenance')}
  {draw(reg.sourceFrontOpenProjection,'mbco-dim-front-opening','mbco-dim-opening')}
  {draw(reg.body,'mbco-dim-body','mbco-dim-body')}
  {draw(reg.rawFixedEnvelope,'mbco-dim-fixed','mbco-dim-fixed')}
  {draw(span,'mbco-dim-source-span','mbco-dim-span')}
  <path d={`M ${cx} ${cy} L ${cx+nx*245} ${cy+ny*245} M ${cx+nx*175-ny*42} ${cy+ny*175+nx*42} L ${cx+nx*245} ${cy+ny*245} L ${cx+nx*175+ny*42} ${cy+ny*175-nx*42}`} className="mbco-dim-arrow" vectorEffect="non-scaling-stroke"/>
 </svg>;
}
function ComboSchematic({result:r}:{result:ComboResult}){
 const cat=r.pair.catalogNominalMm[2],sum=r.pair.standaloneHeightSumMm;
 const x=[20,112],base=112,scale=84/sum;
 return <svg role="img" aria-label={`高さ比較 公称 H${cat} mm、単体合計 H${sum} mm。差50 mm、組合せ機構未確認`} data-role="mbco-dim-height-diagram" viewBox="0 0 184 124" className="mbco-dim-height">
  <rect x={x[0]} y={base-cat*scale} width="52" height={cat*scale} className="mbco-dim-body" vectorEffect="non-scaling-stroke"/>
  <rect x={x[1]} y={base-sum*scale} width="52" height={sum*scale} className="mbco-dim-fixed" vectorEffect="non-scaling-stroke"/>
  <rect x={x[1]} y={base-sum*scale} width="52" height={(sum-cat)*scale} className="mbco-dim-difference" vectorEffect="non-scaling-stroke"/>
  <path d={`M 72 ${base-cat*scale} H 164 M 72 ${base-sum*scale} H 164`} className="mbco-dim-span" vectorEffect="non-scaling-stroke"/>
  <line x1="10" x2="174" y1={base} y2={base} className="mbco-dim-frame" vectorEffect="non-scaling-stroke"/>
  <text x="46" y="17" textAnchor="middle">H{cat}</text><text x="138" y="17" textAnchor="middle">H{sum}</text>
 </svg>;
}
/** Static rendering only; it cannot issue or commit a fixture. */
export function Mbco4eDimensionalPreviewContent({result:r}:{result:Mbco4eDimensionalPreview}){
 if(r.state==='hold')return <p className="mbco-dim-hold" role="status" data-role="mbco-dim-stale">元図面・選択を再確認してください。</p>;
 if(r.state==='oven-reference-preview')return <div data-role="mbco-dim-oven-result" data-angle={r.rotationDeg} aria-live="polite">
  <div className="mbco-dim-chips">
   <div><small>公称残 W / D</small><strong>{wd(r.nominalResidualMm)}</strong></div>
   <div><small>固定参考残 W / D</small><strong>{wd(r.rawFixedResidualMm)}</strong></div>
   <div className="mbco-dim-negative"><small>資料合算差 W / D</small><strong>{wd(r.summedSourceSpanResidualMm)}</strong></div>
  </div>
  <OvenSchematic result={r}/>
  <div className="mbco-dim-legend"><span>□ 仮枠</span><span>■ 本体</span><span>┄ 固定参考</span><span>▧ 資料離隔</span><span>┄ 前開き参考</span></div>
  <small>本体中心の仮図・開扉軌跡／実離隔ではありません。</small>
 </div>;
 return <div data-role="mbco-dim-combo-result" aria-live="polite">
  <div className="mbco-dim-chips mbco-dim-two">
   <div><small>組合せ公称</small><strong>H{r.pair.catalogNominalMm[2]} mm</strong></div>
   <div><small>単体寸法和</small><strong>H{r.pair.standaloneHeightSumMm} mm</strong></div>
  </div>
  <ComboSchematic result={r}/>
  <strong className="mbco-dim-negative" data-role="mbco-dim-height-difference">差50 mm・接合未確認</strong>
  <p className="mbco-dim-secondary">下段 公称D{r.pair.lowerNominalMm[1]}／閉参考D{r.pair.lowerClosedMm[1]} mm。元予約に座標・寸法なし。</p>
  {r.hypotheticalHeightMm!==null&&<div className="mbco-dim-chips mbco-dim-two" data-role="mbco-dim-height-residual">
   <div><small>仮高さ−公称</small><strong>{signed(r.catalogHeightResidualMm!)} mm</strong></div>
   <div className={r.standaloneHeightResidualMm!<0?'mbco-dim-negative':''}><small>仮高さ−単体和</small><strong>{signed(r.standaloneHeightResidualMm!)} mm</strong></div>
  </div>}
  <small>{r.hypotheticalHeightMm!==null&&<>適用仮高さ H{r.hypotheticalHeightMm} mm。 </>}実有効高・取付寸法の認定ではありません。</small>
 </div>;
}
export function Mbco4eDimensionalPreviewPanel({document,activeLevelId,gapKey}:{document:FloorplanDocument;activeLevelId:string;gapKey:'oven'|'oven-proofer-assembly'}){
 const id=useId();
 const [open,setOpen]=useState(false);
 const [session,setSession]=useState<{request:Mbco4ePreviewRequest;result:Mbco4eDimensionalPreview;document:FloorplanDocument}|null>(null);
 const [height,setHeight]=useState('');
 const [inputInvalid,setInputInvalid]=useState(false);
 // Hide the prior result synchronously and clear selection after any source
 // document or level change. Returning to old geometry does not restore selection.
 const validScope=session?.document===document&&session.request.activeLevelId===activeLevelId&&session.request.gapKey===gapKey;
 const result=session&&validScope?recheckMbco4eDimensionalPreview(document,session.request,session.result):null;
 useEffect(()=>{setSession(null);setHeight('');setInputInvalid(false);},[document,activeLevelId,gapKey]);
 const select=(v:string)=>{
  setHeight('');setInputInvalid(false);
  if(v===''){setSession(null);return;}
  const request:Mbco4ePreviewRequest=gapKey==='oven'?{gapKey,activeLevelId,variant:'MBCO-4E',rotationDeg:Number(v) as 0|90|180|270}:{gapKey,activeLevelId,variant:v as 'MBCO-4E+MBKH-4E'|'MBCO-4E+MBK-4'};
  setSession({document,request,result:mbco4eDimensionalPreview(document,request)});
 };
 const applyHeight=()=>{
  if(!validScope||!session||session.request.gapKey!=='oven-proofer-assembly'||result?.state!=='combo-height-reference')return;
  const value=height.trim();
  const num=value===''?undefined:Number(value);
  if(num!==undefined&&(!/^\d+(?:\.\d)?$/.test(value)||!Number.isFinite(num)||num<=0||num>120000)){setInputInvalid(true);return;}
  const request:Mbco4ePreviewRequest={...session.request,hypotheticalHeightMm:num};
  const next=mbco4eDimensionalPreview(document,request);setInputInvalid(next.state==='hold');
  if(next.state!=='hold')setSession({document,request,result:next});
 };
 const current=result&&result.state!=='hold';
 const selection=current?(result.state==='oven-reference-preview'?String(result.rotationDeg):result.variant):'';
 return <section className="mbco-dim-preview" data-role="mbco-dim-preview" aria-label="MBCO-4E 寸法参考">
  <button type="button" className="secondary mbco-dim-disclose" aria-expanded={open} aria-controls={id} data-role="mbco-dim-toggle" onClick={()=>{setOpen(!open);if(open){setSession(null);setHeight('');setInputInvalid(false);}}}>原寸・離隔の比較（参考）</button>
  {open&&<div id={id} data-role="mbco-dim-body-panel">
   <Warning/>
   <label className="mbco-dim-control"><span>{gapKey==='oven'?'正面方向':'下段候補'}</span>
    <select value={selection} aria-label={gapKey==='oven'?'MBCO-4E 正面方向':'MBCO-4E 下段候補'} data-role="mbco-dim-select" onChange={e=>select(e.currentTarget.value)}>
     <option value="">選択してください</option>
     {gapKey==='oven'?MBCO4E_PREVIEW_ROTATIONS.map(a=><option key={a} value={a}>{a}°</option>):<><option value="MBCO-4E+MBKH-4E">MBKH-4E ホイロ</option><option value="MBCO-4E+MBK-4">MBK-4 専用架台</option></>}
    </select>
   </label>
   {result&&<Mbco4eDimensionalPreviewContent result={result}/>}
   {result?.state==='combo-height-reference'&&<form className="mbco-dim-height-input" onSubmit={e=>{e.preventDefault();applyHeight();}}>
    <label><span>仮の有効高さ mm</span><input aria-label="仮の有効高さ mm" inputMode="decimal" type="text" value={height} onChange={e=>{setHeight(e.currentTarget.value);setInputInvalid(false);}} aria-invalid={inputInvalid} data-role="mbco-dim-height-input"/></label>
    <button type="submit" className="secondary" data-role="mbco-dim-height-apply">比較</button>
    {inputInvalid&&<small className="mbco-dim-hold" role="alert">0.1 mm刻みの正数を入力してください。未適用。</small>}
   </form>}
   <small className="mbco-dim-secondary">未登録オーブン／配置・数量・予算の変更なし</small>
  </div>}
 </section>;
}
