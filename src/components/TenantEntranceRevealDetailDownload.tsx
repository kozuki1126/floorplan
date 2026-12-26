import {useId,useMemo,useState} from 'react';
import {sanitizeTenantContextV1} from '../lib/tenantContextV1';
import {deriveTenantFrontageGeometry} from '../lib/tenantFrontageGeometry';
import type {TenantDepthAuthoredCeilingSource} from '../lib/tenantDepthAuthoredCeilingAdmission';
import {buildTenantEntranceRevealDetailSvg} from '../lib/tenantEntranceRevealDetailSvg';
import {downloadBlob} from '../lib/exporters';

type Draft={commonAreaId:string;frontEntranceId:string;frontOpeningId:string;interiorOpeningId:string;ceilingId:string};
const blank:Draft={commonAreaId:'',frontEntranceId:'',frontOpeningId:'',interiorOpeningId:'',ceilingId:''};
/** A mismatch discards the stored selection, not merely its current display.
 * Returning to an earlier immutable document/edge (including Undo) can never
 * revive a previous choice. */
export function retainEntranceDetailScope<T extends {scope:readonly unknown[]}>(value:T|null,scope:readonly unknown[]):T|null{
 return value&&value.scope.length===scope.length&&scope.every((v,i)=>v===value.scope[i])?value:null;
}
type Props={source:TenantDepthAuthoredCeilingSource;activeLevelId:string;selectedEdgeId:string|null;disabled?:boolean};
// Frozen source-admission probe only, identical to the already verified M11
// pure proof. These are never print dimensions, an actual user camera, or a
// renderer requirement. Unsupported source at this probe remains a HOLD.
export const TENANT_ENTRANCE_DETAIL_SOURCE_PROBE=Object.freeze({stationMm:2800,normalOffsetMm:3900,verticalFovDeg:60 as const});
const hold=(reason:string)=>({ok:false as const,reason});
function inspectDetailSource(props:Props){
 const {source,activeLevelId,selectedEdgeId}=props,context=sanitizeTenantContextV1(source.project.tenantContext);
 if(!context||context.levelId!==activeLevelId||source.levels.filter(l=>l.id===activeLevelId).length!==1||!selectedEdgeId)return hold('detail-current-edge-hold');
 const m=deriveTenantFrontageGeometry(context,source.levels,source.project.tenantFrontageLayouts,[selectedEdgeId]);
 if(!m.ok||m.master.edges.length!==1||m.master.edges[0]!.levelId!==activeLevelId)return hold('detail-current-edge-hold');
 const e=m.master.edges[0]!,areas=context.commonAreas.filter(c=>c.evidence.state==='reference');
 const entries=e.components.filter(c=>c.role==='entrance-negative'&&c.evidenceState==='reference'&&c.rect.bottomFlMm===0&&!e.components.some(s=>s.role==='shutter-closed-overlay'&&s.linkedEntranceId===c.id));
 const walls=source.walls.filter(w=>w.levelId===activeLevelId);
 const pairs=walls.length===2&&new Set(walls.map(w=>w.id)).size===2?walls.flatMap(w=>{
  const openings=source.openings.filter(o=>o.hostWallId===w.id);
  return w.phase!=='demolish'&&openings.length===1&&openings[0]!.kind==='passage'&&openings[0]!.operation==='none'?[{wall:w,opening:openings[0]!}]:[];
 }):[];
 const ceilings=source.ceilings.filter(c=>c.levelId===activeLevelId);
 return {ok:true as const,master:m.master,areas,entries,pairs,ceilings};
}
/** Explicit choices only. Always re-derive current source master and run the
 * entire existing M11 pure gate; no call into ThreePreview or any renderer. */
