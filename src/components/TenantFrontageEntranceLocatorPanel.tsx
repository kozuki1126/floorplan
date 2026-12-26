import {useState} from 'react';
import './TenantFrontageEntranceLocatorPanel.css';
import type {Point,TenantFrontageElementV1} from '../types';
import type {TenantFrontageEntranceLocatorV1} from '../lib/tenantFrontageEntranceLocator';
type Ready=Extract<TenantFrontageEntranceLocatorV1,{ok:true}>;
const mm=(n:number)=>{const rounded=Math.round(n*10)/10;return (Math.abs(n-rounded)>1e-7?'約 ':'')+String(rounded);};
export function entranceLocatorPlanTransform(plan:Ready['plan']){
 const points=[...plan.lease,...plan.common.flatMap(c=>c.polygon),plan.edgeStart,plan.edgeEnd,plan.entranceStart,plan.entranceEnd];
 if(!points.length||!points.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)))return null;
 const xs=points.map(p=>p.x),ys=points.map(p=>p.y),minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys),w=maxX-minX,h=maxY-minY;
 if(w<=0||h<=0)return null;
 const scale=Math.min(300/w,180/h),ox=20+(300-w*scale)/2,oy=20+(180-h*scale)/2;
 const length=Math.hypot(plan.entranceEnd.x-plan.entranceStart.x,plan.entranceEnd.y-plan.entranceStart.y)*scale;
 if(!Number.isFinite(scale)||scale<=0||!Number.isFinite(length)||length<14)return null;
 return {scale,minX,minY,ox,oy};
}
/** An on-screen locator only; source boundary line, never wall/opening mesh,
 * door swing, thickness, physical clearance or installation. */
