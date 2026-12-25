import {describe,it,expect} from 'vitest';
import type {Point,TenantContextV1,TenantFrontageLayoutV1,TenantFrontageElementV1} from '../types';
import {deriveTenantFrontageGeometry,type TenantFrontageGeometryMaster} from './tenantFrontageGeometry';
import {projectTenantFrontageConcept} from './tenantFrontageProjection';
const evidence={state:'reference',label:'合成参考'}as const;
const level={id:'level',elevation:1.2345,height:3.5};
const points=[{x:0,y:0},{x:8,y:0},{x:8,y:12},{x:0,y:12}];
const ctx=(pts:Point[]=points,fronts=[2]):TenantContextV1=>{
 const vertices=pts.map((p,i)=>({...p,id:'v'+i}));
 return {schemaVersion:1,coordinateUnit:'m',mode:'commercial-tenant',id:'tenant',levelId:level.id,facilityName:'合成',unitName:'合成',evidence,vertices,edges:vertices.map((v,i)=>({id:'e'+i,startVertexId:v.id,endVertexId:vertices[(i+1)%vertices.length]!.id,role:fronts.includes(i)?'mall-front':'unknown',owner:'tenant',evidence})),primaryFrontEdgeId:'e'+fronts[0],commonAreas:[],fixedReferences:[],heightLimits:[],utilityHandoffs:[]};
};
const panel=(id:string,start:number,end:number):TenantFrontageElementV1=>({id,kind:'panel',panelKind:'glass',rect:{startStationMm:start,endStationMm:end,bottomFlMm:0,topFlMm:3000},evidence});
const front=(elements:TenantFrontageElementV1[],edgeId='e2'):TenantFrontageLayoutV1=>({schemaVersion:1,coordinateUnit:'mm',id:'layout-'+edgeId,tenantId:'tenant',levelId:level.id,edgeId,heightMm:3000,evidence,elements});
const master=(c:TenantContextV1,l:TenantFrontageLayoutV1[],ids:string[]):TenantFrontageGeometryMaster=>{const r=deriveTenantFrontageGeometry(c,[level],l,ids);if(!r.ok)throw Error(JSON.stringify(r));return r.master;};
describe('CPU perspective projection only, no renderer',()=>{
 it('all three common-side views fit and preserve canonical geometry; entrance negative before same-plane overlay',()=>{
  const opening={startStationMm:2000.1,endStationMm:4000.2,bottomFlMm:0,topFlMm:2300};
  const l=front([panel('left',0,2000.1),{id:'shutter',kind:'security-shutter',entranceId:'entrance',pose:'closed-reference',rect:opening,evidence},{id:'entrance',kind:'entrance',rect:opening,evidence},panel('right',4000.2,8000)]);
  const m=master(ctx(),[l],['e2']),before=JSON.stringify(m);
  for(const view of ['front','oblique-left','oblique-right']as const){
   const p=projectTenantFrontageConcept(m,view);expect(p.ok).toBe(true);if(!p.ok)throw Error(p.reason);
   expect(p.eyeM[2]).toBeGreaterThan(12);expect(p.maxScreenExtentPx[0]).toBeGreaterThanOrEqual(42);expect(p.maxScreenExtentPx[1]).toBeGreaterThanOrEqual(42);expect(p.maxScreenExtentPx[2]).toBeLessThanOrEqual(918);expect(p.maxScreenExtentPx[3]).toBeLessThanOrEqual(458);
   const rows=p.edges[0]!.elements;expect(rows.map(r=>r.component.id)).toEqual(['left','right','entrance','shutter']);expect(rows[2]!.component.mesh).toBeNull();expect(rows[2]!.points).toEqual(rows[3]!.points);expect(JSON.stringify(m)).toBe(before);
  }
 });
 it('two adjacent outward normals have a common-side combined view; no geometry merge',()=>{
  const m=master(ctx(points,[1,2]),[front([panel('a',0,12000)],'e1'),front([panel('b',0,8000)],'e2')],['e1','e2']);
  const p=projectTenantFrontageConcept(m,'front');expect(p.ok).toBe(true);if(!p.ok)throw Error(p.reason);
  expect(p.eyeM[0]).toBeGreaterThan(8);expect(p.eyeM[2]).toBeGreaterThan(12);expect(p.edges.map(e=>e.edgeId)).toEqual(['e1','e2']);
 });
 it('stepped parallel fronts with projected overlap cannot be painter-sorted into a false combined façade',()=>{
  const c=ctx([{x:0,y:0},{x:8,y:0},{x:8,y:12},{x:4,y:12},{x:4,y:7},{x:0,y:7}],[2,4]);
  const m=master(c,[front([panel('a',0,4000)],'e2'),front([panel('b',0,4000)],'e4')],['e2','e4']);
  const p=['oblique-left','oblique-right'].map(view=>projectTenantFrontageConcept(m,view as 'oblique-left'|'oblique-right'));
  expect(p.some(x=>!x.ok&&x.reason==='projected-edge-overlap')).toBe(true);
 });
 it('opposing common-side normals or selected empty edge hold atomically, not silent omission',()=>{
  const m=master(ctx(points,[0,2]),[front([panel('a',0,8000)],'e0'),front([panel('b',0,8000)],'e2')],['e0','e2']);
  const r=projectTenantFrontageConcept(m,'front');expect(r).toEqual({ok:false,reason:'combined-common-side-unresolved'});expect('edges'in r).toBe(false);
  const e=master(ctx(points,[1,2]),[front([],'e1'),front([panel('b',0,8000)],'e2')],['e1','e2']);expect(projectTenantFrontageConcept(e,'front')).toEqual({ok:false,reason:'empty-reference'});
 });
});
