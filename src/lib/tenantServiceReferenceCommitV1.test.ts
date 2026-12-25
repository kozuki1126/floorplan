import {describe,it,expect} from 'vitest';
import {createDefaultProject} from '../data/templates';
import type {Level,Opening,StoreProject,TenantContextV1,TenantEvidenceV1,Wall} from '../types';
import {captureGvfrMountReference,GVFR200_REFERENCE} from './gvfrMountReferenceV1';
import {
 inspectTenantServiceReferenceLinkV1,prepareTenantServiceReferenceLinkV1,
 type TenantAirReturnHandoffReferenceV1,type TenantServiceReferenceLinkV1,type TenantServiceReferenceSceneV1,
} from './tenantServiceReferenceCoordinationV1';
import {
 beginTenantServiceReferenceAuthoringV1,prepareTenantServiceReferenceAuthoringSaveV1,
 type TenantServiceReferenceAuthoringStateV1,
} from './tenantServiceReferenceAuthoringV1';
import {prepareTenantServiceReferenceCommitV1} from './tenantServiceReferenceCommitV1';
import {parseTenantServiceReferenceMetadataV1} from './tenantServiceReferenceMetadataV1';

const source:TenantEvidenceV1={state:'reference',label:'合成資料・外部承認なし',documentRef:'QA-P3g',recordedOn:'2026-12-25'};
const unknown:TenantEvidenceV1={state:'unknown'};
const level:Level={id:'level-2',name:'2F',elevation:4.25,height:3.2,locked:false};
const other:Level={id:'level-1',name:'1F',elevation:0,height:3,locked:false};
const wall:Wall={id:'wall-a',name:'参考壁',levelId:level.id,start:{x:0,y:0},end:{x:8,y:0},thickness:.12,height:3.2,baseOffset:0,phase:'new',locked:false};
const opening:Opening={id:'open-a',name:'既存開口',hostWallId:wall.id,kind:'window',offset:1,width:.8,height:1,sillHeight:1,handing:'left',operation:'fixed',locked:false};
const air:TenantAirReturnHandoffReferenceV1={schemaVersion:1,id:'return-a',tenantId:'tenant-a',levelId:level.id,kind:'general-air-return',location:{x:4,y:0,flM:2.5},owner:'shared',evidence:source};
const clone=<T,>(x:T):T=>JSON.parse(JSON.stringify(x)) as T;
function context():TenantContextV1{
 const vertices=[{id:'v0',x:0,y:0},{id:'v1',x:8,y:0},{id:'v2',x:8,y:12},{id:'v3',x:0,y:12}];
 return {schemaVersion:1,coordinateUnit:'m',mode:'commercial-tenant',id:'tenant-a',levelId:level.id,facilityName:'合成施設',unitName:'合成区画',evidence:clone(source),vertices,
 edges:vertices.map((v,i)=>({id:'e'+i,startVertexId:v.id,endVertexId:vertices[(i+1)%4].id,role:i===0?'mall-front':'party-wall',owner:'tenant',evidence:clone(source)})),
 primaryFrontEdgeId:'e0',commonAreas:[],fixedReferences:[],heightLimits:[],utilityHandoffs:[
 {id:'water',name:'給水参考',kind:'water',location:{x:1,y:0,flM:.1},capacity:null,evidence:clone(source)},
 {id:'gas',name:'ガス参考',kind:'gas',location:{x:2,y:0,flM:.1},capacity:null,evidence:clone(source)},
 {id:'exhaust',name:'排気参考',kind:'exhaust',location:{x:4,y:0,flM:2.5},capacity:null,evidence:clone(source)}]};
}
function project(p:Partial<StoreProject>={}):StoreProject{
 return {...createDefaultProject('retail'),id:'project-a',tenantContext:context(),...p};
}
function state(p:StoreProject,over:Partial<TenantServiceReferenceSceneV1>={},readOnly=false):TenantServiceReferenceAuthoringStateV1{
 return {scene:{projectId:p.id,activeLevelId:level.id,context:p.tenantContext,levels:[clone(level),clone(other)],walls:[clone(wall)],openings:[clone(opening)],ceilings:[],
 ventilationMountReferences:p.ventilationMountReferencesV1,airReturnHandoffs:p.tenantAirReturnHandoffReferencesV1,...over},links:p.tenantServiceReferenceLinksV1,readOnly};
}
const draft=(id='link-water'):TenantServiceReferenceLinkV1=>({schemaVersion:1,id,projectId:'project-a',tenantId:'tenant-a',levelId:level.id,evidence:clone(source),fingerprint:null,
 source:{kind:'utility-handoff',handoffId:'water',utilityKind:'water',owner:'landlord'},target:{kind:'opening-location-reference',openingId:opening.id,hostWallId:wall.id,owner:'tenant',evidence:clone(source)}});
