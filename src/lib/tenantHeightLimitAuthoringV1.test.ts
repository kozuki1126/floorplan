import {describe,it,expect} from 'vitest';
import type {Fixture,Level,Point,TenantContextV1,TenantEvidenceV1,Wall} from '../types';
import {createInitialDocument} from './storage';
import {beginTenantContextAuthoring,prepareTenantContextAuthoringSave} from './tenantContextAuthoringV1';
import {prepareTenantServiceReferenceLinkV1,type TenantServiceReferenceLinkV1} from './tenantServiceReferenceCoordinationV1';
import {inspectTenantLayoutAgainstLease} from './tenantConstraintAuditV1';
import {buildTenantLeaseReferenceSvg} from './tenantLeaseReferenceSvg';
import {beginTenantHeightLimit,prepareTenantHeightLimit,prepareTenantHeightLimitCommit,type TenantHeightLimitState,type TenantHeightLimitDraft} from './tenantHeightLimitAuthoringV1';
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
function inspect(s:TenantHeightLimitState,context:TenantContextV1){
 const r=inspectTenantLayoutAgainstLease({context,activeLevelId:s.activeLevelId,levels:s.source.levels,fixtures:s.source.fixtures,walls:s.source.walls,openings:s.source.openings,ceilings:s.source.ceilings});
 if(r.state!=='reference-only')throw Error(r.reason);return r;
}
describe('append-only facility height limit reference; no ceiling/owner/approval inferred',()=>{
 it('records one source rectangle on exact grid, local FL and separate building datum, no other project/geometry mutation',()=>{
  const {d,state,context}=setup(),before=JSON.stringify(d),r=prepare(state);
  expect(r.reference).toEqual({id:'height-new',name:draft.name,polygon:[{x:1.0001,y:1},{x:3.0001,y:1},{x:3.0001,y:2.0001},{x:1.0001,y:2.0001}],maxFlM:2.3001,evidence:{state:'reference',label:draft.sourceLabel,documentRef:draft.sourceRef}});
  expect(r).toMatchObject({areaMm2:2000200,levelDatumMm:4200,scope:'facility-height-reference-only',ownership:'not-in-source-schema',approval:'not-assessed'});
  expect(Math.round(r.levelDatumMm*10)+Math.round(r.reference.maxFlM!*10000)).toBe(65001);
  expect(Object.keys(r.projectPatch)).toEqual(['tenantContext']);expect('owner'in r.reference).toBe(false);
  const appended=r.projectPatch.tenantContext,{heightLimits,...rest}=appended,{heightLimits:old,...original}=context;
  expect(rest).toEqual(original);expect(heightLimits.slice(0,-1)).toEqual(old);expect(heightLimits).toHaveLength(old.length+1);
  const next={...d,project:{...d.project,...r.projectPatch}};expect(next.walls).toBe(d.walls);expect(next.ceilings).toBe(d.ceilings);expect(next.fixtures).toBe(d.fixtures);expect(next.project.budgetYen).toBe(d.project.budgetYen);expect(next.project.tenantServiceReferenceLinksV1).toBe(d.project.tenantServiceReferenceLinksV1);
  expect(JSON.stringify(d)).toBe(before);r.reference.polygon[0].x=0;expect(JSON.stringify(d)).toBe(before);
 });
 it('existing read-only audit and lease reference output consume known and explicit unknown separately; no fixture moves or certification',()=>{
  const {state,context}=setup(),old=inspect(state,context),known=prepare(state),unknown=prepare(state,{...draft,limitMode:'unknown',maxFlMm:''});
  expect(old.rows[0].heights).toHaveLength(1);expect(known.reference.maxFlM).toBe(2.3001);expect(unknown.reference.maxFlM).toBeNull();
  const a=inspect(state,known.projectPatch.tenantContext),b=inspect(state,unknown.projectPatch.tenantContext);
  expect(a.approval).toBe('not-assessed');expect(b.approval).toBe('not-assessed');expect(a.rows[0].heights[0]).toEqual(old.rows[0].heights[0]);expect(b.rows[0].heights[0]).toEqual(old.rows[0].heights[0]);
  expect(a.rows[0].heights[1]).toMatchObject({referenceId:'height-new',relation:'overlap',status:'exceeds'});expect(a.rows[0].heights[1].remainingMm).toBeCloseTo(-99.9,7);
  expect(a.rows[0].conflicts).toContainEqual({kind:'height-limit-exceeded',referenceId:'height-new'});
  expect(b.rows[0].heights[1]).toMatchObject({referenceId:'height-new',status:'unknown',maxFlMm:null,remainingMm:null});expect(b.rows[0].uncertainties).toContain('height-fl-unknown:height-new');expect(b.rows[0].conflicts).not.toContainEqual({kind:'height-limit-exceeded',referenceId:'height-new'});
  for(const result of [known,unknown]){
   const svg=buildTenantLeaseReferenceSvg({context:result.projectPatch.tenantContext,activeLevelId:level.id,levels:state.source.levels,fixtures:state.source.fixtures,walls:state.source.walls,openings:state.source.openings,ceilings:state.source.ceilings});
   expect(svg.ok).toBe(true);if(!svg.ok)throw Error(svg.reason);expect(svg.svg).toContain('data-reference-id="height-new"');expect(svg.svg).toContain(result.reference.maxFlM===null?'data-max-fl-mm="unknown"':'data-max-fl-mm="2300.1"');
  }
 });
 it('serializes admitted tenth-mm local FL as canonical meter values, preserving old rows',()=>{
  const {state,context}=setup();
  for(const [raw,expected] of [['0.1','0.0001'],['1999.9','1.9999'],['2000.1','2.0001'],['2300.1','2.3001'],['2799.9','2.7999'],['2800','2.8']]){
   const r=prepare(state,{...draft,maxFlMm:raw});
   expect(JSON.stringify(r.reference.maxFlM)).toBe(expected);
   expect(JSON.stringify(r.projectPatch.tenantContext.heightLimits.at(-1)!.maxFlM)).toBe(expected);
   expect(r.projectPatch.tenantContext.heightLimits.slice(0,-1)).toEqual(context.heightLimits);
  }
  expect(prepareTenantHeightLimit(state,begin(state),{...draft,maxFlMm:'2000.11'})).toMatchObject({ok:false,issue:'invalid-draft'});
  expect(prepareTenantHeightLimit(state,begin(state),{...draft,maxFlMm:'2800.1'})).toMatchObject({ok:false,issue:'outside-level-fl'});
  expect(prepare(state,{...draft,limitMode:'unknown',maxFlMm:''}).reference.maxFlM).toBeNull();
 });
 it('rejects absent state, contradictory unknown numeric, 2F building FL mistaken for local, invalid size/provenance',()=>{
  const {state}=setup(),s=begin(state);
  expect(prepareTenantHeightLimit(state,s,{...draft,limitMode:'',maxFlMm:''})).toMatchObject({ok:false,issue:'limit-state-required'});
  expect(prepareTenantHeightLimit(state,s,{...draft,limitMode:'unknown'})).toMatchObject({ok:false,issue:'invalid-draft'});
  for(const maxFlMm of ['6500.1','0','-0.1','2800.1'])expect(prepareTenantHeightLimit(state,s,{...draft,maxFlMm})).toMatchObject({ok:false,issue:'outside-level-fl'});
  for(const patch of [{widthMm:'0'},{depthMm:'-1'},{xMm:'1000.01'},{yMm:'1e3'},{maxFlMm:''}])expect(prepareTenantHeightLimit(state,s,{...draft,...patch})).toMatchObject({ok:false,issue:'invalid-draft'});
  for(const patch of [{sourceLabel:''},{sourceRef:' '},{sourceRef:'bad\u0001x'}])expect(prepareTenantHeightLimit(state,s,{...draft,...patch})).toMatchObject({ok:false,issue:'source-required'});
  expect(prepareTenantHeightLimit(state,s,{...draft,recordedOn:'2026-02-30'})).toMatchObject({ok:false,issue:'collection-limit-or-invalid'});
 });
 it('closed lease contact allowed, 0.1mm outside and diagonal/notch crossings rejected even when corners lie inside',()=>{
  const {state}=setup(),s=begin(state);
  expect(prepareTenantHeightLimit(state,s,{...draft,xMm:'0',yMm:'0',widthMm:'8000',depthMm:'12000'}).ok).toBe(true);
  for(const patch of [{xMm:'-0.1'},{xMm:'7000.1',widthMm:'1000'},{yMm:'11000',depthMm:'1000.1'}])expect(prepareTenantHeightLimit(state,s,{...draft,...patch})).toMatchObject({ok:false,issue:'outside-lease'});
  const notch=setup([{x:0,y:0},{x:8,y:0},{x:8,y:8},{x:5,y:8},{x:5,y:3},{x:3,y:3},{x:3,y:8},{x:0,y:8}]).state;
  expect(prepareTenantHeightLimit(notch,begin(notch),{...draft,xMm:'2000',yMm:'4000',widthMm:'4000',depthMm:'1000'})).toMatchObject({ok:false,issue:'outside-lease'});
  const diagonal=setup([{x:0,y:0},{x:8,y:0},{x:0,y:8}]).state;
  expect(prepareTenantHeightLimit(diagonal,begin(diagonal),{...draft,xMm:'1000',yMm:'1000',widthMm:'3000',depthMm:'3000'}).ok).toBe(true);
  expect(prepareTenantHeightLimit(diagonal,begin(diagonal),{...draft,xMm:'1000',yMm:'1000',widthMm:'3000.1',depthMm:'3000'})).toMatchObject({ok:false,issue:'outside-lease'});
  const reversed=setup(rect(0,0,8,12).reverse()).state;
  expect(prepareTenantHeightLimit(reversed,begin(reversed),draft).ok).toBe(true);
 });
 it('strict source/current-level/edit lock, old ID collisions, exact duplicate region, distinct regions remain separate',()=>{
  const {d,state,context}=setup(),s=begin(state);
  expect(beginTenantHeightLimit({...state,readOnly:true},'new')).toMatchObject({ok:false,issue:'read-only'});
  expect(beginTenantHeightLimit({...state,activeLevelId:other.id},'new')).toMatchObject({ok:false,issue:'invalid-level'});
  expect(beginTenantHeightLimit({...state,source:{...d,levels:[{...level,locked:true},other]}},'new')).toMatchObject({ok:false,issue:'locked-level'});
  expect(beginTenantHeightLimit({...state,source:{...d,project:{...d.project,tenantContext:undefined}}},'new')).toMatchObject({ok:false,issue:'missing-context'});
  expect(beginTenantHeightLimit({...state,source:{...d,project:{...d.project,tenantContext:{...context,evidence:{state:'unknown'}}}}},'new')).toMatchObject({ok:false,issue:'context-source-unknown'});
  for(const id of ['tenant-a','v0','e0','water-a','old-height','wall-a','fixture-a','link-a','obsolete-handoff'])expect(beginTenantHeightLimit(state,id)).toMatchObject({ok:false,issue:'id-conflict'});
  expect(prepareTenantHeightLimit(state,s,{...draft,xMm:'5000',yMm:'5000',widthMm:'1000',depthMm:'1000'})).toMatchObject({ok:false,issue:'duplicate-region'});
  const overlap=prepare(state,{...draft,xMm:'4500',yMm:'4500',widthMm:'1000',depthMm:'1000'});expect(overlap.projectPatch.tenantContext.heightLimits).toHaveLength(2);expect(overlap.projectPatch.tenantContext.heightLimits[0]).toEqual(context.heightLimits[0]);
  for(const changed of [{...state,source:{...d,levels:[{...level,elevation:4.3},other]}},{...state,source:{...d,fixtures:[{...fixture,height:2.4001}]}},{...state,source:{...d,project:{...d.project,notes:'変更'}}}])expect(prepareTenantHeightLimit(changed,s,draft)).toMatchObject({ok:false,issue:'stale-session'});
 });
 it('existing generic context authoring remains blocked; exact preview/commit only, collection cap and forged draft rejected',()=>{
  const {d,state,context}=setup(),s=begin(state),r=prepare(state);
  const general={projectId:d.project.id,context,levels:d.levels,activeLevelId:level.id,layouts:d.project.tenantFrontageLayouts,readOnly:false};
  const b=beginTenantContextAuthoring(general,{kind:'edit',contextId:context.id});if(!b.ok)throw Error(b.issue);
  expect(prepareTenantContextAuthoringSave(general,b.session,r.projectPatch.tenantContext)).toMatchObject({ok:false,issue:'fixed-reference-changed'});
  expect(prepareTenantHeightLimitCommit(state,s,draft,r.reference)).toEqual(r);
  for(const forged of [{...r.reference,maxFlM:null},{...r.reference,owner:'landlord'},undefined])expect(prepareTenantHeightLimitCommit(state,s,draft,forged)).toMatchObject({ok:false,issue:'preview-changed'});
  expect(prepareTenantHeightLimit(state,s,{...draft,owner:'landlord'}as TenantHeightLimitDraft)).toMatchObject({ok:false,issue:'invalid-draft'});
  const many=setup();many.context.heightLimits=Array.from({length:32},(_,i)=>({id:'source-height-'+i,name:'既存高さ'+i,polygon:rect(i*.1,7,.05,.1),maxFlM:null,evidence}));
  expect(prepareTenantHeightLimit(many.state,begin(many.state),draft)).toMatchObject({ok:false,issue:'collection-limit-or-invalid'});
 });
});
