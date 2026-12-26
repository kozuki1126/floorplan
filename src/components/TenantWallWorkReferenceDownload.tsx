import {useId,useMemo,useRef,useState} from 'react';
import type {TenantWallWorkAuditSceneV1} from '../lib/tenantConstraintAuditV1';
import {sanitizeTenantContextV1} from '../lib/tenantContextV1';
import {buildTenantWallWorkFixedReferenceSvg} from '../lib/tenantWallWorkFixedReferenceSvg';
import {downloadBlob} from '../lib/exporters';

type Choice={scope:readonly unknown[];fixedId:string};
interface Props {projectId:string;scene:TenantWallWorkAuditSceneV1;wallId:string;disabled:boolean;modeToken:string}
const same=(a:readonly unknown[],b:readonly unknown[])=>a.length===b.length&&a.every((v,i)=>Object.is(v,b[i]));
export function retainWallWorkReferenceScope<T extends {scope:readonly unknown[]}>(value:T|null,scope:readonly unknown[]):T|null{
 return value&&same(value.scope,scope)?value:null;
}
const scopeOf=(p:Props):readonly unknown[]=>[p.projectId,p.scene.activeLevelId,p.scene.context,p.scene.levels,p.scene.walls,p.wallId,p.disabled,p.modeToken];
const hold=(reason:string)=>({ok:false as const,reason});
/** No implicit wall or fixed-source selection. IDs belong to the current authored
 * floor, not the UI display name. Duplicate, stale or foreign IDs fail closed. */
export function wallWorkReferenceOptions(p:Props){
 const {scene,wallId}=p;
 const ctx=sanitizeTenantContextV1(scene.context,new Set(scene.levels.map(l=>l.id)));
 const walls=scene.walls.filter(w=>w.id===wallId),levels=scene.levels.filter(l=>l.id===scene.activeLevelId);
 if(!p.projectId||!ctx||ctx.levelId!==scene.activeLevelId||walls.length!==1||walls[0].levelId!==scene.activeLevelId||levels.length!==1)return hold('source-id-hold');
 return {ok:true as const,refs:ctx.fixedReferences};
}
export function prepareWallWorkReferenceDownload(p:Props,fixedId:string){
 if(p.disabled)return hold('source-busy-hold');
 const o=wallWorkReferenceOptions(p);
 if(!o.ok)return o;
 if(!fixedId||o.refs.filter(r=>r.id===fixedId).length!==1)return hold('explicit-ids-required');
 return buildTenantWallWorkFixedReferenceSvg(p.scene,p.wallId,fixedId);
}
const safe=(s:string)=>s.replace(/[^A-Za-z0-9_.-]/g,'_').replace(/^\.+/,'').slice(0,80)||'source';
export function downloadWallWorkReferenceSvg(p:Props,fixedId:string,save:typeof downloadBlob=downloadBlob){
 const r=prepareWallWorkReferenceDownload(p,fixedId);
 if(r.ok)save(new Blob([r.svg],{type:'image/svg+xml'}),`tenant-wall-work_${safe(r.wallId)}_${safe(r.fixedId)}_A3-1-${r.scale}-reference.svg`);
 return r;
}
function reasonText(reason:string){
 if(reason==='source-busy-hold')return '設計変更の確定を待ってください。';
 if(reason==='explicit-ids-required')return '貸主固定資料を選択してください。';
 if(reason==='context-evidence-hold')return '施設出典未確認。';
 if(reason==='source-envelope-hold')return '壁包絡・固定資料・FLを確認してください。';
 if(reason==='plan-overlap-or-fl-hold')return '正の平面重複・FL資料が必要です。';
 if(reason==='paper-fit-hold'||reason==='source-text-hold')return '参考図の紙面に収まりません。';
 return '参照条件を確認できません。';
}
/** Placed outside the disabled editing fieldset. Viewing and lock are not
 * authorization; detached references may be downloaded without design writes. */
export function TenantWallWorkReferenceDownload(p:Props){
 const scope=scopeOf(p),id=useId();
 const [opened,setOpened]=useState(false),[choice,setChoice]=useState<Choice|null>(null),[feedback,setFeedback]=useState<{scope:readonly unknown[];fixedId:string;text:string}|null>(null);
 const retained=retainWallWorkReferenceScope(choice,scope),retainedFeedback=retainWallWorkReferenceScope(feedback,scope);
 // Synchronously discard obsolete choice so a return/Undo never revives it.
 if(choice!==retained)setChoice(retained);
 if(feedback!==retainedFeedback)setFeedback(retainedFeedback);
 const fixedId=retained?.fixedId??'';
 const options=useMemo(()=>opened?wallWorkReferenceOptions(p):null,[opened,p.projectId,p.scene.activeLevelId,p.scene.context,p.scene.levels,p.scene.walls,p.wallId]);
 const prepared=useMemo(()=>opened?prepareWallWorkReferenceDownload(p,fixedId):null,[opened,p.projectId,p.scene.activeLevelId,p.scene.context,p.scene.levels,p.scene.walls,p.wallId,p.disabled,p.modeToken,fixedId]);
 const live=useRef({p,scope,opened,fixedId});live.current={p,scope,opened,fixedId};
 const save=()=>{
  const now=live.current;
  if(!now.opened||!same(now.scope,scope)||now.fixedId!==fixedId)return;
  try{const result=downloadWallWorkReferenceSvg(now.p,now.fixedId);
   setFeedback({scope:now.scope,fixedId:now.fixedId,text:result.ok?'SVGの保存を開始しました。':reasonText(result.reason)+'（保存なし）'});
  }catch{setFeedback({scope:now.scope,fixedId:now.fixedId,text:'SVGを保存できませんでした。'});}
 };
 const info=retainedFeedback?.fixedId===fixedId?retainedFeedback.text:null;
 const selectStyle={width:'100%',minWidth:0,minHeight:44,boxSizing:'border-box' as const};
 return <details className="tenant-context-detail" data-role="tenant-wall-work-reference-disclosure" onToggle={e=>{
  const open=e.currentTarget.open;setOpened(open);if(!open){setChoice(null);setFeedback(null);}
 }}>
  <summary style={{minHeight:44}}>貸主資料照合図（SVG・参考）</summary>
  {opened&&<section className="tenant-frontage-svg-download" data-role="tenant-wall-work-reference-download" data-output-state={prepared?.ok?'ready':'hold'} aria-label="貸主資料照合図出力" onKeyDown={e=>e.stopPropagation()}>
   <label className="field"><span>貸主固定資料</span><select aria-label="貸主固定資料" style={selectStyle} value={fixedId} disabled={p.disabled||!options?.ok} onChange={e=>{setChoice({scope,fixedId:e.target.value});setFeedback(null);}}>
    <option value="">選択</option>{options?.ok&&options.refs.map(r=><option key={r.id} value={r.id}>{r.name} ／ {r.id}</option>)}
   </select></label>
   <p className="tenant-frontage-svg-warning">全包絡の資料照合。施工・承認未判定。</p>
   <button type="button" className="secondary" disabled={!prepared?.ok} aria-describedby={id} style={{minHeight:44}} onClick={save}>SVGを保存</button>
   <p role="status" id={id} data-role="tenant-wall-work-reference-status" data-reason={prepared?.ok?'ready':prepared?.reason??'explicit-ids-required'}>{info??(prepared?.ok?'1:'+prepared.scale+' ｜ 参考':prepared?reasonText(prepared.reason):'資料を選択してください。')}</p>
  </section>}
 </details>;
}
