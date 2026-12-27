import {describe,it,expect} from 'vitest';
import type {Level,TenantContextV1,TenantEvidenceV1,TenantFrontageLayoutV1,Point,Wall} from '../types';
import {createInitialDocument} from './storage';
import {beginTenantContextAuthoring,prepareTenantContextAuthoringSave} from './tenantContextAuthoringV1';
import {prepareTenantServiceReferenceLinkV1,type TenantServiceReferenceLinkV1,type TenantServiceReferenceSceneV1} from './tenantServiceReferenceCoordinationV1';
import {buildTenantServiceReferenceAuditCsv,TENANT_SERVICE_REFERENCE_AUDIT_HEADERS} from './tenantServiceReferenceAuditCsv';
import {beginTenantUtilityReference,prepareTenantUtilityReference,prepareTenantUtilityReferenceCommit,type TenantUtilityReferenceState,type TenantUtilityReferenceDraft} from './tenantUtilityReferenceAuthoringV1';
import {buildTenantLeaseReferenceSvg} from './tenantLeaseReferenceSvg';
import {buildPlanSvg} from './planSvg';
import {dxfBlob,fixturesCsvBlob} from './exporters';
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
function scene(s:TenantUtilityReferenceState,context:TenantContextV1):TenantServiceReferenceSceneV1{const d=s.source;return {projectId:d.project.id,context,activeLevelId:s.activeLevelId,levels:d.levels,walls:d.walls,openings:d.openings,ceilings:d.ceilings,airReturnHandoffs:d.project.tenantAirReturnHandoffReferencesV1,ventilationMountReferences:d.project.ventilationMountReferencesV1};}
describe('append-only non-exhaust utility source reference; no connection/capacity evaluation/approval',()=>{
 it('canonical documented local coordinates and literal zero capacity; detached source record, other objects retained',()=>{
  const {d,state,context}=make(),before=JSON.stringify(d),r=prep(state);
  expect(r.handoff).toEqual({id:'utility-new',name:draft.name,kind:'power',location:{x:4.0001,y:12,flM:2.0001},capacity:{value:0,unit:'kW'},evidence:{state:'reference',label:draft.sourceLabel,documentRef:draft.sourceRef}});
  expect(JSON.stringify(r.handoff.location!.flM)).toBe('2.0001');expect(r).toMatchObject({locationClass:'boundary',levelDatumMm:1234.5,scope:'facility-utility-reference-only',owner:'not-in-source-schema',connection:'not-designed',capacityEvaluation:'not-assessed',approval:'not-assessed'});
  expect(Object.keys(r.projectPatch)).toEqual(['tenantContext']);expect('owner'in r.handoff).toBe(false);
  const {utilityHandoffs,...rest}=r.projectPatch.tenantContext,{utilityHandoffs:old,...original}=context;
  expect(rest).toEqual(original);expect(utilityHandoffs.slice(0,-1)).toEqual(old);expect(utilityHandoffs).toHaveLength(old.length+1);
  const next={...d,project:{...d.project,...r.projectPatch}};for(const k of ['walls','openings','ceilings','fixtures','obstacles','zones','levels']as const)expect(next[k]).toBe(d[k]);
  expect(next.project.tenantServiceReferenceLinksV1).toBe(d.project.tenantServiceReferenceLinksV1);expect(next.project.tenantAirReturnHandoffReferencesV1).toBe(d.project.tenantAirReturnHandoffReferencesV1);expect(next.project.budgetYen).toBe(d.project.budgetYen);
  expect(JSON.stringify(d)).toBe(before);r.handoff.location!.x=0;expect(JSON.stringify(d)).toBe(before);
 });
 it('explicit supported kinds; no exhaust, air-return alias or generic default, no guessed coordinates or unit',()=>{
  const {state}=make();
  for(const kind of ['power','water','drain','gas','refrigerant','data']as const){
   const a=prep(state,{...draft,kind,...noLocation,...noCapacity});expect(a.handoff).toMatchObject({kind,location:null,capacity:null});expect(a.locationClass).toBe('unknown');
  }
  for(const kind of ['','exhaust','general-air-return','air-conditioning','other'])expect(prepareTenantUtilityReference(state,begin(state),{...draft,kind}as TenantUtilityReferenceDraft)).toMatchObject({ok:false,issue:'utility-kind-required'});
 });
 it('known and unknown location/capacity independently explicit; no partial unknown or fallback defaults',()=>{
  const {state}=make(),s=begin(state);
  expect(prep(state,{...draft,...noLocation}).handoff).toMatchObject({location:null,capacity:{value:0,unit:'kW'}});
  expect(prep(state,{...draft,...noCapacity}).handoff).toMatchObject({location:{x:4.0001,y:12,flM:2.0001},capacity:null});
  expect(prepareTenantUtilityReference(state,s,{...draft,locationMode:'unknown'})).toMatchObject({ok:false,issue:'invalid-draft'});
  expect(prepareTenantUtilityReference(state,s,{...draft,locationMode:''})).toMatchObject({ok:false,issue:'location-state-required'});
  expect(prepareTenantUtilityReference(state,s,{...draft,capacityMode:'unknown'})).toMatchObject({ok:false,issue:'invalid-capacity'});
  expect(prepareTenantUtilityReference(state,s,{...draft,capacityMode:''})).toMatchObject({ok:false,issue:'capacity-state-required'});
  for(const patch of [{xMm:''},{yMm:''},{flMm:''},{capacityValue:''},{capacityUnit:''}]){
   const r=prepareTenantUtilityReference(state,s,{...draft,...patch});expect(r.ok).toBe(false);
  }
 });
 it('capacity literal exact decimal roundtrip, zero distinct from null, no unit conversion or precision loss',()=>{
  const {state}=make(),s=begin(state);
  for(const [raw,value]of [['0',0],['0.000000',0],['0.000001',.000001],['12.340000',12.34],['1000000000000',1e12]]as const){
   const r=prep(state,{...draft,capacityValue:raw,capacityUnit:'L/min'});expect(r.handoff.capacity).toEqual({value,unit:'L/min'});
  }
  for(const bad of ['-0','-1','+1','01','1e3','NaN','Infinity','1000000000001','100000000000.000001','0.0000001',' 1','1 '])expect(prepareTenantUtilityReference(state,s,{...draft,capacityValue:bad})).toMatchObject({ok:false,issue:'invalid-capacity'});
  for(const unit of ['',' ','bad\u0001unit','x'.repeat(257)])expect(prepareTenantUtilityReference(state,s,{...draft,capacityUnit:unit})).toMatchObject({ok:false,issue:'invalid-capacity'});
  expect(prep(state,{...draft,capacityValue:'12.5',capacityUnit:'A'}).handoff.capacity).toEqual({value:12.5,unit:'A'});
 });
 it('0.1mm exact in-lease winding, boundary vs outside, local FL not building datum, canonical JSON',()=>{
  const {state,d}=make(),twoF={...state,source:{...d,levels:[{...level,name:'2F',elevation:4.2}]}},s=begin(twoF);
  const r=prep(twoF,{...draft,xMm:'2000.1',yMm:'11999.9',flMm:'2000.1'});expect(r.locationClass).toBe('inside');expect(JSON.stringify(r.handoff.location)).toBe('{"x":2.0001,"y":11.9999,"flM":2.0001}');
  expect(Math.round(r.levelDatumMm*10)+Math.round(r.handoff.location!.flM*10000)).toBe(62001);
  for(const flMm of ['6200.1','-0.1','2800.1'])expect(prepareTenantUtilityReference(twoF,s,{...draft,flMm})).toMatchObject({ok:false,issue:'outside-level-fl'});
  for(const xMm of ['','1e3','4000.01','+4','NaN'])expect(prepareTenantUtilityReference(twoF,s,{...draft,xMm})).toMatchObject({ok:false,issue:'invalid-draft'});
  expect(prepareTenantUtilityReference(twoF,s,{...draft,yMm:'12000.1'})).toMatchObject({ok:false,issue:'outside-lease'});
  const diagonal=make([{x:0,y:0},{x:8,y:8},{x:0,y:12}]).state;expect(prep(diagonal,{...draft,xMm:'4000.1',yMm:'4000.1'}).locationClass).toBe('boundary');
  expect(prepareTenantUtilityReference(diagonal,begin(diagonal),{...draft,xMm:'4000.1',yMm:'4000.0'})).toMatchObject({ok:false,issue:'outside-lease'});
  const concave=make([{x:0,y:0},{x:8,y:0},{x:8,y:5},{x:5,y:5},{x:5,y:12},{x:0,y:12}]).state;expect(prepareTenantUtilityReference(concave,begin(concave),{...draft,xMm:'5000.1',yMm:'7000'})).toMatchObject({ok:false,issue:'outside-lease'});
 });
 it('exact existing utility and return location collisions fail; distinct grid and genuinely distinct unknown records retained',()=>{
  const {state,d}=make(),s=begin(state);
  for(const d of [{...draft,xMm:'1000',yMm:'1000',flMm:'100'},{...draft,xMm:'3000',yMm:'3000',flMm:'2300'},{...draft,xMm:'2000',yMm:'2000',flMm:'2450'}])expect(prepareTenantUtilityReference(state,s,d)).toMatchObject({ok:false,issue:'duplicate-location'});
  expect(prepareTenantUtilityReference(state,s,{...draft,xMm:'1000.1',yMm:'1000',flMm:'100'}).ok).toBe(true);
  const u={...draft,...noLocation,...noCapacity},first=prep(state,u),next={...state,source:{...d,project:{...d.project,...first.projectPatch}}};
  expect(prepareTenantUtilityReference(next,begin(next,'second'),u)).toMatchObject({ok:false,issue:'duplicate-source'});
  const reordered={...next,source:{...next.source,project:{...next.source.project,tenantContext:{...next.source.project.tenantContext!,utilityHandoffs:next.source.project.tenantContext!.utilityHandoffs.map(h=>({evidence:h.evidence,capacity:h.capacity,location:h.location,kind:h.kind,name:h.name,id:h.id}))}}}};
  expect(prepareTenantUtilityReference(reordered,begin(reordered,'second'),u)).toMatchObject({ok:false,issue:'duplicate-source'});
  expect(prepareTenantUtilityReference(next,begin(next,'second'),{...u,sourceRef:'QA-U-02'}).ok).toBe(true);
  expect(prepareTenantUtilityReference(next,begin(next,'second'),{...u,kind:'water'}).ok).toBe(true);
 });
 it('read-only, lock, other/duplicate level, missing/unverified context, provenance, malformed metadata and stale state fail closed',()=>{
  const {state,d}=make(),s=begin(state);
  expect(beginTenantUtilityReference({...state,readOnly:true},'new')).toMatchObject({ok:false,issue:'read-only'});
  expect(beginTenantUtilityReference({...state,activeLevelId:'other'},'new')).toMatchObject({ok:false,issue:'invalid-level'});
  expect(beginTenantUtilityReference({...state,source:{...d,levels:[{...level,locked:true}]}},'new')).toMatchObject({ok:false,issue:'locked-level'});
  expect(beginTenantUtilityReference({...state,source:{...d,levels:[level,level]}},'new')).toMatchObject({ok:false,issue:'invalid-level'});
  expect(beginTenantUtilityReference({...state,source:{...d,project:{...d.project,tenantContext:undefined}}},'new')).toMatchObject({ok:false,issue:'missing-context'});
  expect(beginTenantUtilityReference({...state,source:{...d,project:{...d.project,tenantContext:{...d.project.tenantContext!,evidence:{state:'unknown'}}}}},'new')).toMatchObject({ok:false,issue:'context-source-unknown'});
  for(const patch of [{sourceLabel:''},{sourceRef:''},{sourceRef:' '},{sourceLabel:'bad\u0001'}])expect(prepareTenantUtilityReference(state,s,{...draft,...patch})).toMatchObject({ok:false,issue:'source-required'});
  expect(prepareTenantUtilityReference(state,s,{...draft,recordedOn:'2026-02-30'})).toMatchObject({ok:false,issue:'collection-limit-or-invalid'});
  const bad={...state,source:{...d,project:{...d.project,tenantServiceReferenceLinksV1:[...d.project.tenantServiceReferenceLinksV1!,d.project.tenantServiceReferenceLinksV1![0]]}}};expect(beginTenantUtilityReference(bad,'new')).toMatchObject({ok:false,issue:'invalid-metadata'});
  for(const changed of [{...state,source:{...d,levels:[{...level,elevation:1.3345}]}},{...state,source:{...d,walls:[{...wall,end:{x:8.0001,y:0}}]}},{...state,source:{...d,project:{...d.project,notes:'別編集'}}}])expect(prepareTenantUtilityReference(changed,s,draft)).toMatchObject({ok:false,issue:'stale-session'});
 });
 it('old IDs including historical link target, generic context edit and forged preview blocked; cap32',()=>{
  const {state,d,context}=make(),s=begin(state),r=prep(state);
  for(const id of ['tenant-a','e0','v0','layout-a','entrance-a','wall-a','water-a','exhaust-a','return-a','link-water','old-missing-source'])expect(beginTenantUtilityReference(state,id)).toMatchObject({ok:false,issue:'id-conflict'});
  const general={projectId:d.project.id,context,levels:d.levels,activeLevelId:level.id,layouts:d.project.tenantFrontageLayouts,readOnly:false};const b=beginTenantContextAuthoring(general,{kind:'edit',contextId:context.id});if(!b.ok)throw Error(b.issue);
  expect(prepareTenantContextAuthoringSave(general,b.session,r.projectPatch.tenantContext)).toMatchObject({ok:false,issue:'fixed-reference-changed'});
  expect(prepareTenantUtilityReferenceCommit(state,s,draft,r.handoff)).toEqual(r);
  for(const forged of [{...r.handoff,capacity:null},{...r.handoff,owner:'tenant'},{...r.handoff,kind:'gas'},undefined])expect(prepareTenantUtilityReferenceCommit(state,s,draft,forged)).toMatchObject({ok:false,issue:'preview-changed'});
  expect(prepareTenantUtilityReference(state,s,{...draft,owner:'landlord'}as TenantUtilityReferenceDraft)).toMatchObject({ok:false,issue:'invalid-draft'});
  const many=make();many.context.utilityHandoffs=Array.from({length:32},(_,i)=>({id:'old-'+i,name:'資料'+i,kind:'water',location:null,capacity:null,evidence}));
  expect(prepareTenantUtilityReference(many.state,begin(many.state),draft)).toMatchObject({ok:false,issue:'collection-limit-or-invalid'});
 });
 it('existing reference CSV rows exact + one source row, null/zero/no owner/no link/no approval visible; unknown geometry omitted from lease SVG',()=>{
  const {state,d,context}=make(),before=buildTenantServiceReferenceAuditCsv(scene(state,context),d.project.tenantServiceReferenceLinksV1);if(!before.ok)throw Error(before.issue);
  for(const x of [prep(state),prep(state,{...draft,...noLocation,...noCapacity})]){
   const ctx=x.projectPatch.tenantContext,csv=buildTenantServiceReferenceAuditCsv(scene(state,ctx),d.project.tenantServiceReferenceLinksV1);if(!csv.ok)throw Error(csv.issue);
   const lines=csv.csv.split('\r\n');const added=lines.filter(l=>l.startsWith('source,')&&l.includes(',utility-new,'));expect(added).toHaveLength(1);expect(lines.filter(l=>l!==added[0]).join('\r\n')).toBe(before.csv);
   const cells=added[0].split(',');expect(cells.length).toBe(TENANT_SERVICE_REFERENCE_AUDIT_HEADERS.length);const read=(key:typeof TENANT_SERVICE_REFERENCE_AUDIT_HEADERS[number])=>cells[TENANT_SERVICE_REFERENCE_AUDIT_HEADERS.indexOf(key)];
   expect(read('引渡し所有(記録)')).toBe('unknown-not-in-source-schema');expect(read('明示リンク記録数')).toBe('0');expect(read('接続状態')).toBe('not-designed');expect(read('容量評価')).toBe('not-assessed');expect(read('承認判定')).toBe('not-assessed');
   expect(read('位置状態')).toBe(x.handoff.location?'recorded':'unknown');expect(read('記録階FL(mm)')).toBe(x.handoff.location?'2000.1':'');expect(read('資料容量値')).toBe(x.handoff.capacity?'0':'');expect(read('資料容量状態')).toBe(x.handoff.capacity?'recorded':'unknown');
   const lease=buildTenantLeaseReferenceSvg({context:ctx,activeLevelId:state.activeLevelId,levels:d.levels,fixtures:d.fixtures,walls:d.walls,openings:d.openings,ceilings:d.ceilings});expect(lease.ok).toBe(true);if(!lease.ok)throw Error(lease.reason);
   if(x.handoff.location)expect(lease.svg).toContain('data-role="utility-location-reference" data-reference-id="utility-new"');else{expect(lease.svg).not.toContain('data-role="utility-location-reference" data-reference-id="utility-new"');expect(lease.svg).toContain('data-location="unknown"');}
   expect(lease.svg).toContain('data-role="reference-schedule-row" data-reference-id="utility-new"');
  }
 });
 it('ordinary plan SVG/DXF/fixture CSV unchanged; exactly one new source row, no equipment model or price',async()=>{
  const {d,state}=make(),r=prep(state),next={...d,project:{...d.project,...r.projectPatch}};
  expect(buildPlanSvg(next)).toBe(buildPlanSvg(d));expect(await dxfBlob(next).text()).toBe(await dxfBlob(d).text());expect(await fixturesCsvBlob(next).text()).toBe(await fixturesCsvBlob(d).text());
  expect(next.fixtures).toBe(d.fixtures);expect(next.project.budgetYen).toBe(d.project.budgetYen);
 });
});
