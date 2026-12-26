import {buildTenantServiceReferenceAuditCsv} from '../lib/tenantServiceReferenceAuditCsv';
import {renderToStaticMarkup} from 'react-dom/server';
import {describe,it,expect} from 'vitest';
import type {Level,Opening,TenantContextV1,TenantEvidenceV1,Wall} from '../types';
import {inspectTenantServiceReferenceLinkV1,prepareTenantServiceReferenceLinkV1,type TenantServiceReferenceSceneV1,type TenantAirReturnHandoffReferenceV1} from '../lib/tenantServiceReferenceCoordinationV1';
import {beginTenantServiceReferenceAuthoringV1,prepareTenantServiceReferenceAuthoringSaveV1} from '../lib/tenantServiceReferenceAuthoringV1';
import {TenantServiceReferencePanel,TenantServiceReferenceReadoutCard,TenantServiceReferenceAirSourceCard,tenantServiceReferencePage,verifyTenantServiceDraftV1,tenantServiceSaveRequestV1,TenantServiceSaveNotice,TenantServiceAuditCsvAction,downloadTenantServiceAuditCsv,blankServiceDraft,makeServiceDraftLink,type ServiceDraftInput} from './TenantServiceReferencePanel';

const source:TenantEvidenceV1={state:'reference',label:'合成資料・未承認'};
const level:Level={id:'l2',name:'2階',height:3.2,elevation:4.25,locked:false};
const wall:Wall={id:'w1',name:'試験壁',levelId:level.id,start:{x:0,y:0},end:{x:8,y:0},thickness:.12,height:3.2,baseOffset:0,phase:'new',locked:false};
const opening:Opening={id:'o1',name:'試験開口',kind:'window',hostWallId:wall.id,offset:2,width:.8,height:1,sillHeight:1,handing:'left',operation:'fixed',locked:false};
function context():TenantContextV1{
 const vertices=[{id:'v0',x:0,y:0},{id:'v1',x:8,y:0},{id:'v2',x:8,y:12},{id:'v3',x:0,y:12}];
 return {schemaVersion:1,coordinateUnit:'m',mode:'commercial-tenant',id:'tenant',levelId:level.id,facilityName:'合成施設',unitName:'合成区画',evidence:source,vertices,
 edges:vertices.map((v,i)=>({id:'e'+i,startVertexId:v.id,endVertexId:vertices[(i+1)%4].id,role:i===0?'mall-front':'party-wall',owner:'tenant',evidence:source})),
 primaryFrontEdgeId:'e0',commonAreas:[],fixedReferences:[],heightLimits:[],utilityHandoffs:[{id:'water',name:'給水参考',kind:'water',location:{x:2,y:0,flM:.1},capacity:null,evidence:source},{id:'exhaust',name:'排気参考',kind:'exhaust',location:{x:4,y:0,flM:2.5},capacity:null,evidence:source}]};
}
const scene=(patch:Partial<TenantServiceReferenceSceneV1>={}):TenantServiceReferenceSceneV1=>({projectId:'pr',activeLevelId:level.id,context:context(),levels:[level],walls:[wall],openings:[opening],ceilings:[],airReturnHandoffs:undefined,ventilationMountReferences:undefined,...patch});
const state=(s=scene())=>({scene:s,links:undefined,readOnly:false});
function session(s=scene()){
 const r=beginTenantServiceReferenceAuthoringV1(state(s),{kind:'create',linkId:'link-a'});if(!r.ok)throw Error(r.issue);return r.session;
}
const input=():ServiceDraftInput=>({...blankServiceDraft(),sourceKind:'utility-handoff',sourceId:'water',sourceOwner:'landlord',targetKind:'opening-location-reference',targetId:opening.id,hostWallId:wall.id,targetOwner:'tenant',targetEvidence:{state:'reference',label:'開口資料',documentRef:'',recordedOn:''},linkEvidence:{state:'reference',label:'参照資料',documentRef:'',recordedOn:''}});
function captured(s=scene()){
 const d=makeServiceDraftLink(session(s),input(),s)!;const r=prepareTenantServiceReferenceLinkV1(d,s);if(!r.ok)throw Error(r.issue);return r;
}
describe('P3c read-only reference list + unsaved draft UI, no App or persistence',()=>{
 it('standalone absent, tenant panel closed by default and no automatic draft/selection or source mutation',()=>{
  const s=scene(),before=JSON.stringify(s);
  expect(renderToStaticMarkup(<TenantServiceReferencePanel state={state({...s,context:undefined})}/>)).toBe('');
  const html=renderToStaticMarkup(<TenantServiceReferencePanel state={state(s)}/>);
  expect(html).toContain('aria-expanded="false"');expect(html).toContain('施設設備取り合い参考');expect(html).not.toContain('data-role="tenant-service-reference-draft"');
  expect(JSON.stringify(s)).toBe(before);
 });
 it('stored links and independent return sources remain discoverable even after tenant context disappears',()=>{
  const s=scene({context:undefined}),link=captured().link;
  const html=renderToStaticMarkup(<TenantServiceReferencePanel state={{...state(s),links:[link]}}/>);
  expect(html).toContain('施設設備取り合い参考');expect(html).toContain('aria-expanded="false"');
  const sourceRef:TenantAirReturnHandoffReferenceV1={schemaVersion:1,id:'air-old',tenantId:'tenant',levelId:'old-level',kind:'general-air-return',location:{x:-.0001,y:8.0001,flM:2.5001},owner:'shared',evidence:source};
  const only=renderToStaticMarkup(<TenantServiceReferencePanel state={state({...s,airReturnHandoffs:[sourceRef]})}/>);
  expect(only).toContain('施設設備取り合い参考');
  const card=renderToStaticMarkup(<TenantServiceReferenceAirSourceCard source={sourceRef} contextId={null} activeLevelId={level.id}/>);
  expect(card).toContain('data-state="out-of-scope"');expect(card).toContain('元記録保持');for(const t of ['X -0.1 mm','Y 8000.1 mm','FL 2500.1 mm'])expect(card).toContain(t);expect(card).toContain('容量未評価');
 });
 it('empty draft never assigns source/target/owner/host/evidence; explicit incomplete selections fail own builder',()=>{
  const s=scene(),a=session(s),d=input(),before=JSON.stringify([s,d]);
  expect(blankServiceDraft()).toMatchObject({sourceKind:'',sourceId:'',sourceOwner:'',targetKind:'',targetId:'',hostWallId:'',targetOwner:'',targetEvidence:{state:''},linkEvidence:{state:''}});
  expect(makeServiceDraftLink(a,blankServiceDraft(),s)).toBeNull();
  for(const patch of [{sourceId:''},{sourceOwner:''},{targetId:''},{hostWallId:''},{targetOwner:''},{targetEvidence:{state:'' as const,label:'',documentRef:'',recordedOn:''}}] as Partial<ServiceDraftInput>[])expect(makeServiceDraftLink(a,{...d,...patch},s)).toBeNull();
  expect(JSON.stringify([s,d])).toBe(before);
 });
 it('explicit utility input preserves exact IDs and entered evidence, no capture or save in builder',()=>{
  const s=scene(),d=makeServiceDraftLink(session(s),input(),s);
  expect(d).toMatchObject({id:'link-a',projectId:'pr',tenantId:'tenant',levelId:'l2',fingerprint:null,source:{kind:'utility-handoff',handoffId:'water',utilityKind:'water',owner:'landlord'},target:{kind:'opening-location-reference',openingId:'o1',hostWallId:'w1',owner:'tenant',evidence:{state:'reference',label:'開口資料'}},evidence:{state:'reference',label:'参照資料'}});
  const r=prepareTenantServiceReferenceAuthoringSaveV1(state(s),session(s),d);
  expect(r).toMatchObject({ok:true,readout:{state:'reference-only',approval:'not-assessed',connection:'not-designed',capacity:'not-assessed'}});expect(state(s).links).toBeUndefined();
 });
 it('utility cannot target GVFR, exhaust cannot alias general return, explicit general-return record can only choose mount ID',()=>{
  const s=scene(),a=session(s),d=input();
  expect(makeServiceDraftLink(a,{...d,targetKind:'gvfr-mount-reference',targetId:'mount'},s)).toBeNull();
  expect(makeServiceDraftLink(a,{...d,sourceKind:'air-return-handoff',sourceId:'exhaust',targetKind:'gvfr-mount-reference',targetId:'mount'},s)).toBeNull();
  const air:TenantAirReturnHandoffReferenceV1={schemaVersion:1,id:'return-a',tenantId:'tenant',levelId:level.id,kind:'general-air-return',location:{x:4,y:0,flM:2.5},owner:'shared',evidence:source};
  const x=scene({airReturnHandoffs:[air]});
  expect(makeServiceDraftLink(session(x),{...d,sourceKind:'air-return-handoff',sourceId:air.id,targetKind:'opening-location-reference'},x)).toBeNull();
  expect(makeServiceDraftLink(session(x),{...d,sourceKind:'air-return-handoff',sourceId:air.id,targetKind:'gvfr-mount-reference',targetId:'mount'},x)).toMatchObject({source:{kind:'air-return-handoff',handoffId:air.id},target:{kind:'gvfr-mount-reference',mountId:'mount'}});
 });
 it('stale card keeps original stored exact IDs and explicitly says no rebind, owner claims reference, not approval',()=>{
  const r=captured(),s=scene({openings:[]}),row=inspectTenantServiceReferenceLinkV1(r.link,s);
  const html=renderToStaticMarkup(<TenantServiceReferenceReadoutCard link={r.link} row={row}/>);
  for(const t of ['data-state="stale"','旧参照・再確認','water','o1','w1','元の参照を保持','再関連付けは行いません','取付・接続未設計','容量未評価','法令・貸主承認未判定','設備穴ではない'])expect(html).toContain(t);
 });
 it('stored row is compact by default and explicit draft result may start expanded without deleting details',()=>{
  const r=captured();
  const closed=renderToStaticMarkup(<TenantServiceReferenceReadoutCard link={r.link} row={r.readout}/>);
  expect(closed).toContain('data-role="tenant-service-reference-detail"');expect(closed).not.toContain(' open=""');
  expect(closed).toContain('参照詳細（所有・根拠・確認事項）');expect(closed).toContain('記録の根拠');expect(closed).toContain('容量未評価');
  const expanded=renderToStaticMarkup(<TenantServiceReferenceReadoutCard link={r.link} row={r.readout} expandedByDefault/>);
  expect(expanded).toContain(' open=""');expect(expanded).toContain('対象の根拠');
 });
 it('six-row page stable indices and explicit review filter only on >6 rows, no hidden omitted data',()=>{
  const r=captured(),before=JSON.stringify(r.readout);
  const rows=Array.from({length:13},(_,i)=>({...r.readout,linkId:'link-'+i,state:i%3===0?'reference-only' as const:'stale' as const}));
  const first=tenantServiceReferencePage(rows,'all',0);expect(first.entries.map(v=>v.index)).toEqual([0,1,2,3,4,5]);expect(first.pages).toBe(3);expect(first.total).toBe(13);
  const review=tenantServiceReferencePage(rows,'review',99);expect(review.total).toBe(8);expect(review.page).toBe(1);expect(review.entries.map(v=>v.index)).toEqual([10,11]);
  expect(tenantServiceReferencePage(rows.slice(0,3),'review',0)).toMatchObject({effective:'all',total:3});
  expect(JSON.stringify(r.readout)).toBe(before);
 });
 it('save request exists only for exact current verified raw+captured preview and explicit save callback availability',()=>{
  const s=scene(),st=state(s),a=session(s),d=input(),check=verifyTenantServiceDraftV1(st,a,d);
  const before=JSON.stringify([st,d,check]);expect(check.kind).toBe('ok');
  expect(tenantServiceSaveRequestV1(st,a,d,check,false,false)).toBeNull();
  expect(tenantServiceSaveRequestV1(st,a,d,check,true,true)).toBeNull();
  expect(tenantServiceSaveRequestV1(st,a,d,null,true,false)).toBeNull();
  expect(tenantServiceSaveRequestV1({...st,readOnly:true},a,d,check,true,false)).toBeNull();
  expect(tenantServiceSaveRequestV1({...st,scene:{...s,walls:[{...wall,end:{x:8.0001,y:0}}]}},a,d,check,true,false)).toBeNull();
  expect(tenantServiceSaveRequestV1(st,a,{...d,linkEvidence:{...d.linkEvidence,label:'変更'}},check,true,false)).toBeNull();
  const req=tenantServiceSaveRequestV1(st,a,d,check,true,false);expect(req).toMatchObject({session:a,rawDraft:{fingerprint:null,id:a.linkId},checkedLink:{id:a.linkId}});
  expect(req?.checkedLink.fingerprint).not.toBeNull();expect(JSON.stringify([st,d,check])).toBe(before);
 });
 it('unverified wrong-host and unknown draft never yield save request; initial markup does not show a save action',()=>{
  const s=scene(),st=state(s),a=session(s),d={...input(),hostWallId:'not-found'},check=verifyTenantServiceDraftV1(st,a,d);
  expect(check.kind).toBe('fail');expect(tenantServiceSaveRequestV1(st,a,d,check,true,false)).toBeNull();
  const d2={...input(),sourceOwner:'unknown' as const},check2=verifyTenantServiceDraftV1(st,a,d2);expect(check2.kind).toBe('fail');
  expect(tenantServiceSaveRequestV1(st,a,d2,check2,true,false)).toBeNull();
  const html=renderToStaticMarkup(<TenantServiceReferencePanel state={st} onSave={async()=>({ok:true,linkId:'link-a'})}/>);
  expect(html).not.toContain('参考記録として保存（接続未設計）');
 });
 it('mobile undo guidance appears only for confirmed success notice and is text, never history action',()=>{
  expect(renderToStaticMarkup(<TenantServiceSaveNotice notice=""/>)).toBe('');
  const failed=renderToStaticMarkup(<TenantServiceSaveNotice notice="保存結果を確認できません。"/>);
  expect(failed).not.toContain('tenant-service-mobile-undo-hint');
  const saved=renderToStaticMarkup(<TenantServiceSaveNotice notice="参考記録を保存しました（接続未設計）。元に戻すで取り消せます。"/>);
  expect(saved).toContain('role="status"');expect(saved).toContain('編集パネルを閉じ');expect(saved).toContain('画面上部の「元に戻す」');expect(saved).not.toContain('<button');
 });
 it('known exact reference and unknown are distinct and text escaped; no capacity values or approve button',()=>{
  const r=captured();const exact=renderToStaticMarkup(<TenantServiceReferenceReadoutCard link={r.link} row={r.readout}/>);
  expect(exact).toContain('参照ID・資料一致（参考）');expect(exact).toContain('容量未評価');expect(exact).not.toContain('data-state="unknown"');
  const s=scene(),c=s.context!;c.utilityHandoffs[0].location=null;
  const person={...input(),sourceOwner:'unknown' as const,linkEvidence:{state:'reference' as const,label:'<資料>',documentRef:'',recordedOn:''}};
  const d=makeServiceDraftLink(session(s),person,s)!;const v=prepareTenantServiceReferenceLinkV1(d,s);if(!v.ok)throw Error(v.issue);
  const html=renderToStaticMarkup(<TenantServiceReferenceReadoutCard link={v.link} row={v.readout}/>);
  for(const t of ['data-state="unknown"','引渡し位置未確認','引渡し所有未確認','&lt;資料&gt;','容量未評価'])expect(html).toContain(t);
  expect(html).not.toContain('<資料>');expect(html).not.toContain('<button');
 });
});

