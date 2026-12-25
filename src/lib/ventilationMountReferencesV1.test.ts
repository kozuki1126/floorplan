import {describe,it,expect} from 'vitest';
import type {Ceiling,FloorplanDocument,Level,Opening,Point,StoreProject,TenantContextV1,TenantFrontageLayoutV1,Wall} from '../types';
import {createDefaultProject} from '../data/templates';
import {findAssetPreset,createFixtureFromPreset} from '../data/fixtureAssets';
import {makeDocument,parseDocument} from './storage';
import {GVFR200_REFERENCE,captureGvfrMountReference,type GvfrMountReferenceV1,type GvfrMountReferenceScene,type GvfrMountTarget} from './gvfrMountReferenceV1';
import {sanitizeVentilationMountReferencesV1,inspectVentilationMountReferencesV1} from './ventilationMountReferencesV1';
import {planningGeometryKey} from './planningReservationReference';
import {projectArchitectureGeometrySignature} from './zoneArchitectureSync';
import {analyzeDesign} from './analysis';
import {equipmentScheduleEntries} from './equipmentSchedule';
import {fixturesCsvBlob,zonesCsvBlob,dxfBlob,svgBlob} from './exporters';
import {fixtureSpecificationAuditCsvBlob} from './fixtureSpecificationAudit';

