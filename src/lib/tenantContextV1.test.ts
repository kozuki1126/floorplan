import { describe, expect, it } from 'vitest';
import { createFixtureFromPreset, findAssetPreset } from '../data/fixtureAssets';
import { planningGeometryKey } from './planningReservationReference';
import { createDefaultProject } from '../data/templates';
import type { TenantContextV1 } from '../types';
import { makeDocument, parseDocument } from './storage';
import { sanitizeTenantContextV1 } from './tenantContextV1';

const unknown={state:'unknown'} as const;
const ref={state:'reference',label:'貸主図面・参考',documentRef:'A-101',recordedOn:'2026-12-25'} as const;
const rect=(x:number,y:number,w:number,h:number)=>[{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}];
const make=():TenantContextV1=>{
 const vertices=rect(0,0,7.0005,5.5).map((p,i)=>({...p,id:'vertex-'+i}));
 return {
  schemaVersion:1,coordinateUnit:'m',mode:'commercial-tenant',id:'tenant-a',levelId:'level_ground',facilityName:'駅ビル',unitName:'A-01',evidence:ref,
  vertices,edges:vertices.map((p,i)=>({id:'edge-'+i,startVertexId:p.id,endVertexId:vertices[(i+1)%vertices.length].id,role:i===2?'mall-front':'unknown',owner:'unknown',evidence:unknown})),
  primaryFrontEdgeId:'edge-2',
  commonAreas:[{id:'common-a',name:'共用通路',polygon:rect(0,5.5,7.0005,2),evidence:ref}],
  fixedReferences:[{id:'column-a',name:'貸主柱',kind:'column',owner:'landlord',polygon:rect(.1,.1,.5,.5),bottomFlM:null,topFlM:null,evidence:unknown}],
  heightLimits:[{id:'height-a',name:'梁下',polygon:rect(0,0,1,1),maxFlM:2.6505,evidence:ref}],
  utilityHandoffs:[{id:'water-a',name:'給水',kind:'water',location:{x:.1,y:0,flM:.3},capacity:null,evidence:unknown}]
 };
};
const doc=()=>makeDocument(createDefaultProject('retail'),[],[],[]);
const load=(v:unknown)=>{const d=doc();return parseDocument(JSON.stringify({...d,project:{...d.project,tenantContext:v}}));};
const reject=(v:unknown)=>{ expect(sanitizeTenantContextV1(v,new Set(['level_ground']))).toBeNull();expect(load(v)).toBeNull(); };
describe('optional v1 tenant reference persists independently',()=>{
 it('keeps standalone unchanged and JSON contains no optional tenant key',()=>{
  const original=doc(), parsed=parseDocument(JSON.stringify(original))!;
  expect(parsed.project).toEqual(original.project);
  expect(Object.hasOwn(original.project,'tenantContext')).toBe(false);
  expect(Object.hasOwn(parsed.project,'tenantContext')).toBe(false);
 });
 it('retains source reference, stable IDs, exact .1mm positions and explicit unknowns',()=>{
  const base=doc(), v=make(), before=JSON.stringify(v), d=makeDocument({...base.project,tenantContext:v},[],[],[]);
  expect(d.project.tenantContext).toEqual(v);expect(d.project.tenantContext).not.toBe(v);
  expect(parseDocument(JSON.stringify(d))?.project.tenantContext).toEqual(v);
  expect(JSON.stringify(v)).toBe(before);
  expect(d.project.footprint).toEqual(base.project.footprint);
  expect(d.project.facade).toEqual(base.project.facade);
  expect(d.project.tenantContext?.vertices[1].x).toBe(7.0005);
  expect(d.project.tenantContext?.utilityHandoffs[0].capacity).toBeNull();
 });
 it('preserves independent 8x12m inline lease + 4m common reference alongside native v4, HR and reservation metadata',()=>{
  const baseProject=createDefaultProject('retail');
  const hr=createFixtureFromPreset(findAssetPreset('hoshizaki-hr120bt-handle683')!,3,2);
  const base=parseDocument(JSON.stringify(makeDocument(baseProject,[],[hr],[])))!;
  const sourceLevelId=base.levels[0].id;
  const planningReference={
   schemaVersion:1,origin:{sampleId:'synthetic-inline-test',sourceVersion:'manifest-v1-fnv32-00000000-1',sourceLevelId,originalFootprintMm:[Math.round(base.project.frontage*1000),Math.round(base.project.depth*1000)],sourceKind:'builtin-business-sample'},
   baselineLayoutKey:planningGeometryKey(base),gaps:[],
  } as const;
  const tenant=make();
  tenant.id='inline-8x12-reference';tenant.levelId=sourceLevelId;
  tenant.vertices=rect(0,0,8,12).map((p,i)=>({...p,id:'inline-v-'+i}));
  tenant.edges=tenant.vertices.map((p,i)=>({id:'inline-edge-'+i,startVertexId:p.id,endVertexId:tenant.vertices[(i+1)%4].id,role:i===2?'mall-front':'unknown',owner:'unknown',evidence:unknown}));
  tenant.primaryFrontEdgeId='inline-edge-2';tenant.commonAreas=[{id:'inline-common',name:'共用通路参考4m',polygon:rect(0,12,8,4),evidence:unknown}];
  const authored=makeDocument({...base.project,planningReference,tenantContext:tenant},base.zones,base.fixtures,base.obstacles,{levels:base.levels});
  const restored=parseDocument(JSON.stringify(authored))!;
  expect(restored.version).toBe(4);
  expect(restored.project.tenantContext).toEqual(tenant);
  expect(restored.project.planningReference).toEqual(planningReference);
  expect(restored.project.footprint).toEqual(base.project.footprint);
  expect(restored.project.facade).toEqual(base.project.facade);
  expect(planningGeometryKey(restored)).toBe(planningGeometryKey(base));
  expect(restored.fixtures[0]).toMatchObject({assetPresetId:'hoshizaki-hr120bt-handle683',shapeKey:'fridge-four-door-single-refrigerator-closed',width:1.2,depth:.683,height:1.91});
  // Metadata-only in M1: no lease containment or renderer admission asserted.
 });
 it('allows shared perimeter with opposite winding, concave lease, unknown front and known zero capacity',()=>{
  const v=make();
  v.commonAreas[0].polygon.reverse();
  expect(sanitizeTenantContextV1(v)).toEqual(v);
  const pts=[{x:0,y:0},{x:5,y:0},{x:5,y:2},{x:3,y:2},{x:3,y:5},{x:0,y:5}];
  v.vertices=pts.map((p,i)=>({...p,id:'l-'+i}));
  v.edges=v.vertices.map((p,i)=>({id:'le-'+i,startVertexId:p.id,endVertexId:v.vertices[(i+1)%pts.length].id,role:'unknown',owner:'unknown',evidence:unknown}));
  v.commonAreas=[{id:'notch',name:'共用',polygon:rect(3,2,2,3),evidence:unknown}];
  v.primaryFrontEdgeId=null;v.utilityHandoffs[0].capacity={value:0,unit:'L/min'};
  expect(sanitizeTenantContextV1(v)).toEqual(v);
 });
 it('fails closed for invalid versions, units, foreign levels, malformed evidence and unknown fields',()=>{
  const v=make();
  for(const p of [{schemaVersion:2},{coordinateUnit:'mm'},{mode:'standalone'},{levelId:'foreign'},{id:''},{evidence:{state:'approved'}},{evidence:{state:'reference',label:'x',recordedOn:'2026-02-30'}},{mystery:1}])reject({...v,...p});
  reject(null);
  expect(()=>makeDocument({...doc().project,tenantContext:{...v,levelId:'foreign'}},[],[],[])).toThrow('Invalid tenant context');
  expect(parseDocument(JSON.stringify({...doc(),version:3,project:{...doc().project,tenantContext:v}}))).toBeNull();
 });
 it('fails closed for duplicates, nonfinite/offgrid, crossing/retracing and malformed front edges',()=>{
  const v=make();
  reject({...v,vertices:v.vertices.map((p,i)=>i===1?{...p,x:0,y:0}:p)});
  expect(sanitizeTenantContextV1({...v,vertices:v.vertices.map((p,i)=>i===1?{...p,x:NaN}:p)})).toBeNull();
  reject({...v,vertices:v.vertices.map((p,i)=>i===1?{...p,x:7.00055}:p)});
  reject({...v,vertices:[v.vertices[0],v.vertices[2],v.vertices[1],v.vertices[3]]});
  reject({...v,edges:v.edges.slice(1)});
  reject({...v,edges:v.edges.map((e,i)=>i===1?{...e,id:'edge-0'}:e)});
  reject({...v,edges:v.edges.map((e,i)=>i===1?{...e,endVertexId:'vertex-3'}:e)});
  reject({...v,primaryFrontEdgeId:'edge-0'});reject({...v,primaryFrontEdgeId:'missing'});
  reject({...v,fixedReferences:[{...v.fixedReferences[0],id:'edge-0'}]});
 });
 it('rejects 0.1mm common intrusion, identical/contained overlap and overlapping common polygons',()=>{
  const v=make();
  for(const polygon of [rect(0,5.4999,7.0005,2),rect(0,0,7.0005,5.5),rect(1,1,.1,.1),rect(-1,-1,10,10)])
   reject({...v,commonAreas:[{...v.commonAreas[0],polygon}]});
  reject({...v,commonAreas:[...v.commonAreas,{id:'common-b',name:'共用',polygon:rect(0,6,1,1),evidence:unknown}]});
 });
 it('rejects fabricated certainty and invalid landlord/height/utility references',()=>{
  const v=make();
  reject({...v,fixedReferences:[{...v.fixedReferences[0],owner:'tenant'}]});
  reject({...v,fixedReferences:[{...v.fixedReferences[0],bottomFlM:0,topFlM:null}]});
  reject({...v,fixedReferences:[{...v.fixedReferences[0],bottomFlM:2,topFlM:1}]});
  reject({...v,heightLimits:[{...v.heightLimits[0],maxFlM:0}]});
  reject({...v,utilityHandoffs:[{...v.utilityHandoffs[0],kind:'steam'}]});
  reject({...v,utilityHandoffs:[{...v.utilityHandoffs[0],capacity:{value:-1,unit:'A'}}]});
  const unknowns={...v,heightLimits:[{...v.heightLimits[0],maxFlM:null}],utilityHandoffs:[{...v.utilityHandoffs[0],location:null,capacity:null}]};
  expect(sanitizeTenantContextV1(unknowns)).toEqual(unknowns);
 });
});
