import {describe,it,expect} from 'vitest';
import type {Fixture,Level,Point,TenantContextV1,TenantEvidenceV1,Wall} from '../types';
import {createInitialDocument} from './storage';
import {prepareTenantServiceReferenceLinkV1,type TenantServiceReferenceLinkV1} from './tenantServiceReferenceCoordinationV1';
import {beginTenantFixedReference,prepareTenantFixedReference,type TenantFixedReferenceState,type TenantFixedReferenceDraft} from './tenantFixedReferenceAuthoringV1';
const evidence:TenantEvidenceV1={state:'reference',label:'合成施設資料・未承認',documentRef:'QA-H-01'};
const level:Level={id:'floor2',name:'2F',height:2.8,elevation:4.2,locked:false},other:Level={id:'floor1',name:'1F',height:2.8,elevation:0,locked:false};
const rect=(x:number,y:number,w:number,d:number):Point[]=>[{x,y},{x:x+w,y},{x:x+w,y:y+d},{x,y:y+d}];
const wall:Wall={id:'wall-a',name:'参考壁',levelId:level.id,start:{x:0,y:0},end:{x:8,y:0},thickness:.12,height:2.8,baseOffset:0,phase:'existing',locked:false};
const fixture:Fixture={id:'fixture-a',name:'高さQA什器',kind:'custom',levelId:level.id,x:1.5,y:1.2,width:.8,depth:.5,height:2.4,rotation:0,color:'#777777',locked:false,phase:'new',placementMode:'floor'};
function setup(points=rect(0,0,8,12)){
 const d=createInitialDocument(),vertices=points.map((p,i)=>({...p,id:'v'+i}));
 const context:TenantContextV1={schemaVersion:1,coordinateUnit:'m',mode:'commercial-tenant',id:'tenant-a',levelId:level.id,facilityName:'合成施設',unitName:'合成区画',evidence,vertices,
 edges:vertices.map((v,i)=>({id:'e'+i,startVertexId:v.id,endVertexId:vertices[(i+1)%vertices.length].id,role:i===0?'mall-front':'party-wall',owner:'tenant',evidence})),primaryFrontEdgeId:'e0',commonAreas:[],fixedReferences:[{id:'old-fixed',name:'既存柱資料',kind:'column',owner:'landlord',polygon:rect(5,5,1,1),bottomFlM:null,topFlM:null,evidence}],
 heightLimits:[{id:'old-height',name:'別位置の高さ資料',polygon:rect(5,5,1,1),maxFlM:null,evidence}],utilityHandoffs:[{id:'water-a',name:'給水資料',kind:'water',location:{x:.1,y:.1,flM:.1},capacity:null,evidence}]};
 d.project={...d.project,id:'project-a',tenantContext:context,tenantFrontageLayouts:[]};
 d.levels=[level,other];d.walls=[wall];d.openings=[];d.ceilings=[];d.fixtures=[fixture];d.zones=[];d.obstacles=[];d.verticalConnections=[];d.underlays=[];
 const raw:TenantServiceReferenceLinkV1={schemaVersion:1,id:'link-a',projectId:d.project.id,tenantId:context.id,levelId:level.id,evidence,fingerprint:null,source:{kind:'utility-handoff',handoffId:'water-a',utilityKind:'water',owner:'landlord'},target:{kind:'wall-location-reference',wallId:wall.id,owner:'tenant',evidence}};
 const captured=prepareTenantServiceReferenceLinkV1(raw,{projectId:d.project.id,context,activeLevelId:level.id,levels:d.levels,walls:d.walls,openings:d.openings,ceilings:d.ceilings,airReturnHandoffs:undefined,ventilationMountReferences:undefined});if(!captured.ok)throw Error(captured.issue);
 d.project.tenantServiceReferenceLinksV1=[captured.link,{...raw,id:'stale-link',fingerprint:'old',source:{kind:'utility-handoff',handoffId:'obsolete-handoff',utilityKind:'exhaust',owner:'unknown'}}];
 const state:TenantFixedReferenceState={source:d,activeLevelId:level.id,readOnly:false};return {d,state,context};
}
const draft:TenantFixedReferenceDraft={name:'既存梁参照',kind:'beam',owner:'landlord',xMm:'1000.1',yMm:'1000',widthMm:'2000',depthMm:'1000.1',extentMode:'documented',bottomFlMm:'2000.1',topFlMm:'2300.1',sourceLabel:'合成施設貸主構造資料',sourceRef:'QA-F-01 rev A',recordedOn:''};
function begin(s:TenantFixedReferenceState,id='fixed-new'){const r=beginTenantFixedReference(s,id);if(!r.ok)throw Error(r.issue);return r.session;}
function prepare(s:TenantFixedReferenceState,d=draft){const r=prepareTenantFixedReference(s,begin(s),d);if(!r.ok)throw Error(r.issue);return r;}