const gasDraft=(id='link-gas'):TenantServiceReferenceLinkV1=>({...draft(id),source:{kind:'utility-handoff',handoffId:'gas',utilityKind:'gas',owner:'landlord'},target:{kind:'wall-location-reference',wallId:wall.id,owner:'tenant',evidence:clone(source)}});
const session=(s:TenantServiceReferenceAuthoringStateV1,id:string)=>{const r=beginTenantServiceReferenceAuthoringV1(s,{kind:'create',linkId:id});if(!r.ok)throw Error(r.issue);return r.session;};
const verified=(s:TenantServiceReferenceAuthoringStateV1,d:TenantServiceReferenceLinkV1)=>{
 const a=session(s,d.id),r=prepareTenantServiceReferenceAuthoringSaveV1(s,a,d);if(!r.ok)throw Error(r.issue);
 return {session:a,preview:r.link};
};
const accept=(p:StoreProject,s:TenantServiceReferenceAuthoringStateV1,d:TenantServiceReferenceLinkV1)=>{
 const v=verified(s,d);const result=prepareTenantServiceReferenceCommitV1(p,s,v.session,d,v.preview);if(!result.ok)throw Error(result.issue);
 return {...v,result};
};
const retained=(id:string,fingerprint:string|null=null):TenantServiceReferenceLinkV1=>({...draft(id),projectId:'old-project-'+id,fingerprint});
function freeze<T>(v:T):T{if(v!==null&&typeof v==='object'&&!Object.isFrozen(v)){for(const x of Object.values(v))freeze(x);Object.freeze(v);}return v;}

