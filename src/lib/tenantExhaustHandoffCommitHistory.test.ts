import {describe,it,expect} from 'vitest';
import type {Level,TenantContextV1,TenantEvidenceV1,TenantFrontageLayoutV1,Point,Wall} from '../types';
import {createInitialDocument} from './storage';
import {prepareTenantServiceReferenceLinkV1,type TenantServiceReferenceLinkV1} from './tenantServiceReferenceCoordinationV1';
import {beginTenantExhaustHandoff,prepareTenantExhaustHandoff,type TenantExhaustHandoffState,type TenantExhaustHandoffDraft} from './tenantExhaustHandoffAuthoringV1';
const evidence:TenantEvidenceV1={state:'reference',label:'合成施設資料（実施設ではない）',documentRef:'QA-FACILITY-EXHAUST-A'};
const level:Level={id:'l-a',name:'参考階',height:2.8,elevation:1.2345,locked:false};
const wall:Wall={id:'wall-a',name:'登録壁',levelId:level.id,start:{x:0,y:0},end:{x:8,y:0},thickness:.12,height:2.8,baseOffset:0,phase:'existing',locked:false};
function make(points:Point[]=[{x:0,y:0},{x:8,y:0},{x:8,y:12},{x:0,y:12}]){
 const d=createInitialDocument(),vertices=points.map((v,i)=>({...v,id:'v'+i}));
 const context:TenantContextV1={schemaVersion:1,coordinateUnit:'m',mode:'commercial-tenant',id:'tenant-a',levelId:level.id,facilityName:'合成施設',unitName:'合成区画',evidence,vertices,
  edges:vertices.map((v,i)=>({id:'e'+i,startVertexId:v.id,endVertexId:vertices[(i+1)%vertices.length].id,role:i===0?'mall-front':'party-wall',owner:i===0?'tenant':'unknown',evidence})),primaryFrontEdgeId:'e0',commonAreas:[],fixedReferences:[],heightLimits:[],
  utilityHandoffs:[{id:'water-a',name:'給水資料',kind:'water',location:{x:1,y:1,flM:.1},capacity:null,evidence}]};
 const layout:TenantFrontageLayoutV1={schemaVersion:1,coordinateUnit:'mm',id:'layout-a',tenantId:context.id,levelId:level.id,edgeId:'e0',heightMm:2600,evidence,elements:[{id:'entrance-a',kind:'entrance',rect:{startStationMm:100,endStationMm:1500,bottomFlMm:0,topFlMm:2100},evidence}]};
 d.project={...d.project,id:'project-a',tenantContext:context,tenantFrontageLayouts:[layout]};d.levels=[{...level}];d.walls=[wall];d.openings=[];d.ceilings=[];
 const link:TenantServiceReferenceLinkV1={schemaVersion:1,id:'link-water',projectId:d.project.id,tenantId:context.id,levelId:level.id,evidence,fingerprint:null,source:{kind:'utility-handoff',handoffId:'water-a',utilityKind:'water',owner:'landlord'},target:{kind:'wall-location-reference',wallId:wall.id,owner:'tenant',evidence}};
 const captured=prepareTenantServiceReferenceLinkV1(link,{projectId:d.project.id,context,activeLevelId:level.id,levels:d.levels,walls:d.walls,openings:d.openings,ceilings:d.ceilings,airReturnHandoffs:undefined,ventilationMountReferences:undefined});if(!captured.ok)throw Error(captured.issue);
 d.project.tenantServiceReferenceLinksV1=[captured.link,{...link,id:'stale-link',fingerprint:'old-capture',source:{kind:'utility-handoff',handoffId:'old-missing-source',utilityKind:'exhaust',owner:'unknown'}}];
 d.project.tenantAirReturnHandoffReferencesV1=[{schemaVersion:1,id:'return-a',tenantId:context.id,levelId:level.id,kind:'general-air-return',location:{x:2,y:2,flM:2.45},owner:'shared',evidence}];
 const state:TenantExhaustHandoffState={source:d,activeLevelId:level.id,readOnly:false};
 return {d,state,context,layout};
}
const draft:TenantExhaustHandoffDraft={name:'排気 引渡し資料',xMm:'4000.1',yMm:'12000',flMm:'2450.1',sourceLabel:'合成施設排気図',sourceRef:'QA-E-01 rev A',recordedOn:''};
function begin(s:TenantExhaustHandoffState,id='exhaust-new'){const r=beginTenantExhaustHandoff(s,id);expect(r.ok).toBe(true);if(!r.ok)throw Error(r.issue);return r.session;}
function prep(s:TenantExhaustHandoffState,d=draft){const r=prepareTenantExhaustHandoff(s,begin(s),d);expect(r.ok).toBe(true);if(!r.ok)throw Error(r.issue);return r;}
import {historyReducer,historyStateFromDocument} from '../App';
function historyFixture(){
 const {d}=make(),initial=historyStateFromDocument(d),fresh={source:initial,activeLevelId:level.id,readOnly:false},session=begin(fresh),prepared=prep(fresh);
 const h0={present:initial,past:[],future:[],lastKey:null,lastTime:0};
 const action={type:'commitTenantExhaustHandoff' as const,requestId:1,expectedHistory:h0,activeLevelId:level.id,readOnly:false,session,rawDraft:draft,checkedHandoff:prepared.handoff};
 return {initial,h0,action,prepared};
}
describe('append-only exhaust handoff App history CAS',()=>{
 it('one keyless metadata-only append, exact old geometry/price/link records, Undo and Redo',()=>{
   const {initial,h0,action,prepared}=historyFixture(),before=JSON.stringify(initial),h1=historyReducer(h0,action);
   expect(h1.exhaustHandoffReceipt).toEqual({requestId:1,result:{ok:true,handoffId:'exhaust-new'}});
   expect(h1.past).toEqual([initial]);expect(h1.future).toEqual([]);expect(h1.lastKey).toBeNull();expect(h1.lastTime).toBe(0);
   expect(h1.present.project).toEqual({...initial.project,...prepared.projectPatch});
   for(const key of ['levels','walls','openings','ceilings','fixtures','fixtureTypes','zones','obstacles','materials','assets','underlays','verticalConnections','viewSettings']as const)expect(h1.present[key]).toBe(initial[key]);
   expect(h1.present.project.tenantServiceReferenceLinksV1).toBe(initial.project.tenantServiceReferenceLinksV1);
   expect(h1.present.project.tenantFrontageLayouts).toBe(initial.project.tenantFrontageLayouts);
   expect(h1.present.project.budgetYen).toBe(initial.project.budgetYen);
   expect(JSON.stringify(initial)).toBe(before);expect(Object.hasOwn(h1.present,'exhaustHandoffReceipt')).toBe(false);
   const undo=historyReducer(h1,{type:'undo'});expect(undo.present).toBe(initial);expect(undo.exhaustHandoffReceipt).toBe(h1.exhaustHandoffReceipt);
   const redo=historyReducer(undo,{type:'redo'});expect(redo.present).toBe(h1.present);
   expect(redo.present.project.tenantContext?.utilityHandoffs).toEqual([...initial.project.tenantContext!.utilityHandoffs,prepared.handoff]);
 });
 it('strict history identity rejects queue replay, ordinary competing edits and Undo restoring same present identity',()=>{
   const {initial,h0,action}=historyFixture(),h1=historyReducer(h0,action);
   const replay=historyReducer(h1,{...action,requestId:2});
   expect(replay.present).toBe(h1.present);expect(replay.past).toBe(h1.past);expect(replay.exhaustHandoffReceipt).toEqual({requestId:2,result:{ok:false,issue:'stale-session'}});
   const changed=historyReducer(h0,{type:'commit',next:{...initial,project:{...initial.project,notes:'別編集'}}});
   const stale=historyReducer(changed,action);expect(stale.present).toBe(changed.present);expect(stale.past).toBe(changed.past);
   const undo=historyReducer(h1,{type:'undo'});expect(undo.present).toBe(initial);
   const revoked=historyReducer(undo,action);expect(revoked.present).toBe(initial);expect(revoked.past).toBe(undo.past);expect(revoked.future).toBe(undo.future);expect(revoked.exhaustHandoffReceipt?.result).toEqual({ok:false,issue:'stale-session'});
 });
 it('read-only, wrong level, forged preview and stale source cannot append even with fresh reducer identity',()=>{
   const {initial,h0,action}=historyFixture();
   for(const bad of [{...action,readOnly:true},{...action,activeLevelId:'other'},{...action,checkedHandoff:{...action.checkedHandoff,capacity:{value:10,unit:'m3/h'}}}]){
    const result=historyReducer(h0,bad);expect(result.present).toBe(initial);expect(result.past).toBe(h0.past);expect(result.exhaustHandoffReceipt?.result.ok).toBe(false);
   }
   const locked={...h0,present:{...initial,levels:initial.levels.map(l=>({...l,locked:true}))}};
   const result=historyReducer(locked,{...action,expectedHistory:locked});expect(result.present).toBe(locked.present);expect(result.exhaustHandoffReceipt?.result).toEqual({ok:false,issue:'locked-level'});
 });
 it('retains existing service and NKB receipts, and retains new ephemeral receipt through ordinary action',()=>{
   const {h0,action}=historyFixture();
   const service={requestId:10,result:{ok:true as const,linkId:'link-water'}},nkb={requestId:20,ok:true,fixtureId:'fixture-a'};
   const withPrior={...h0,tenantServiceReferenceReceipt:service,nkbTrialReceipt:nkb};
   const h1=historyReducer(withPrior,{...action,expectedHistory:withPrior});expect(h1.tenantServiceReferenceReceipt).toBe(service);expect(h1.nkbTrialReceipt).toBe(nkb);
   const changed=historyReducer(h1,{type:'commit',next:{...h1.present,project:{...h1.present.project,notes:'別編集'}}});
   expect(changed.exhaustHandoffReceipt).toBe(h1.exhaustHandoffReceipt);expect(changed.tenantServiceReferenceReceipt).toBe(service);expect(changed.nkbTrialReceipt).toBe(nkb);
 });
});