export function prepareTenantEntranceDetail(props:Props,draft:Draft){
 if(props.disabled)return hold('detail-source-busy-hold');
 const options=inspectDetailSource(props);if(!options.ok)return options;
 const src=props.source;
 if(!draft.commonAreaId||!draft.frontEntranceId||!draft.frontOpeningId||!draft.interiorOpeningId||
 !options.areas.some(a=>a.id===draft.commonAreaId)||!options.entries.some(e=>e.id===draft.frontEntranceId)||
 options.pairs.length!==2||new Set(options.pairs.map(p=>p.opening.id)).size!==2||draft.frontOpeningId===draft.interiorOpeningId||
 (options.ceilings.length===0?!!draft.ceilingId:!draft.ceilingId||options.ceilings.filter(c=>c.id===draft.ceilingId).length!==1))return hold('detail-explicit-source-hold');
 const front=options.pairs.find(p=>p.opening.id===draft.frontOpeningId),interior=options.pairs.find(p=>p.opening.id===draft.interiorOpeningId);
 if(!front||!interior||front.wall.id===interior.wall.id)return hold('detail-explicit-source-hold');
 return buildTenantEntranceRevealDetailSvg(src,options.master,{
  commonAreaId:draft.commonAreaId,frontEntranceId:draft.frontEntranceId,wallId:interior.wall.id,passageId:interior.opening.id,...TENANT_ENTRANCE_DETAIL_SOURCE_PROBE,
 },{frontWallId:front.wall.id,frontOpeningId:front.opening.id,...(draft.ceilingId?{ceilingId:draft.ceilingId}:{})});
}
function reasonText(reason:string){
 if(reason==='detail-current-edge-hold')return '現在階の正面辺・保存案を確認してください。';
 if(reason==='detail-explicit-source-hold')return '登録元をすべて明示選択してください。';
 if(reason==='detail-source-busy-hold')return '設計変更の確定を待ってください。';
 if(reason.includes('opaque')||reason.includes('partition'))return '正面案と登録壁の構成が一致しません。';
 if(reason.includes('centerline'))return '登録壁芯と正面境界が一致しません。';
 if(reason.includes('opening-frontage-rect-mismatch'))return '登録開口と正面案の寸法が一致しません。';
 if(reason.includes('paper-fit')||reason.includes('source-text')||reason.includes('source-value-text'))return '固定1:20の紙面に収まりません。';
 return '登録設計の参照条件を確認できません。';
}
const safe=(s:string)=>s.replace(/[^A-Za-z0-9_.-]/g,'_').replace(/^\.+/,'').slice(0,80)||'source';
export function TenantEntranceRevealDetailDownload(props:Props){
 const {source,activeLevelId,selectedEdgeId,disabled}=props;
 const scope=[source.project,source.levels,source.walls,source.openings,source.materials,source.fixtures,source.obstacles,source.ceilings,source.fixtureTypes,source.assets,activeLevelId,selectedEdgeId,disabled];
 const [state,setState]=useState<{scope:readonly unknown[];draft:Draft}|null>(null);
 const [opened,setOpened]=useState(false);
 const [feedback,setFeedback]=useState<{scope:readonly unknown[];draft:Draft;text:string}|null>(null);
 const retained=retainEntranceDetailScope(state,scope),retainedFeedback=retainEntranceDetailScope(feedback,scope);
 // Adjust this component's own state during render on identity changes. The
 // mismatch is already blank for this render, and the obsolete cache is
 // synchronously discarded before any subsequent edge/source return.
 if(state!==retained)setState(retained);
 if(feedback!==retainedFeedback)setFeedback(retainedFeedback);
 const draft=retained?.draft??blank;
 const id=useId();
 const update=(patch:Partial<Draft>)=>{setState({scope,draft:{...draft,...patch}});setFeedback(null);};
 const options=useMemo(()=>opened?inspectDetailSource(props):null,[opened,source.project,source.levels,source.walls,source.openings,source.materials,source.fixtures,source.obstacles,source.ceilings,source.fixtureTypes,source.assets,activeLevelId,selectedEdgeId]);
 const prepared=useMemo(()=>opened?prepareTenantEntranceDetail(props,draft):null,[opened,source.project,source.levels,source.walls,source.openings,source.materials,source.fixtures,source.obstacles,source.ceilings,source.fixtureTypes,source.assets,activeLevelId,selectedEdgeId,disabled,draft]);
 const liveFeedback=retainedFeedback&&retainedFeedback.draft===draft?retainedFeedback.text:null;
 const save=()=>{
  try{
   // Re-validate the live source and all explicit IDs at the click boundary.
   const r=prepareTenantEntranceDetail(props,draft);
   if(!r.ok){setFeedback({scope,draft,text:reasonText(r.reason)+'（保存なし）'});return;}
   downloadBlob(new Blob([r.svg],{type:'image/svg+xml'}),`tenant-entrance-detail_${safe(r.wallId)}_${safe(r.openingId)}_A3-1-20-reference.svg`);
   setFeedback({scope,draft,text:'SVGの保存を開始しました。'});
  }catch{setFeedback({scope,draft,text:'SVGを保存できませんでした。'});}
 };
 const selectStyle={width:'100%',minWidth:0,minHeight:44,boxSizing:'border-box' as const};
 return <details className="tenant-context-detail" data-role="tenant-entrance-detail-disclosure" onToggle={e=>setOpened(e.currentTarget.open)}>
  <summary style={{minHeight:44}}>登録入口壁 詳細図（SVG・参考）</summary>
  {opened&&<section className="tenant-frontage-svg-download" data-role="tenant-entrance-detail-download" data-output-state={prepared?.ok?'ready':'hold'} aria-label="登録入口壁 詳細図出力">
   {options?.ok&&<div style={{display:'grid',gap:6,minWidth:0}}>
    <label className="field"><span>共用資料</span><select aria-label="入口壁詳細 共用資料" style={selectStyle} value={draft.commonAreaId} onChange={e=>update({commonAreaId:e.target.value})}><option value="">選択</option>{options.areas.map(a=><option key={a.id} value={a.id}>{a.name} ／ {a.id}</option>)}</select></label>
    <label className="field"><span>正面負開口</span><select aria-label="入口壁詳細 正面負開口" style={selectStyle} value={draft.frontEntranceId} onChange={e=>update({frontEntranceId:e.target.value})}><option value="">選択</option>{options.entries.map(a=><option key={a.id} value={a.id}>{a.id} ／ W{a.widthMm} H{a.heightMm}</option>)}</select></label>
    <label className="field"><span>登録入口壁・通路</span><select aria-label="入口壁詳細 登録入口壁・通路" style={selectStyle} value={draft.frontOpeningId} onChange={e=>update({frontOpeningId:e.target.value})}><option value="">選択</option>{options.pairs.map(p=><option key={p.opening.id} value={p.opening.id}>{p.wall.name} ／ t{Math.round(p.wall.thickness*10000)/10}mm ({p.opening.id})</option>)}</select></label>
    <label className="field"><span>登録内壁・通路</span><select aria-label="入口壁詳細 登録内壁・通路" style={selectStyle} value={draft.interiorOpeningId} onChange={e=>update({interiorOpeningId:e.target.value})}><option value="">選択</option>{options.pairs.map(p=><option key={p.opening.id} value={p.opening.id}>{p.wall.name} ({p.opening.id})</option>)}</select></label>
    {options.ceilings.length>0&&<label className="field"><span>登録天井</span><select aria-label="入口壁詳細 登録天井" style={selectStyle} value={draft.ceilingId} onChange={e=>update({ceilingId:e.target.value})}><option value="">選択</option>{options.ceilings.map(c=><option key={c.id} value={c.id}>{c.name} ({c.id})</option>)}</select></label>}
   </div>}
   <p id={id} role="status" data-role="tenant-entrance-detail-status" data-reason={prepared&&!prepared.ok?prepared.reason:undefined}>{prepared?.ok?'A3・1:20 ／ 登録設計・施工未認証':reasonText(prepared&&!prepared.ok?prepared.reason:'detail-current-edge-hold')+'（出力なし）'}</p>
   <button type="button" className="secondary" style={{minHeight:44,width:'100%'}} aria-describedby={id} disabled={!prepared?.ok||disabled} onClick={save}>登録入口壁 詳細図（SVG・参考）を保存</button>
   {liveFeedback&&<p role="status">{liveFeedback}</p>}
   <details><summary style={{minHeight:44}}>参照条件</summary><p>源検査の固定条件：station 2800mm／共用側距離 3900mm／視野60°／16:9。描画や図面寸法には使いません。貸主承認・施工・実通行幅・規格適合未確認。通常図面とは別です。</p></details>
  </section>}
 </details>;
}
