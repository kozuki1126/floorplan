import {useRef,useState} from 'react';
import type {FloorplanDocument,TenantReferenceOwnerV1} from '../types';
import {sanitizeTenantContextV1} from '../lib/tenantContextV1';
import {inspectTenantFrontageLayoutsV1} from '../lib/tenantFrontageLayoutsV1';
import {compareTenantEntranceOpeningV1,type TenantOpeningComparisonSceneV1,type TenantOpeningComparisonSelectionV1} from '../lib/tenantFrontageOpeningComparisonV1';
import {buildTenantOpeningCoordinationReferenceSvg} from '../lib/tenantOpeningCoordinationReferenceSvg';
import {tenantOpeningChoices} from './TenantFrontageOpeningComparison';
import {downloadBlob} from '../lib/exporters';
import './TenantOpeningCoordinationDownload.css';

type ScopeDocument=Pick<FloorplanDocument,'project'|'levels'|'walls'|'openings'|'updatedAt'>;
export type CoordinationDownloadProps={document:ScopeDocument;activeLevelId:string;busy:boolean;readOnly?:boolean;onOutputStart?:()=>void};
type Draft={conceptKey:string;registeredKey:string;datum:boolean;owner:TenantReferenceOwnerV1;source:string};
export const blankCoordinationDraft=():Draft=>({conceptKey:'',registeredKey:'',datum:false,owner:'unknown',source:''});
export function changeCoordinationPair(draft:Draft,kind:'conceptKey'|'registeredKey',value:string):Draft{
 return {...blankCoordinationDraft(),conceptKey:kind==='conceptKey'?value:draft.conceptKey,registeredKey:kind==='registeredKey'?value:draft.registeredKey};
}
const key=(...values:string[])=>JSON.stringify(values);
const owners={unknown:'未確認',tenant:'テナント',landlord:'貸主',shared:'共用'} as const;
type ConceptChoice={key:string;edgeId:string;layoutId:string;entranceId:string;label:string};
type RegisteredChoice={key:string;wallId:string;openingId:string;label:string};
export type CoordinationScope={key:string;scene:TenantOpeningComparisonSceneV1;tenantId:string;concepts:ConceptChoice[];registered:RegisteredChoice[]};
export function coordinationScope(props:CoordinationDownloadProps):CoordinationScope|null{
 const {document:doc,activeLevelId}=props;
 if(!doc.project.tenantContext)return null;
 const context=sanitizeTenantContextV1(doc.project.tenantContext);
 if(!context||context.levelId!==activeLevelId||doc.levels.filter(l=>l.id===activeLevelId).length!==1)return null;
 const scene:TenantOpeningComparisonSceneV1={projectId:doc.project.id,activeLevelId,context:doc.project.tenantContext,layouts:doc.project.tenantFrontageLayouts,levels:doc.levels,walls:doc.walls,openings:doc.openings};
 const rows=inspectTenantFrontageLayoutsV1(scene.layouts,context,scene.levels);
 // No fallback to a primary edge or other floor. Invalid collection remains an empty choice set.
 const concepts:ConceptChoice[]=rows.ok?rows.rows.flatMap(r=>r.state==='concept-valid'?r.layout.elements.flatMap(e=>e.kind==='entrance'?[{
  key:key(r.layout.edgeId,r.layout.id,e.id),edgeId:r.layout.edgeId,layoutId:r.layout.id,entranceId:e.id,label:`${r.layout.edgeId} ／ ${e.id} [${r.layout.id}]`
 }]:[]):[]):[];
 const registered:RegisteredChoice[]=tenantOpeningChoices(scene).map(o=>({...o,key:key(o.wallId,o.openingId)}));
 // The complete relevant source values, current revision/mode, not a lossy hash.
 // New scope synchronously remounts local state; A→B→A cannot restore old draft.
 let scopeKey:string;
 try{scopeKey=JSON.stringify([doc.updatedAt,props.readOnly===true,scene]);}catch{return null;}
 return {key:scopeKey,scene,tenantId:context.id,concepts,registered};
}
type Ready={ok:true;svg:string;scale:20|50;state:'same'|'different'};
type Held={ok:false;issue:string};
export type PreparedCoordinationDownload=Ready|Held;
export function prepareCoordinationDownload(props:CoordinationDownloadProps,draft:Draft,expectedScopeKey:string):PreparedCoordinationDownload{
 if(props.busy)return {ok:false,issue:'busy'};
 const scope=coordinationScope(props);
 if(!scope||scope.key!==expectedScopeKey)return {ok:false,issue:'stale-source'};
 const a=scope.concepts.filter(v=>v.key===draft.conceptKey),b=scope.registered.filter(v=>v.key===draft.registeredKey);
 if(a.length!==1||b.length!==1)return {ok:false,issue:'selection-missing'};
 if(a[0].entranceId===b[0].openingId)return {ok:false,issue:'same-id'};
 if(!draft.datum||draft.owner==='unknown'||!draft.source.trim())return {ok:false,issue:'source-datum-owner-unconfirmed'};
 const selection:TenantOpeningComparisonSelectionV1={projectId:scope.scene.projectId,tenantId:scope.tenantId,levelId:scope.scene.activeLevelId,edgeId:a[0].edgeId,layoutId:a[0].layoutId,entranceId:a[0].entranceId,wallId:b[0].wallId,openingId:b[0].openingId,datum:'wall-centerline-reference',targetOwner:draft.owner,targetEvidence:{state:'reference',label:draft.source}};
 const r=buildTenantOpeningCoordinationReferenceSvg(scope.scene,selection);
 if(!r.ok)return r;
 const comparison=compareTenantEntranceOpeningV1(scope.scene,selection);
 if(comparison.state!=='reference-comparison')return {ok:false,issue:'stale-source'};
 return {ok:true,svg:r.svg,scale:r.scale,state:comparison.geometry==='same-authored-envelope-reference'?'same':'different'};
}
/** Saving is synchronous and separate from ordinary export's deferred run().
 * Fresh source check before producing exactly one SVG; no normal export worker,
 * project mutation, selection assignment, bundle membership or edit callbacks. */
