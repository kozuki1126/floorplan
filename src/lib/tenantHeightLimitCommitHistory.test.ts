import {describe,it,expect} from 'vitest';
import type {Fixture,Level,Point,TenantContextV1,TenantEvidenceV1,Wall} from '../types';
import {createInitialDocument} from './storage';
import {prepareTenantServiceReferenceLinkV1,type TenantServiceReferenceLinkV1} from './tenantServiceReferenceCoordinationV1';
import {beginTenantHeightLimit,prepareTenantHeightLimit,type TenantHeightLimitState,type TenantHeightLimitDraft} from './tenantHeightLimitAuthoringV1';
const evidence:TenantEvidenceV1={state:'reference',label:'合成施設資料・未承認',documentRef:'QA-H-01'};
const level:Level={id:'floor2',name:'2F',height:2.8,elevation:4.2,locked:false},other:Level={id:'floor1',name:'1F',height:2.8,elevation:0,locked:false};
const rect=(x:number,y:number,w:number,d:number):Point[]=>[{x,y},{x:x+w,y},{x:x+w,y:y+d},{x,y:y+d}];
const wall:Wall={id:'wall-a',name:'参考壁',levelId:level.id,start:{x:0,y:0},end:{x:8,y:0},thickness:.12,height:2.8,baseOffset:0,phase:'existing',locked:false};
const fixture:Fixture={id:'fixture-a',name:'高さQA什器',kind:'custom',levelId:level.id,x:1.5,y:1.2,width:.8,depth:.5,height:2.4,rotation:0,color:'#777777',locked:false,phase:'new',placementMode:'floor'};
function setup(points=rect(0,0,8,12)){
 const d=createInitialDocument(),vertices=points.map((p,i)=>({...p,id:'v'+i}));
 const context:TenantContextV1={schemaVersion:1,coordinateUnit:'m',mode:'commercial-tenant',id:'tenant-a',levelId:level.id,facilityName:'合成施設',unitName:'合成区画',evidence,vertices,
 edges:vertices.map((v,i)=>({id:'e'+i,startVertexId:v.id,endVertexId:vertices[(i+1)%vertices.length].id,role:i===0?'mall-front':'party-wall',owner:'tenant',evidence})),primaryFrontEdgeId:'e0',commonAreas:[],fixedReferences:[],
 heightLimits:[{id:'old-height',name:'別位置の高さ資料',polygon:rect(5,5,1,1),maxFlM:null,evidence}],utilityHandoffs:[{id:'water-a',name:'給水資料',kind:'water',location:{x:.1,y:.1,flM:.1},capacity:null,evidence}]};
 d.project={...d.project,id:'project-a',tenantContext:context,tenantFrontageLayouts:[]};
 d.levels=[level,other];d.walls=[wall];d.openings=[];d.ceilings=[];d.fixtures=[fixture];d.zones=[];d.obstacles=[];d.verticalConnections=[];d.underlays=[];
 const raw:TenantServiceReferenceLinkV1={schemaVersion:1,id:'link-a',projectId:d.project.id,tenantId:context.id,levelId:level.id,evidence,fingerprint:null,source:{kind:'utility-handoff',handoffId:'water-a',utilityKind:'water',owner:'landlord'},target:{kind:'wall-location-reference',wallId:wall.id,owner:'tenant',evidence}};
 const captured=prepareTenantServiceReferenceLinkV1(raw,{projectId:d.project.id,context,activeLevelId:level.id,levels:d.levels,walls:d.walls,openings:d.openings,ceilings:d.ceilings,airReturnHandoffs:undefined,ventilationMountReferences:undefined});if(!captured.ok)throw Error(captured.issue);
 d.project.tenantServiceReferenceLinksV1=[captured.link,{...raw,id:'stale-link',fingerprint:'old',source:{kind:'utility-handoff',handoffId:'obsolete-handoff',utilityKind:'exhaust',owner:'unknown'}}];
 const state:TenantHeightLimitState={source:d,activeLevelId:level.id,readOnly:false};return {d,state,context};
}
const draft:TenantHeightLimitDraft={name:'梁下参考上限',xMm:'1000.1',yMm:'1000',widthMm:'2000',depthMm:'1000.1',limitMode:'documented',maxFlMm:'2300.1',sourceLabel:'合成施設天井資料',sourceRef:'QA-C-01 rev A',recordedOn:''};
function begin(s:TenantHeightLimitState,id='height-new'){const r=beginTenantHeightLimit(s,id);if(!r.ok)throw Error(r.issue);return r.session;}
function prepare(s:TenantHeightLimitState,d=draft){const r=prepareTenantHeightLimit(s,begin(s),d);if(!r.ok)throw Error(r.issue);return r;}

