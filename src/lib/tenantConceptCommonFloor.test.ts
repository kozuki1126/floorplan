import {describe,it,expect} from 'vitest';
import type {Point,TenantContextV1,TenantFrontageLayoutV1} from '../types';
import {deriveTenantFrontageFrame} from './tenantFrontageFrame';
import {deriveTenantFrontageGeometry} from './tenantFrontageGeometry';
import {deriveTenantConceptCommonFloor,type TenantCommonFloorManifest} from './tenantConceptCommonFloor';
const source={state:'reference',label:'合成資料・実在/施工承認なし'} as const;
const level={id:'floor2',height:3.5,elevation:1.2345};
const points=[{x:0,y:0},{x:8,y:0},{x:8,y:12},{x:0,y:12}];
const rectCommon=[{x:0,y:12},{x:8,y:12},{x:8,y:16},{x:0,y:16}];
const context=(pts:Point[]=points,front=2,poly:Point[]=rectCommon):TenantContextV1=>{
 const vertices=pts.map((p,i)=>({...p,id:'v'+i}));
 return {schemaVersion:1,coordinateUnit:'m',mode:'commercial-tenant',id:'unit-a',levelId:level.id,facilityName:'合成施設',unitName:'試作区画',evidence:source,vertices,
 edges:vertices.map((v,i)=>({id:'e'+i,startVertexId:v.id,endVertexId:vertices[(i+1)%vertices.length]!.id,role:i===front?'mall-front':'unknown',owner:'tenant',evidence:source})),
 primaryFrontEdgeId:'e'+front,commonAreas:[{id:'common-a',name:'資料上の共用通路',polygon:poly.map(p=>({...p})),evidence:source}],fixedReferences:[],heightLimits:[],utilityHandoffs:[]};
};
const master=(ctx:TenantContextV1)=>{
 const id=ctx.primaryFrontEdgeId!,f=deriveTenantFrontageFrame(ctx,level,id);if(!f.ok)throw Error(f.issue);
 const l:TenantFrontageLayoutV1={schemaVersion:1,coordinateUnit:'mm',id:'layout-'+id,tenantId:ctx.id,levelId:level.id,edgeId:id,heightMm:2600,evidence:source,elements:[{id:'panel-a',kind:'panel',panelKind:'opaque',evidence:source,rect:{startStationMm:0,endStationMm:f.frame.lengthMmExact,bottomFlMm:0,topFlMm:2600}}]};
 const g=deriveTenantFrontageGeometry(ctx,[level],[l],[id]);if(!g.ok)throw Error(g.issue);return g.master;
};
const valid=(ctx:TenantContextV1)=>{const g=master(ctx),r=deriveTenantConceptCommonFloor(ctx,[level],g,'common-a');if(!r.ok)throw Error(r.reason);return r.manifest;};
function areaAudit(m:TenantCommonFloorManifest){
 let area=0;
 for(const [i,j,k]of m.triangles){
  const a=m.worldVerticesM[i]!,b=m.worldVerticesM[j]!,c=m.worldVerticesM[k]!;
  const twice=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]);
  expect(twice).toBeGreaterThan(0);area+=twice/2;
 }
 expect(area).toBeCloseTo(m.areaM2,10);
 expect(m.maxFloat32ErrorMm).toBeLessThanOrEqual(.1);
 expect(m.worldVerticesM.every(p=>p[1]===level.elevation)).toBe(true);
}
describe('M4.1 independent common-floor FL0 reference manifest',()=>{
 it('explicit source-backed inline: 8m contact, 32m², FL1234.5, zero thickness, no physical/material/camera claim',()=>{
  const ctx=context(),g=master(ctx),before=JSON.stringify([ctx,g,level]),r=deriveTenantConceptCommonFloor(ctx,[level],g,'common-a');if(!r.ok)throw Error(r.reason);
  expect(r.manifest).toMatchObject({scope:'separate-common-fl0-reference-plane-only',commonAreaId:'common-a',edgeId:'e2',layoutId:'layout-e2',sharedStationIntervalsMm:[[0,8000]],sharedFrontLengthMm:8000,areaM2:32,expectedDraws:1,expectedTextures:0,expectedTriangles:2,thicknessMm:0,actualFloorFinish:'unverified',actualFloorElevation:'unverified',cameraStandingPosition:'unverified'});
  areaAudit(r.manifest);expect(JSON.stringify([ctx,g,level])).toBe(before);
 });
 it('opposite ring direction preserves actual source world polygon and upward triangles',()=>{
  const a=valid(context()),b=valid(context([{x:0,y:12},{x:8,y:12},{x:8,y:0},{x:0,y:0}],0));
  expect(a.sourcePolygonM).toEqual(b.sourcePolygonM);expect(a.worldVerticesM).toEqual(b.worldVerticesM);
  expect(a.sharedFrontLengthMm).toBe(b.sharedFrontLengthMm);areaAudit(b);
 });
 it('partial contact keeps canonical reverse direction, not full-front approximation',()=>{
  const m=valid(context(points,2,[{x:2,y:12},{x:5,y:12},{x:5,y:14},{x:2,y:14}]));
  expect(m.sharedStationIntervalsMm).toEqual([[3000,6000]]);expect(m.sharedFrontLengthMm).toBe(3000);expect(m.areaM2).toBe(6);areaAudit(m);
 });
 it('concave common region retains gap and exact disjoint contact intervals with no inferred fill',()=>{
  const m=valid(context(points,2,[{x:0,y:12},{x:3,y:12},{x:3,y:14},{x:5,y:14},{x:5,y:12},{x:8,y:12},{x:8,y:17},{x:0,y:17}]));
  expect(m.sharedStationIntervalsMm).toEqual([[0,3000],[5000,8000]]);expect(m.sharedFrontLengthMm).toBe(6000);expect(m.areaM2).toBe(36);
  expect(m.expectedTriangles).toBe(6);areaAudit(m);
 });
 it('diagonal exact 3-4-5 frontage, same absolute plan coordinates and no snapping',()=>{
  const m=valid(context([{x:0,y:0},{x:3,y:4},{x:0,y:5}],0,[{x:0,y:0},{x:3,y:4},{x:7,y:1},{x:4,y:-3}]));
  expect(m.sharedFrontLengthMm).toBe(5000);expect(m.areaM2).toBe(25);areaAudit(m);
 });
 it('exact source collinear boundary subdivision is preserved even when triangulation omits redundant vertex',()=>{
  const m=valid(context(points,2,[{x:0,y:12},{x:4,y:12},{x:8,y:12},{x:8,y:16},{x:0,y:16}]));
  expect(m.sourcePolygonM).toHaveLength(5);expect(m.worldVerticesM).toHaveLength(5);expect(m.expectedTriangles).toBe(2);expect(m.sharedFrontLengthMm).toBe(8000);areaAudit(m);
 });
 it('fails closed when no explicit area, unknown source, foreign level, corner-only adjacency or wrap behind front',()=>{
  const c=context(),g=master(c);
  expect(deriveTenantConceptCommonFloor(c,[level],g,null)).toMatchObject({ok:false,reason:'selection-hold'});
  expect(deriveTenantConceptCommonFloor(c,[level],g,'stale')).toMatchObject({ok:false,reason:'common-area-missing'});
  c.commonAreas[0]!.evidence={state:'unknown'};
  expect(deriveTenantConceptCommonFloor(c,[level],g,'common-a')).toMatchObject({ok:false,reason:'unknown-source'});
  c.commonAreas[0]!.evidence=source;
  expect(deriveTenantConceptCommonFloor(c,[{...level,elevation:2}],g,'common-a')).toMatchObject({ok:false,reason:'stale-frame'});
  const corner=context(points,2,[{x:8,y:12},{x:10,y:12},{x:10,y:14},{x:8,y:14}]);
  expect(deriveTenantConceptCommonFloor(corner,[level],master(corner),'common-a')).toMatchObject({ok:false,reason:'no-shared-front'});
  const wrap=context(points,2,[{x:5,y:12},{x:8,y:12},{x:8,y:10},{x:10,y:10},{x:10,y:15},{x:5,y:15}]);
  expect(deriveTenantConceptCommonFloor(wrap,[level],master(wrap),'common-a')).toMatchObject({ok:false,reason:'outside-common-half-plane'});
 });
});
