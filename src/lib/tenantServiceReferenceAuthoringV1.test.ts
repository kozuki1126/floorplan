import {describe,it,expect} from 'vitest';
import type {Level,Opening,TenantContextV1,TenantEvidenceV1,Wall} from '../types';
import {captureGvfrMountReference,GVFR200_REFERENCE} from './gvfrMountReferenceV1';
import {inspectTenantServiceReferenceLinkV1,prepareTenantServiceReferenceLinkV1,type TenantServiceReferenceLinkV1,type TenantServiceReferenceSceneV1,type TenantAirReturnHandoffReferenceV1} from './tenantServiceReferenceCoordinationV1';
import {beginTenantServiceReferenceAuthoringV1,prepareTenantServiceReferenceAuthoringSaveV1,type TenantServiceReferenceAuthoringStateV1} from './tenantServiceReferenceAuthoringV1';

const source:TenantEvidenceV1={state:'reference',label:'合成資料・外部承認なし'};
const unknown:TenantEvidenceV1={state:'unknown'};
const level:Level={id:'level-2',name:'2F',elevation:4.25,height:3.2,locked:false};
const other:Level={id:'level-1',name:'1F',elevation:0,height:3,locked:false};
const wall:Wall={id:'wall-a',name:'参考壁',levelId:level.id,start:{x:0,y:0},end:{x:8,y:0},thickness:.12,height:3.2,baseOffset:0,phase:'new',locked:false};
const opening:Opening={id:'open-a',name:'既存開口',hostWallId:wall.id,kind:'window',offset:1,width:.8,height:1,sillHeight:1,handing:'left',operation:'fixed',locked:false};
function context():TenantContextV1{
 const vertices=[{id:'v0',x:0,y:0},{id:'v1',x:8,y:0},{id:'v2',x:8,y:12},{id:'v3',x:0,y:12}];
 return {schemaVersion:1,coordinateUnit:'m',mode:'commercial-tenant',id:'tenant-a',levelId:level.id,facilityName:'合成施設',unitName:'区画',evidence:source,vertices,
 edges:vertices.map((v,i)=>({id:'e'+i,startVertexId:v.id,endVertexId:vertices[(i+1)%4].id,role:i===0?'mall-front':'party-wall',owner:'tenant',evidence:source})),primaryFrontEdgeId:'e0',commonAreas:[],fixedReferences:[],heightLimits:[],
 utilityHandoffs:[{id:'water',name:'給水参考',kind:'water',location:{x:1,y:0,flM:.1},capacity:null,evidence:source},
 {id:'gas',name:'ガス参考',kind:'gas',location:{x:2,y:0,flM:.1},capacity:null,evidence:source},
 {id:'exhaust',name:'排気参考',kind:'exhaust',location:{x:4,y:0,flM:2.5},capacity:null,evidence:source}]};
}
function scene(p:Partial<TenantServiceReferenceSceneV1>={}):TenantServiceReferenceSceneV1{
 return {projectId:'project-a',activeLevelId:level.id,context:context(),levels:[level,other],walls:[wall],openings:[opening],ceilings:[],ventilationMountReferences:undefined,airReturnHandoffs:undefined,...p};
}
const state=(p:Partial<TenantServiceReferenceAuthoringStateV1>={}):TenantServiceReferenceAuthoringStateV1=>({scene:scene(),links:undefined,readOnly:false,...p});
const draft=(linkId='link-water'):TenantServiceReferenceLinkV1=>({schemaVersion:1,id:linkId,projectId:'project-a',tenantId:'tenant-a',levelId:level.id,evidence:source,fingerprint:null,
 source:{kind:'utility-handoff',handoffId:'water',utilityKind:'water',owner:'landlord'},target:{kind:'opening-location-reference',openingId:opening.id,hostWallId:wall.id,owner:'tenant',evidence:source}});