import {historyReducer,historyStateFromDocument} from '../App';
import {beginTenantExhaustHandoff,prepareTenantExhaustHandoff,type TenantExhaustHandoffDraft} from './tenantExhaustHandoffAuthoringV1';
function historyFixture(limitMode:'documented'|'unknown'='documented'){
 const {d}=setup(),initial=historyStateFromDocument(d),fresh={source:initial,activeLevelId:level.id,readOnly:false};
 const rawDraft=limitMode==='documented'?draft:{...draft,limitMode,maxFlMm:''},session=begin(fresh),prepared=prepare(fresh,rawDraft);
 const h0={present:initial,past:[],future:[],lastKey:null,lastTime:0};
 const action={type:'commitTenantHeightLimit' as const,requestId:1,expectedHistory:h0,activeLevelId:level.id,readOnly:false,session,rawDraft,checkedReference:prepared.reference};
 return {initial,h0,action,prepared};
}
describe('partial height source App transaction CAS and exact history',()=>{
 it('known and unknown each append one metadata-only record, one keyless Undo and exact Redo',()=>{
  for(const limitMode of ['documented','unknown']as const){
   const {initial,h0,action,prepared}=historyFixture(limitMode),before=JSON.stringify(initial),h1=historyReducer(h0,action);
   expect(h1.heightLimitReceipt).toEqual({requestId:1,result:{ok:true,referenceId:'height-new'}});
   expect(h1.past).toEqual([initial]);expect(h1.future).toEqual([]);expect(h1.lastKey).toBeNull();expect(h1.lastTime).toBe(0);
   expect(h1.present.project).toEqual({...initial.project,...prepared.projectPatch});
   for(const k of ['levels','walls','openings','ceilings','fixtures','fixtureTypes','zones','obstacles','materials','assets','underlays','verticalConnections','viewSettings']as const)expect(h1.present[k]).toBe(initial[k]);
   expect(h1.present.project.budgetYen).toBe(initial.project.budgetYen);expect(h1.present.project.tenantServiceReferenceLinksV1).toBe(initial.project.tenantServiceReferenceLinksV1);
   expect(h1.present.project.tenantContext!.utilityHandoffs).toEqual(initial.project.tenantContext!.utilityHandoffs);expect(h1.present.project.tenantContext!.heightLimits.at(-1)?.maxFlM).toBe(limitMode==='documented'?2.3001:null);
   expect(JSON.stringify(initial)).toBe(before);expect(Object.hasOwn(h1.present,'heightLimitReceipt')).toBe(false);
   const undo=historyReducer(h1,{type:'undo'});expect(undo.present).toBe(initial);expect(undo.heightLimitReceipt).toBe(h1.heightLimitReceipt);
   const redo=historyReducer(undo,{type:'redo'});expect(redo.present).toBe(h1.present);expect(redo.present.project.tenantContext?.heightLimits).toEqual([...initial.project.tenantContext!.heightLimits,prepared.reference]);
  }
 });
 it('queued replay, competing edit and Undo restoring same present cannot use old CAS lease',()=>{
  const {initial,h0,action}=historyFixture(),h1=historyReducer(h0,action);
  const replay=historyReducer(h1,{...action,requestId:2});expect(replay.present).toBe(h1.present);expect(replay.past).toBe(h1.past);expect(replay.heightLimitReceipt).toEqual({requestId:2,result:{ok:false,issue:'stale-session'}});
  const changed=historyReducer(h0,{type:'commit',next:{...initial,project:{...initial.project,notes:'別編集'}}});
  const stale=historyReducer(changed,action);expect(stale.present).toBe(changed.present);expect(stale.past).toBe(changed.past);
  const undo=historyReducer(h1,{type:'undo'});expect(undo.present).toBe(initial);
  const rejected=historyReducer(undo,action);expect(rejected.present).toBe(initial);expect(rejected.past).toBe(undo.past);expect(rejected.future).toBe(undo.future);expect(rejected.heightLimitReceipt?.result).toEqual({ok:false,issue:'stale-session'});
 });
 it('readonly/wrong level/forged preview and fresh identity with locked source cannot append',()=>{
  const {initial,h0,action}=historyFixture();
  for(const bad of [{...action,readOnly:true},{...action,activeLevelId:'other'},{...action,checkedReference:{...action.checkedReference,maxFlM:null}}]){
   const result=historyReducer(h0,bad);expect(result.present).toBe(initial);expect(result.past).toBe(h0.past);expect(result.heightLimitReceipt?.result.ok).toBe(false);
  }
  const locked={...h0,present:{...initial,levels:initial.levels.map(l=>({...l,locked:true}))}};
  const result=historyReducer(locked,{...action,expectedHistory:locked});expect(result.present).toBe(locked.present);expect(result.heightLimitReceipt?.result).toEqual({ok:false,issue:'locked-level'});
 });
 it('existing service/NKB/exhaust receipts retained, new receipt survives ordinary and real independent exhaust transaction',()=>{
  const {h0,action}=historyFixture();
  const service={requestId:10,result:{ok:true as const,linkId:'link-a'}},nkb={requestId:20,ok:true,fixtureId:'fixture-a'},exhaust={requestId:30,result:{ok:true as const,handoffId:'old'}};
  const withPrior={...h0,tenantServiceReferenceReceipt:service,nkbTrialReceipt:nkb,exhaustHandoffReceipt:exhaust};
  const h1=historyReducer(withPrior,{...action,expectedHistory:withPrior});expect(h1.tenantServiceReferenceReceipt).toBe(service);expect(h1.nkbTrialReceipt).toBe(nkb);expect(h1.exhaustHandoffReceipt).toBe(exhaust);
  const changed=historyReducer(h1,{type:'commit',next:{...h1.present,project:{...h1.present.project,notes:'別編集'}}});expect(changed.heightLimitReceipt).toBe(h1.heightLimitReceipt);expect(changed.tenantServiceReferenceReceipt).toBe(service);expect(changed.nkbTrialReceipt).toBe(nkb);expect(changed.exhaustHandoffReceipt).toBe(exhaust);
  const es={source:changed.present,activeLevelId:level.id,readOnly:false},eb=beginTenantExhaustHandoff(es,'exhaust-after-height');if(!eb.ok)throw Error(eb.issue);
  const ed:TenantExhaustHandoffDraft={name:'合成排気',xMm:'4000',yMm:'12000',flMm:'2450.1',sourceLabel:'合成施設資料',sourceRef:'QA-E-02',recordedOn:''};
  const ep=prepareTenantExhaustHandoff(es,eb.session,ed);if(!ep.ok)throw Error(ep.issue);
  const h2=historyReducer(changed,{type:'commitTenantExhaustHandoff',requestId:31,expectedHistory:changed,activeLevelId:level.id,readOnly:false,session:eb.session,rawDraft:ed,checkedHandoff:ep.handoff});
  expect(h2.exhaustHandoffReceipt?.result).toEqual({ok:true,handoffId:'exhaust-after-height'});expect(h2.heightLimitReceipt).toBe(h1.heightLimitReceipt);expect(h2.present.project.tenantContext!.heightLimits).toEqual(changed.present.project.tenantContext!.heightLimits);
 });
});
