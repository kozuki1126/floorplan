import {describe,it,expect} from 'vitest';
import type {Level,TenantContextV1,TenantEvidenceV1,TenantFrontageLayoutV1,Point,Wall} from '../types';
import {createInitialDocument} from './storage';
import {prepareTenantServiceReferenceLinkV1,type TenantServiceReferenceLinkV1} from './tenantServiceReferenceCoordinationV1';
import {beginTenantUtilityReference,prepareTenantUtilityReference,type TenantUtilityReferenceState,type TenantUtilityReferenceDraft} from './tenantUtilityReferenceAuthoringV1';
const evidence:TenantEvidenceV1={state:'reference',label:'合成施設資料（実施設ではない）',documentRef:'QA-FACILITY-EXHAUST-A'};
const level:Level={id:'l-a',name:'参考階',height:2.8,elevation:1.2345,locked:false};
const wall:Wall={id:'wall-a',name:'登録壁',levelId:level.id,start:{x:0,y:0},end:{x:8,y:0},thickness:.12,height:2.8,baseOffset:0,phase:'existing',locked:false};
function make(points:Point[]=[{x:0,y:0},{x:8,y:0},{x:8,y:12},{x:0,y:12}]){
 const d=createInitialDocument(),vertices=points.map((v,i)=>({...v,id:'v'+i}));
 const context:TenantContextV1={schemaVersion:1,coordinateUnit:'m',mode:'commercial-tenant',id:'tenant-a',levelId:level.id,facilityName:'合成施設',unitName:'合成区画',evidence,vertices,
  edges:vertices.map((v,i)=>({id:'e'+i,startVertexId:v.id,endVertexId:vertices[(i+1)%vertices.length].id,role:i===0?'mall-front':'party-wall',owner:i===0?'tenant':'unknown',evidence})),primaryFrontEdgeId:'e0',commonAreas:[],fixedReferences:[],heightLimits:[],
  utilityHandoffs:[{id:'water-a',name:'給水資料',kind:'water',location:{x:1,y:1,flM:.1},capacity:null,evidence},{id:'exhaust-a',name:'排気資料',kind:'exhaust',location:{x:3,y:3,flM:2.3},capacity:null,evidence}]};
 const layout:TenantFrontageLayoutV1={schemaVersion:1,coordinateUnit:'mm',id:'layout-a',tenantId:context.id,levelId:level.id,edgeId:'e0',heightMm:2600,evidence,elements:[{id:'entrance-a',kind:'entrance',rect:{startStationMm:100,endStationMm:1500,bottomFlMm:0,topFlMm:2100},evidence}]};
 d.project={...d.project,id:'project-a',tenantContext:context,tenantFrontageLayouts:[layout]};d.levels=[{...level}];d.walls=[wall];d.openings=[];d.ceilings=[];
 const link:TenantServiceReferenceLinkV1={schemaVersion:1,id:'link-water',projectId:d.project.id,tenantId:context.id,levelId:level.id,evidence,fingerprint:null,source:{kind:'utility-handoff',handoffId:'water-a',utilityKind:'water',owner:'landlord'},target:{kind:'wall-location-reference',wallId:wall.id,owner:'tenant',evidence}};
 const captured=prepareTenantServiceReferenceLinkV1(link,{projectId:d.project.id,context,activeLevelId:level.id,levels:d.levels,walls:d.walls,openings:d.openings,ceilings:d.ceilings,airReturnHandoffs:undefined,ventilationMountReferences:undefined});if(!captured.ok)throw Error(captured.issue);
 d.project.tenantServiceReferenceLinksV1=[captured.link,{...link,id:'stale-link',fingerprint:'old-capture',source:{kind:'utility-handoff',handoffId:'old-missing-source',utilityKind:'exhaust',owner:'unknown'}}];
 d.project.tenantAirReturnHandoffReferencesV1=[{schemaVersion:1,id:'return-a',tenantId:context.id,levelId:level.id,kind:'general-air-return',location:{x:2,y:2,flM:2.45},owner:'shared',evidence}];
 const state:TenantUtilityReferenceState={source:d,activeLevelId:level.id,readOnly:false};
 return {d,state,context,layout};
}
const draft:TenantUtilityReferenceDraft={name:'電気 引渡し資料',kind:'power',locationMode:'documented',xMm:'4000.1',yMm:'12000',flMm:'2000.1',capacityMode:'documented',capacityValue:'0',capacityUnit:'kW',sourceLabel:'合成施設設備資料',sourceRef:'QA-U-01 rev A',recordedOn:''};
const noLocation={locationMode:'unknown',xMm:'',yMm:'',flMm:''}as const,noCapacity={capacityMode:'unknown',capacityValue:'',capacityUnit:''}as const;
function begin(s:TenantUtilityReferenceState,id='utility-new'){const r=beginTenantUtilityReference(s,id);expect(r.ok).toBe(true);if(!r.ok)throw Error(r.issue);return r.session;}
function prep(s:TenantUtilityReferenceState,d=draft){const r=prepareTenantUtilityReference(s,begin(s),d);expect(r.ok).toBe(true);if(!r.ok)throw Error(r.issue);return r;}

