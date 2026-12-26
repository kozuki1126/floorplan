import {TenantFrontageOpeningComparison} from './TenantFrontageOpeningComparison';
import {TenantFrontageEntranceLocatorPanel,hasExactClosedShutterLink} from './TenantFrontageEntranceLocatorPanel';
import {deriveTenantFrontageEntranceLocator} from '../lib/tenantFrontageEntranceLocator';
import type {TenantOpeningComparisonSceneV1} from '../lib/tenantFrontageOpeningComparisonV1';
import {TenantFrontageElevationDownload} from './TenantFrontageElevationDownload';
import {TenantFrontageConceptPreview} from './TenantFrontageConceptPreview';
import {useEffect,useMemo,useRef,useState} from 'react';
import type {Level,TenantContextV1,TenantEvidenceV1} from '../types';
import {deriveTenantFrontageFrame} from '../lib/tenantFrontageFrame';
import type {TenantFrontageLayoutMaster,TenantFrontageElementV1} from '../lib/tenantFrontageLayout';
import {inspectTenantFrontageLayoutsV1} from '../lib/tenantFrontageLayoutsV1';

const mm=(n:number)=>{const rounded=Math.round(n*10)/10;return (Math.abs(n-rounded)>1e-7?'約 ':'')+String(rounded);};
const source=(e:TenantEvidenceV1)=>e.state==='unknown'?'出典未確認':`参考：${e.label}${e.documentRef?' ／ '+e.documentRef:''}${e.recordedOn?' ／ '+e.recordedOn:''}`;
const label=(e:TenantFrontageElementV1)=>e.kind==='panel'?(e.panelKind==='glass'?'ガラスパネル':'不透明パネル'):e.kind==='entrance'?'出入口（開口）':e.kind==='sign'?'サイン':e.kind==='security-shutter'?'シャッター（閉参考）':'種類未確認';
const colors=(e:TenantFrontageElementV1)=>e.kind==='panel'?(e.panelKind==='glass'?['#24546a','#82cfe5']:['#495565','#b6c5d9']):e.kind==='entrance'?['#11242c','#7ae0ba']:e.kind==='sign'?['#955b22','#ffd791']:e.kind==='security-shutter'?['#5b5665','#ddd0e9']:['#302c38','#deadd9'];
const issueLabel:Record<string,string>={'frontage-height-unknown':'全体高さ未確認','layout-source-unknown':'レイアウト出典未確認','element-type-unknown':'構成種類未確認','element-source-unknown':'構成出典未確認','shutter-operation-fire-rating-unverified':'開閉・防火性能未認証','front-unselected':'境界辺を明示選択してください','stale-edge':'指定辺が見つかりません','not-mall-front':'共用通路側正面ではありません','owner-unconfirmed':'所有者未確認','landlord-reference-only':'貸主所有辺は施設参照のみ','foreign-level':'選択中の階と一致しません','context-id-conflict':'施設参照IDと正面構成IDが競合','layout-invalid':'正面案の検証条件外','identity-mismatch':'施設・階・辺IDが一致しません','outside-station':'正面辺の範囲外','outside-height':'高さ範囲外','invalid-height':'高さ条件外','invalid-element':'構成条件外','invalid-collection':'正面案の集合形式が不正','invalid-structure':'正面案の構造が不正','duplicate-edge':'正面案が重複','duplicate-id':'正面案のIDが重複','complexity-limit':'正面案の検証上限超過','missing-context':'施設参照未確認'};
function review(issue:string){const i=issue.indexOf(':');return i<0?issueLabel[issue]??issue:(issueLabel[issue.slice(0,i)]??issue.slice(0,i))+' ／ '+issue.slice(i+1);}

/** View-only orthographic front elevation. Physical model coordinates stay in mm;
 * SVG scales both axes equally. No export/placement/quantity/approval. */