const otherDraft=():TenantServiceReferenceLinkV1=>({...draft('link-gas'),source:{kind:'utility-handoff',handoffId:'gas',utilityKind:'gas',owner:'landlord'},target:{kind:'wall-location-reference',wallId:wall.id,owner:'tenant',evidence:source}});
const session=(s=state(),linkId='link-water')=>{const r=beginTenantServiceReferenceAuthoringV1(s,{kind:'create',linkId});if(!r.ok)throw Error(r.issue);return r.session;};
const prepared=(d=draft(),s=state())=>{const r=prepareTenantServiceReferenceAuthoringSaveV1(s,session(s,d.id),d);if(!r.ok)throw Error(r.issue);return r;};
describe('P3b explicit metadata-only new service link draft/save preparation',()=>{
 it('blank new session; explicit exact link only, detached append, no source data or capacity/connection/approval changes',()=>{
  const s=state(),d=draft(),before=JSON.stringify([s,d]);const a=session(s);
  expect(a).toMatchObject({kind:'create',linkId:d.id,draft:null,projectId:d.projectId,tenantId:d.tenantId,levelId:d.levelId});
  expect(prepareTenantServiceReferenceAuthoringSaveV1(s,a,null)).toEqual({ok:false,issue:'invalid-draft'});
  const r=prepared(d,s);expect(r.links).toEqual([r.link]);expect(r.link.fingerprint).not.toBeNull();expect(r.retainedIds).toEqual([]);
  expect(r.readout).toMatchObject({state:'reference-only',identityMatch:true,approval:'not-assessed',connection:'not-designed',capacity:'not-assessed'});
  expect(JSON.stringify([s,d])).toBe(before);expect(s.links).toBeUndefined();expect(d.fingerprint).toBeNull();
 });
 it('explicit unknown owner/evidence/location cannot escalate into newly saved captured record; original preserved',()=>{
  const c=context();c.utilityHandoffs[0].evidence=unknown;c.utilityHandoffs[0].location=null;
  const s=state({scene:scene({context:c})}),d=draft();if(d.source.kind!=='utility-handoff')throw Error('test');
  d.source.owner='unknown';d.target.owner='unknown';d.evidence=unknown;const before=JSON.stringify([s,d]);
  const r=prepareTenantServiceReferenceAuthoringSaveV1(s,session(s),d);
  expect(r).toMatchObject({ok:false,issue:'source-not-verified',readout:{state:'unknown',identityMatch:true,issues:['handoff-evidence-unknown','handoff-location-unknown','source-owner-unknown','target-owner-unknown','link-evidence-unknown']}});
  expect(JSON.stringify([s,d])).toBe(before);
 });
 it('0.1mm source or host drift, evidence change, active-level or record collection change invalidates session',()=>{
  const s=state(),a=session(s),c=context();c.utilityHandoffs[0].location!.x=1.0001;
  expect(prepareTenantServiceReferenceAuthoringSaveV1(state({scene:scene({context:c})}),a,draft())).toMatchObject({ok:false,issue:'stale-session'});
  expect(prepareTenantServiceReferenceAuthoringSaveV1(state({scene:scene({walls:[{...wall,end:{x:8.0001,y:0}}]})}),a,draft())).toMatchObject({ok:false,issue:'stale-session'});
  expect(prepareTenantServiceReferenceAuthoringSaveV1(state({links:[]}),a,draft())).toMatchObject({ok:false,issue:'stale-session'});
  expect(prepareTenantServiceReferenceAuthoringSaveV1(state({scene:scene({activeLevelId:other.id})}),a,draft())).toMatchObject({ok:false,issue:'other-level'});
  const e=context();e.evidence={state:'reference',label:'変更資料'};
  expect(prepareTenantServiceReferenceAuthoringSaveV1(state({scene:scene({context:e})}),a,draft())).toMatchObject({ok:false,issue:'stale-session'});
 });
 it('readonly, locked level/host, standalone, duplicate level or ID conflict blocked; no implicit scope',()=>{
  for(const [s,issue] of [[state({readOnly:true}),'read-only'],[state({scene:scene({levels:[{...level,locked:true},other]})}),'locked-level'],
   [state({scene:scene({context:undefined})}),'invalid-context'],[state({scene:scene({levels:[level,level]})}),'invalid-level']] as const){
   expect(beginTenantServiceReferenceAuthoringV1(s,{kind:'create',linkId:'link-water'})).toMatchObject({ok:false,issue});
  }
  expect(beginTenantServiceReferenceAuthoringV1(state(),{kind:'create',linkId:wall.id})).toEqual({ok:false,issue:'id-conflict'});
  const s=state({scene:scene({openings:[{...opening,locked:true}]})});expect(prepareTenantServiceReferenceAuthoringSaveV1(s,session(s),draft())).toMatchObject({ok:false,issue:'locked-host'});
 });
 it('no identity pivot or replacement, explicit source kind/target host must resolve against current metadata',()=>{
  const s=state(),a=session(s);
  expect(prepareTenantServiceReferenceAuthoringSaveV1(s,a,{...draft(),tenantId:'other-tenant'})).toMatchObject({ok:false,issue:'identity-changed'});
  expect(prepareTenantServiceReferenceAuthoringSaveV1(s,a,{...draft(),fingerprint:'replay'})).toMatchObject({ok:false,issue:'invalid-draft'});
  expect(prepareTenantServiceReferenceAuthoringSaveV1(s,a,{...draft(),source:{kind:'utility-handoff',handoffId:'water',utilityKind:'gas',owner:'tenant'}})).toMatchObject({ok:false,issue:'reference-not-ready',referenceIssue:'source-kind-mismatch'});
  expect(prepareTenantServiceReferenceAuthoringSaveV1(s,a,{...draft(),target:{kind:'opening-location-reference',openingId:opening.id,hostWallId:'other-wall',owner:'tenant',evidence:source}})).toMatchObject({ok:false,issue:'reference-not-ready',referenceIssue:'target-missing'});
 });
 it('existing stale and unknown data survive exactly; only fresh different pair appended, old ID and same pair rejected',()=>{
  const old=prepared().link;
  const c=context();c.utilityHandoffs[2].evidence=unknown;
  const unknownDraft={...draft('link-exhaust'),source:{kind:'utility-handoff',handoffId:'exhaust',utilityKind:'exhaust',owner:'landlord'},target:{kind:'wall-location-reference',wallId:wall.id,owner:'tenant',evidence:source}} as const;
  const oldUnknown=prepareTenantServiceReferenceLinkV1(unknownDraft,scene({context:c}));if(!oldUnknown.ok)throw Error(oldUnknown.issue);
  const currentScene=scene({context:c,openings:[{...opening,offset:1.0001}]});
  const s=state({scene:currentScene,links:[old,oldUnknown.link]});const before=JSON.stringify(s);
  expect(inspectTenantServiceReferenceLinkV1(old,currentScene).state).toBe('stale');expect(inspectTenantServiceReferenceLinkV1(oldUnknown.link,currentScene).state).toBe('unknown');
  expect(beginTenantServiceReferenceAuthoringV1(s,{kind:'create',linkId:old.id})).toEqual({ok:false,issue:'existing-record-immutable'});
  const dup=draft('duplicate-pair');expect(prepareTenantServiceReferenceAuthoringSaveV1(s,session(s,dup.id),dup)).toMatchObject({ok:false,issue:'duplicate-link'});
  const r=prepared(otherDraft(),s);expect(r.retainedIds).toEqual([old.id,oldUnknown.link.id]);expect(JSON.stringify(r.links.slice(0,2))).toBe(JSON.stringify(s.links));
  expect(JSON.stringify(s)).toBe(before);expect(r.links).toHaveLength(3);
  expect(inspectTenantServiceReferenceLinkV1(r.links[0],currentScene).state).toBe('stale');expect(inspectTenantServiceReferenceLinkV1(r.links[1],currentScene).state).toBe('unknown');
 });
 it('general return explicit distinct source and exact GVFR capture required; no exhaust alias, no host cutout/placement',()=>{
  const handoff:TenantAirReturnHandoffReferenceV1={schemaVersion:1,id:'return-a',tenantId:'tenant-a',levelId:level.id,kind:'general-air-return',location:{x:4,y:0,flM:2.5},owner:'shared',evidence:source};
  const base=scene();const mount=captureGvfrMountReference({schemaVersion:1,coordinateUnit:'mm',id:'mount-a',projectId:base.projectId,levelId:base.activeLevelId,product:{...GVFR200_REFERENCE},target:{mode:'wall-reference',hostId:wall.id,side:1,stationMm:4000,bottomFlMm:2400},hostFingerprint:null,cutoutState:'unknown',concealedSpaceState:'unknown',evidence:{state:'reference',label:'合成資料'}},{projectId:base.projectId,activeLevelId:base.activeLevelId,readOnly:false,levels:base.levels,walls:base.walls,openings:base.openings,ceilings:base.ceilings});
  if(!mount.ok)throw Error(mount.issue);
  const s=state({scene:scene({airReturnHandoffs:[handoff],ventilationMountReferences:[mount.reference]})});
  const d:TenantServiceReferenceLinkV1={...draft('air-link'),source:{kind:'air-return-handoff',handoffId:handoff.id},target:{kind:'gvfr-mount-reference',mountId:mount.reference.id,owner:'tenant',evidence:source}};
  const r=prepared(d,s);expect(r.readout).toMatchObject({state:'reference-only',sourceKind:'general-air-return',connection:'not-designed',approval:'not-assessed'});
  expect(prepareTenantServiceReferenceAuthoringSaveV1(s,session(s,d.id),{...d,source:{kind:'air-return-handoff',handoffId:'exhaust'}})).toMatchObject({ok:false,issue:'reference-not-ready',referenceIssue:'source-missing'});
  const drift=state({scene:{...s.scene,walls:[{...wall,end:{x:8.0001,y:0}}]}});
  expect(prepareTenantServiceReferenceAuthoringSaveV1(drift,session(drift,d.id),d)).toMatchObject({ok:false,issue:'reference-not-ready',referenceIssue:'mount-hold'});
 });
});