const unknown={state:'unknown'} as const;
const level:Level={id:'level_ground',name:'1F',elevation:.5,height:3.2,locked:false};
const wall:Wall={id:'wall-a',name:'計画壁',levelId:level.id,start:{x:1,y:1},end:{x:5,y:1},height:3.2,baseOffset:0,thickness:.1,phase:'new',locked:false};
const ceiling:Ceiling={id:'ceiling-a',name:'計画天井',levelId:level.id,x:0,y:0,width:8,depth:12,elevation:2.65,thickness:.02,locked:false};
const opening:Opening={id:'existing-opening',name:'既存窓',kind:'window',hostWallId:wall.id,offset:3.2,width:.5,height:.5,sillHeight:1,handing:'left',operation:'fixed',locked:false};
const wallTarget:GvfrMountTarget={mode:'wall-reference',hostId:wall.id,side:1,stationMm:2000,bottomFlMm:2100};
const ceilingTarget:GvfrMountTarget={mode:'ceiling-reference',hostId:ceiling.id,centerXMm:3000,centerYMm:4000,headingDeg:37.125};
const rect=(x:number,y:number,w:number,h:number):Point[]=>[{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}];
function context():TenantContextV1{
 const vertices=rect(0,0,8,12).map((p,i)=>({...p,id:'v'+i}));
 return {schemaVersion:1,coordinateUnit:'m',mode:'commercial-tenant',id:'tenant-1',levelId:level.id,facilityName:'仮施設',unitName:'参考区画',evidence:unknown,vertices,
  edges:vertices.map((v,i)=>({id:'edge'+i,startVertexId:v.id,endVertexId:vertices[(i+1)%4].id,role:i===2?'mall-front':'unknown',owner:'tenant',evidence:unknown})),
  primaryFrontEdgeId:'edge2',commonAreas:[{id:'common',name:'参考通路',polygon:rect(0,12,8,4),evidence:unknown}],fixedReferences:[],heightLimits:[],
  utilityHandoffs:[{id:'old-exhaust-handoff',name:'別排気引渡し参考',kind:'exhaust',location:{x:1,y:10,flM:2.5},capacity:null,evidence:unknown}]};
}
const frontage:TenantFrontageLayoutV1={schemaVersion:1,coordinateUnit:'mm',id:'frontage-1',tenantId:'tenant-1',levelId:level.id,edgeId:'edge2',heightMm:3000,evidence:unknown,elements:[
 {id:'panel-1',kind:'panel',panelKind:'glass',rect:{startStationMm:0,endStationMm:8000,bottomFlMm:0,topFlMm:3000},evidence:unknown}
]};
const scene=(d:FloorplanDocument,active=d.levels[0].id):GvfrMountReferenceScene=>({projectId:d.project.id,activeLevelId:active,readOnly:false,levels:d.levels,walls:d.walls,ceilings:d.ceilings,openings:d.openings});
function uncaptured(d:FloorplanDocument,t:GvfrMountTarget,id:string):GvfrMountReferenceV1 {
 return {schemaVersion:1,coordinateUnit:'mm',id,projectId:d.project.id,levelId:level.id,product:{...GVFR200_REFERENCE},target:t,
  hostFingerprint:null,cutoutState:'unknown',concealedSpaceState:'unknown',evidence:unknown};
}
function capture(d:FloorplanDocument,t:GvfrMountTarget,id:string){
 const r=captureGvfrMountReference(uncaptured(d,t,id),scene(d));if(!r.ok)throw Error(r.issue);return r.reference;
}
function baseline():FloorplanDocument {
 const hr=createFixtureFromPreset(findAssetPreset('hoshizaki-hr120bt-handle683')!,2,2);
 const mihl=createFixtureFromPreset(findAssetPreset('maruzen-mihl10-back1325-reference')!,4,4);
 const project:StoreProject={...createDefaultProject('retail'),id:'project-gvfr',ceilingHeight:3.2,tenantContext:context(),tenantFrontageLayouts:[frontage]};
 const written=makeDocument(project,[],[{...hr,id:'old-hr',phase:'new'},{...mihl,id:'old-mihl',phase:'new'}],[],{levels:[level],walls:[wall],ceilings:[ceiling],openings:[opening]});
 const normalized=parseDocument(JSON.stringify(written));
 if(!normalized)throw Error('base normalized failed');
 normalized.project.planningReference={schemaVersion:1,origin:{sampleId:'synthetic-reference',sourceVersion:'manifest-v1-fnv32-00000000-1',sourceLevelId:level.id,originalFootprintMm:[Math.round(project.frontage*1000),Math.round(project.depth*1000)],sourceKind:'builtin-business-sample'},baselineLayoutKey:planningGeometryKey(normalized),gaps:[]};
 return normalized;
}
function write(d:FloorplanDocument,refs:unknown,changes:Partial<Pick<FloorplanDocument,'walls'|'ceilings'|'openings'|'levels'>>={}){
 return makeDocument({...d.project,ventilationMountReferencesV1:refs as GvfrMountReferenceV1[]|undefined},d.zones,d.fixtures,d.obstacles,{
  levels:changes.levels??d.levels,walls:changes.walls??d.walls,ceilings:changes.ceilings??d.ceilings,openings:changes.openings??d.openings,
  fixtureTypes:d.fixtureTypes,materials:d.materials,assets:d.assets,underlays:d.underlays,verticalConnections:d.verticalConnections,viewSettings:d.viewSettings});
}
function round(d:FloorplanDocument){const q=parseDocument(JSON.stringify(d));expect(q).not.toBeNull();if(!q)throw Error('parse');return q;}
function rows(d:FloorplanDocument){
 const r=inspectVentilationMountReferencesV1(d.project.ventilationMountReferencesV1,scene(d));if(!r.ok)throw Error(r.issue);return r.rows;
}
function stripped(d:FloorplanDocument){
 const {ventilationMountReferencesV1:_,...project}=d.project;
 void _;
 return {...d,project,updatedAt:'2026-12-25T00:00:00.000Z'};
}
describe('native-v4 detached ventilation mount reference persistence',()=>{
 it('legacy absent remains absent; explicit empty [] stays present; no generated default or mutation',()=>{
  const b=baseline(),before=JSON.stringify(b);
  const absent=round(write(b,undefined)),empty=round(write(b,[]));
  expect(Object.hasOwn(absent.project,'ventilationMountReferencesV1')).toBe(false);
  expect(Object.hasOwn(empty.project,'ventilationMountReferencesV1')).toBe(true);expect(empty.project.ventilationMountReferencesV1).toEqual([]);
  expect(stripped(absent)).toEqual(stripped(b));expect(stripped(empty)).toEqual(stripped(b));
  expect(JSON.stringify(b)).toBe(before);
  expect(sanitizeVentilationMountReferencesV1(undefined)).toEqual({ok:true,references:undefined});
  expect(sanitizeVentilationMountReferencesV1([])).toEqual({ok:true,references:[]});
 });
 it('two exact source references roundtrip independently of old fixture/tenant utilities/frontage and planning origin',()=>{
  const b=baseline(),a=capture(b,wallTarget,'vent-wall'),c=capture(b,ceilingTarget,'vent-ceiling');
  const refs=[a,c],before=JSON.stringify([b,refs]),q=round(write(b,refs));
  expect(q.version).toBe(4);expect(q.project.ventilationMountReferencesV1).toEqual(refs);expect(q.project.ventilationMountReferencesV1).not.toBe(refs);
  expect(q.project.ventilationMountReferencesV1![0]).not.toBe(a);
  expect(stripped(q)).toEqual(stripped(b));
  expect(q.project.tenantContext?.utilityHandoffs).toEqual(b.project.tenantContext?.utilityHandoffs);
  expect(q.project.tenantFrontageLayouts).toEqual(b.project.tenantFrontageLayouts);
  expect(q.project.planningReference).toEqual(b.project.planningReference);
  expect(q.fixtures.map(f=>[f.id,f.assetPresetId])).toEqual([['old-hr','hoshizaki-hr120bt-handle683'],['old-mihl','maruzen-mihl10-back1325-reference']]);
  const r=rows(q);
  expect(r.map(v=>v.result)).toMatchObject([{ok:true,state:'reference-only',installation:'hold',nativeAdmission:false},{ok:true,state:'reference-only',installation:'hold',nativeAdmission:false}]);
  expect(r.every(v=>v.result.ok&&v.result.unresolved.includes('actual-cutout-unverified'))).toBe(true);
  expect(planningGeometryKey(q)).toBe(planningGeometryKey(b));
  expect(projectArchitectureGeometrySignature(q.project)).toBe(projectArchitectureGeometrySignature(b.project));
  expect(JSON.stringify([b,refs])).toBe(before);
 });
 it('structural malformed collection, duplicate IDs, wrong exact product/alias or bogus install state rejected atomically',()=>{
  const b=baseline(),a=capture(b,wallTarget,'vent-wall'),c=capture(b,ceilingTarget,'vent-ceiling');
  const cases:[unknown,string][]=[[null,'invalid-collection'],[{},'invalid-collection'],[[a,{...c,id:a.id}],'duplicate-id'],
   [[a,{...c,product:{...c.product,model:'GV-FR 300×300'}}],'invalid-structure'],
   [[a,{...c,product:{...c.product,sourceCutoutMm:216}}],'invalid-structure'],
   [[a,{...c,product:{...c.product,visibleDepthMm:74}}],'invalid-structure'],
   [[a,{...c,product:{...c.product,manufacturerPriceStatus:'verified'}}],'invalid-structure'],
   [[a,{...c,product:{...c.product,application:'grease-exhaust'}}],'invalid-structure'],
   [[a,{...c,hostFingerprint:7}],'invalid-structure'],
   [[a,{...c,cutoutState:'verified'}],'invalid-structure'],
   [[a,{...c,target:{...c.target,mode:'floor'}}],'invalid-structure'],
   [[a,{...c,placementMode:'ceiling'}],'invalid-structure'],
   [Array.from({length:129},(_,i)=>({...a,id:'vent-'+i})),'complexity-limit']];
  for(const [v,issue]of cases){
   expect(sanitizeVentilationMountReferencesV1(v)).toMatchObject({ok:false,issue});
   expect(()=>write(b,v)).toThrow('Invalid ventilation mount references');
   expect(parseDocument(JSON.stringify({...b,project:{...b.project,ventilationMountReferencesV1:v}}))).toBeNull();
  }
  expect(b.project.ventilationMountReferencesV1).toBeUndefined();
 });
 it('original semantic stale, missing/foreign/uncaptured references preserved without pose or automatic host binding',()=>{
  const b=baseline(),a=capture(b,wallTarget,'vent-wall'),c=capture(b,ceilingTarget,'vent-ceiling');
  const unc=uncaptured(b,wallTarget,'uncaptured');
  const foreign={...c,id:'foreign-project',projectId:'else'};
  const wrongLevel={...c,id:'foreign-level',levelId:'else'};
  const changedWall={...b.walls[0],start:{x:1,y:1.1},end:{x:5,y:1.1}};
  const refs=[a,c,unc,foreign,wrongLevel],old=JSON.stringify(refs),q=round(write(b,refs,{walls:[changedWall],ceilings:[]}));
  expect(q.project.ventilationMountReferencesV1).toEqual(refs);
  const inspected=rows(q);expect(inspected.map(x=>x.result)).toMatchObject([
   {ok:false,state:'hold',issue:'stale-host',nativeAdmission:false},{ok:false,state:'hold',issue:'missing-host',nativeAdmission:false},
   {ok:false,state:'hold',issue:'uncaptured-host',nativeAdmission:false},{ok:false,state:'hold',issue:'foreign-project',nativeAdmission:false},
   {ok:false,state:'hold',issue:'foreign-level',nativeAdmission:false}]);
  expect(inspected.every(x=>!('pose' in x.result))).toBe(true);
  expect(JSON.stringify(refs)).toBe(old);
  const original=round(write(b,refs)); // restoring exact old host allows review, not mutation or new admission
  expect(rows(original)[0].result).toMatchObject({ok:true,installation:'hold',nativeAdmission:false});
  expect(rows(original)[1].result).toMatchObject({ok:true,installation:'hold',nativeAdmission:false});
  expect(original.project.ventilationMountReferencesV1).toEqual(refs);
 });
 it('native-v4 only, legacy cannot silently lose field even empty []',()=>{
  const b=baseline(),a=capture(b,wallTarget,'vent-wall');
  const {tenantContext,tenantFrontageLayouts,planningReference,...project}=b.project;
  void tenantContext;void tenantFrontageLayouts;void planningReference;
  for(const version of [1,2,3])for(const refs of [[],[a]])expect(parseDocument(JSON.stringify({...b,version,project:{...project,ventilationMountReferencesV1:refs}}))).toBeNull();
 });
 it('normal analysis/price/BOM and direct CSV/SVG/DXF do not read planning references',async()=>{
  const b=baseline(),q=round(write(b,[capture(b,wallTarget,'vent-wall'),capture(b,ceilingTarget,'vent-ceiling')]));
  // Same revision for exact byte comparison, independent of authored document time.
  const a={...b,updatedAt:'2026-12-25T00:00:00.000Z'},n={...q,updatedAt:'2026-12-25T00:00:00.000Z'};
  const analyze=(d:FloorplanDocument)=>analyzeDesign({project:d.project,zones:d.zones,fixtures:d.fixtures,fixtureTypes:d.fixtureTypes,levels:d.levels,walls:d.walls,openings:d.openings,ceilings:d.ceilings,materials:d.materials});
  const before=JSON.stringify([a,n]);
  expect(analyze(n)).toEqual(analyze(a));
  expect(equipmentScheduleEntries(n)).toEqual(equipmentScheduleEntries(a));
  expect(await fixturesCsvBlob(n).text()).toBe(await fixturesCsvBlob(a).text());
  expect(await zonesCsvBlob(n).text()).toBe(await zonesCsvBlob(a).text());
  expect(await fixtureSpecificationAuditCsvBlob(n).text()).toBe(await fixtureSpecificationAuditCsvBlob(a).text());
  expect(await (await svgBlob(n)).text()).toBe(await (await svgBlob(a)).text());
  expect(await dxfBlob(n).text()).toBe(await dxfBlob(a).text());
  expect(JSON.stringify([a,n])).toBe(before);
 });
});