export function TenantFrontageElevation({master,selectedId,onSelect}:{master:TenantFrontageLayoutMaster;selectedId?:string|null;onSelect?:(id:string)=>void}){
 const {layout,frame}=master,L=frame.lengthMmExact,H=layout.heightMm??Math.max(1,...master.elements.map(e=>e.rect?.topFlMm??0));
 const scale=Math.min(684/L,224/H),W=L*scale,h=H*scale,x0=88+(684-W)/2,y0=284;
 const x=(s:number)=>x0+s*scale,y=(fl:number)=>y0-fl*scale;
 const selected=master.elements.find(e=>e.id===selectedId&&e.viewRect!==null);
 const ordered=master.elements.slice().sort((a,b)=>({partition:0,'reference-only':1,overlay:2}[a.layer]-({partition:0,'reference-only':1,overlay:2}[b.layer])));
 return <svg data-role="tenant-frontage-elevation" data-edge-id={frame.edgeId} data-length-mm={L} data-height-mm={layout.heightMm??undefined} data-view-reversed={frame.viewReversed} role="img" aria-label={`正面展開参考図 辺${frame.edgeId} 幅${mm(L)}mm 高さ${layout.heightMm===null?'未確認':mm(H)+'mm'} 共用側から見る`} viewBox="0 0 860 350" xmlns="http://www.w3.org/2000/svg">
  <title>テナント正面展開（共用側から見る参考図・未認証）</title>
  <g fill="#cbd8e6" fontFamily="sans-serif" fontSize="13">
   <rect x={x0} y={y(H)} width={W} height={h} fill="#17232d" stroke="#c6d1dd" strokeDasharray="5 4" data-role="tenant-frontage-outline" data-height-status={layout.heightMm===null?'unknown':'reference'}/>
   {ordered.map(g=>{const e=layout.elements.find(a=>a.id===g.id)!;const r=g.viewRect;if(!r)return null;const xx=x(r.leftMm),yy=y(r.topFlMm),w=(r.rightMm-r.leftMm)*scale,hh=(r.topFlMm-r.bottomFlMm)*scale;const [fill,stroke]=colors(e);const shutter=e.kind==='security-shutter';const occluded=g.layer==='partition'&&master.elements.some(o=>o.layer==='overlay'&&o.viewRect&&Math.min(r.rightMm,o.viewRect.rightMm)>Math.max(r.leftMm,o.viewRect.leftMm)&&Math.min(r.topFlMm,o.viewRect.topFlMm)>Math.max(r.bottomFlMm,o.viewRect.bottomFlMm));const lines=shutter?Math.min(20,Math.floor(hh/6)):0;return <g key={g.id} data-role="tenant-frontage-element" data-element-id={g.id} data-kind={e.kind} data-layer={g.layer} data-selected={selectedId===g.id?'true':undefined} onClick={onSelect?()=>onSelect(g.id):undefined} style={onSelect?{cursor:'pointer'}:undefined} data-start-station-mm={g.rect?.startStationMm} data-end-station-mm={g.rect?.endStationMm} data-bottom-fl-mm={g.rect?.bottomFlMm} data-top-fl-mm={g.rect?.topFlMm}>
    <title>{`${label(e)} ／ ${e.id} ／ W ${mm(g.widthMm!)} × H ${mm(g.heightMm!)} mm`}</title>
    <rect x={xx} y={yy} width={w} height={hh} fill={fill} fillOpacity={shutter ? .84 : e.kind==='unknown' ? .30 : 1} stroke={stroke} strokeWidth="1.4" strokeDasharray={e.kind==='entrance'||e.kind==='unknown'?'5 3':undefined}/>
    {Array.from({length:lines},(_,i)=><line key={i} x1={xx} x2={xx+w} y1={yy+hh*(i+1)/(lines+1)} y2={yy+hh*(i+1)/(lines+1)} stroke={stroke} strokeOpacity=".48"/>)}
    {!occluded&&w>=80&&hh>=(e.kind==='sign'?18:29)&&<text x={xx+w/2} y={yy+hh/2+4} textAnchor="middle" fill="#f5f8fc" fontSize="12" fontWeight="700">{e.kind==='security-shutter'?'閉シャッター':label(e)}</text>}
   </g>;})}
   {selected?.viewRect&&(()=>{const r=selected.viewRect,a=x(r.leftMm),b=x(r.rightMm),t=y(r.topFlMm),bottom=y(r.bottomFlMm),dimY=y(H)-13,rail=792;
    return <g data-role="tenant-workbench-selection-dimensions" data-element-id={selected.id} pointerEvents="none" fill="none" stroke="#ffd387" strokeWidth="1.2">
     <rect x={a} y={t} width={b-a} height={bottom-t} strokeWidth="2.5" strokeDasharray="4 2"/>
     <path d={`M${a} ${t}V${dimY-4} M${b} ${t}V${dimY-4} M${a} ${dimY}H${b} M${a-3} ${dimY+3}L${a+3} ${dimY-3} M${b-3} ${dimY+3}L${b+3} ${dimY-3}`}/>
     <text x={(a+b)/2} y={dimY-5} textAnchor="middle" fill="#ffd387" stroke="none" fontSize="12">W {mm(selected.widthMm!)} mm</text>
     <path d={`M${b} ${t}H${rail+4} M${b} ${bottom}H${rail+4} M${rail} ${t}V${bottom} M${rail-3} ${t-3}L${rail+3} ${t+3} M${rail-3} ${bottom-3}L${rail+3} ${bottom+3}`}/>
     <text x={rail+13} y={(t+bottom)/2} transform={`rotate(-90 ${rail+13} ${(t+bottom)/2})`} textAnchor="middle" fill="#ffd387" stroke="none" fontSize="12">H {mm(selected.heightMm!)} mm</text>
    </g>;})()}
   <path d={`M${x0-8} ${y0}H${x0+W+8} M${x0} ${y0+12}V${y0+30} M${x0+W} ${y0+12}V${y0+30} M${x0} ${y0+23}H${x0+W}`} stroke="#b9c9d7" fill="none"/>
   <text x={x0+W/2} y={y0+39} textAnchor="middle" fill="#e7f0f9">全幅 {mm(L)} mm</text>
   <text x={x0} y={y0+11} textAnchor="start" fontSize="12">{frame.viewReversed?mm(L):'0'}</text>
   <text x={x0+W} y={y0+11} textAnchor="end" fontSize="12">{frame.viewReversed?'0':mm(L)}</text>
   <text x={x0+W/2} y={y0+11} textAnchor="middle" fontSize="11">station mm</text>
   <path d={`M${x0-12} ${y(H)}H${x0-22} M${x0-12} ${y0}H${x0-22} M${x0-18} ${y(H)}V${y0}`} stroke="#b9c9d7" fill="none"/>
   <text x={x0-25} y={y0+4} textAnchor="end">FL 0</text>
   <text x={x0-25} y={Math.max(15,y(H)+4)} textAnchor="end" fontSize="12">{layout.heightMm===null?'FL ?':`FL ${mm(H)}`}</text>
   <text x={x0} y={22} fill="#b8dbe0">共用側から見る ／ {frame.viewReversed?'station 減少方向 →':'station 増加方向 →'} ／ mm</text>
  </g>
 </svg>;
}

