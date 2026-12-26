import {useState,type RefObject} from 'react';
import {sanitizeTenantContextV1} from '../lib/tenantContextV1';
import {EMPTY_TENANT_DEPTH_DRAFT,parseTenantDepthDraft,type TenantDepthConceptDraft,type TenantDepthConceptSelection,type TenantDepthConceptSource} from '../lib/tenantDepthConceptAdmission';
import type {TenantFrontageGeometryMaster} from '../lib/tenantFrontageGeometry';
import type {TenantEntranceRevealChoice,TenantDepthEntranceRevealAdmission} from '../lib/tenantDepthEntranceRevealAdmission';
import {tenantRevealPrepKey,type TenantRevealPrepStatus} from '../lib/useTenantEntranceRevealPreparation';
export function tenantRevealPassageChoices(source:TenantDepthConceptSource,levelId:string){
 const walls=source.walls.filter(w=>w.levelId===levelId);
 if(walls.length!==2||new Set(walls.map(w=>w.id)).size!==2)return [];
 return walls.flatMap(w=>{const openings=source.openings.filter(o=>o.hostWallId===w.id);return w.phase!=='demolish'&&openings.length===1&&openings[0]!.kind==='passage'&&openings[0]!.operation==='none'?[{wall:w,passage:openings[0]!}]:[];});
}
type Props={source:TenantDepthConceptSource;master:TenantFrontageGeometryMaster;disabled:boolean;restoreRef:RefObject<HTMLButtonElement|null>;status:TenantRevealPrepStatus;onPrepare:(s:TenantDepthConceptSelection,c:TenantEntranceRevealChoice)=>void;onStart:(s:TenantDepthConceptSelection,c:TenantEntranceRevealChoice)=>void;onCancel:()=>void};
type Draft={depth:TenantDepthConceptDraft;frontWallId:string;frontOpeningId:string;ceilingId:string};
const blank:Draft={depth:EMPTY_TENANT_DEPTH_DRAFT,frontWallId:'',frontOpeningId:'',ceilingId:''};
export function TenantEntranceRevealControls({source,master,disabled,restoreRef,status,onPrepare,onStart,onCancel}:Props){
 const [scoped,setScoped]=useState<{scope:readonly unknown[];draft:Draft}|null>(null);
 const scope=[master,source.project,source.levels,source.walls,source.openings,source.materials,source.fixtures,source.obstacles,source.ceilings];
 const d=scoped&&scope.every((x,i)=>x===scoped.scope[i])?scoped.draft:blank;
 const put=(patch:Partial<Draft>)=>{onCancel();setScoped({scope,draft:{...d,...patch}});};
 const depth=(patch:Partial<TenantDepthConceptDraft>)=>put({depth:{...d.depth,...patch}});
 const e=master.edges.length===1?master.edges[0]:undefined;
 const ctx=sanitizeTenantContextV1(source.project.tenantContext);
 const entries=e?.components.filter(x=>x.role==='entrance-negative'&&x.evidenceState==='reference'&&x.rect.bottomFlMm===0&&!e.components.some(s=>s.role==='shutter-closed-overlay'&&s.linkedEntranceId===x.id))??[];
 const areas=ctx?.commonAreas.filter(x=>x.evidence.state==='reference')??[];
 const pairs=e?tenantRevealPassageChoices(source,e.levelId):[];
 const ceilings=source.ceilings?.filter(c=>c.levelId===e?.levelId)??[];
 const fixtures=source.fixtures?.filter(f=>f.levelId===e?.levelId)??[];
 const parsed=parseTenantDepthDraft(d.depth);
 const chosenFront=pairs.find(p=>p.wall.id===d.frontWallId&&p.passage.id===d.frontOpeningId);
 const choice:TenantEntranceRevealChoice={frontWallId:d.frontWallId,frontOpeningId:d.frontOpeningId,...(d.ceilingId?{ceilingId:d.ceilingId}:{})};
 const valid=!!e&&!!parsed&&!!chosenFront&&pairs.length===2&&fixtures.length===0&&areas.some(c=>c.id===parsed.commonAreaId)&&entries.some(c=>c.id===parsed.frontEntranceId)&&pairs.some(p=>p.wall.id===parsed.wallId&&p.passage.id===parsed.passageId)&&parsed.wallId!==choice.frontWallId&&(ceilings.length===0?!d.ceilingId:ceilings.some(c=>c.id===d.ceilingId));
 const ready=valid&&parsed&&status.stage==='ready'&&status.key===tenantRevealPrepKey(parsed,choice);
 return <details className="tenant-depth-controls" data-role="tenant-entrance-reveal-controls"><summary>登録入口壁の厚み参考3D（試験）</summary>
  <p>同階の登録入口壁と内壁を明示指定。建具なし・原寸設計色参考のみ。施工・光学・通行幅・通常出力未認証。</p>
  {(!e||pairs.length!==2||!areas.length||!entries.length||fixtures.length!==0)&&<p role="status">HOLD：登録壁2枚と各通路、共用資料、什器なしが必要です。</p>}
  <div className="tenant-depth-grid">
   <label>共用資料<select aria-label="入口壁参考 共用資料" value={d.depth.commonAreaId} onChange={ev=>depth({commonAreaId:ev.target.value})}><option value="">選択</option>{areas.map(x=><option key={x.id} value={x.id}>{x.name} ／ {x.id}</option>)}</select></label>
   <label>正面負開口<select aria-label="入口壁参考 正面負開口" value={d.depth.frontEntranceId} onChange={ev=>depth({frontEntranceId:ev.target.value})}><option value="">選択</option>{entries.map(x=><option key={x.id} value={x.id}>{x.id} ／ W{x.widthMm} H{x.heightMm}</option>)}</select></label>
   <label>登録入口壁・通路<select aria-label="入口壁参考 登録入口壁・通路" value={d.frontOpeningId} onChange={ev=>{const x=pairs.find(p=>p.passage.id===ev.target.value);put({frontWallId:x?.wall.id??'',frontOpeningId:x?.passage.id??''});}}><option value="">選択</option>{pairs.map(x=><option key={x.passage.id} value={x.passage.id}>{x.wall.name} ／ t{Math.round(x.wall.thickness*10000)/10}mm ({x.wall.id}・{x.passage.id})</option>)}</select></label>
   <label>登録内壁・通路<select aria-label="入口壁参考 登録内壁・通路" value={d.depth.passageId} onChange={ev=>{const x=pairs.find(p=>p.passage.id===ev.target.value);depth({wallId:x?.wall.id??'',passageId:x?.passage.id??''});}}><option value="">選択</option>{pairs.map(x=><option key={x.passage.id} value={x.passage.id}>{x.wall.name} ({x.wall.id}・{x.passage.id})</option>)}</select></label>
   {ceilings.length>0&&<label>登録天井<select aria-label="入口壁参考 登録天井" value={d.ceilingId} onChange={ev=>put({ceilingId:ev.target.value})}><option value="">選択</option>{ceilings.map(x=><option key={x.id} value={x.id}>{x.name} ({x.id})</option>)}</select></label>}
   <label>station mm<input aria-label="入口壁参考 station mm" inputMode="decimal" value={d.depth.stationMm} onChange={ev=>depth({stationMm:ev.target.value})}/></label>
   <label>共用側距離 mm<input aria-label="入口壁参考 共用側距離 mm" inputMode="decimal" value={d.depth.normalOffsetMm} onChange={ev=>depth({normalOffsetMm:ev.target.value})}/></label>
   <label>垂直視野<select aria-label="入口壁参考 垂直視野" value={d.depth.verticalFovDeg} onChange={ev=>depth({verticalFovDeg:ev.target.value})}><option value="">選択</option>{[35,45,60].map(x=><option key={x} value={x}>{x}°</option>)}</select></label>
  </div>
  {status.stage!=='idle'&&<p role="status">{status.stage==='preparing'?'登録条件を確認中（通常3D維持）':ready?'入口壁準備済み・未描画':status.reason??'登録条件を再確認してください'}</p>}
  <button type="button" ref={restoreRef} disabled={disabled||!valid||status.stage==='preparing'} onClick={()=>{if(parsed&&valid&&!disabled)onPrepare(parsed,choice);}}>登録入口壁参考を準備</button>
  {(status.stage==='ready'||status.stage==='preparing')&&<button type="button" onClick={onCancel}>入口壁参考準備を取消</button>}
  <button type="button" disabled={disabled||!ready} onClick={()=>{if(parsed&&ready&&!disabled)onStart(parsed,choice);}}>登録入口壁実WebGL検証を開始</button>
 </details>;
}
export function TenantEntranceRevealReadout({reveal:r}:{reveal:TenantDepthEntranceRevealAdmission['manifest']}){
 return <div data-role="tenant-entrance-reveal-readout"><p>入口壁 t{r.wallThicknessMm}mm ／ W{r.aperture.widthMm} H{r.aperture.heightMm}mm</p><p>{r.frontWallId}・{r.frontOpeningId} ／ 登録設計色 {r.materialSource.name}。入口負形・建具なし。共用側を含む厚みは登録値、貸主承認・実通行幅・施工・材料光学未確認。</p>{r.ceiling&&<p>登録天井 {r.ceiling.ceilingId} ／ FL{r.ceiling.source.undersideFlMm}・t{r.ceiling.source.thicknessMm}mm参考。</p>}</div>;
}

