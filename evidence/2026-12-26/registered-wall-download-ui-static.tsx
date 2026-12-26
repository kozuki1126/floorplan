import {useEffect,useId,useMemo,useRef,useState} from 'react';
import {sanitizeTenantContextV1} from '../lib/tenantContextV1';
import {planRegisteredWallDesignReference,registeredWallDesignSnapshot,type RegisteredWallDesignSource,type RegisteredWallDesignChoice} from '../lib/registeredWallDesignReference';
import type {buildRegisteredWallDesignReferenceGlb} from '../lib/registeredWallDesignReferenceGlb';
import {downloadBlob} from '../lib/exporters';

export type RegisteredWallReferenceDownloadProps={source:RegisteredWallDesignSource;activeLevelId:string;wallId:string;disabled:boolean;modeToken:string};
type Choice={edgeId:string;commonAreaId:string};
type Draft=Choice&{scope:string;revision:number;busy:boolean;feedback:string};
const blank:Choice={edgeId:'',commonAreaId:''};
const hold=(reason:string)=>({ok:false as const,reason});
const sameChoice=(a:Choice,b:Choice)=>a.edgeId===b.edgeId&&a.commonAreaId===b.commonAreaId;
const safe=(v:string)=>v.replace(/[^A-Za-z0-9_.-]/g,'_').replace(/^\.+/,'').slice(0,80)||'source';
const mm=(ticks:number)=>String(ticks/10);

export function registeredWallReferenceOptions(p:RegisteredWallReferenceDownloadProps){
 const s=p.source,ctx=sanitizeTenantContextV1(s.project.tenantContext);
 if(!ctx||ctx.evidence.state!=='reference'||ctx.levelId!==p.activeLevelId||s.levels.filter(l=>l.id===p.activeLevelId).length!==1||s.walls.filter(w=>w.id===p.wallId).length!==1||!s.walls.some(w=>w.id===p.wallId&&w.levelId===p.activeLevelId))return hold('current-wall-source');
 const edges=ctx.edges.filter(e=>e.role==='mall-front'&&e.evidence.state==='reference'&&(e.owner==='tenant'||e.owner==='shared'));
 const common=ctx.commonAreas.filter(c=>c.evidence.state==='reference');
 if(edges.length===0||common.length===0)return hold('edge-owner-common');
 return {ok:true as const,tenantId:ctx.id,edges,common};
}
export function prepareRegisteredWallReferenceDownload(p:RegisteredWallReferenceDownloadProps,d:Choice){
 if(p.disabled)return hold('source-busy');
 const o=registeredWallReferenceOptions(p);if(!o.ok)return o;
 if(!d.edgeId||!d.commonAreaId||o.edges.filter(e=>e.id===d.edgeId).length!==1||o.common.filter(c=>c.id===d.commonAreaId).length!==1)return hold('explicit-choice');
 try{
  const choice:RegisteredWallDesignChoice={projectId:p.source.project.id,tenantId:o.tenantId,levelId:p.activeLevelId,edgeId:d.edgeId,commonAreaId:d.commonAreaId,wallId:p.wallId,sourceSnapshot:registeredWallDesignSnapshot(p.source)};
  const r=planRegisteredWallDesignReference(p.source,choice);return r.ok?{ok:true as const,choice,manifest:r.manifest}:r;
 }catch{return hold('reference-source-error');}
}
/** Render-time state reset. A return to an earlier scope cannot restore its previous choice. */
export function resetRegisteredWallReferenceDraft(d:Draft,scope:string):Draft{
 return d.scope===scope?d:{...blank,scope,revision:d.revision+1,busy:false,feedback:''};
}
type Prepared=Extract<ReturnType<typeof prepareRegisteredWallReferenceDownload>,{ok:true}>;
type Builder=typeof buildRegisteredWallDesignReferenceGlb;
type Save=(b:Blob,name:string)=>void;
const defaultBuilder:Builder=async (input)=>(await import('../lib/registeredWallDesignReferenceGlb')).buildRegisteredWallDesignReferenceGlb(input);
/** Only explicit user save; re-derive exact current source, abort/stale before and after CPU
 * exporter; never call ordinary renderer/export. Ports injectable for unit validation only. */
