import {useEffect,useMemo,useRef,useState} from 'react';
import type {TenantBoundaryRoleV1,TenantContextV1,TenantEvidenceV1,TenantReferenceOwnerV1} from '../types';
import {beginTenantContextAuthoring,parseTenantContextCoordinateMm,prepareTenantContextAuthoringSave,type TenantContextAuthoringState,type TenantContextAuthoringSession,type TenantContextAuthoringIssue,type TenantContextAuthoringImpact} from '../lib/tenantContextAuthoringV1';
import './TenantContextAuthoring.css';

type EvidenceDraft={state:''|'unknown'|'reference';label:string;documentRef:string;recordedOn:string};
type VertexDraft={id:string;xMm:string;yMm:string};
type EdgeDraft={id:string;startVertexId:string;endVertexId:string;role:''|TenantBoundaryRoleV1;owner:''|TenantReferenceOwnerV1;evidence:EvidenceDraft};
type CommonDraft={id:string;name:string;evidence:EvidenceDraft;points:VertexDraft[]};
export interface TenantContextUiDraft {
 facilityName:string;unitName:string;evidence:EvidenceDraft;vertices:VertexDraft[];
 /** Retain retired edge-pair draft records so adding then removing a new vertex restores the former ID. */
 edgePool:EdgeDraft[];primary:string|null|undefined;commonAreas:CommonDraft[];
}
type SaveResult={ok:true}|{ok:false;issue:TenantContextAuthoringIssue;impact?:TenantContextAuthoringImpact};
type Props={state:TenantContextAuthoringState;onSave:(session:TenantContextAuthoringSession,draft:TenantContextV1,acknowledgedImpact?:TenantContextAuthoringImpact)=>Promise<SaveResult>};
const roles:readonly [TenantBoundaryRoleV1,string][]=[['mall-front','共用通路側正面'],['service','サービス側'],['party-wall','隣接区画境界'],['exterior','外部側'],['unknown','役割未確認']];
const owners:readonly [TenantReferenceOwnerV1,string][]=[['tenant','テナント'],['landlord','貸主'],['shared','共用'],['unknown','所有未確認']];
const issueText:Record<TenantContextAuthoringIssue,string>={'read-only':'閲覧モードでは変更できません','locked-level':'階がロック中です','invalid-level':'対象階を確認してください','invalid-state':'参照状態を確認してください','missing-context':'対象区画がありません','context-exists':'既存区画を選択してください','invalid-collection':'保存された正面案の構造を確認してください','stale':'参照状態が変わりました。取消後に開き直してください','identity-changed':'区画または階IDが変わっています','invalid-draft':'座標・資料・役割・所有と区画の重複を確認してください','fixed-reference-changed':'貸主固定・高さ・引渡し情報はこの編集では変更できません','id-conflict':'既存の参照IDと衝突しています','edge-identity-changed':'既存辺IDまたは方向の変更はできません','vertex-identity-changed':'同じ位置の頂点IDを置き換えることはできません','layout-rebind-required':'保存済み正面案が異なる位置に移動・再有効化されるため保存できません。別途明示的な参照修復が必要です','impact-confirmation-required':'廃止IDとHOLD化する正面案を確認してください','unchanged':'変更はありません'};
const newId=()=> 'tenant-ref-'+crypto.randomUUID();
const blankEvidence=():EvidenceDraft=>({state:'',label:'',documentRef:'',recordedOn:''});
const toEvidence=(v:TenantEvidenceV1):EvidenceDraft=>v.state==='unknown'?{...blankEvidence(),state:'unknown'}:{state:'reference',label:v.label,documentRef:v.documentRef??'',recordedOn:v.recordedOn??''};
const evidenceValue=(d:EvidenceDraft):TenantEvidenceV1|null=>d.state==='unknown'?{state:'unknown'}:d.state==='reference'&&d.label.trim()===d.label&&d.label.length>0?{state:'reference',label:d.label,...(d.documentRef?{documentRef:d.documentRef}:{}),...(d.recordedOn?{recordedOn:d.recordedOn}:{})}:null;
const mm=(m:number)=>String(Math.round(m*10000)/10);
const resetEvidence=(e:EvidenceDraft)=>e.state==='reference'?blankEvidence():e;
const same=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b);
const initialPoint=(id:string):VertexDraft=>({id,xMm:'',yMm:''});
export function makeTenantContextUiDraft(session:TenantContextAuthoringSession):TenantContextUiDraft{
 const c=session.draft;
 if(!c)return {facilityName:'',unitName:'',evidence:blankEvidence(),vertices:[],edgePool:[],primary:undefined,commonAreas:[]};
 return {facilityName:c.facilityName,unitName:c.unitName,evidence:toEvidence(c.evidence),vertices:c.vertices.map(v=>({id:v.id,xMm:mm(v.x),yMm:mm(v.y)})),
  edgePool:c.edges.map(e=>({...e,evidence:toEvidence(e.evidence)})),primary:c.primaryFrontEdgeId,commonAreas:c.commonAreas.map(a=>({id:a.id,name:a.name,evidence:toEvidence(a.evidence),points:a.polygon.map((p,i)=>({id:a.id+'-point-'+i,xMm:mm(p.x),yMm:mm(p.y)}))}))};
}
export function activeTenantEdgeDrafts(d:TenantContextUiDraft):EdgeDraft[]{
 if(d.vertices.length<3)return [];
 const rows:EdgeDraft[]=[];
 for(let i=0;i<d.vertices.length;i++){
  const start=d.vertices[i].id,end=d.vertices[(i+1)%d.vertices.length].id;
  const e=d.edgePool.find(r=>r.startVertexId===start&&r.endVertexId===end);
  if(e)rows.push(e);
 }
 return rows;
}
/** No ID creation during render or parse. Explicit topology edit alone can create new edge draft IDs. */
export function reconcileTenantVertexDrafts(d:TenantContextUiDraft,vertices:VertexDraft[],makeId:()=>string):TenantContextUiDraft{
 const edgePool=[...d.edgePool];
 if(vertices.length>=3)for(let i=0;i<vertices.length;i++){
  const startVertexId=vertices[i].id,endVertexId=vertices[(i+1)%vertices.length].id;
  if(!edgePool.some(e=>e.startVertexId===startVertexId&&e.endVertexId===endVertexId))
   edgePool.push({id:makeId(),startVertexId,endVertexId,role:'',owner:'',evidence:blankEvidence()});
 }
 const provisional={...d,vertices,edgePool,evidence:resetEvidence(d.evidence)};
 const active=activeTenantEdgeDrafts(provisional);
 const primary=typeof d.primary==='string'&&!active.some(e=>e.id===d.primary)?undefined:d.primary;
 return {...provisional,primary};
}
const parsedPoint=(p:VertexDraft)=>{const x=parseTenantContextCoordinateMm(p.xMm),y=parseTenantContextCoordinateMm(p.yMm);return x===null||y===null?null:{x,y};};
/** Build only explicitly supplied values; pure authoring performs the authoritative topology/identity checks. */
export function parseTenantContextUiDraft(session:TenantContextAuthoringSession,d:TenantContextUiDraft):TenantContextV1|null{
 const evidence=evidenceValue(d.evidence);
 if(!evidence||!d.facilityName||!d.unitName||d.primary===undefined||d.vertices.length<3||d.vertices.length>64)return null;
 const vertices:TenantContextV1['vertices']=[];for(const v of d.vertices){const p=parsedPoint(v);if(!p)return null;vertices.push({...p,id:v.id});}
 const rows=activeTenantEdgeDrafts(d);if(rows.length!==vertices.length)return null;
 const edges:TenantContextV1['edges']=[];
 for(const e of rows){const ev=evidenceValue(e.evidence);if(!ev||!e.role||!e.owner)return null;edges.push({id:e.id,startVertexId:e.startVertexId,endVertexId:e.endVertexId,role:e.role,owner:e.owner,evidence:ev});}
 if(d.primary!==null&&!edges.some(e=>e.id===d.primary&&e.role==='mall-front'))return null;
 const commonAreas:TenantContextV1['commonAreas']=[];
 for(const a of d.commonAreas){const ev=evidenceValue(a.evidence);if(!ev||!a.name||a.points.length<3||a.points.length>64)return null;
  const polygon:TenantContextV1['commonAreas'][number]['polygon']=[];for(const p of a.points){const q=parsedPoint(p);if(!q)return null;polygon.push(q);}
  commonAreas.push({id:a.id,name:a.name,polygon,evidence:ev});}
 return {schemaVersion:1,coordinateUnit:'m',mode:'commercial-tenant',id:session.contextId,levelId:session.levelId,facilityName:d.facilityName,unitName:d.unitName,evidence,vertices,edges,
  primaryFrontEdgeId:d.primary,commonAreas,fixedReferences:session.draft?.fixedReferences??[],heightLimits:session.draft?.heightLimits??[],utilityHandoffs:session.draft?.utilityHandoffs??[]};
}
function EvidenceFields({value,onChange,caption}:{value:EvidenceDraft;onChange:(v:EvidenceDraft)=>void;caption:string}){
 return <fieldset className="tc-author-evidence"><legend>{caption}</legend>
 <label>出典の状態<select aria-label={caption+' 出典の状態'} value={value.state} onChange={e=>onChange({...value,state:e.target.value as EvidenceDraft['state']})}>
  <option value="">明示選択</option><option value="unknown">未確認</option><option value="reference">資料参照（承認ではない）</option>
 </select></label>{value.state==='reference'&&<>
 <label>資料名<input value={value.label} maxLength={256} onChange={e=>onChange({...value,label:e.target.value})}/></label>
 <label>資料番号・URL（任意）<input value={value.documentRef} maxLength={256} onChange={e=>onChange({...value,documentRef:e.target.value})}/></label>
 <label>記録日（任意）<input type="date" value={value.recordedOn} onChange={e=>onChange({...value,recordedOn:e.target.value})}/></label></>}
 </fieldset>;
}
function CoordinateInputs({point,prefix,onChange}:{point:VertexDraft;prefix:string;onChange:(p:VertexDraft)=>void}){
 return <div className="tc-author-coords">{(['xMm','yMm'] as const).map((key,i)=><label key={key}>{i?'Y':'X'} (mm)<input aria-label={prefix+' '+(i?'Y':'X')+' mm'} inputMode="decimal" value={point[key]} aria-invalid={point[key]!==''&&parseTenantContextCoordinateMm(point[key])===null?true:undefined} onChange={e=>onChange({...point,[key]:e.target.value})}/></label>)}</div>;
}
export function TenantContextAuthoring({state,onSave}:Props){
 const [session,setSession]=useState<TenantContextAuthoringSession|null>(null);
 const [draft,setDraft]=useState<TenantContextUiDraft|null>(null);
 const [tab,setTab]=useState<'lease'|'vertices'|'edges'|'common'>('lease');
 const [notice,setNotice]=useState('');
 const [ack,setAck]=useState<TenantContextAuthoringImpact|undefined>();
 const [discard,setDiscard]=useState(false);
 const [saving,setSaving]=useState(false);
 const inFlight=useRef(false),dialog=useRef<HTMLDialogElement>(null),opener=useRef<HTMLButtonElement>(null),heading=useRef<HTMLHeadingElement>(null),impactRef=useRef<HTMLElement>(null);
 const active=state.levels.filter(l=>l.id===state.activeLevelId);
 const disabled=state.readOnly||active.length!==1||!!active[0]?.locked||Boolean(state.context&&state.context.levelId!==state.activeLevelId);
 const isOpen=!!session;
 useEffect(()=>{const node=dialog.current;if(!isOpen||!node)return;if(!node.open)node.showModal();heading.current?.focus();return()=>{if(node.open)node.close();opener.current?.focus();};},[isOpen]);
 function open(){
  const r=beginTenantContextAuthoring(state,state.context?{kind:'edit',contextId:state.context.id}:{kind:'create',contextId:newId()});
  if(!r.ok){setNotice(issueText[r.issue]);return;}
  setSession(r.session);setDraft(makeTenantContextUiDraft(r.session));setTab('lease');setAck(undefined);setNotice('');setDiscard(false);
 }
 function change(next:TenantContextUiDraft){setDraft(next);setAck(undefined);setDiscard(false);setNotice('');}
 const parsed=useMemo(()=>session&&draft?parseTenantContextUiDraft(session,draft):null,[session,draft]);
 const original=useMemo(()=>session?makeTenantContextUiDraft(session):null,[session]);
 const currentCheck=session?beginTenantContextAuthoring(state,{kind:session.kind,contextId:session.contextId}):null;
 const stale=!!(session&&(!currentCheck?.ok||currentCheck.session.baseline!==session.baseline));
 const check=session&&parsed&&!stale?prepareTenantContextAuthoringSave(state,session,parsed,ack):null;
 const impact=check&&!check.ok&&check.issue==='impact-confirmation-required'?check.impact:undefined;
 const dirty=!!(draft&&original&&!same(draft,original));
 function close(){setSession(null);setDraft(null);setAck(undefined);setDiscard(false);setNotice('');}
 function requestClose(){if(inFlight.current)return;if(dirty){setDiscard(true);return;}close();}
 async function save(){
  if(inFlight.current||!session||!parsed||!check?.ok||stale||!dirty)return;
  inFlight.current=true;setSaving(true);setNotice('');
  try{const r=await onSave(session,parsed,ack);if(r.ok)close();else{setAck(undefined);setNotice(issueText[r.issue]);}}catch{setNotice('保存を確認できません。入力を保持しました。');}
  finally{inFlight.current=false;setSaving(false);}
 }
 const activeEdges=draft?activeTenantEdgeDrafts(draft):[];
 const addVertex=(index:number)=>{if(!draft||draft.vertices.length>=64)return;const vertices=[...draft.vertices];vertices.splice(index,0,initialPoint(newId()));change(reconcileTenantVertexDrafts(draft,vertices,newId));};
 const removeVertex=(id:string)=>{if(!draft)return;change(reconcileTenantVertexDrafts(draft,draft.vertices.filter(v=>v.id!==id),newId));};
 const editVertex=(v:VertexDraft)=>{if(!draft)return;change({...draft,evidence:resetEvidence(draft.evidence),vertices:draft.vertices.map(p=>p.id===v.id?v:p),edgePool:draft.edgePool.map(e=>e.startVertexId===v.id||e.endVertexId===v.id?{...e,evidence:resetEvidence(e.evidence)}:e)});};
 const editEdge=(e:EdgeDraft,reset:boolean)=>{if(!draft)return;const row=reset?{...e,evidence:resetEvidence(e.evidence)}:e;
  change({...draft,evidence:reset?resetEvidence(draft.evidence):draft.evidence,primary:draft.primary===e.id&&row.role!=='mall-front'?undefined:draft.primary,edgePool:draft.edgePool.map(p=>p.id===e.id?row:p)});};
 const editCommon=(a:CommonDraft,reset:boolean)=>{if(!draft)return;change({...draft,evidence:reset?resetEvidence(draft.evidence):draft.evidence,commonAreas:draft.commonAreas.map(p=>p.id===a.id?(reset?{...a,evidence:resetEvidence(a.evidence)}:a):p)});};
 return <section className="tc-author-entry" data-role="tenant-context-author-entry">
  <button ref={opener} type="button" disabled={disabled} onClick={open}>{state.context?'施設内区画を編集':'施設内区画を追加'}</button>
  <p>{state.context?'借区画と共用区域の参照のみ':'独立店舗の設計は維持。施設参照を明示的に追加します。'}</p>
  {disabled&&<p role="status">閲覧・階ロック・対象階を確認してください。</p>}{!session&&notice&&<p role="status">{notice}</p>}
  {session&&draft&&<dialog ref={dialog} className="tc-author-dialog" aria-labelledby="tc-author-title" aria-describedby="tc-author-scope" onCancel={e=>{e.preventDefault();requestClose();}} onKeyDown={e=>{
     e.stopPropagation();
     if(e.key!=='Tab')return;
     const controls=Array.from(e.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),a[href],[tabindex]:not([tabindex="-1"])')).filter(control=>control.tabIndex>=0&&control.getClientRects().length>0&&!control.closest('[inert],[hidden]'));
     if(!controls.length){e.preventDefault();heading.current?.focus();return;}
     const current=document.activeElement,first=controls[0],last=controls[controls.length-1];
     if(e.shiftKey&&(current===first||!controls.includes(current as HTMLElement))){e.preventDefault();last.focus();}
     else if(!e.shiftKey&&current===last){e.preventDefault();first.focus();}
   }}>
   <header><h2 ref={heading} tabIndex={-1} id="tc-author-title">施設内区画 {session.kind==='create'?'新規参照':'参照編集'}</h2><p id="tc-author-scope">契約参考・未承認。既存壁・床・什器・数量は変更しません。階：{active[0]?.name??session.levelId}</p></header>
   <nav aria-label="区画入力項目">{([['lease','区画・資料'],['vertices','頂点'],['edges','境界辺'],['common','共用区域']] as const).map(([id,label])=><button key={id} type="button" aria-pressed={tab===id} onClick={()=>setTab(id)}>{label}</button>)}</nav>
   <div className="tc-author-body" data-role="tenant-context-author-scroll">
    {stale&&<p role="alert" className="tc-author-error">{issueText.stale}</p>}
    <fieldset disabled={saving||stale} className="tc-author-form">
     {tab==='lease'&&<><label>施設名<input value={draft.facilityName} maxLength={256} onChange={e=>change({...draft,facilityName:e.target.value,evidence:resetEvidence(draft.evidence)})}/></label>
      <label>区画名<input value={draft.unitName} maxLength={256} onChange={e=>change({...draft,unitName:e.target.value,evidence:resetEvidence(draft.evidence)})}/></label>
      <EvidenceFields value={draft.evidence} caption="区画資料" onChange={e=>change({...draft,evidence:e})}/>
      <p>貸主固定 {session.draft?.fixedReferences.length??0}件／高さ条件 {session.draft?.heightLimits.length??0}件／引渡し {session.draft?.utilityHandoffs.length??0}件：この編集では保持（変更不可）。</p></>}
     {tab==='vertices'&&<><p>図面原点基準、入力はmm（0.1mm刻み）。空欄を0にしません。3点以上を順に登録。</p>
      {!draft.vertices.length&&<p>頂点はまだありません。実資料の座標を明示入力してください。</p>}
      {draft.vertices.map((v,i)=><fieldset key={v.id} className="tc-author-card"><legend>頂点 {i+1} ／ {v.id}</legend><CoordinateInputs point={v} prefix={'頂点 '+(i+1)} onChange={editVertex}/>
       <div className="tc-author-actions"><button type="button" disabled={draft.vertices.length>=64} onClick={()=>addVertex(i+1)}>この後に頂点追加</button><button type="button" onClick={()=>removeVertex(v.id)}>頂点 {i+1} を削除</button></div></fieldset>)}
      <button type="button" disabled={draft.vertices.length>=64} onClick={()=>addVertex(draft.vertices.length)}>末尾に頂点を追加</button></>}
     {tab==='edges'&&<><p>辺の役割・所有・資料を明示選択。新規辺を他の辺へ自動関連付けしません。</p>
      {activeEdges.map((e,i)=><fieldset key={e.id} className="tc-author-card"><legend>境界辺 {i+1} ／ {e.id}</legend><p>{e.startVertexId} → {e.endVertexId}</p>
       <label>役割<select aria-label={'境界辺 '+(i+1)+' 役割'} value={e.role} onChange={v=>editEdge({...e,role:v.target.value as EdgeDraft['role']},true)}><option value="">明示選択</option>{roles.map(([v,label])=><option key={v} value={v}>{label}</option>)}</select></label>
       <label>所有<select aria-label={'境界辺 '+(i+1)+' 所有'} value={e.owner} onChange={v=>editEdge({...e,owner:v.target.value as EdgeDraft['owner']},true)}><option value="">明示選択</option>{owners.map(([v,label])=><option key={v} value={v}>{label}</option>)}</select></label>
       <EvidenceFields value={e.evidence} caption={'境界辺 '+(i+1)+' 資料'} onChange={v=>editEdge({...e,evidence:v},false)}/></fieldset>)}
      <label>指定正面辺<select aria-label="指定正面辺" value={draft.primary===undefined?'':draft.primary===null?'none':'id:'+draft.primary} onChange={e=>change({...draft,evidence:resetEvidence(draft.evidence),primary:e.target.value===''?undefined:e.target.value==='none'?null:e.target.value.slice(3)})}><option value="">明示選択</option><option value="none">正面未指定</option>{activeEdges.filter(e=>e.role==='mall-front').map(e=><option key={e.id} value={'id:'+e.id}>{e.id}</option>)}</select></label></>}
     {tab==='common'&&<><p>共用区域は借区画と面積重複不可。共有線の接触のみ可。</p>
      {draft.commonAreas.map((a,i)=><fieldset key={a.id} className="tc-author-card"><legend>共用区域 {i+1} ／ {a.id}</legend>
       <label>区域名<input value={a.name} maxLength={256} onChange={e=>editCommon({...a,name:e.target.value},true)}/></label>
       <EvidenceFields value={a.evidence} caption={'共用区域 '+(i+1)+' 資料'} onChange={v=>editCommon({...a,evidence:v},false)}/>
       {a.points.map((point,j)=><div key={point.id} className="tc-author-common-point"><strong>座標 {j+1}</strong><CoordinateInputs point={point} prefix={'共用区域 '+(i+1)+' 座標 '+(j+1)} onChange={p=>editCommon({...a,points:a.points.map(q=>q.id===p.id?p:q)},true)}/><button type="button" onClick={()=>editCommon({...a,points:a.points.filter(p=>p.id!==point.id)},true)}>座標 {j+1} 削除</button></div>)}
       <button type="button" disabled={a.points.length>=64} onClick={()=>editCommon({...a,points:[...a.points,initialPoint(newId())]},true)}>共用区域の座標追加</button>
       <button type="button" onClick={()=>change({...draft,evidence:resetEvidence(draft.evidence),commonAreas:draft.commonAreas.filter(p=>p.id!==a.id)})}>共用区域 {i+1} を削除</button>
      </fieldset>)}
      <button type="button" disabled={draft.commonAreas.length>=32} onClick={()=>change({...draft,evidence:resetEvidence(draft.evidence),commonAreas:[...draft.commonAreas,{id:newId(),name:'',evidence:blankEvidence(),points:[]}]})}>共用区域を追加</button></>}
    </fieldset>
    {impact&&<section ref={impactRef} tabIndex={-1} className="tc-author-impact" role="status" data-role="tenant-context-impact"><h3>変更の影響確認</h3>
     <p>廃止ID：{impact.retiredIds.join('、')||'なし'}</p><p>正面案HOLD：{impact.heldLayoutIds.join('、')||'なし'}</p>
     <button type="button" disabled={saving||stale} onClick={()=>setAck(impact)}>この影響を確認した</button></section>}
    {ack&&<p role="status">廃止・HOLDの影響を確認済み（入力を変えると解除）</p>}
   </div>
   <footer>{discard&&<section className="tc-author-discard" role="alert"><p>入力中の案を破棄しますか？保存済みデータは変更されません。</p><div className="tc-author-actions"><button type="button" onClick={close}>案を破棄</button><button type="button" onClick={()=>setDiscard(false)}>編集を続ける</button></div></section>}<p role="status">{notice||(session.kind==='edit'&&!dirty?'変更はありません':!parsed?'必須座標・資料・所有・指定正面を明示してください。':check?.ok?'参考区画の保存準備完了':check&&!check.ok?issueText[check.issue]:'参照を確認してください。')}</p>
    <div className="tc-author-actions">{impact&&<button type="button" onClick={()=>{impactRef.current?.scrollIntoView({block:'nearest'});impactRef.current?.focus({preventScroll:true});}}>影響一覧へ</button>}<button type="button" disabled={saving||stale||discard||!check?.ok||!dirty} onClick={()=>void save()}>参考区画を保存</button><button type="button" disabled={saving} onClick={requestClose}>取消</button></div></footer>
  </dialog>}
 </section>;
}