import {historyReducer,historyStateFromDocument} from '../App';
import {beginTenantHeightLimit,prepareTenantHeightLimit,type TenantHeightLimitDraft} from './tenantHeightLimitAuthoringV1';
function historyFixture(extentMode:'documented'|'unknown'='documented'){
 const {d}=setup(),initial=historyStateFromDocument(d),fresh={source:initial,activeLevelId:level.id,readOnly:false};
 const rawDraft=extentMode==='documented'?draft:{...draft,extentMode,bottomFlMm:'',topFlMm:''},session=begin(fresh),prepared=prepare(fresh,rawDraft);
 const h0={present:initial,past:[],future:[],lastKey:null,lastTime:0};
 const action={type:'commitTenantFixedReference' as const,requestId:1,expectedHistory:h0,activeLevelId:level.id,readOnly:false,session,rawDraft,checkedReference:prepared.reference};
 return {initial,h0,action,prepared};
}
describe('landlord fixed-reference App transaction CAS and exact history',()=>{
 it('known and unknown each append one reference, one keyless Undo and exact Redo; physical objects unchanged',()=>{
  for(const mode of ['documented','unknown']as const){
   const {initial,h0,action,prepared}=historyFixture(mode),before=JSON.stringify(initial),h1=historyReducer(h0,action);
   expect(h1.fixedReferenceReceipt).toEqual({requestId:1,result:{ok:true,referenceId:'fixed-new'}});
   expect(h1.past).toEqual([initial]);expect(h1.future).toEqual([]);expect(h1.lastKey).toBeNull();expect(h1.lastTime).toBe(0);
   expect(h1.present.project).toEqual({...initial.project,...prepared.projectPatch});
   for(const k of ['levels','walls','openings','ceilings','fixtures','fixtureTypes','zones','obstacles','materials','assets','underlays','verticalConnections','viewSettings']as const)expect(h1.present[k]).toBe(initial[k]);
   expect(h1.present.project.budgetYen).toBe(initial.project.budgetYen);expect(h1.present.project.tenantServiceReferenceLinksV1).toBe(initial.project.tenantServiceReferenceLinksV1);
   const row=h1.present.project.tenantContext!.fixedReferences.at(-1);expect(row?.owner).toBe('landlord');expect(row?.bottomFlM).toBe(mode==='documented'?2.0001:null);expect(row?.topFlM).toBe(mode==='documented'?2.3001:null);
   expect(JSON.stringify(initial)).toBe(before);expect(Object.hasOwn(h1.present,'fixedReferenceReceipt')).toBe(false);
   const undo=historyReducer(h1,{type:'undo'});expect(undo.present).toBe(initial);expect(undo.fixedReferenceReceipt).toBe(h1.fixedReferenceReceipt);
   const redo=historyReducer(undo,{type:'redo'});expect(redo.present).toBe(h1.present);expect(redo.present.project.tenantContext?.fixedReferences).toEqual([...initial.project.tenantContext!.fixedReferences,prepared.reference]);
  }
 });
 it('queued replay, competing edit and Undo to same present all reject old history lease',()=>{
  const {initial,h0,action}=historyFixture(),h1=historyReducer(h0,action);
  const replay=historyReducer(h1,{...action,requestId:2});expect(replay.present).toBe(h1.present);expect(replay.past).toBe(h1.past);expect(replay.fixedReferenceReceipt?.result).toEqual({ok:false,issue:'stale-session'});
  const changed=historyReducer(h0,{type:'commit',next:{...initial,project:{...initial.project,notes:'別編集'}}});const stale=historyReducer(changed,action);expect(stale.present).toBe(changed.present);expect(stale.past).toBe(changed.past);
  const undo=historyReducer(h1,{type:'undo'});expect(undo.present).toBe(initial);
  const rejected=historyReducer(undo,action);expect(rejected.present).toBe(initial);expect(rejected.past).toBe(undo.past);expect(rejected.future).toBe(undo.future);expect(rejected.fixedReferenceReceipt?.result).toEqual({ok:false,issue:'stale-session'});
 });
 it('readonly/wrong level/forged preview and fresh locked identity cannot append',()=>{
  const {initial,h0,action}=historyFixture();
  for(const bad of [{...action,readOnly:true},{...action,activeLevelId:'other'},{...action,checkedReference:{...action.checkedReference,bottomFlM:null}}]){
   const result=historyReducer(h0,bad);expect(result.present).toBe(initial);expect(result.past).toBe(h0.past);expect(result.fixedReferenceReceipt?.result.ok).toBe(false);
  }
  const locked={...h0,present:{...initial,levels:initial.levels.map(l=>({...l,locked:true}))}};
  const result=historyReducer(locked,{...action,expectedHistory:locked});expect(result.present).toBe(locked.present);expect(result.fixedReferenceReceipt?.result).toEqual({ok:false,issue:'locked-level'});
 });
 it('existing receipts preserved and fixed receipt survives ordinary and independent height transaction',()=>{
  const {h0,action}=historyFixture();
  const service={requestId:10,result:{ok:true as const,linkId:'link-a'}},nkb={requestId:20,ok:true,fixtureId:'fixture-a'},exhaust={requestId:30,result:{ok:true as const,handoffId:'old'}},height={requestId:40,result:{ok:true as const,referenceId:'old-height'}};
  const prior={...h0,tenantServiceReferenceReceipt:service,nkbTrialReceipt:nkb,exhaustHandoffReceipt:exhaust,heightLimitReceipt:height};
  const h1=historyReducer(prior,{...action,expectedHistory:prior});expect(h1.tenantServiceReferenceReceipt).toBe(service);expect(h1.nkbTrialReceipt).toBe(nkb);expect(h1.exhaustHandoffReceipt).toBe(exhaust);expect(h1.heightLimitReceipt).toBe(height);
  const changed=historyReducer(h1,{type:'commit',next:{...h1.present,project:{...h1.present.project,notes:'別編集'}}});expect(changed.fixedReferenceReceipt).toBe(h1.fixedReferenceReceipt);expect(changed.heightLimitReceipt).toBe(height);
  const hs={source:changed.present,activeLevelId:level.id,readOnly:false},hb=beginTenantHeightLimit(hs,'height-after-fixed');if(!hb.ok)throw Error(hb.issue);
  const hd:TenantHeightLimitDraft={name:'合成高さ',xMm:'3000',yMm:'3000',widthMm:'1000',depthMm:'1000',limitMode:'documented',maxFlMm:'2100.1',sourceLabel:'合成施設資料',sourceRef:'QA-H-02',recordedOn:''};
  const hp=prepareTenantHeightLimit(hs,hb.session,hd);if(!hp.ok)throw Error(hp.issue);
  const h2=historyReducer(changed,{type:'commitTenantHeightLimit',requestId:41,expectedHistory:changed,activeLevelId:level.id,readOnly:false,session:hb.session,rawDraft:hd,checkedReference:hp.reference});
  expect(h2.heightLimitReceipt?.result).toEqual({ok:true,referenceId:'height-after-fixed'});expect(h2.fixedReferenceReceipt).toBe(h1.fixedReferenceReceipt);expect(h2.present.project.tenantContext!.fixedReferences).toEqual(changed.present.project.tenantContext!.fixedReferences);
 });
});