import {historyReducer,historyStateFromDocument} from '../App';
import {beginTenantFixedReference,prepareTenantFixedReference,type TenantFixedReferenceDraft} from './tenantFixedReferenceAuthoringV1';
function fixture(mode:'known'|'unknown'='known'){
 const {d}=make(),initial=historyStateFromDocument(d),fresh={source:initial,activeLevelId:level.id,readOnly:false};const rawDraft=mode==='known'?draft:{...draft,...noLocation,...noCapacity},session=begin(fresh),prepared=prep(fresh,rawDraft);
 const h0={present:initial,past:[],future:[],lastKey:null,lastTime:0};
 const action={type:'commitTenantUtilityReference' as const,requestId:1,expectedHistory:h0,activeLevelId:level.id,readOnly:false,session,rawDraft,checkedHandoff:prepared.handoff};
 return {initial,h0,action,prepared};
}
describe('non-exhaust utility App transaction CAS and exact history',()=>{
 it('known/unknown add one source row with local FL/zero or null, one Undo, exact Redo, no geometry/price',()=>{
  for(const mode of ['known','unknown']as const){
   const {initial,h0,action,prepared}=fixture(mode),before=JSON.stringify(initial),h1=historyReducer(h0,action);
   expect(h1.utilityReferenceReceipt).toEqual({requestId:1,result:{ok:true,handoffId:'utility-new'}});
   expect(h1.past).toEqual([initial]);expect(h1.future).toEqual([]);expect(h1.lastKey).toBeNull();expect(h1.lastTime).toBe(0);expect(h1.present.project).toEqual({...initial.project,...prepared.projectPatch});
   for(const k of ['levels','walls','openings','ceilings','fixtures','fixtureTypes','zones','obstacles','materials','assets','underlays','verticalConnections','viewSettings']as const)expect(h1.present[k]).toBe(initial[k]);
   expect(h1.present.project.budgetYen).toBe(initial.project.budgetYen);expect(h1.present.project.tenantServiceReferenceLinksV1).toBe(initial.project.tenantServiceReferenceLinksV1);expect(h1.present.project.tenantAirReturnHandoffReferencesV1).toBe(initial.project.tenantAirReturnHandoffReferencesV1);
   const row=h1.present.project.tenantContext!.utilityHandoffs.at(-1);expect(row?.location?.flM??null).toBe(mode==='known'?2.0001:null);expect(row?.capacity?.value??null).toBe(mode==='known'?0:null);expect('owner'in row!).toBe(false);
   expect(JSON.stringify(initial)).toBe(before);expect(Object.hasOwn(h1.present,'utilityReferenceReceipt')).toBe(false);
   const undo=historyReducer(h1,{type:'undo'});expect(undo.present).toBe(initial);expect(undo.utilityReferenceReceipt).toBe(h1.utilityReferenceReceipt);
   const redo=historyReducer(undo,{type:'redo'});expect(redo.present).toBe(h1.present);expect(redo.present.project.tenantContext?.utilityHandoffs).toEqual([...initial.project.tenantContext!.utilityHandoffs,prepared.handoff]);
  }
 });
 it('queued replay, competing edit and undo returning same present all reject stale history',()=>{
  const {initial,h0,action}=fixture(),h1=historyReducer(h0,action);
  const replay=historyReducer(h1,{...action,requestId:2});expect(replay.present).toBe(h1.present);expect(replay.past).toBe(h1.past);expect(replay.utilityReferenceReceipt?.result).toEqual({ok:false,issue:'stale-session'});
  const changed=historyReducer(h0,{type:'commit',next:{...initial,project:{...initial.project,notes:'別編集'}}});const stale=historyReducer(changed,action);expect(stale.present).toBe(changed.present);expect(stale.past).toBe(changed.past);
  const undo=historyReducer(h1,{type:'undo'});expect(undo.present).toBe(initial);const rejected=historyReducer(undo,action);expect(rejected.present).toBe(initial);expect(rejected.past).toBe(undo.past);expect(rejected.future).toBe(undo.future);expect(rejected.utilityReferenceReceipt?.result).toEqual({ok:false,issue:'stale-session'});
 });
 it('readonly/wrong floor/forged capacity and locked source rejected',()=>{
  const {initial,h0,action}=fixture();
  for(const bad of [{...action,readOnly:true},{...action,activeLevelId:'other'},{...action,checkedHandoff:{...action.checkedHandoff,capacity:null}}]){
   const result=historyReducer(h0,bad);expect(result.present).toBe(initial);expect(result.past).toBe(h0.past);expect(result.utilityReferenceReceipt?.result.ok).toBe(false);
  }
  const locked={...h0,present:{...initial,levels:initial.levels.map(l=>({...l,locked:true}))}};
  const result=historyReducer(locked,{...action,expectedHistory:locked});expect(result.present).toBe(locked.present);expect(result.utilityReferenceReceipt?.result).toEqual({ok:false,issue:'locked-level'});
 });
 it('retains all existing receipts and survives separate fixed-reference transaction and ordinary edit',()=>{
  const {h0,action}=fixture();
  const service={requestId:10,result:{ok:true as const,linkId:'link-water'}},nkb={requestId:20,ok:true,fixtureId:'fixture-a'},exhaust={requestId:30,result:{ok:true as const,handoffId:'exhaust-a'}},height={requestId:40,result:{ok:true as const,referenceId:'old-height'}},fixed={requestId:50,result:{ok:true as const,referenceId:'old-fixed'}};
  const prior={...h0,tenantServiceReferenceReceipt:service,nkbTrialReceipt:nkb,exhaustHandoffReceipt:exhaust,heightLimitReceipt:height,fixedReferenceReceipt:fixed};
  const h1=historyReducer(prior,{...action,expectedHistory:prior});expect(h1.tenantServiceReferenceReceipt).toBe(service);expect(h1.nkbTrialReceipt).toBe(nkb);expect(h1.exhaustHandoffReceipt).toBe(exhaust);expect(h1.heightLimitReceipt).toBe(height);expect(h1.fixedReferenceReceipt).toBe(fixed);
  const changed=historyReducer(h1,{type:'commit',next:{...h1.present,project:{...h1.present.project,notes:'別編集'}}});expect(changed.utilityReferenceReceipt).toBe(h1.utilityReferenceReceipt);
  const fs={source:changed.present,activeLevelId:level.id,readOnly:false},fb=beginTenantFixedReference(fs,'fixed-after-utility');if(!fb.ok)throw Error(fb.issue);
  const fd:TenantFixedReferenceDraft={name:'合成固定参照',kind:'column',owner:'landlord',xMm:'3000',yMm:'3000',widthMm:'1000',depthMm:'1000',extentMode:'unknown',bottomFlMm:'',topFlMm:'',sourceLabel:'合成施設資料',sourceRef:'QA-F-02',recordedOn:''};
  const fp=prepareTenantFixedReference(fs,fb.session,fd);if(!fp.ok)throw Error(fp.issue);
  const h2=historyReducer(changed,{type:'commitTenantFixedReference',requestId:51,expectedHistory:changed,activeLevelId:level.id,readOnly:false,session:fb.session,rawDraft:fd,checkedReference:fp.reference});
  expect(h2.fixedReferenceReceipt?.result).toEqual({ok:true,referenceId:'fixed-after-utility'});expect(h2.utilityReferenceReceipt).toBe(h1.utilityReferenceReceipt);expect(h2.present.project.tenantContext!.utilityHandoffs).toEqual(changed.present.project.tenantContext!.utilityHandoffs);
 });
});