describe('Facility service reference CSV public action',()=>{
 it('collapsed panel hides export; detached action is available for read-only source-only records and excludes draft, authoring and price',()=>{
  const st={...state(),readOnly:true};
  expect(renderToStaticMarkup(<TenantServiceReferencePanel state={st}/>)).not.toContain('tenant-service-audit-csv');
  const html=renderToStaticMarkup(<TenantServiceAuditCsvAction state={st}/>);
  expect(html).toContain('設備照合表CSV（参考）');expect(html).toContain('data-admission="ready"');expect(html).not.toContain(' disabled=""');
  expect(renderToStaticMarkup(<TenantServiceAuditCsvAction state={st} pending/>)).toContain(' disabled=""');
 });
 it('rebuilds exact all-record bytes, including stale saved links, with no source update or authoring callback',async()=>{
  const s=scene(),r=captured(s),changed={...s,openings:[]};const st={...state(changed),readOnly:true,links:[r.link]};
  const before=JSON.stringify(st),calls:{blob:Blob;name:string}[]=[];
  const expected=buildTenantServiceReferenceAuditCsv(st.scene,st.links);
  expect(expected.ok).toBe(true);
  const result=downloadTenantServiceAuditCsv(st,(blob,name)=>calls.push({blob,name}));
  expect(result).toEqual(expected);expect(calls).toHaveLength(1);expect(calls[0].name).toBe('tenant-service-reference-audit.csv');
  expect(calls[0].blob.type).toBe('text/csv;charset=utf-8');
  if(!expected.ok)throw Error(expected.issue);
  expect(Array.from(new Uint8Array(await calls[0].blob.arrayBuffer()))).toEqual(Array.from(new TextEncoder().encode(expected.csv)));
  expect(expected.csv).toContain('stale');expect(JSON.stringify(st)).toBe(before);
 });
 it('holds malformed or no-reference sources with no file; same action rechecks latest scope',()=>{
  const bad={...state(),links:[{schemaVersion:1}]},save=()=>{throw Error('must not download');};
  const html=renderToStaticMarkup(<TenantServiceAuditCsvAction state={bad}/>);
  expect(html).toContain(' disabled=""');expect(html).toContain('CSV確認保留：');
  expect(downloadTenantServiceAuditCsv(bad,save).ok).toBe(false);
  expect(downloadTenantServiceAuditCsv(state(scene({context:undefined})),save).ok).toBe(false);
  expect(downloadTenantServiceAuditCsv(state(scene({activeLevelId:'unknown-level'})),save).ok).toBe(false);
 });
});