export function saveCoordinationDownload(props:CoordinationDownloadProps,draft:Draft,expectedScopeKey:string,save:typeof downloadBlob=downloadBlob):PreparedCoordinationDownload{
 const r=prepareCoordinationDownload(props,draft,expectedScopeKey);
 if(r.ok){
  // Optional internal lifecycle notification: only after valid preparation,
  // before actual independent save; no change to reference SVG or default UI.
  try{props.onOutputStart?.();}catch{/* observer failure never replaces valid reference output */}
  save(new Blob([r.svg],{type:'image/svg+xml;charset=utf-8'}),'tenant-opening-coordination-reference.svg');
 }
 return r;
}
function holdLabel(issue:string){
 switch(issue){
  case 'busy':return '他の出力中';
  case 'selection-missing':return '概念・登録開口を選択';
  case 'same-id':return '異なる開口IDを選択';
  case 'source-datum-owner-unconfirmed':return '壁芯・所有・出典を確認';
  case 'stale-source':return '参照変更・再選択';
  case 'different-plane':case 'wall-plane':return '壁芯位置・方向を確認';
  case 'opening-detail-rail-fit':case 'dimension-rail-fit':case 'scale-hold':return 'A3寸法欄に収まりません';
  case 'identity-source-overflow':case 'table-width':return '識別・根拠欄に収まりません';
  default:return '照合条件を確認（出力保留）';
 }
}
function Form({props,scope}:{props:CoordinationDownloadProps;scope:CoordinationScope}){
 const [draft,setDraft]=useState(blankCoordinationDraft),[notice,setNotice]=useState('');
 const live=useRef({props,scope,draft});live.current={props,scope,draft};
 const r=prepareCoordinationDownload(props,draft,scope.key);
 function choose(kind:'conceptKey'|'registeredKey',value:string){setDraft(d=>changeCoordinationPair(d,kind,value));setNotice('');}
 function update(patch:Partial<Draft>){setDraft(d=>({...d,...patch}));setNotice('');}
 function save(){
  const now=live.current;
  try{const result=saveCoordinationDownload(now.props,now.draft,now.scope.key);setNotice(result.ok?'参考SVGの保存を開始しました。':holdLabel(result.issue));}
  catch{setNotice('保存を開始できませんでした。');}
 }
 return <div className="tenant-opening-coordination-content" data-role="tenant-opening-coordination-form" data-output-state={r.ok?'ready':'hold'}>
  <label>概念出入口<select aria-label="照合する概念出入口" value={draft.conceptKey} onChange={e=>choose('conceptKey',e.currentTarget.value)} disabled={props.busy}><option value="">選択してください</option>{scope.concepts.map(v=><option key={v.key} value={v.key}>{v.label}</option>)}</select></label>
  <label>登録開口<select aria-label="照合する登録開口" value={draft.registeredKey} onChange={e=>choose('registeredKey',e.currentTarget.value)} disabled={props.busy}><option value="">選択してください</option>{scope.registered.map(v=><option key={v.key} value={v.key}>{v.label}</option>)}</select></label>
  <label className="tenant-opening-coordination-datum"><input type="checkbox" checked={draft.datum} onChange={e=>update({datum:e.currentTarget.checked})} disabled={props.busy}/>境界を壁芯として比較（参考）</label>
  <label>所有区分（登録開口・参考）<select aria-label="登録開口の所有区分" value={draft.owner} onChange={e=>update({owner:e.currentTarget.value as TenantReferenceOwnerV1})} disabled={props.busy}>{Object.entries(owners).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
  <label>出典（参考入力）<input aria-label="登録開口の出典" value={draft.source} maxLength={256} onChange={e=>update({source:e.currentTarget.value})} disabled={props.busy} placeholder="資料名・番号"/></label>
  <p className="tenant-opening-coordination-warning">施工・実有効幅・貸主承認 未評価</p>
  <p role="status" className="tenant-opening-coordination-status">{r.ok?`記録${r.state==='same'?'一致':'差あり'}（参考） ／ A3 1:${r.scale}`:holdLabel(r.issue)}</p>
  <button type="button" className="secondary wide tenant-opening-coordination-save" disabled={!r.ok||props.busy} onClick={save}>照合図SVGを保存</button>
  {notice&&<p role="status" className="tenant-opening-coordination-status">{notice}</p>}
 </div>;
}
function ScopedDisclosure({props,scope}:{props:CoordinationDownloadProps;scope:CoordinationScope}){
 const [open,setOpen]=useState(false);
 return <details className="panel-disclosure tenant-opening-coordination-disclosure" data-role="tenant-opening-coordination-disclosure" onToggle={e=>setOpen(e.currentTarget.open)}>
  <summary onClick={e=>{if(e.currentTarget.parentElement instanceof HTMLDetailsElement&&e.currentTarget.parentElement.open)setOpen(false);}} onKeyDown={e=>{if(e.code==='Space')e.stopPropagation();}}>
   <span>開口照合図（参考）</span><span className="disclosure-summary-value">1対・A3 SVG</span>
  </summary>
  {open&&<Form props={props} scope={scope}/>}
 </details>;
}
/** No panel in standalone or non-current tenant floor. Viewing/locked floor may
 * export the same read-only reference, like ordinary ExportPanel; no edits. */
export function TenantOpeningCoordinationDownload(props:CoordinationDownloadProps){
 const scope=coordinationScope(props);if(!scope)return null;
 return <ScopedDisclosure key={scope.key} props={props} scope={scope}/>;
}