/** Scroll only when comparison focus would be hidden by the current sticky header.
 * Positive delta moves lower content upward; negative brings upper content below the header.
 * Uses actual dynamic header and viewport bounds, not a guessed breakpoint/height. */
export function tenantComparisonFocusScrollDelta(top:number,bottom:number,safeTop:number,safeBottom:number):number{
 if(![top,bottom,safeTop,safeBottom].every(Number.isFinite)||bottom<top||safeBottom<=safeTop)return 0;
 if(bottom-top>safeBottom-safeTop){
  const center=(top+bottom)/2;
  return center<safeTop?center-safeTop:center>safeBottom?center-safeBottom:0;
 }
 return top<safeTop?top-safeTop:bottom>safeBottom?bottom-safeBottom:0;
}
export function retainTenantEntranceLocatorChoice<T extends {scope:readonly unknown[]}>(value:T|null,scope:readonly unknown[]):T|null{
 return value&&value.scope.length===scope.length&&scope.every((v,i)=>Object.is(v,value.scope[i]))?value:null;
}
function FrontageDialog({master,onClose,comparisonScene}:{master:TenantFrontageLayoutMaster;onClose:()=>void;comparisonScene?:TenantOpeningComparisonSceneV1}){
 const dialog=useRef<HTMLDialogElement>(null);
 const scope=[comparisonScene?.projectId,comparisonScene?.activeLevelId,comparisonScene?.context,comparisonScene?.layouts,comparisonScene?.levels,master.frame.edgeId,master.layout.id];
 const [locatorChoice,setLocatorChoice]=useState<{scope:readonly unknown[];id:string}|null>(null);
 const retained=retainTenantEntranceLocatorChoice(locatorChoice,scope);
 if(retained!==locatorChoice)setLocatorChoice(retained);
 const entranceId=retained?.id??'';
 const locator=useMemo(()=>comparisonScene&&entranceId?deriveTenantFrontageEntranceLocator(comparisonScene,{projectId:comparisonScene.projectId,tenantId:master.frame.tenantId,levelId:master.frame.levelId,edgeId:master.frame.edgeId,layoutId:master.layout.id,entranceId}):null,[comparisonScene?.projectId,comparisonScene?.activeLevelId,comparisonScene?.context,comparisonScene?.layouts,comparisonScene?.levels,master.frame.tenantId,master.frame.levelId,master.frame.edgeId,master.layout.id,entranceId]);
 const entrances=master.layout.elements.filter((e):e is Extract<TenantFrontageElementV1,{kind:'entrance'}>=>e.kind==='entrance');
 useEffect(()=>{const node=dialog.current;if(node&&!node.open)node.showModal();return()=>{if(node?.open)node.close();};},[]);
 return <dialog ref={dialog} className="tenant-frontage-dialog" aria-label="テナント正面展開（参考）" onCancel={e=>{e.preventDefault();onClose();}} onKeyDown={e=>e.stopPropagation()} onFocusCapture={e=>{
   const target=e.target,node=dialog.current;
   if(!node||!(target instanceof HTMLElement)||!target.closest('[data-role="tenant-opening-comparison"],[data-role="tenant-entrance-locator-disclosure"]'))return;
   // Wait until the native focus-scroll has finished; never move focus or intercept Tab.
   requestAnimationFrame(()=>{
    if(!node.open||!node.isConnected||document.activeElement!==target||!node.contains(target))return;
    const header=node.querySelector(':scope > header');if(!header)return;
    const t=target.getBoundingClientRect(),h=header.getBoundingClientRect(),b=node.getBoundingClientRect();
    const delta=tenantComparisonFocusScrollDelta(t.top,t.bottom,Math.max(b.top,h.bottom)+8,b.bottom-8);
    if(Math.abs(delta)>.5)node.scrollTop+=delta;
   });
  }}>
  <header><div><small>施設内テナント ／ 参考・未認証</small><h2>テナント正面展開（参考）</h2><p>辺 {master.frame.edgeId} ／ {master.frame.owner==='shared'?'共用':'テナント'}所有参考 ／ {master.layout.id}</p></div><button type="button" onClick={onClose} aria-label="テナント正面展開を閉じる">閉じる</button></header>
  <div className="tenant-frontage-dialog-body">
   <p role="status">{master.status==='needs-review'?'要確認の参考案':'概念参考案'} ／ 実施設規約・施工・避難・防火・開閉・所有者承認は未認証。通常図面・数量・BOMへは反映しません。</p>
   <div className="tenant-frontage-scroll" tabIndex={0} aria-label="正面参考図（狭い画面では横スクロール）"><TenantFrontageElevation master={master} selectedId={locator?.ok?locator.entranceId:null}/></div>
   {comparisonScene&&<TenantFrontageEntranceLocatorPanel entrances={entrances} value={entranceId} onChange={id=>setLocatorChoice(id?{scope,id}:null)} result={locator} linkedShutter={!!locator?.ok&&hasExactClosedShutterLink(master.layout.elements,locator.entranceId)}/>}
   <p className="tenant-frontage-legend" aria-label="正面参考図の凡例">{master.layout.elements.filter((e,i,a)=>a.findIndex(v=>label(v)===label(e))===i).map(e=><span key={e.id}><i style={{background:colors(e)[0],borderColor:colors(e)[1]}}/>{label(e)}</span>)}</p>
   <p>出典：{source(master.layout.evidence)} ／ FLは当該階の基準高（建物基準 {mm(master.frame.levelElevationM*1000)} mm）。外周ファサードとは別です。</p>
   <ul className="tenant-frontage-review" aria-label="正面展開の確認事項">{master.reviewIssues.map(i=><li key={i}>{review(i)}</li>)}</ul>
   {comparisonScene&&<TenantFrontageOpeningComparison key={comparisonScene.projectId+":"+master.layout.id+":"+master.frame.edgeId} scene={comparisonScene} master={master}/>}
   <section aria-label="正面構成の元寸法"><h3>構成・元寸法（mm）</h3><div className="tenant-frontage-elements">{master.elements.map(g=>{const e=master.layout.elements.find(a=>a.id===g.id)!;return <article key={g.id} data-role="tenant-frontage-element-detail" data-element-id={g.id}><strong>{label(e)} ／ {g.id}</strong>{g.rect?<p>station {mm(g.rect.startStationMm)}–{mm(g.rect.endStationMm)} ／ FL {mm(g.rect.bottomFlMm)}–{mm(g.rect.topFlMm)}<br/>W {mm(g.widthMm!)} × H {mm(g.heightMm!)} mm</p>:<p>寸法・形状未確認（図示なし）</p>}{e.kind==='security-shutter'&&<p>関連開口：{e.entranceId} ／ 閉状態の参照のみ</p>}<small>{source(e.evidence)}</small></article>;})}</div></section>
  </div>
 </dialog>;
}

