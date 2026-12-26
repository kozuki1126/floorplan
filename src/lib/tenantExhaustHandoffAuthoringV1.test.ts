import {describe,it,expect} from 'vitest';
import type {Level,TenantContextV1,TenantEvidenceV1,TenantFrontageLayoutV1,Point,Wall} from '../types';
import {createInitialDocument} from './storage';
import {beginTenantContextAuthoring,prepareTenantContextAuthoringSave} from './tenantContextAuthoringV1';
import {prepareTenantServiceReferenceLinkV1,inspectTenantServiceReferenceLinkV1,type TenantServiceReferenceLinkV1,type TenantServiceReferenceSceneV1} from './tenantServiceReferenceCoordinationV1';
import {buildTenantServiceReferenceAuditCsv,TENANT_SERVICE_REFERENCE_AUDIT_HEADERS} from './tenantServiceReferenceAuditCsv';
import {beginTenantExhaustHandoff,prepareTenantExhaustHandoff,prepareTenantExhaustHandoffCommit,type TenantExhaustHandoffState,type TenantExhaustHandoffDraft} from './tenantExhaustHandoffAuthoringV1';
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
describe('explicit append-only tenant exhaust handoff source reference',()=>{
 it('records actual source XY+FL only with capacity null and owner unrecorded; existing context/links/data retained exactly',()=>{
  const {d,state,context}=make(),before=JSON.stringify(d),r=prep(state);
  expect(r.handoff).toEqual({id:'exhaust-new',name:draft.name,kind:'exhaust',location:{x:4.0001,y:12,flM:2.4501},capacity:null,evidence:{state:'reference',label:draft.sourceLabel,documentRef:draft.sourceRef}});
  expect(r.locationClass).toBe('boundary');expect(r.levelDatumMm).toBe(1234.5);expect(Object.keys(r.projectPatch)).toEqual(['tenantContext']);expect('owner'in r.handoff).toBe(false);
  const old=r.projectPatch.tenantContext.utilityHandoffs.slice(0,-1);expect(old).toEqual(context.utilityHandoffs);
  expect(JSON.stringify({...r.projectPatch.tenantContext,utilityHandoffs:old})).toBe(JSON.stringify(context));expect(JSON.stringify(d)).toBe(before);
  const next={...d,project:{...d.project,...r.projectPatch}};expect(next.walls).toBe(d.walls);expect(next.fixtures).toBe(d.fixtures);expect(next.project.tenantServiceReferenceLinksV1).toBe(d.project.tenantServiceReferenceLinksV1);expect(next.project.budgetYen).toBe(d.project.budgetYen);
  r.handoff.location!.x=0;expect(JSON.stringify(d)).toBe(before);
 });
 it('ordinary context geometry authoring still refuses new handoff; separate exact preview+commit gate only',()=>{
  const {d,state,context}=make(),s=begin(state),r=prep(state);
  const general={projectId:d.project.id,context,levels:d.levels,activeLevelId:level.id,layouts:d.project.tenantFrontageLayouts,readOnly:false};
  const b=beginTenantContextAuthoring(general,{kind:'edit',contextId:context.id});expect(b.ok).toBe(true);if(!b.ok)throw Error(b.issue);
  expect(prepareTenantContextAuthoringSave(general,b.session,r.projectPatch.tenantContext)).toMatchObject({ok:false,issue:'fixed-reference-changed'});
  expect(prepareTenantExhaustHandoffCommit(state,s,draft,r.handoff)).toEqual(r);
  for(const forged of [{...r.handoff,capacity:{value:1,unit:'m3/h'}},{...r.handoff,owner:'landlord'},{...r.handoff,kind:'data'},undefined])expect(prepareTenantExhaustHandoffCommit(state,s,draft,forged)).toMatchObject({ok:false,issue:'preview-changed'});
 });
 it('exact signed grid winding: inside, boundary, 0.1mm outside, diagonal/mirrored/concave notches',()=>{
  const {state}=make();expect(prep(state,{...draft,yMm:'11999.9'}).locationClass).toBe('inside');
  expect(prepareTenantExhaustHandoff(state,begin(state),{...draft,yMm:'12000.1'})).toMatchObject({ok:false,issue:'outside-lease'});
  const diagonal=make([{x:0,y:0},{x:8,y:8},{x:0,y:12}]).state;
  expect(prep(diagonal,{...draft,xMm:'4000.1',yMm:'4000.1'}).locationClass).toBe('boundary');
  expect(prepareTenantExhaustHandoff(diagonal,begin(diagonal),{...draft,xMm:'4000.1',yMm:'4000.0'})).toMatchObject({ok:false,issue:'outside-lease'});
  const reverse=make([{x:0,y:12},{x:8,y:12},{x:8,y:0},{x:0,y:0}]).state;expect(prep(reverse).locationClass).toBe('boundary');
  const concave=make([{x:0,y:0},{x:8,y:0},{x:8,y:5},{x:5,y:5},{x:5,y:12},{x:0,y:12}]).state;
  expect(prepareTenantExhaustHandoff(concave,begin(concave),{...draft,xMm:'5000.1',yMm:'7000'})).toMatchObject({ok:false,issue:'outside-lease'});
 });
 it('no defaults/rounding, exact FL scope and source provenance required',()=>{
  const {state}=make(),s=begin(state);
  for(const xMm of ['','1e3','4000.01','+4','NaN'])expect(prepareTenantExhaustHandoff(state,s,{...draft,xMm})).toMatchObject({ok:false,issue:'invalid-draft'});
  for(const flMm of ['-0.1','2800.1'])expect(prepareTenantExhaustHandoff(state,s,{...draft,flMm})).toMatchObject({ok:false,issue:'outside-level-fl'});
  for(const flMm of ['0','2800'])expect(prepareTenantExhaustHandoff(state,s,{...draft,flMm}).ok).toBe(true);
  for(const patch of [{sourceLabel:''},{sourceRef:''},{sourceRef:' '},{sourceLabel:'x\u0001y'}])expect(prepareTenantExhaustHandoff(state,s,{...draft,...patch})).toMatchObject({ok:false,issue:'source-required'});
  expect(prepareTenantExhaustHandoff(state,s,{...draft,recordedOn:'2026-02-30'})).toMatchObject({ok:false,issue:'collection-limit-or-invalid'});
  const known=prep(state,{...draft,recordedOn:'2026-12-26'});expect(known.handoff.evidence).toMatchObject({recordedOn:'2026-12-26'});
 });
 it('blocks stale/non-current/unknown context, read-only/locked/duplicate level, and changed source before save',()=>{
  const {d,state}=make(),s=begin(state);
  expect(beginTenantExhaustHandoff({...state,readOnly:true},'new')).toMatchObject({ok:false,issue:'read-only'});
  expect(beginTenantExhaustHandoff({...state,activeLevelId:'other'},'new')).toMatchObject({ok:false,issue:'invalid-level'});
  expect(beginTenantExhaustHandoff({...state,source:{...d,levels:[{...level,locked:true}]}},'new')).toMatchObject({ok:false,issue:'locked-level'});
  expect(beginTenantExhaustHandoff({...state,source:{...d,levels:[level,level]}},'new')).toMatchObject({ok:false,issue:'invalid-level'});
  expect(beginTenantExhaustHandoff({...state,source:{...d,project:{...d.project,tenantContext:undefined}}},'new')).toMatchObject({ok:false,issue:'missing-context'});
  expect(beginTenantExhaustHandoff({...state,source:{...d,project:{...d.project,tenantContext:{...d.project.tenantContext!,evidence:{state:'unknown'}}}}},'new')).toMatchObject({ok:false,issue:'context-source-unknown'});
  const moved={...state,source:{...d,walls:[{...wall,end:{x:8.0001,y:0}}]}};
  expect(prepareTenantExhaustHandoff(moved,s,draft)).toMatchObject({ok:false,issue:'stale-session'});
 });
 it('blocks existing IDs, historical link source resurrection and exact existing utility/return location collisions',()=>{
  const {state}=make();for(const id of ['tenant-a','e0','v0','layout-a','entrance-a','wall-a','water-a','return-a','link-water','old-missing-source'])expect(beginTenantExhaustHandoff(state,id)).toMatchObject({ok:false,issue:'id-conflict'});
  for(const d of [{...draft,xMm:'1000',yMm:'1000',flMm:'100'},{...draft,xMm:'2000',yMm:'2000',flMm:'2450'}])expect(prepareTenantExhaustHandoff(state,begin(state),d)).toMatchObject({ok:false,issue:'duplicate-location'});
  expect(prepareTenantExhaustHandoff(state,begin(state),{...draft,xMm:'1000.1',yMm:'1000',flMm:'100'}).ok).toBe(true);
 });
 it('2F local FL accepts 2450.1, rejects building ordinate 6650.1 as local, and exports level/local datum without auto conversion',()=>{
  const {d,state}=make(),twoF={...state,source:{...d,levels:[{...level,name:'2F',elevation:4.2}]}};
  const s=begin(twoF),before=JSON.stringify(twoF.source),r=prepareTenantExhaustHandoff(twoF,s,draft);
  expect(r.ok).toBe(true);if(!r.ok)throw Error(r.issue);
  expect(r.handoff.location).toEqual({x:4.0001,y:12,flM:2.4501});expect(r.levelDatumMm).toBe(4200);
  // Integer decimillimetre addition is an independent datum calculation, not saved as local FL.
  expect(Math.round(r.levelDatumMm*10)+Math.round(r.handoff.location!.flM*10000)).toBe(66501);
  for(const flMm of ['6650.1','2800.1','-0.1'])expect(prepareTenantExhaustHandoff(twoF,s,{...draft,flMm})).toMatchObject({ok:false,issue:'outside-level-fl'});
  expect(JSON.stringify(twoF.source)).toBe(before);
  const ctx=r.projectPatch.tenantContext,scene:TenantServiceReferenceSceneV1={projectId:d.project.id,context:ctx,activeLevelId:level.id,levels:twoF.source.levels,walls:d.walls,openings:d.openings,ceilings:d.ceilings,airReturnHandoffs:d.project.tenantAirReturnHandoffReferencesV1,ventilationMountReferences:undefined};
  const csv=buildTenantServiceReferenceAuditCsv(scene,d.project.tenantServiceReferenceLinksV1);expect(csv.ok).toBe(true);if(!csv.ok)throw Error(csv.issue);
  // This synthetic row contains no ASCII CSV-sensitive commas/quotes/LF in fields, so exact indexed cells are safe.
  const raw=csv.csv.split('\r\n').find(x=>x.startsWith('source,')&&x.includes(',exhaust-new,'));expect(raw).toBeDefined();
  const cells=raw!.split(',');expect(cells.length).toBe(TENANT_SERVICE_REFERENCE_AUDIT_HEADERS.length);
  const read=(key:typeof TENANT_SERVICE_REFERENCE_AUDIT_HEADERS[number])=>cells[TENANT_SERVICE_REFERENCE_AUDIT_HEADERS.indexOf(key)];
  expect(read('記録階ID')).toBe(level.id);expect(read('記録階FL(mm)')).toBe('2450.1');expect(read('資料容量状態')).toBe('unknown');expect(read('引渡し所有(記録)')).toBe('unknown-not-in-source-schema');expect(read('明示リンク記録数')).toBe('0');
 });
 it('separate explicit link capture becomes stale after +100 mm level datum edit, all local source/link bytes retain and stale draft cannot append',()=>{
  const {d,state}=make(),twoF={...state,source:{...d,levels:[{...level,name:'2F',elevation:4.2}]}},r=prep(twoF);
  const appended={...twoF.source,project:{...twoF.source.project,...r.projectPatch}};
  const scene:TenantServiceReferenceSceneV1={projectId:d.project.id,context:appended.project.tenantContext,activeLevelId:level.id,levels:appended.levels,walls:d.walls,openings:d.openings,ceilings:d.ceilings,airReturnHandoffs:d.project.tenantAirReturnHandoffReferencesV1,ventilationMountReferences:undefined};
  const raw:TenantServiceReferenceLinkV1={schemaVersion:1,id:'explicit-exhaust-link',projectId:d.project.id,tenantId:appended.project.tenantContext!.id,levelId:level.id,evidence,fingerprint:null,source:{kind:'utility-handoff',handoffId:r.handoff.id,utilityKind:'exhaust',owner:'unknown'},target:{kind:'wall-location-reference',wallId:wall.id,owner:'tenant',evidence}};
  const captured=prepareTenantServiceReferenceLinkV1(raw,scene);expect(captured.ok).toBe(true);if(!captured.ok)throw Error(captured.issue);
  expect(captured.readout).toMatchObject({identityMatch:true,state:'unknown',connection:'not-designed',capacity:'not-assessed',approval:'not-assessed'});
  expect(raw.fingerprint).toBeNull();expect(appended.project.tenantServiceReferenceLinksV1).toBe(d.project.tenantServiceReferenceLinksV1);
  // Explicit link append is separate from the earlier handoff transaction.
  const linked={...appended,project:{...appended.project,tenantServiceReferenceLinksV1:[...appended.project.tenantServiceReferenceLinksV1!,captured.link]}};
  const live:TenantExhaustHandoffState={...state,source:linked},session=begin(live,'another-exhaust'),draft2={...draft,xMm:'5000'};
  expect(prepareTenantExhaustHandoff(live,session,draft2).ok).toBe(true);
  const before=JSON.stringify(linked),moved={...live,source:{...linked,levels:[{...linked.levels[0],elevation:4.3}]}},movedScene={...scene,levels:moved.source.levels};
  expect(prepareTenantExhaustHandoff(moved,session,draft2)).toMatchObject({ok:false,issue:'stale-session'});
  expect(inspectTenantServiceReferenceLinkV1(captured.link,movedScene)).toMatchObject({identityMatch:false,state:'stale',issues:expect.arrayContaining(['fingerprint-mismatch']),connection:'not-designed',capacity:'not-assessed',approval:'not-assessed'});
  expect(prepareTenantServiceReferenceLinkV1(captured.link,movedScene)).toMatchObject({ok:false,issue:'fingerprint-mismatch'});
  expect(moved.source.project).toBe(linked.project);expect(moved.source.project.tenantContext!.utilityHandoffs.at(-1)!.location!.flM).toBe(2.4501);
  expect(Math.round(moved.source.levels[0].elevation*10000)+Math.round(r.handoff.location!.flM*10000)).toBe(67501);
  const beforeCsv=buildTenantServiceReferenceAuditCsv(scene,linked.project.tenantServiceReferenceLinksV1),afterCsv=buildTenantServiceReferenceAuditCsv(movedScene,linked.project.tenantServiceReferenceLinksV1);
  expect(beforeCsv.ok&&afterCsv.ok).toBe(true);if(!beforeCsv.ok||!afterCsv.ok)throw Error('CSV HOLD');
  const exactSourceRow=(csv:string)=>csv.split('\r\n').find(x=>x.startsWith('source,')&&x.includes(',exhaust-new,'));
  expect(exactSourceRow(beforeCsv.csv)).toBeDefined();expect(exactSourceRow(afterCsv.csv)).toBe(exactSourceRow(beforeCsv.csv));
  expect(JSON.stringify(linked)).toBe(before);expect(inspectTenantServiceReferenceLinkV1(captured.link,scene)).toEqual(captured.readout);
 });
 it('retains old records and fails closed on 33rd source, invalid link metadata and forged draft fields',()=>{
  const {d,state,context}=make();
  context.utilityHandoffs=Array.from({length:32},(_,i)=>({id:'old-h'+i,name:'旧資料'+i,kind:'water',location:null,capacity:null,evidence}));
  // Link now stale but still structurally preserved.
  expect(prepareTenantExhaustHandoff(state,begin(state),draft)).toMatchObject({ok:false,issue:'collection-limit-or-invalid'});
  const bad={...state,source:{...d,project:{...d.project,tenantServiceReferenceLinksV1:[...d.project.tenantServiceReferenceLinksV1!,d.project.tenantServiceReferenceLinksV1![0]]}}};
  expect(beginTenantExhaustHandoff(bad,'fresh')).toMatchObject({ok:false,issue:'invalid-metadata'});
  const clean=make().state;expect(prepareTenantExhaustHandoff(clean,begin(clean),{...draft,capacity:'1'} as TenantExhaustHandoffDraft)).toMatchObject({ok:false,issue:'invalid-draft'});
 });
});