export async function saveRegisteredWallReference(p:RegisteredWallReferenceDownloadProps,d:Choice,reviewed:Prepared,current:()=>boolean,signal:AbortSignal,builder:Builder=defaultBuilder,save:Save=downloadBlob){
 const live=()=>{try{return !signal.aborted&&current();}catch{return false;}};
 if(!live())return hold('source-stale-or-aborted');
 const checked=prepareRegisteredWallReferenceDownload(p,d);
 if(!checked.ok)return checked;
 if(checked.choice.sourceSnapshot!==reviewed.choice.sourceSnapshot||JSON.stringify(checked.choice)!==JSON.stringify(reviewed.choice)||JSON.stringify(checked.manifest)!==JSON.stringify(reviewed.manifest))return hold('source-stale-or-aborted');
 try{
  const r=await builder({source:p.source,choice:checked.choice,isCurrent:live,signal});
  if(!live())return hold('source-stale-or-aborted');
  if(!r.ok)return r;
  if(registeredWallDesignSnapshot(p.source)!==checked.choice.sourceSnapshot||JSON.stringify(r.manifest)!==JSON.stringify(checked.manifest)||r.blob.type!=='model/gltf-binary'||!live())return hold('source-recheck');
  save(r.blob,`registered-wall_${safe(checked.choice.wallId)}_${safe(checked.choice.levelId)}_design-reference.glb`);
  return {ok:true as const};
 }catch{return hold(live()?'reference-export-error':'source-stale-or-aborted');}
}
function reasonText(r:string){
 if(r==='explicit-choice')return '辺と共用資料を選択してください。';
 if(r==='source-busy')return '設計変更の確定待ち。';
 if(r==='current-wall-source'||r==='tenant-level-wall')return '現在階の登録壁・テナント資料を確認。';
 if(r==='edge-owner-common'||r==='edge-frame'||r==='wall-edge-contact'||r==='tenant-common-half-domain')return '登録壁と正面辺・共用資料の対応未確認。';
 if(r==='opening-selection-count'||r==='opening-grid'||r==='opening-dimensions'||r==='opening-station-touch-overlap'||r==='opening-host')return '登録開口の寸法・間隔を確認。';
 if(r==='wall-material')return '登録壁の材料未確認。';
 if(r==='wall-dimensions-phase'||r==='axis-grid')return '直線壁・寸法・施工区分を確認。';
 if(r==='landlord-fixed-contact'||r==='height-reference-contact'||r==='utility-reference-contact'||r==='utility-location-unknown'||r==='other-wall-contact'||r==='other-wall-unknown')return '周辺資料との接触・未確認条件あり。';
 if(r==='source-stale-or-aborted'||r==='source-recheck'||r==='source-stale')return '対象が変わりました。再選択してください。';
 if(r.includes('export')||r.includes('glb')||r==='source-hash-unavailable')return '参考GLBを保存できませんでした。';
 return '設計参照条件を確認できません。';
}
export function RegisteredWallDesignReferenceDownload(p:RegisteredWallReferenceDownloadProps){
 const {source,wallId,activeLevelId,disabled,modeToken}=p;
 const snapshot=useMemo(()=>{try{return registeredWallDesignSnapshot(source);}catch{return '';}},[source.project,source.levels,source.walls,source.openings,source.materials]);
 const scope=JSON.stringify([activeLevelId,wallId,modeToken,disabled,snapshot]);
 const [draft,setDraft]=useState<Draft>({...blank,scope,revision:0,busy:false,feedback:''}),[opened,setOpened]=useState(false);
 const retained=resetRegisteredWallReferenceDraft(draft,scope);
 if(draft!==retained)setDraft(retained); // discard prior selection before any A→B→A return
 const id=useId(),mounted=useRef(true),job=useRef<AbortController|null>(null),jobScope=useRef<string|null>(null);
 const live=useRef({p,scope,opened,draft:retained});live.current={p,scope,opened,draft:retained};
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;job.current?.abort();job.current=null;jobScope.current=null;};},[]);
 useEffect(()=>{if(job.current&&jobScope.current!==scope){job.current.abort();job.current=null;jobScope.current=null;}},[scope]);
 const options=useMemo(()=>opened?registeredWallReferenceOptions(p):null,[opened,scope]);
 const prepared=useMemo(()=>opened?prepareRegisteredWallReferenceDownload(p,retained):null,[opened,scope,retained.edgeId,retained.commonAreaId]);
 const reset=(patch:Partial<Choice>={})=>{
  job.current?.abort();job.current=null;jobScope.current=null;
  setDraft(old=>({...blank,scope,revision:old.revision+1,busy:false,feedback:'',...patch}));
 };
 const change=(patch:Partial<Choice>)=>reset({edgeId:retained.edgeId,commonAreaId:retained.commonAreaId,...patch});
 const save=async()=>{
  if(!prepared?.ok||!opened||retained.busy||job.current)return;
  const controller=new AbortController();job.current=controller;jobScope.current=scope;
  const reviewed=prepared,d={edgeId:retained.edgeId,commonAreaId:retained.commonAreaId},rev=retained.revision;
  const current=()=>{const now=live.current;return mounted.current&&job.current===controller&&now.opened&&now.scope===scope&&now.draft.revision===rev&&sameChoice(now.draft,d)};
  setDraft(old=>old.scope===scope&&old.revision===rev?{...old,busy:true,feedback:''}:old);
  const result=await saveRegisteredWallReference(live.current.p,d,reviewed,current,controller.signal);
  if(current())setDraft(old=>old.scope===scope&&old.revision===rev?{...old,busy:false,feedback:result.ok?'GLBの保存を開始しました。':reasonText(result.reason)}:old);
  if(job.current===controller){job.current=null;jobScope.current=null;}
 };
 const selectStyle={width:'100%',minWidth:0,minHeight:44,boxSizing:'border-box' as const};
 const ready=prepared?.ok===true,blockedReason=prepared&&!prepared.ok?prepared.reason:'explicit-choice';
 return <details className="tenant-context-detail" data-role="registered-wall-design-reference-disclosure" onToggle={e=>{const open=e.currentTarget.open;setOpened(open);if(!open)reset();}}>
  <summary style={{minHeight:44,cursor:'pointer'}}>登録壁3D（参考） <small className="hint">通常外観とは別</small></summary>
  {opened&&<section className="tenant-frontage-svg-download" data-role="registered-wall-design-reference-download" data-output-state={ready?'ready':'hold'} aria-label="登録壁の設計寸法参照出力" onKeyDown={e=>e.stopPropagation()}>
   {options?.ok&&<div style={{display:'grid',gap:6,minWidth:0}}>
    <label className="field"><span>正面辺</span><select aria-label="登録壁参考 正面辺" style={selectStyle} value={retained.edgeId} disabled={disabled||retained.busy} onChange={e=>change({edgeId:e.target.value})}><option value="">選択</option>{options.edges.map(e=><option key={e.id} value={e.id}>{e.id} ／ {e.owner==='tenant'?'テナント参考':'共用参考'}</option>)}</select></label>
    <label className="field"><span>共用資料</span><select aria-label="登録壁参考 共用資料" style={selectStyle} value={retained.commonAreaId} disabled={disabled||retained.busy} onChange={e=>change({commonAreaId:e.target.value})}><option value="">選択</option>{options.common.map(c=><option key={c.id} value={c.id}>{c.name} ／ {c.id}</option>)}</select></label>
   </div>}
   <p id={id} role="status" data-role="registered-wall-design-reference-status" data-reason={ready?'ready':blockedReason}>{retained.feedback||(prepared?.ok?`L${mm(prepared.manifest.lengthTicks)} × t${mm(prepared.manifest.thicknessTicks)} × H${mm(prepared.manifest.heightTicks)} mm ／ 開口${prepared.manifest.apertures.length}件`:reasonText(blockedReason))}</p>
   <button type="button" className="secondary" style={{minHeight:44,width:'100%'}} disabled={!ready||disabled||retained.busy} aria-busy={retained.busy} aria-describedby={id} onClick={()=>void save()}>{retained.busy?'保存準備中…':'設計寸法GLB保存'}</button>
   <p className="tenant-frontage-svg-warning">施工・実通過未確認</p>
   <details><summary style={{minHeight:44,cursor:'pointer'}}>参照範囲</summary><p className="hint">登録壁と負開口のみ。上部外皮・通常ファサード・建具は含みません。施工・貸主承認・実通過幅・規格適合未確認。</p></details>
  </section>}
 </details>;
}
