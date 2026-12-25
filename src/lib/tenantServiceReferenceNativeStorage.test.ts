import {describe,it,expect} from 'vitest';
import {createDefaultProject} from '../data/templates';
import {createFixtureFromPreset,findAssetPreset} from '../data/fixtureAssets';
import type {FloorplanDocument,Level,StoreProject,TenantContextV1,TenantEvidenceV1,Wall} from '../types';
import {makeDocument,parseDocument} from './storage';
import {planningGeometryKey} from './planningReservationReference';
import {buildPlanSvg} from './planSvg';
import {dxfBlob,fixturesCsvBlob} from './exporters';
import {historyReducer,historyStateFromDocument} from '../App';
import {inspectTenantServiceReferenceLinksV1,prepareTenantServiceReferenceLinkV1,type TenantServiceReferenceLinkV1,type TenantAirReturnHandoffReferenceV1,type TenantServiceReferenceSceneV1} from './tenantServiceReferenceCoordinationV1';
import {beginTenantServiceReferenceAuthoringV1,prepareTenantServiceReferenceAuthoringSaveV1} from './tenantServiceReferenceAuthoringV1';
const ref:TenantEvidenceV1={state:'reference',label:'合成資料・承認なし'};
const level:Level={id:'level_ground',name:'1F',height:3.2,elevation:0,locked:false};
const wall:Wall={id:'wall-a',name:'参考壁',levelId:level.id,start:{x:0,y:0},end:{x:8,y:0},thickness:.12,height:3.2,baseOffset:0,phase:'new',locked:false};
const preset='makitech-mpr3-c-cage-8576561700-reference';
function context():TenantContextV1{
 const vertices=[{id:'v0',x:0,y:0},{id:'v1',x:8,y:0},{id:'v2',x:8,y:12},{id:'v3',x:0,y:12}];
 return {schemaVersion:1,coordinateUnit:'m',mode:'commercial-tenant',id:'tenant-a',levelId:level.id,facilityName:'合成施設',unitName:'合成区画',evidence:ref,vertices,
 edges:vertices.map((v,i)=>({id:'e'+i,startVertexId:v.id,endVertexId:vertices[(i+1)%4].id,role:i===0?'mall-front':'party-wall',owner:'tenant',evidence:ref})),primaryFrontEdgeId:'e0',commonAreas:[],fixedReferences:[],heightLimits:[],
 utilityHandoffs:[{id:'water',name:'給水参考',kind:'water',location:{x:2.0001,y:0,flM:.1},capacity:null,evidence:ref}]};
}
const air:TenantAirReturnHandoffReferenceV1={schemaVersion:1,id:'air-a',tenantId:'tenant-a',levelId:level.id,kind:'general-air-return',location:{x:-.0001,y:8.0001,flM:2.5001},owner:'shared',evidence:ref};
const link:TenantServiceReferenceLinkV1={schemaVersion:1,id:'link-a',projectId:'qa-p3',tenantId:'tenant-a',levelId:level.id,evidence:ref,fingerprint:null,source:{kind:'utility-handoff',handoffId:'water',utilityKind:'water',owner:'landlord'},target:{kind:'wall-location-reference',wallId:wall.id,owner:'tenant',evidence:ref}};
const parse=(d:unknown)=>{const r=parseDocument(JSON.stringify(d));if(!r)throw Error('parse failed');return r;};
function base(withContext=false){
 const f=createFixtureFromPreset(findAssetPreset(preset)!,2,3);
 return parse(makeDocument({...createDefaultProject('retail'),id:'qa-p3',ceilingHeight:3.2,...(withContext?{tenantContext:context()}:{})},[],[{...f,id:'mpr-ref',levelId:level.id,x:2.0001,y:3.0001,phase:'new'}],[],{levels:[level],walls:[wall]}));
}
function make(d:FloorplanDocument,project:StoreProject){
 return makeDocument(project,d.zones,d.fixtures,d.obstacles,{levels:d.levels,walls:d.walls,openings:d.openings,ceilings:d.ceilings,verticalConnections:d.verticalConnections,fixtureTypes:d.fixtureTypes,materials:d.materials,assets:d.assets,underlays:d.underlays,viewSettings:d.viewSettings});
}
function scene(d:FloorplanDocument):TenantServiceReferenceSceneV1{
 return {projectId:d.project.id,activeLevelId:d.levels[0].id,context:d.project.tenantContext,levels:d.levels,walls:d.walls,openings:d.openings,ceilings:d.ceilings,ventilationMountReferences:d.project.ventilationMountReferencesV1,airReturnHandoffs:d.project.tenantAirReturnHandoffReferencesV1};
}
describe('P3e native-v4 storage integration candidate, no live save UI',()=>{
 it('standalone and existing tenant without service records keep absence; explicit [] remains separate; legacy v3 keys rejected',()=>{
  for(const b of [base(),base(true)]){
   const r=parse(make(b,b.project));expect(Object.hasOwn(r.project,'tenantServiceReferenceLinksV1')).toBe(false);expect(Object.hasOwn(r.project,'tenantAirReturnHandoffReferencesV1')).toBe(false);
   expect(parse(make(b,{...b.project,tenantServiceReferenceLinksV1:[]})).project.tenantServiceReferenceLinksV1).toEqual([]);
   const a=parse(make(b,{...b.project,tenantAirReturnHandoffReferencesV1:[]}));expect(a.project.tenantAirReturnHandoffReferencesV1).toEqual([]);expect(Object.hasOwn(a.project,'tenantServiceReferenceLinksV1')).toBe(false);
  }
  const old={app:'floorplan',version:3,project:createDefaultProject('retail'),levels:[level],zones:[],fixtures:[],obstacles:[]};
  expect(parseDocument(JSON.stringify(old))).not.toBeNull();
  for(const field of ['tenantServiceReferenceLinksV1','tenantAirReturnHandoffReferencesV1'])expect(parseDocument(JSON.stringify({...old,project:{...old.project,[field]:[]}}))).toBeNull();
 });
 it('foreign/missing context and target, unresolved and stale metadata roundtrip exact without dropping normal geometry',()=>{
  const b=base(),oldLink={...link,fingerprint:'old-snapshot',tenantId:'removed-tenant',levelId:'removed-level'};
  const input={...b.project,tenantAirReturnHandoffReferencesV1:[air],tenantServiceReferenceLinksV1:[oldLink]};
  const old=JSON.stringify(input),d=parse(make(b,input));
  expect(d.project.tenantContext).toBeUndefined();expect(d.project.tenantAirReturnHandoffReferencesV1).toEqual([air]);expect(d.project.tenantServiceReferenceLinksV1).toEqual([oldLink]);
  expect(JSON.stringify(input)).toBe(old);expect(planningGeometryKey(d)).toBe(planningGeometryKey(b));expect(d.fixtures[0]).toMatchObject({x:2.0001,y:3.0001,assetPresetId:preset});
  const audit=inspectTenantServiceReferenceLinksV1(d.project.tenantServiceReferenceLinksV1,scene(d));expect(audit).toMatchObject({ok:true,rows:[{state:'not-applicable',issues:['standalone']}]});
 });
 it('structural invalid import/invalid makeDocument fail atomically, original current doc unchanged, semantic unknown retained',()=>{
  const b=base(true),before=JSON.stringify(b);
  const invalid={...b,project:{...b.project,tenantAirReturnHandoffReferencesV1:[air],tenantServiceReferenceLinksV1:[link,{...link,id:'dup-other'}]}};
  expect(parseDocument(JSON.stringify(invalid))).toBeNull();expect(()=>make(b,invalid.project)).toThrow('Invalid tenant service references: duplicate-pair');
  expect(parseDocument(JSON.stringify({...b,project:{...b.project,tenantAirReturnHandoffReferencesV1:null}}))).toBeNull();
  expect(()=>make(b,{...b.project,tenantServiceReferenceLinksV1:undefined})).toThrow('Invalid tenant service references: invalid-collection');
  const d=parse(make(b,{...b.project,tenantAirReturnHandoffReferencesV1:[{...air,location:null,owner:'unknown',evidence:{state:'unknown'}}],tenantServiceReferenceLinksV1:[link]}));
  expect(d.project.tenantAirReturnHandoffReferencesV1![0]).toMatchObject({location:null,owner:'unknown',evidence:{state:'unknown'}});
  expect(d.project.tenantServiceReferenceLinksV1).toEqual([link]);expect(JSON.stringify(b)).toBe(before);
 });
 it('current captured reference becomes stale on 0.1mm host drift, no normal SVG/DXF/CSV or model-budget geometry change',async()=>{
  const b=base(true),prep=prepareTenantServiceReferenceLinkV1(link,scene(b));if(!prep.ok)throw Error(prep.issue);
  const d=parse(make(b,{...b.project,tenantAirReturnHandoffReferencesV1:[air],tenantServiceReferenceLinksV1:[prep.link]}));d.updatedAt=b.updatedAt;
  expect(d.project.tenantServiceReferenceLinksV1).toEqual([prep.link]);expect(d.project.tenantAirReturnHandoffReferencesV1![0].location).toEqual({x:-.0001,y:8.0001,flM:2.5001});
  expect(d.fixtures).toEqual(b.fixtures);expect(d.walls).toEqual(b.walls);expect(d.project.budgetYen).toBe(b.project.budgetYen);expect(planningGeometryKey(d)).toBe(planningGeometryKey(b));
  expect(buildPlanSvg(d)).toBe(buildPlanSvg(b));expect(await dxfBlob(d).text()).toBe(await dxfBlob(b).text());expect(await fixturesCsvBlob(d).text()).toBe(await fixturesCsvBlob(b).text());
  const drift=parse({...d,walls:[{...wall,end:{x:8.0001,y:0}}]});expect(drift.project.tenantServiceReferenceLinksV1).toEqual([prep.link]);
  const audit=inspectTenantServiceReferenceLinksV1(drift.project.tenantServiceReferenceLinksV1,scene(drift));expect(audit).toMatchObject({ok:true,rows:[{state:'stale',identityMatch:false}]});
 });
 it('future explicit one metadata commit can Undo absence/Redo exact records; no live UI Save callback or automatic history',()=>{
  const b=base(true),initial=historyStateFromDocument(b),h0={past:[],future:[],present:initial,lastKey:null,lastTime:0};
  const state={scene:scene(b),links:b.project.tenantServiceReferenceLinksV1,readOnly:false};
  const a=beginTenantServiceReferenceAuthoringV1(state,{kind:'create',linkId:link.id});if(!a.ok)throw Error(a.issue);
  const r=prepareTenantServiceReferenceAuthoringSaveV1(state,a.session,link);if(!r.ok)throw Error(r.issue);
  const h1=historyReducer(h0,{type:'commit',next:{...initial,project:{...initial.project,tenantServiceReferenceLinksV1:r.links}}});
  expect(h1.past).toHaveLength(1);expect(h1.present.project.tenantServiceReferenceLinksV1).toEqual(r.links);expect(h1.present.fixtures).toEqual(initial.fixtures);
  const u=historyReducer(h1,{type:'undo'});expect(u.present).toEqual(initial);expect(Object.hasOwn(u.present.project,'tenantServiceReferenceLinksV1')).toBe(false);
  expect(historyReducer(u,{type:'redo'}).present).toEqual(h1.present);
 });
});