export function TenantEntranceLocatorPlan({data}:{data:Ready}){
 const t=entranceLocatorPlanTransform(data.plan);
 if(!t)return <p role="status">位置図は縮尺上識別できません。両端座標を参照してください。</p>;
 const map=(p:Point)=>({x:t.ox+(p.x-t.minX)*t.scale,y:t.oy+(p.y-t.minY)*t.scale});
 const poly=(ps:readonly Point[])=>ps.map(p=>{const q=map(p);return q.x+','+q.y;}).join(' ');
 const edgeA=map(data.plan.edgeStart),edgeB=map(data.plan.edgeEnd),a=map(data.plan.entranceStart),b=map(data.plan.entranceEnd);
 const line=(p:Point,q:Point)=>({x1:p.x,y1:p.y,x2:q.x,y2:q.y});
 return <svg data-role="tenant-entrance-locator-plan" data-edge-id={data.edgeId} data-entrance-id={data.entranceId} data-model-scale={t.scale} data-model-min-x={t.minX} data-model-min-y={t.minY} data-paper-origin-x={t.ox} data-paper-origin-y={t.oy} viewBox="0 0 340 220" role="img" aria-label="借区画と選択した概念入口の平面位置（参考）" style={{display:'block',width:'100%',maxWidth:460,height:'auto',background:'#14232d',borderRadius:6}} xmlns="http://www.w3.org/2000/svg">
  <title>選択した概念入口の平面位置（参考）</title>
  {data.plan.common.map(c=><polygon key={c.id} data-role="tenant-entrance-locator-common" data-reference-id={c.id} points={poly(c.polygon)} fill="#243b4a" stroke="#7392a3" strokeWidth="1.2" strokeDasharray="3 3"/>)}
  <polygon data-role="tenant-entrance-locator-lease" points={poly(data.plan.lease)} fill="#1d3938" stroke="#91aca9" strokeWidth="1.2"/>
  <line data-role="tenant-entrance-locator-edge" {...line(edgeA,edgeB)} stroke="#8ad7d2" strokeWidth="1.8"/>
  <line data-role="tenant-entrance-locator-segment" data-start-station-mm={data.rect.startStationMm} data-end-station-mm={data.rect.endStationMm} {...line(a,b)} stroke="#ffd387" strokeWidth="3.5" strokeLinecap="butt"/>
  <circle data-role="tenant-entrance-locator-start" cx={a.x} cy={a.y} r="3.5" fill="#101b23" stroke="#ffd387" strokeWidth="2"/>
  <circle data-role="tenant-entrance-locator-end" cx={b.x} cy={b.y} r="3.5" fill="#ffd387" stroke="#101b23" strokeWidth="1.4"/>
 </svg>;
}
/** A stored linked shutter only; equal geometry alone cannot establish a link. */
export function hasExactClosedShutterLink(elements:readonly TenantFrontageElementV1[],entranceId:string):boolean{
 const entrances=elements.filter((e):e is Extract<TenantFrontageElementV1,{kind:'entrance'}>=>e.kind==='entrance'&&e.id===entranceId);
 const shutters=elements.filter((e):e is Extract<TenantFrontageElementV1,{kind:'security-shutter'}>=>e.kind==='security-shutter'&&e.entranceId===entranceId&&e.pose==='closed-reference');
 if(entrances.length!==1||shutters.length!==1)return false;
 const a=entrances[0].rect,b=shutters[0].rect;
 return a.startStationMm===b.startStationMm&&a.endStationMm===b.endStationMm&&a.bottomFlMm===b.bottomFlMm&&a.topFlMm===b.topFlMm;
}
export function TenantEntranceLocatorResult({data,linkedShutter=false}:{data:Ready;linkedShutter?:boolean}){
 return <div className="tenant-entrance-locator-result-grid" data-role="tenant-entrance-locator-result-grid">
  <div className="tenant-entrance-locator-values" data-role="tenant-entrance-locator-values" style={{display:'grid',gap:4,minWidth:0}}>
   {linkedShutter&&<span className="tenant-entrance-locator-linked-shutter" data-role="tenant-entrance-locator-linked-shutter" title="選択は概念入口。閉状態のシャッターを重ねた参考表示であり、実通行幅は未判定です。">選択：入口 ｜ 閉シャッター重ね表示</span>}
   <strong>W {mm(data.canonical.widthMm)} × H {mm(data.canonical.heightMm)} mm</strong>
   <p>共用側から見た残幅：左 {mm(data.view.leftMarginMm)} ／ 右 {mm(data.view.rightMarginMm)} mm</p>
   <p>FL {mm(data.rect.bottomFlMm)}–{mm(data.rect.topFlMm)} mm</p>
  </div>
  <div className="tenant-entrance-locator-plan-cell" data-role="tenant-entrance-locator-plan-cell"><TenantEntranceLocatorPlan data={data}/></div>
  <div className="tenant-entrance-locator-notes" data-role="tenant-entrance-locator-notes">
   <p style={{fontSize:12,color:'var(--text-dim)'}}>黄線＝入口の範囲、水色＝正面辺、白抜き点＝station始端。{data.plan.common.length?'共用資料あり。':'共用資料未登録。'}</p>
   <p role="status">概念位置のみ。実開口・通行幅・施工・承認未判定。{data.reviewIssues.length?' 要確認資料あり。':''}</p>
  </div>
 </div>;
}
export function TenantFrontageEntranceLocatorPanel({entrances,value,onChange,result,linkedShutter=false}:{entrances:readonly Extract<TenantFrontageElementV1,{kind:'entrance'}>[];value:string;onChange:(v:string)=>void;result:TenantFrontageEntranceLocatorV1|null;linkedShutter?:boolean}){
 const [opened,setOpened]=useState(false);
 if(!entrances.length)return null;
 return <details className="tenant-context-detail" data-role="tenant-entrance-locator-disclosure" onToggle={e=>{const next=e.currentTarget.open;setOpened(next);if(!next)onChange('');}}>
  <summary style={{minHeight:44}}>入口の位置・寸法照合</summary>
  {opened&&<section data-role="tenant-entrance-locator-panel" aria-label="入口の位置・寸法照合" style={{minWidth:0,display:'grid',gap:6}}>
   <label className="field"><span>概念入口</span><select aria-label="概念入口" value={value} onChange={e=>onChange(e.target.value)} style={{width:'100%',minWidth:0,minHeight:44,boxSizing:'border-box',background:'var(--bg-panel-2)',color:'var(--text)'}}><option value="">選択</option>{entrances.map(e=><option key={e.id} value={e.id}>{e.id}</option>)}</select></label>
   {!result||!result.ok?<p role="status">{!result?'入口を明示選択してください。':'現在の参照条件を確認できません。'}</p>:<>
    <TenantEntranceLocatorResult data={result} linkedShutter={linkedShutter}/>
    <details className="tenant-context-detail"><summary style={{minHeight:44}}>元座標・出典</summary>
     <p>station {mm(result.rect.startStationMm)}–{mm(result.rect.endStationMm)} mm（正本辺方向）</p>
     <p>始端 X{mm(result.plan.entranceStart.x*1000)} Y{mm(result.plan.entranceStart.y*1000)} ／ 終端 X{mm(result.plan.entranceEnd.x*1000)} Y{mm(result.plan.entranceEnd.y*1000)} mm</p>
     <p>辺 {result.edgeId} ／ FL0＝建物基準 {mm(result.levelDatumMm)} mm</p>
     {Object.entries(result.provenance).map(([k,e])=><p key={k}>{({context:'施設',edge:'辺',layout:'正面案',entrance:'入口'} as Record<string,string>)[k]}：{e.state==='reference'?e.label:'出典未確認'}</p>)}
    </details>
   </>}
  </section>}
 </details>;
}
