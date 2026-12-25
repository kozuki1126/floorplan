import {describe,expect,it} from 'vitest';
import type { Point, TenantContextV1, TenantReferenceOwnerV1 } from '../types';
import {deriveTenantFrontageFrame,projectTenantFrontagePlan,unprojectTenantFrontagePlan,projectTenantFrontagePoint,unprojectTenantFrontagePoint,tenantFrontageViewStation,tenantFrontageCanonicalStation,isWithinTenantFrontageStation} from './tenantFrontageFrame';
import type { TenantFrontageFrame } from './tenantFrontageFrame';
const unknown={state:'unknown'} as const;
const level={id:'level_ground',elevation:4.2505,height:3.5};
const rect=(x:number,y:number,w:number,h:number):Point[]=>[{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}];
function c(points=rect(0,0,8,12),fronts=[2],owner:TenantReferenceOwnerV1='tenant'):TenantContextV1{
 const vertices=points.map((p,i)=>({...p,id:'v'+i}));
 return {schemaVersion:1,coordinateUnit:'m',mode:'commercial-tenant',id:'unit',levelId:level.id,facilityName:'商業施設（仮）',unitName:'試作区画',evidence:unknown,
 vertices,edges:vertices.map((v,i)=>({id:'e'+i,startVertexId:v.id,endVertexId:vertices[(i+1)%vertices.length].id,role:fronts.includes(i)?'mall-front':'unknown',owner,evidence:unknown})),
 primaryFrontEdgeId:fronts.length?'e'+fronts[0]:null,commonAreas:[],fixedReferences:[],heightLimits:[],utilityHandoffs:[]};
}
function get(context:TenantContextV1,edge?:string|null):TenantFrontageFrame{
 const r=deriveTenantFrontageFrame(context,level,edge);expect(r.ok).toBe(true);
 if(!r.ok)throw Error(r.issue);return r.frame;
}
const near=(a:number,b:number)=>expect(Math.abs(a-b)).toBeLessThan(1e-9);
describe('explicit tenant frontage frame',()=>{
 it('inline 8x12m front with 4m common reference, canonical IDs and outside presentation',()=>{
  const context=c(),before=JSON.stringify(context);
  context.commonAreas=[{id:'common',name:'4m共用通路',polygon:rect(0,12,8,4),evidence:unknown}];
  const snap=JSON.stringify(context),frame=get(context);
  expect(frame).toMatchObject({edgeId:'e2',startVertexId:'v2',endVertexId:'v3',start:{x:8,y:12},end:{x:0,y:12},lengthM:8,lengthMmExact:8000,
    owner:'tenant',selection:'primary',status:'concept-reference-only',viewReversed:true});
  expect(frame.tangent.x).toBe(-1);expect(Math.abs(frame.tangent.y)).toBe(0);
  expect(Math.abs(frame.outwardNormal.x)).toBe(0);expect(frame.outwardNormal.y).toBe(1);
  expect(tenantFrontageViewStation(frame,0)).toBe(8000);
  expect(tenantFrontageViewStation(frame,8000)).toBe(0);
  expect(projectTenantFrontagePlan(frame,{x:3.25,y:13})).toEqual({stationMm:4750,normalMm:1000});
  expect(projectTenantFrontagePlan(frame,{x:3.25,y:11})).toEqual({stationMm:4750,normalMm:-1000});
  expect(JSON.stringify(context)).toBe(snap);expect(before).not.toBe(snap);
 });
 it('corner fronts require explicit edge selection and keep independent lengths and normals',()=>{
  const context=c(rect(0,0,8,12),[1,2],'shared');
  const before=JSON.stringify(context),right=get(context,'e1'),bottom=get(context,'e2');
  expect(right).toMatchObject({edgeId:'e1',lengthMmExact:12000,selection:'explicit',owner:'shared'});
  expect(bottom).toMatchObject({edgeId:'e2',lengthMmExact:8000,selection:'explicit'});
  expect(right.outwardNormal.x).toBe(1);expect(Math.abs(right.outwardNormal.y)).toBe(0);
  expect(bottom.outwardNormal.y).toBe(1);
  expect(get(context).edgeId).toBe('e1');expect(JSON.stringify(context)).toBe(before);
  expect(unprojectTenantFrontagePlan(right,{stationMm:12000,normalMm:0})).toEqual({x:8,y:12});
  expect(unprojectTenantFrontagePlan(bottom,{stationMm:0,normalMm:0})).toEqual({x:8,y:12});
  const lShape=c([{x:0,y:0},{x:8,y:0},{x:8,y:5},{x:4,y:5},{x:4,y:12},{x:0,y:12}],[2,3]);
  const notchTop=get(lShape,'e2'),notchSide=get(lShape,'e3');
  expect(notchTop.lengthMmExact).toBe(4000);expect(notchTop.outwardNormal.y).toBe(1);
  expect(notchSide.lengthMmExact).toBe(7000);expect(notchSide.outwardNormal.x).toBe(1);
 });
 it('reverse ring preserves physical outward normal and view position without rewriting canonical station',()=>{
  const a=get(c()),b=get(c([{x:0,y:12},{x:8,y:12},{x:8,y:0},{x:0,y:0}],[0]));
  expect(b.viewReversed).toBe(false);expect(b.outwardNormal.y).toBe(1);
  const p={x:2.5005,y:12.4005};
  const ap=projectTenantFrontagePlan(a,p)!,bp=projectTenantFrontagePlan(b,p)!;
  near(ap.normalMm,bp.normalMm);
  near(ap.stationMm+bp.stationMm,8000);
  near(tenantFrontageViewStation(a,ap.stationMm)!,tenantFrontageViewStation(b,bp.stationMm)!);
  expect(a.edgeId).toBe('e2');expect(b.edgeId).toBe('e0');
 });
 it('keeps斜辺 irrational exact length, .1mm station/normal/FL, and nonzero level datum round trips',()=>{
  const frame=get(c([{x:.0001,y:.0002},{x:5.1234,y:3.9876},{x:2,y:7}],[0]));
  expect(frame.lengthMmExact).not.toBe(Math.round(frame.lengthMmExact));
  const target={stationMm:1234.5,normalMm:-23.4,flMm:2700.5};
  const world=unprojectTenantFrontagePoint(frame,target)!;
  near(world.elevationM,6.951);
  const p=projectTenantFrontagePoint(frame,world)!;
  near(p.stationMm,target.stationMm);near(p.normalMm,target.normalMm);near(p.flMm,target.flMm);
  const view=tenantFrontageViewStation(frame,p.stationMm)!;near(tenantFrontageCanonicalStation(frame,view)!,p.stationMm);
  const a=projectTenantFrontagePlan(frame,frame.start)!;near(a.stationMm,0);near(a.normalMm,0);
  const b=projectTenantFrontagePlan(frame,frame.end)!;near(b.stationMm,frame.lengthMmExact);near(b.normalMm,0);
 });
 it('does not clamp off-edge points or fabricate a reference for invalid selection',()=>{
  const context=c(rect(0,0,8,12),[1,2]),frame=get(context);
  for(const s of [-.1,frame.lengthMmExact+.1]){
   expect(isWithinTenantFrontageStation(frame,s)).toBe(false);
   const p=unprojectTenantFrontagePlan(frame,{stationMm:s,normalMm:0})!;
   near(projectTenantFrontagePlan(frame,p)!.stationMm,s);
  }
  expect(isWithinTenantFrontageStation(frame,0)).toBe(true);
  expect(isWithinTenantFrontageStation(frame,frame.lengthMmExact)).toBe(true);
  expect(deriveTenantFrontageFrame(context,level,null)).toEqual({ok:false,issue:'front-unselected'});
  expect(deriveTenantFrontageFrame(context,level,'missing')).toEqual({ok:false,issue:'stale-edge'});
  expect(deriveTenantFrontageFrame(context,level,'')).toEqual({ok:false,issue:'stale-edge'});
  expect(deriveTenantFrontageFrame(context,level,'e0')).toEqual({ok:false,issue:'not-mall-front'});
  expect(deriveTenantFrontageFrame({...context,primaryFrontEdgeId:null},level)).toEqual({ok:false,issue:'front-unselected'});
  expect(deriveTenantFrontageFrame({...context,primaryFrontEdgeId:'deleted'},level)).toEqual({ok:false,issue:'invalid-context'});
  expect(deriveTenantFrontageFrame(context,{...level,id:'foreign'})).toEqual({ok:false,issue:'foreign-level'});
  expect(deriveTenantFrontageFrame(context,{...level,height:NaN})).toEqual({ok:false,issue:'invalid-level'});
 });
 it('holds unknown or landlord owner and malformed/legacy context; shared remains concept only',()=>{
  expect(deriveTenantFrontageFrame(c(rect(0,0,8,12),[1,2],'unknown'),level)).toEqual({ok:false,issue:'owner-unconfirmed'});
  expect(deriveTenantFrontageFrame(c(rect(0,0,8,12),[1,2],'landlord'),level)).toEqual({ok:false,issue:'landlord-reference-only'});
  const context=c(rect(0,0,8,12),[1,2],'shared');
  context.edges[1].owner='unknown';expect(deriveTenantFrontageFrame(context,level)).toEqual({ok:false,issue:'owner-unconfirmed'});
  expect(get(context,'e2').status).toBe('concept-reference-only');
  expect(deriveTenantFrontageFrame(undefined,level)).toEqual({ok:false,issue:'invalid-context'});
  expect(projectTenantFrontagePlan(get(context,'e2'),{x:Infinity,y:0})).toBeNull();
  expect(unprojectTenantFrontagePoint(get(context,'e2'),{stationMm:1,normalMm:0,flMm:NaN})).toBeNull();
 });
});
