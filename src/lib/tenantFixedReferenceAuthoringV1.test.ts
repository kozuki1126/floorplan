import {describe,it,expect} from 'vitest';
import type {Fixture,Level,Point,TenantContextV1,TenantEvidenceV1,Wall} from '../types';
import {createInitialDocument} from './storage';
import {beginTenantContextAuthoring,prepareTenantContextAuthoringSave} from './tenantContextAuthoringV1';
import {prepareTenantServiceReferenceLinkV1,type TenantServiceReferenceLinkV1} from './tenantServiceReferenceCoordinationV1';
import {inspectTenantLayoutAgainstLease} from './tenantConstraintAuditV1';
import {buildTenantLeaseReferenceSvg} from './tenantLeaseReferenceSvg';
import {beginTenantFixedReference,prepareTenantFixedReference,prepareTenantFixedReferenceCommit,type TenantFixedReferenceState,type TenantFixedReferenceDraft} from './tenantFixedReferenceAuthoringV1';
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
function inspect(s:TenantFixedReferenceState,context:TenantContextV1){
 const r=inspectTenantLayoutAgainstLease({context,activeLevelId:s.activeLevelId,levels:s.source.levels,fixtures:s.source.fixtures,walls:s.source.walls,openings:s.source.openings,ceilings:s.source.ceilings});
 if(r.state!=='reference-only')throw Error(r.reason);return r;
}
describe('append-only landlord fixed rectangle; source-recorded owner, existing physical objects never created',()=>{
 it('one exact reference record, local FL separate from building datum, all other source values retained',()=>{
  const {d,state,context}=setup(),before=JSON.stringify(d),r=prepare(state);
  expect(r.reference).toEqual({id:'fixed-new',name:draft.name,kind:'beam',owner:'landlord',polygon:[{x:1.0001,y:1},{x:3.0001,y:1},{x:3.0001,y:2.0001},{x:1.0001,y:2.0001}],bottomFlM:2.0001,topFlM:2.3001,evidence:{state:'reference',label:draft.sourceLabel,documentRef:draft.sourceRef}});
  expect(r).toMatchObject({areaMm2:2000200,levelDatumMm:4200,scope:'landlord-fixed-reference-only',ownership:'source-recorded-landlord',approval:'not-assessed'});
  expect(Math.round(r.levelDatumMm*10)+Math.round(r.reference.bottomFlM!*10000)).toBe(62001);
  expect(Object.keys(r.projectPatch)).toEqual(['tenantContext']);
  const {fixedReferences,...rest}=r.projectPatch.tenantContext,{fixedReferences:old,...original}=context;
  expect(rest).toEqual(original);expect(fixedReferences.slice(0,-1)).toEqual(old);expect(fixedReferences).toHaveLength(old.length+1);
  const next={...d,project:{...d.project,...r.projectPatch}};
  for(const key of ['walls','openings','ceilings','fixtures','obstacles','zones','verticalConnections']as const)expect(next[key]).toBe(d[key]);
  expect(next.project.budgetYen).toBe(d.project.budgetYen);expect(next.project.tenantServiceReferenceLinksV1).toBe(d.project.tenantServiceReferenceLinksV1);
  expect(JSON.stringify(d)).toBe(before);r.reference.polygon[0].x=0;expect(JSON.stringify(d)).toBe(before);
 });
 it('all supported kinds require explicit selection and no kind supplies default FL or ownership',()=>{
  const {state}=setup();
  for(const kind of ['column','shaft','beam','ceiling','partition','other']as const){
   const r=prepare(state,{...draft,kind,extentMode:'unknown',bottomFlMm:'',topFlMm:''});
   expect(r.reference).toMatchObject({kind,owner:'landlord',bottomFlM:null,topFlM:null});
  }
  expect(prepareTenantFixedReference(state,begin(state),{...draft,kind:''})).toMatchObject({ok:false,issue:'fixed-kind-required'});
  for(const owner of ['','unknown','shared','tenant'])expect(prepareTenantFixedReference(state,begin(state),{...draft,owner}as TenantFixedReferenceDraft)).toMatchObject({ok:false,issue:'landlord-source-required'});
 });
 it('fixture reference audit distinguishes true volume overlap, vertical separated, touching and unknown; no installation approval',()=>{
  const {state,context}=setup(),old=inspect(state,context);
  const known=prepare(state),separated=prepare(state,{...draft,bottomFlMm:'2400.1',topFlMm:'2700.1'}),touching=prepare(state,{...draft,bottomFlMm:'2400',topFlMm:'2700.1'}),unknown=prepare(state,{...draft,extentMode:'unknown',bottomFlMm:'',topFlMm:''});
  for(const [x,expected] of [[known,'overlap'],[separated,'separated'],[touching,'touching'],[unknown,'unknown']]as const){
   const a=inspect(state,x.projectPatch.tenantContext),fixed=a.rows[0].fixed;
   expect(a.approval).toBe('not-assessed');expect(fixed[0]).toEqual(old.rows[0].fixed[0]);
   expect(fixed[1]).toMatchObject({referenceId:'fixed-new',owner:'landlord',relation:'overlap',vertical:expected});
   if(expected==='overlap'){expect(fixed[1].overlapFlMm).toBeCloseTo(300,7);expect(a.rows[0].conflicts).toContainEqual({kind:'fixed-volume-overlap',referenceId:'fixed-new'});}
   else expect(a.rows[0].conflicts).not.toContainEqual({kind:'fixed-volume-overlap',referenceId:'fixed-new'});
   if(expected==='unknown')expect(a.rows[0].uncertainties).toContain('fixed-fl-unknown:fixed-new');
  }
  for(const x of [known,unknown]){
   const result=buildTenantLeaseReferenceSvg({context:x.projectPatch.tenantContext,activeLevelId:level.id,levels:state.source.levels,fixtures:state.source.fixtures,walls:state.source.walls,openings:state.source.openings,ceilings:state.source.ceilings});
   expect(result.ok).toBe(true);if(!result.ok)throw Error(result.reason);
   expect(result.svg).toContain('data-role="landlord-fixed-reference" data-reference-id="fixed-new"');
   expect(result.svg).toContain(x.reference.bottomFlM===null?'data-bottom-fl-mm="unknown" data-top-fl-mm="unknown"':'data-bottom-fl-mm="2000.1" data-top-fl-mm="2300.1"');
  }
 });
 it('canonical tenth-mm lower/upper FL serialization and exact one-grid extent',()=>{
  const {state,context}=setup();
  for(const [bottomFlMm,topFlMm,b,t]of [['0','0.1','0','0.0001'],['1999.9','2000.1','1.9999','2.0001'],['2000.1','2000.2','2.0001','2.0002'],['2300.1','2799.9','2.3001','2.7999'],['2799.9','2800','2.7999','2.8']]){
   const r=prepare(state,{...draft,bottomFlMm,topFlMm});
   expect(JSON.stringify(r.reference.bottomFlM)).toBe(b);expect(JSON.stringify(r.reference.topFlM)).toBe(t);
   expect(JSON.stringify(r.projectPatch.tenantContext.fixedReferences.at(-1)!.bottomFlM)).toBe(b);expect(JSON.stringify(r.projectPatch.tenantContext.fixedReferences.at(-1)!.topFlM)).toBe(t);
   expect(r.projectPatch.tenantContext.fixedReferences.slice(0,-1)).toEqual(context.fixedReferences);
  }
 });
 it('reject invalid order, partial unknown, out-of-level, building datum mistaken as local, provenance and numeric noise',()=>{
  const {state}=setup(),s=begin(state);
  for(const patch of [{bottomFlMm:'2300.1',topFlMm:'2300.1'},{bottomFlMm:'2300.2',topFlMm:'2300.1'}])expect(prepareTenantFixedReference(state,s,{...draft,...patch})).toMatchObject({ok:false,issue:'invalid-fl-order'});
  for(const patch of [{bottomFlMm:'-0.1'},{topFlMm:'2800.1'},{bottomFlMm:'6200.1',topFlMm:'6500.1'}])expect(prepareTenantFixedReference(state,s,{...draft,...patch})).toMatchObject({ok:false,issue:'outside-level-fl'});
  for(const patch of [{bottomFlMm:''},{topFlMm:''},{bottomFlMm:'2000.11'},{topFlMm:'2.3e3'},{widthMm:'0'},{depthMm:'-1'},{xMm:'1000.01'}])expect(prepareTenantFixedReference(state,s,{...draft,...patch})).toMatchObject({ok:false,issue:'invalid-draft'});
  expect(prepareTenantFixedReference(state,s,{...draft,extentMode:'unknown',topFlMm:''})).toMatchObject({ok:false,issue:'invalid-draft'});
  expect(prepareTenantFixedReference(state,s,{...draft,extentMode:''})).toMatchObject({ok:false,issue:'extent-state-required'});
  for(const patch of [{sourceLabel:''},{sourceRef:' '},{sourceRef:'bad\u0001x'}])expect(prepareTenantFixedReference(state,s,{...draft,...patch})).toMatchObject({ok:false,issue:'source-required'});
  expect(prepareTenantFixedReference(state,s,{...draft,recordedOn:'2026-02-30'})).toMatchObject({ok:false,issue:'collection-limit-or-invalid'});
 });
 it('lease contact permitted but 0.1mm crossing and common area intrusion rejected, concave/diagonal tested',()=>{
  const {state,context}=setup();context.commonAreas=[{id:'common-a',name:'共用通路資料',polygon:rect(8,0,2,12),evidence}];const s=begin(state);
  expect(prepareTenantFixedReference(state,s,{...draft,xMm:'7000',widthMm:'1000'}).ok).toBe(true);
  for(const patch of [{xMm:'-0.1'},{xMm:'7000.1',widthMm:'1000'},{yMm:'11000',depthMm:'1000.1'}])expect(prepareTenantFixedReference(state,s,{...draft,...patch})).toMatchObject({ok:false,issue:'outside-lease'});
  const notch=setup([{x:0,y:0},{x:8,y:0},{x:8,y:8},{x:5,y:8},{x:5,y:3},{x:3,y:3},{x:3,y:8},{x:0,y:8}]).state;
  expect(prepareTenantFixedReference(notch,begin(notch),{...draft,xMm:'2000',yMm:'4000',widthMm:'4000',depthMm:'1000'})).toMatchObject({ok:false,issue:'outside-lease'});
  const diagonal=setup([{x:0,y:0},{x:8,y:0},{x:0,y:8}]).state;
  expect(prepareTenantFixedReference(diagonal,begin(diagonal),{...draft,xMm:'1000',yMm:'1000',widthMm:'3000',depthMm:'3000'}).ok).toBe(true);
  expect(prepareTenantFixedReference(diagonal,begin(diagonal),{...draft,xMm:'1000',yMm:'1000',widthMm:'3000.1',depthMm:'3000'})).toMatchObject({ok:false,issue:'outside-lease'});
  const reversed=setup(rect(0,0,8,12).reverse()).state;expect(prepareTenantFixedReference(reversed,begin(reversed),draft).ok).toBe(true);
 });
 it('reject standalone/other level/locked/viewer/unknown source and competing ID, stale source',()=>{
  const {d,state,context}=setup(),s=begin(state);
  expect(beginTenantFixedReference({...state,readOnly:true},'new')).toMatchObject({ok:false,issue:'read-only'});
  expect(beginTenantFixedReference({...state,activeLevelId:other.id},'new')).toMatchObject({ok:false,issue:'invalid-level'});
  expect(beginTenantFixedReference({...state,source:{...d,levels:[{...level,locked:true},other]}},'new')).toMatchObject({ok:false,issue:'locked-level'});
  expect(beginTenantFixedReference({...state,source:{...d,project:{...d.project,tenantContext:undefined}}},'new')).toMatchObject({ok:false,issue:'missing-context'});
  expect(beginTenantFixedReference({...state,source:{...d,project:{...d.project,tenantContext:{...context,evidence:{state:'unknown'}}}}},'new')).toMatchObject({ok:false,issue:'context-source-unknown'});
  for(const id of ['tenant-a','v0','e0','water-a','old-height','old-fixed','wall-a','fixture-a','link-a','obsolete-handoff'])expect(beginTenantFixedReference(state,id)).toMatchObject({ok:false,issue:'id-conflict'});
  for(const changed of [{...state,source:{...d,levels:[{...level,elevation:4.3},other]}},{...state,source:{...d,fixtures:[{...fixture,height:2.4001}]}},{...state,source:{...d,project:{...d.project,notes:'変更'}}}])expect(prepareTenantFixedReference(changed,s,draft)).toMatchObject({ok:false,issue:'stale-session'});
 });
 it('exact same-kind plan/FL duplicate rejected; distinct kind or vertical band remains a separate source record',()=>{
  const {state,context}=setup();
  const duplicate={...draft,kind:'column',xMm:'5000',yMm:'5000',widthMm:'1000',depthMm:'1000',extentMode:'unknown',bottomFlMm:'',topFlMm:''}as TenantFixedReferenceDraft;
  expect(prepareTenantFixedReference(state,begin(state),duplicate)).toMatchObject({ok:false,issue:'duplicate-reference'});
  const separate=prepare(state,{...duplicate,kind:'beam'});expect(separate.projectPatch.tenantContext.fixedReferences).toHaveLength(2);expect(separate.projectPatch.tenantContext.fixedReferences[0]).toEqual(context.fixedReferences[0]);
  expect(prepare(state,{...duplicate,extentMode:'documented',bottomFlMm:'0',topFlMm:'2500'}).projectPatch.tenantContext.fixedReferences).toHaveLength(2);
 });
 it('generic context authoring remains prohibited, preview replay and cap validated',()=>{
  const {d,state,context}=setup(),s=begin(state),r=prepare(state);
  const general={projectId:d.project.id,context,levels:d.levels,activeLevelId:level.id,layouts:d.project.tenantFrontageLayouts,readOnly:false};
  const b=beginTenantContextAuthoring(general,{kind:'edit',contextId:context.id});if(!b.ok)throw Error(b.issue);
  expect(prepareTenantContextAuthoringSave(general,b.session,r.projectPatch.tenantContext)).toMatchObject({ok:false,issue:'fixed-reference-changed'});
  expect(prepareTenantFixedReferenceCommit(state,s,draft,r.reference)).toEqual(r);
  for(const forged of [{...r.reference,bottomFlM:null},{...r.reference,owner:'tenant'},undefined])expect(prepareTenantFixedReferenceCommit(state,s,draft,forged)).toMatchObject({ok:false,issue:'preview-changed'});
  expect(prepareTenantFixedReference(state,s,{...draft,extra:'forged'}as TenantFixedReferenceDraft)).toMatchObject({ok:false,issue:'invalid-draft'});
  const many=setup();many.context.fixedReferences=Array.from({length:32},(_,i)=>({id:'source-fixed-'+i,name:'既存資料'+i,kind:'column',owner:'landlord',polygon:rect(i*.1,7,.05,.1),bottomFlM:null,topFlM:null,evidence}));
  expect(prepareTenantFixedReference(many.state,begin(many.state),draft)).toMatchObject({ok:false,issue:'collection-limit-or-invalid'});
 });
});
