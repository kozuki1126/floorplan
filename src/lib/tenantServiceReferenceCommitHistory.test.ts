import {describe,it,expect} from 'vitest';
import {historyReducer,historyStateFromDocument} from '../App';
import {createDefaultProject} from '../data/templates';
import {makeDocument} from './storage';
import type {Level,TenantContextV1,TenantEvidenceV1,Wall} from '../types';
import {beginTenantServiceReferenceAuthoringV1,prepareTenantServiceReferenceAuthoringSaveV1,type TenantServiceReferenceAuthoringStateV1} from './tenantServiceReferenceAuthoringV1';
import type {TenantServiceReferenceLinkV1} from './tenantServiceReferenceCoordinationV1';
const evidence:TenantEvidenceV1={state:'reference',label:'合成資料・外部承認なし'};
const level:Level={id:'level_ground',name:'1F',elevation:0,height:3.2,locked:false};
const wall:Wall={id:'qa-wall',name:'参考壁',levelId:level.id,start:{x:0,y:0},end:{x:8,y:0},thickness:.12,height:3.2,baseOffset:0,phase:'new',locked:false};
function context():TenantContextV1{
 const vertices=[{id:'v0',x:0,y:0},{id:'v1',x:8,y:0},{id:'v2',x:8,y:12},{id:'v3',x:0,y:12}];
 return {schemaVersion:1,coordinateUnit:'m',mode:'commercial-tenant',id:'qa-tenant',levelId:level.id,facilityName:'合成施設',unitName:'区画',evidence,vertices,
 edges:vertices.map((v,i)=>({id:'edge-'+i,startVertexId:v.id,endVertexId:vertices[(i+1)%4].id,role:i===0?'mall-front':'party-wall',owner:'tenant',evidence})),primaryFrontEdgeId:'edge-0',
 commonAreas:[],fixedReferences:[],heightLimits:[],utilityHandoffs:[{id:'water',name:'給水参考',kind:'water',location:{x:1,y:0,flM:.1},capacity:null,evidence}]};
}
function setup(explicitEmpty=false){
 const project={...createDefaultProject('retail'),id:'qa-p3g',tenantContext:context(),...(explicitEmpty?{tenantServiceReferenceLinksV1:[]}:{})};
 const initial=historyStateFromDocument(makeDocument(project,[],[],[],{levels:[level],walls:[wall]}));
 const h0={past:[],present:initial,future:[],lastKey:null,lastTime:0};
 const state:TenantServiceReferenceAuthoringStateV1={scene:{projectId:initial.project.id,context:initial.project.tenantContext,activeLevelId:level.id,levels:initial.levels,walls:initial.walls,openings:initial.openings,ceilings:initial.ceilings,ventilationMountReferences:initial.project.ventilationMountReferencesV1,airReturnHandoffs:initial.project.tenantAirReturnHandoffReferencesV1},links:initial.project.tenantServiceReferenceLinksV1,readOnly:false};
 const raw:TenantServiceReferenceLinkV1={schemaVersion:1,id:'qa-link',projectId:'qa-p3g',tenantId:'qa-tenant',levelId:level.id,evidence,fingerprint:null,source:{kind:'utility-handoff',handoffId:'water',utilityKind:'water',owner:'landlord'},target:{kind:'wall-location-reference',wallId:wall.id,owner:'tenant',evidence}};
 const begin=beginTenantServiceReferenceAuthoringV1(state,{kind:'create',linkId:raw.id});if(!begin.ok)throw Error(begin.issue);
 const prepared=prepareTenantServiceReferenceAuthoringSaveV1(state,begin.session,raw);if(!prepared.ok)throw Error(prepared.issue);
 const action={type:'commitTenantServiceReference' as const,requestId:1,expected:initial,activeLevelId:level.id,readOnly:false,session:begin.session,rawDraft:raw,checkedLink:prepared.link};
 return {h0,initial,action,prepared};
}
describe('P3g atomic history reference receipt, document-only immutable append',()=>{
 it('one keyless append, exact geometry identity, Undo absent/explicit empty and Redo exact, receipt outside history snapshots',()=>{
  for(const empty of [false,true]){
   const {h0,initial,action,prepared}=setup(empty),h1=historyReducer(h0,action);
   expect(h1.tenantServiceReferenceReceipt).toEqual({requestId:1,result:{ok:true,linkId:'qa-link'}});
   expect(h1.past).toEqual([initial]);expect(h1.lastKey).toBeNull();expect(h1.future).toEqual([]);
   expect(h1.present.project.tenantServiceReferenceLinksV1).toEqual([prepared.link]);
   for(const key of ['levels','walls','openings','ceilings','fixtures','zones','obstacles','materials','assets','viewSettings']as const)expect(h1.present[key]).toBe(initial[key]);
   expect(Object.hasOwn(h1.present,'tenantServiceReferenceReceipt')).toBe(false);
   const u=historyReducer(h1,{type:'undo'});expect(u.present).toBe(initial);expect(Object.hasOwn(u.present.project,'tenantServiceReferenceLinksV1')).toBe(empty);
   expect(historyReducer(u,{type:'redo'}).present).toBe(h1.present);
  }
 });
 it('queued competing ordinary commit does not lose unrelated change; stale CAS only receipt, no new undo step',()=>{
  const {h0,initial,action}=setup();const changed=historyReducer(h0,{type:'commit',next:{...initial,project:{...initial.project,notes:'別編集'}}});
  const stale=historyReducer(changed,action);expect(stale.present).toBe(changed.present);expect(stale.past).toBe(changed.past);expect(stale.present.project.notes).toBe('別編集');
  expect(stale.tenantServiceReferenceReceipt).toEqual({requestId:1,result:{ok:false,issue:'stale-session'}});
 });
 it('same-turn replay, readonly, checked preview mismatch never append; receipt retained through subsequent normal action',()=>{
  const {h0,initial,action}=setup();const first=historyReducer(h0,action);
  const duplicate=historyReducer(first,{...action,requestId:2});expect(duplicate.present).toBe(first.present);expect(duplicate.past).toBe(first.past);
  expect(duplicate.tenantServiceReferenceReceipt).toMatchObject({requestId:2,result:{ok:false,issue:'stale-session'}});
  for(const rejected of [historyReducer(h0,{...action,readOnly:true}),historyReducer(h0,{...action,checkedLink:{...action.checkedLink,fingerprint:'forged'}})]){
   expect(rejected.present).toBe(initial);expect(rejected.past).toBe(h0.past);expect(rejected.tenantServiceReferenceReceipt?.result.ok).toBe(false);
  }
  const next=historyReducer(first,{type:'commit',next:{...first.present,project:{...first.present.project,notes:'別編集'}}});
  expect(next.tenantServiceReferenceReceipt).toBe(first.tenantServiceReferenceReceipt);
  expect(next.present.project.tenantServiceReferenceLinksV1).toEqual(first.present.project.tenantServiceReferenceLinksV1);
 });
});