describe('P3g detached exact explicitly verified reference-save patch',()=>{
 it('successful utility-existing-opening and utility-wall append only one field, absent/[] preserved until explicit caller commit',()=>{
  for(const p of [project(),project({tenantServiceReferenceLinksV1:[]})]){
   const s=state(p),raw=draft(),before=JSON.stringify([p,s,raw]),absent=!Object.hasOwn(p,'tenantServiceReferenceLinksV1');
   const {result,preview}=accept(p,s,raw);
   expect(Object.keys(result.projectPatch)).toEqual(['tenantServiceReferenceLinksV1']);
   expect(result.projectPatch.tenantServiceReferenceLinksV1).toEqual([preview]);expect(result.link).toEqual(preview);
   expect(result.link.fingerprint).not.toBeNull();expect(raw.fingerprint).toBeNull();
   expect(Object.hasOwn(p,'tenantServiceReferenceLinksV1')).toBe(!absent);
   expect(JSON.stringify([p,s,raw])).toBe(before);
   expect(inspectTenantServiceReferenceLinkV1(result.link,s.scene)).toMatchObject({state:'reference-only',identityMatch:true,connection:'not-designed',capacity:'not-assessed',approval:'not-assessed'});
   const next={...p,...result.projectPatch};
   const appended=accept(next,state(next),gasDraft()).result;
   expect(appended.projectPatch.tenantServiceReferenceLinksV1).toEqual([preview,appended.link]);
   expect(next.tenantServiceReferenceLinksV1).toEqual([preview]);expect(next.budgetYen).toBe(p.budgetYen);
  }
 });
 it('explicit independent general return and exact current GVFR target only, no exhaust alias or admission',()=>{
  const p=project(),s=state(p);
  const m=captureGvfrMountReference({schemaVersion:1,coordinateUnit:'mm',id:'mount-a',projectId:p.id,levelId:level.id,product:{...GVFR200_REFERENCE},
   target:{mode:'wall-reference',hostId:wall.id,side:1,stationMm:4000,bottomFlMm:2400},hostFingerprint:null,cutoutState:'unknown',concealedSpaceState:'unknown',evidence:{state:'reference',label:'合成資料・外部承認なし'}},
   {projectId:p.id,activeLevelId:level.id,readOnly:false,levels:s.scene.levels,walls:s.scene.walls,openings:s.scene.openings,ceilings:s.scene.ceilings});
  if(!m.ok)throw Error(m.issue);
  const current={...p,tenantAirReturnHandoffReferencesV1:[clone(air)],ventilationMountReferencesV1:[m.reference]},fresh=state(current);
  const d:TenantServiceReferenceLinkV1={...draft('general-link'),source:{kind:'air-return-handoff',handoffId:air.id},target:{kind:'gvfr-mount-reference',mountId:m.reference.id,owner:'tenant',evidence:clone(source)}};
  const before=JSON.stringify([current,fresh,d]),{result,session:a,preview}=accept(current,fresh,d);
  expect(inspectTenantServiceReferenceLinkV1(result.link,fresh.scene)).toMatchObject({state:'reference-only',sourceKind:'general-air-return',connection:'not-designed',capacity:'not-assessed',approval:'not-assessed'});
  expect(prepareTenantServiceReferenceCommitV1(current,fresh,a,{...d,source:{kind:'air-return-handoff',handoffId:'exhaust'}},preview)).toMatchObject({ok:false,issue:'reference-not-ready',referenceIssue:'source-missing'});
  expect(JSON.stringify([current,fresh,d])).toBe(before);expect(current.ventilationMountReferencesV1[0]).toMatchObject({cutoutState:'unknown',concealedSpaceState:'unknown'});
 });
 it('recompute exact checked preview; null/forged fingerprint, stale checked owner/metadata, altered raw draft and captured-as-raw rejected',()=>{
  const p=project(),s=state(p),d=draft(),v=verified(s,d),before=JSON.stringify([p,s,d,v]);
  for(const checked of [null,d,{...v.preview,fingerprint:'forged'},{...v.preview,evidence:{state:'reference',label:'別資料'}},{...v.preview,target:{...v.preview.target,owner:'shared'}},{...v.preview,approved:true}]){
   expect(prepareTenantServiceReferenceCommitV1(p,s,v.session,d,checked)).toEqual({ok:false,issue:'preview-changed'});
  }
  expect(prepareTenantServiceReferenceCommitV1(p,s,v.session,{...d,evidence:{state:'reference',label:'変更後資料'}},v.preview)).toEqual({ok:false,issue:'preview-changed'});
  expect(prepareTenantServiceReferenceCommitV1(p,s,v.session,v.preview,v.preview)).toMatchObject({ok:false,issue:'invalid-draft'});
  expect(prepareTenantServiceReferenceCommitV1(p,s,v.session,{...d,id:'other-id'},v.preview)).toMatchObject({ok:false,issue:'identity-changed'});
  expect(JSON.stringify([p,s,d,v])).toBe(before);
 });
 it('stale source 0.1mm, host 0.1mm, evidence, active level, project identity and reference collection changes reject old session',()=>{
  const p=project(),s=state(p),d=draft(),v=verified(s,d),changed=clone(p);
  changed.tenantContext!.utilityHandoffs[0].location!.x+=.0001;
  expect(prepareTenantServiceReferenceCommitV1(changed,state(changed),v.session,d,v.preview)).toMatchObject({ok:false,issue:'stale-session'});
  expect(prepareTenantServiceReferenceCommitV1(p,state(p,{walls:[{...wall,end:{x:8.0001,y:0}}]}),v.session,d,v.preview)).toMatchObject({ok:false,issue:'stale-session'});
  const evidenceChanged=clone(p);evidenceChanged.tenantContext!.evidence={state:'reference',label:'別施設資料'};
  expect(prepareTenantServiceReferenceCommitV1(evidenceChanged,state(evidenceChanged),v.session,d,v.preview)).toMatchObject({ok:false,issue:'stale-session'});
  expect(prepareTenantServiceReferenceCommitV1(p,state(p,{activeLevelId:other.id}),v.session,d,v.preview)).toMatchObject({ok:false,issue:'other-level'});
  const different={...p,id:'other-project'};expect(prepareTenantServiceReferenceCommitV1(different,state(different),v.session,d,v.preview)).toMatchObject({ok:false,issue:'stale-session'});
  const added={...p,tenantServiceReferenceLinksV1:[]};expect(prepareTenantServiceReferenceCommitV1(added,state(added),v.session,d,v.preview)).toMatchObject({ok:false,issue:'stale-session'});
 });
 it('mismatched project/state refs (even value-equal reconstructed objects) rejected before preparation',()=>{
  const p=project({tenantServiceReferenceLinksV1:[],tenantAirReturnHandoffReferencesV1:[clone(air)],ventilationMountReferencesV1:[]}),s=state(p),d=draft(),v=verified(s,d);
  for(const bad of [{...p,tenantContext:clone(p.tenantContext!)},{...p,tenantServiceReferenceLinksV1:[]},{...p,tenantAirReturnHandoffReferencesV1:clone(p.tenantAirReturnHandoffReferencesV1!)},{...p,ventilationMountReferencesV1:[]}])
   expect(prepareTenantServiceReferenceCommitV1(bad,s,v.session,d,v.preview)).toEqual({ok:false,issue:'stale-session'});
  expect(prepareTenantServiceReferenceCommitV1(p,{...s,links:[]},v.session,d,v.preview)).toEqual({ok:false,issue:'stale-session'});
 });
 it('existing stale/unknown/foreign rows retained exact order and detached, with no mutation of frozen inputs',()=>{
  const p0=project(),s0=state(p0),old=verified(s0,draft()).preview;
  const c=context();c.utilityHandoffs[2].evidence=clone(unknown);c.utilityHandoffs[2].location=null;
  const oldUnknownDraft:TenantServiceReferenceLinkV1={...draft('old-unknown'),source:{kind:'utility-handoff',handoffId:'exhaust',utilityKind:'exhaust',owner:'landlord'},target:{kind:'wall-location-reference',wallId:wall.id,owner:'tenant',evidence:clone(source)}};
  const pp=project({tenantContext:c}),unknownPrep=prepareTenantServiceReferenceLinkV1(oldUnknownDraft,state(pp).scene);if(!unknownPrep.ok)throw Error(unknownPrep.issue);
  const p=freeze({...pp,tenantServiceReferenceLinksV1:[old,unknownPrep.link,retained('foreign-row','opaque-original')]});
  const s=freeze(state(p,{openings:[{...opening,offset:1.0001}]})),d=freeze(gasDraft()),v=freeze(verified(s,d)),before=JSON.stringify([p,s,d,v]);
  expect(inspectTenantServiceReferenceLinkV1(old,s.scene).state).toBe('stale');
  expect(inspectTenantServiceReferenceLinkV1(unknownPrep.link,s.scene).state).toBe('unknown');
  const r=prepareTenantServiceReferenceCommitV1(p,s,v.session,d,v.preview);if(!r.ok)throw Error(r.issue);
  const rows=r.projectPatch.tenantServiceReferenceLinksV1;
  expect(JSON.stringify(rows.slice(0,3))).toBe(JSON.stringify(p.tenantServiceReferenceLinksV1));
  expect(rows[0]).not.toBe(p.tenantServiceReferenceLinksV1[0]);expect(rows[0].evidence).not.toBe(p.tenantServiceReferenceLinksV1[0].evidence);
  expect(rows[3]).toEqual(v.preview);expect(rows[3]).not.toBe(v.preview);
  rows[0].fingerprint='mutated-output-only';rows[3].evidence={state:'unknown'};
  expect(JSON.stringify([p,s,d,v])).toBe(before);
 });
 it('same candidate replay after one append, same row ID, and duplicate pair despite new ID/evidence/owner all rejected',()=>{
  const p=project(),s=state(p),d=draft(),v=accept(p,s,d),next={...p,...v.result.projectPatch},n=state(next);
  expect(prepareTenantServiceReferenceCommitV1(next,n,v.session,d,v.preview)).toMatchObject({ok:false,issue:'stale-session'});
  expect(beginTenantServiceReferenceAuthoringV1(n,{kind:'create',linkId:d.id})).toEqual({ok:false,issue:'existing-record-immutable'});
  const other=gasDraft(),otherSession=session(n,other.id);
  expect(prepareTenantServiceReferenceCommitV1(next,n,{...otherSession,linkId:d.id},d,v.preview)).toMatchObject({ok:false,issue:'existing-record-immutable'});
  const duplicate:TenantServiceReferenceLinkV1={...draft('dup-pair'),source:{kind:'utility-handoff',handoffId:'water',utilityKind:'water',owner:'landlord'},evidence:{state:'reference',label:'別資料'},target:{kind:'opening-location-reference',openingId:opening.id,hostWallId:wall.id,owner:'shared',evidence:clone(source)}};
  expect(prepareTenantServiceReferenceCommitV1(next,n,session(n,duplicate.id),duplicate,v.preview)).toMatchObject({ok:false,issue:'duplicate-link'});
  expect(next.tenantServiceReferenceLinksV1).toEqual([v.preview]);
 });
 it('whole native metadata preflight rejects malformed unrelated air, explicit undefined/null, duplicate air/link IDs and imported duplicate pairs',()=>{
  const p=project(),s=state(p),d=draft(),v=verified(s,d);
  const badProjects:readonly [StoreProject,string][]=[
   [{...p,tenantAirReturnHandoffReferencesV1:undefined},'invalid-collection'],
   [{...p,tenantServiceReferenceLinksV1:undefined},'invalid-collection'],
   [{...p,tenantAirReturnHandoffReferencesV1:null as unknown as TenantAirReturnHandoffReferenceV1[]},'invalid-collection'],
   [{...p,tenantAirReturnHandoffReferencesV1:[{...air,kind:'exhaust'} as unknown as TenantAirReturnHandoffReferenceV1]},'invalid-row'],
   [{...p,tenantAirReturnHandoffReferencesV1:[clone(air),clone(air)]},'duplicate-id'],
   [{...p,tenantAirReturnHandoffReferencesV1:[clone(air)],tenantServiceReferenceLinksV1:[retained(air.id)]},'duplicate-id'],
   [{...p,tenantServiceReferenceLinksV1:[d,{...d,id:'other-id'}]},'duplicate-pair'],
  ];
  for(const [bad,storageIssue] of badProjects){const before=JSON.stringify(bad);expect(prepareTenantServiceReferenceCommitV1(bad,state(bad),v.session,d,v.preview)).toMatchObject({ok:false,storageIssue});expect(JSON.stringify(bad)).toBe(before);}
 });
 it('new link ID cannot equal independent air record ID even when reference target is ordinary utility',()=>{
  const p=project({tenantAirReturnHandoffReferencesV1:[clone(air)]}),s=state(p),d=draft(air.id);
  expect(beginTenantServiceReferenceAuthoringV1(s,{kind:'create',linkId:d.id})).toEqual({ok:false,issue:'id-conflict'});
  const a=session(s,'different-id'),before=JSON.stringify(p);
  expect(prepareTenantServiceReferenceCommitV1(p,s,{...a,linkId:air.id},d,null)).toEqual({ok:false,issue:'id-conflict'});
  expect(JSON.stringify(p)).toBe(before);
 });
 it('read-only and locked level/host, missing evidence and invalid context cannot publish previously good preview',()=>{
  const p=project(),s=state(p),d=draft(),v=verified(s,d);
  expect(prepareTenantServiceReferenceCommitV1(p,state(p,{},true),v.session,d,v.preview)).toEqual({ok:false,issue:'read-only'});
  expect(prepareTenantServiceReferenceCommitV1(p,state(p,{levels:[{...level,locked:true},other]}),v.session,d,v.preview)).toMatchObject({ok:false,issue:'locked-level'});
  const locked=state(p,{openings:[{...opening,locked:true}]});
  expect(prepareTenantServiceReferenceCommitV1(p,locked,session(locked,d.id),d,v.preview)).toMatchObject({ok:false,issue:'locked-host'});
  const noContext=project({tenantContext:undefined});expect(prepareTenantServiceReferenceCommitV1(noContext,state(noContext),v.session,d,v.preview)).toMatchObject({ok:false,issue:'invalid-context'});
  const unknownProject=project();unknownProject.tenantContext!.utilityHandoffs[0].evidence=clone(unknown);
  const unknownState=state(unknownProject);
  expect(prepareTenantServiceReferenceCommitV1(unknownProject,unknownState,session(unknownState,d.id),d,v.preview)).toMatchObject({ok:false,issue:'source-not-verified',readout:{state:'unknown',connection:'not-designed'}});
 });
 it('bounded collection rejects >128 before prepare and exactly 128 + append, aggregate fingerprint cap, no trimming',()=>{
  const clean=project(),d=draft(),v=verified(state(clean),d);
  const max=project({tenantServiceReferenceLinksV1:Array.from({length:128},(_,i)=>retained('old-'+i))});
  const m=state(max),old=JSON.stringify(max);
  expect(parseTenantServiceReferenceMetadataV1(max).ok).toBe(true);
  expect(prepareTenantServiceReferenceCommitV1(max,m,session(m,d.id),d,v.preview)).toMatchObject({ok:false,issue:'complexity-limit'});
  expect(JSON.stringify(max)).toBe(old);
  const over={...max,tenantServiceReferenceLinksV1:[...max.tenantServiceReferenceLinksV1!,retained('extra')]};
  expect(prepareTenantServiceReferenceCommitV1(over,state(over),v.session,d,v.preview)).toEqual({ok:false,issue:'complexity-limit',storageIssue:'complexity-limit'});
  const fingerprintMax=project({tenantServiceReferenceLinksV1:Array.from({length:8},(_,i)=>retained('huge-'+i,'x'.repeat(125000)))});
  const f=state(fingerprintMax);expect(parseTenantServiceReferenceMetadataV1(fingerprintMax).ok).toBe(true);
  expect(prepareTenantServiceReferenceCommitV1(fingerprintMax,f,session(f,d.id),d,v.preview)).toMatchObject({ok:false,issue:'complexity-limit'});
  expect(fingerprintMax.tenantServiceReferenceLinksV1).toHaveLength(8);
 });
 it('bounded independent air collection and pure new JSON collection parse; no other project properties changed',()=>{
  const p=project({tenantAirReturnHandoffReferencesV1:[clone(air)],tenantServiceReferenceLinksV1:[retained('old','opaque')]});
  const before=JSON.stringify(p),s=state(p),d=draft(),v=accept(p,s,d),next={...p,...v.result.projectPatch};
  const round=JSON.parse(JSON.stringify(next)),parsed=parseTenantServiceReferenceMetadataV1(round);if(!parsed.ok)throw Error(parsed.issue);
  expect(parsed.metadata.tenantAirReturnHandoffReferencesV1).toEqual(p.tenantAirReturnHandoffReferencesV1);
  expect(parsed.metadata.tenantServiceReferenceLinksV1).toEqual([p.tenantServiceReferenceLinksV1![0],v.preview]);
  const {tenantServiceReferenceLinksV1:_,...prevOther}=p,{tenantServiceReferenceLinksV1:__,...nextOther}=next;
  expect(nextOther).toEqual(prevOther);expect(JSON.stringify(p)).toBe(before);
  const over={...p,tenantAirReturnHandoffReferencesV1:Array.from({length:65},(_,i)=>({...air,id:'air-'+i}))};
  expect(prepareTenantServiceReferenceCommitV1(over,state(over),v.session,d,v.preview)).toEqual({ok:false,issue:'complexity-limit',storageIssue:'complexity-limit'});
 });
});