/** Explicit selected edge required; no fallback to primary, outer facade or other level. */
export function TenantFrontageReference({context,levels,activeLevelId,selectedEdgeId,layouts,onOpenThreeConcept,comparisonScene}:{context:TenantContextV1;levels:readonly Level[];activeLevelId:string;selectedEdgeId:string|null;layouts:unknown;onOpenThreeConcept?:()=>void;comparisonScene?:TenantOpeningComparisonSceneV1}){
 const [open,setOpen]=useState(false);
 const level=levels.find(l=>l.id===activeLevelId);
 const frame=level?deriveTenantFrontageFrame(context,level,selectedEdgeId):null;
 const inspection=useMemo(()=>inspectTenantFrontageLayoutsV1(layouts,context,levels),[layouts,context,levels]);
 const row=inspection.ok?inspection.rows.find(r=>r.layout.edgeId===selectedEdgeId):undefined;
 const master=frame?.ok&&row?.state==='concept-valid'?row.master:null;
 const reason=!level?'階未確認':!frame?.ok?review(frame?.issue??'front-unselected'):!inspection.ok?review(inspection.issue):row?.state==='hold'?review(row.frameIssue??row.layoutIssue??row.issue)+'（保存原案・要確認）':'選択辺の正面案未登録';
 useEffect(()=>{setOpen(false);},[context,activeLevelId,selectedEdgeId,layouts]);
 return <section className="tenant-frontage-reference" data-role="tenant-frontage-reference" aria-label="テナント正面展開（参考）">
  <h3>テナント正面展開（参考）</h3>
  {master?<><p>辺 {master.frame.edgeId} ／ 全幅 {mm(master.frame.lengthMmExact)} mm ／ {master.status==='needs-review'?'要確認':'参考案'}</p><button type="button" onClick={()=>setOpen(true)}>正面展開の参考図を開く</button><TenantFrontageConceptPreview context={context} levels={levels} activeLevelId={activeLevelId} selectedEdgeId={master.frame.edgeId} layouts={layouts}/>{onOpenThreeConcept&&<button type="button" onClick={onOpenThreeConcept}>既存3Dで選択辺を概念検証（試験）</button>}{open&&<FrontageDialog master={master} onClose={()=>setOpen(false)} comparisonScene={comparisonScene}/>}</>:<p role="status">{reason}（図示なし）</p>}
  <TenantFrontageElevationDownload context={context} levels={levels} activeLevelId={activeLevelId} selectedEdgeId={selectedEdgeId} layouts={layouts}/>
 </section>;
}
