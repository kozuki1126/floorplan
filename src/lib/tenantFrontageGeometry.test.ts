import {describe,expect,it} from 'vitest';
import type {Point,TenantContextV1,TenantFrontageElementV1,TenantFrontageRectMm,TenantFrontageLayoutV1} from '../types';
import {deriveTenantFrontageFrame,projectTenantFrontagePoint} from './tenantFrontageFrame';
import {deriveTenantFrontageGeometry,TENANT_FRONTAGE_GEOMETRY_LIMITS,type TenantFrontageConceptComponent,type TenantFrontageGeometryMaster} from './tenantFrontageGeometry';
const src={state:'reference',label:'合成参考資料・施工承認なし'}as const;
const unknown={state:'unknown'}as const;
const level={id:'floor2',elevation:1.2345,height:3.5};
const rect=(s0:number,s1:number,b:number,t:number):TenantFrontageRectMm=>({startStationMm:s0,endStationMm:s1,bottomFlMm:b,topFlMm:t});
const points=[{x:0,y:0},{x:8,y:0},{x:8,y:12},{x:0,y:12}];
const context=(pts:Point[]=points,fronts:number[]=[2]):TenantContextV1=>{
 const vertices=pts.map((p,i)=>({...p,id:'v'+i}));
 return {schemaVersion:1,coordinateUnit:'m',mode:'commercial-tenant',id:'unit-a',levelId:level.id,facilityName:'参考モール',unitName:'試作区画',evidence:src,vertices,
 edges:vertices.map((v,i)=>({id:'e'+i,startVertexId:v.id,endVertexId:vertices[(i+1)%vertices.length]!.id,role:fronts.includes(i)?'mall-front':'unknown',owner:'tenant',evidence:src})),
 primaryFrontEdgeId:'e'+fronts[0],commonAreas:[],fixedReferences:[],heightLimits:[],utilityHandoffs:[]};
};
const panel=(id:string,r:TenantFrontageRectMm,kind:'opaque'|'glass'='opaque'):TenantFrontageElementV1=>({id,kind:'panel',panelKind:kind,rect:r,evidence:src});
const entrance=(id:string,r:TenantFrontageRectMm):TenantFrontageElementV1=>({id,kind:'entrance',rect:r,evidence:src});
const sign=(id:string,r:TenantFrontageRectMm):TenantFrontageElementV1=>({id,kind:'sign',rect:r,evidence:src});
const shutter=(id:string,entranceId:string,r:TenantFrontageRectMm):TenantFrontageElementV1=>({id,kind:'security-shutter',entranceId,pose:'closed-reference',rect:r,evidence:src});
const layout=(elements:TenantFrontageElementV1[],edgeId='e2',heightMm:number|null=3000):TenantFrontageLayoutV1=>({schemaVersion:1,coordinateUnit:'mm',id:'layout-'+edgeId,tenantId:'unit-a',levelId:level.id,edgeId,heightMm,evidence:src,elements});
const master=(ctx:TenantContextV1,ls:TenantFrontageLayoutV1[],ids:string[]):TenantFrontageGeometryMaster=>{
 const r=deriveTenantFrontageGeometry(ctx,[level],ls,ids);if(!r.ok)throw Error(JSON.stringify(r));return r.master;
};
function auditComponent(c:TenantFrontageConceptComponent,frame:TenantFrontageGeometryMaster['edges'][number]['frame']){
 const expected=[[c.rect.startStationMm,c.rect.bottomFlMm],[c.rect.endStationMm,c.rect.bottomFlMm],[c.rect.endStationMm,c.rect.topFlMm],[c.rect.startStationMm,c.rect.topFlMm]];
 const maxError=(corners:typeof c.worldCornersM,toleranceMm:number)=>{
  for(let i=0;i<4;i++){
   const [x,y,z]=corners[i],q=projectTenantFrontagePoint(frame,{x,y:z,elevationM:y})!;
   expect(Math.abs(q.stationMm-expected[i]![0]!)).toBeLessThanOrEqual(toleranceMm);expect(Math.abs(q.normalMm)).toBeLessThanOrEqual(toleranceMm);expect(Math.abs(q.flMm-expected[i]![1]!)).toBeLessThanOrEqual(toleranceMm);
  }
 };
 maxError(c.worldCornersM,1e-5);maxError(c.float32CornersM,.1);
 if(!c.mesh)return;
 for(const p of [c.worldCornersM,c.float32CornersM])for(let j=0;j<6;j+=3){
  const [a,b,d]=[p[c.mesh.indices[j]!]!,p[c.mesh.indices[j+1]!]!,p[c.mesh.indices[j+2]!]!];
  const u=b.map((v,i)=>v-a[i]!),v=d.map((w,i)=>w-a[i]!);
  const n=[u[1]!*v[2]!-u[2]!*v[1]!,u[2]!*v[0]!-u[0]!*v[2]!,u[0]!*v[1]!-u[1]!*v[0]!];
  expect(n.reduce((sum,v,k)=>sum+v*c.outwardNormal[k]!,0)).toBeGreaterThan(0);
 }
}
describe('tenant frontage pure 3D concept master; no normal scene integration',()=>{
 it('inline 8m frontage at FL1234.5: exact zero-thickness panels, absent entrance mesh, distinct overlay',()=>{
  const ctx=context(),opening=rect(2000,4000,0,2300);
  ctx.commonAreas=[{id:'common',name:'共用通路参考4m',polygon:[{x:0,y:12},{x:8,y:12},{x:8,y:16},{x:0,y:16}],evidence:src}];
  const l=layout([panel('left',rect(0,2000,0,3000),'glass'),entrance('door',opening),panel('above',rect(2000,4000,2300,3000)),panel('right',rect(4000,8000,0,3000)),sign('sign',rect(2000,4000,2500,2900)),shutter('shutter','door',opening)]);
  const before=JSON.stringify([ctx,l,level]),m=master(ctx,[l],['e2']),edge=m.edges[0]!;
  expect(m).toMatchObject({scope:'isolated-concept-geometry-only',thicknessMm:0,constructionStatus:'unverified',supportStatus:'unverified',operationStatus:'unverified',authoredComponentCount:6,surfaceCount:5,negativeCount:1,omittedUnknownCount:0,triangles:10,meshGroups:['panel-opaque','panel-glass-schematic','sign-overlay','shutter-closed-overlay']});
  expect(edge).toMatchObject({owner:'tenant',partitionAreaMm2:24_000_000,panelAreaMm2:19_400_000,entranceAreaMm2:4_600_000,unallocatedAreaMm2:0});
  for(const c of edge.components){expect(c.worldCornersM.every(p=>p[2]===12)).toBe(true);expect(c.outwardNormal).toEqual([0,0,1]);auditComponent(c,edge.frame);}
  const [left,door,above,right,signRef,shutterRef]=edge.components;
  expect(left!.role).toBe('panel-glass-schematic');expect(left!.worldCornersM[0]).toEqual([8,1.2345,12]);
  expect(door).toMatchObject({role:'entrance-negative',mesh:null});expect(door!.worldCornersM[2]![1]).toBeCloseTo(3.5345,10);
  expect([above!.role,right!.role]).toEqual(['panel-opaque','panel-opaque']);
  expect(signRef).toMatchObject({role:'sign-overlay',depthClass:'overlay-same-plane'});expect(shutterRef).toMatchObject({role:'shutter-closed-overlay',depthClass:'overlay-same-plane',linkedEntranceId:'door'});
  expect(shutterRef!.worldCornersM).toEqual(door!.worldCornersM);
  expect(JSON.stringify([ctx,l,level])).toBe(before);
  const noShutter=master(ctx,[{...l,elements:l.elements.filter(e=>e.id!=='shutter')}],['e2']);expect(noShutter.triangles).toBe(8);expect(noShutter.edges[0]!.components.find(c=>c.id==='door')?.mesh).toBeNull();
 });
 it('opposite directed rings preserve physical plane and outward winding at .1mm authored dimensions',()=>{
  const a=master(context(),[layout([panel('p',rect(1000.1,3000.2,50.5,2500.5))])],['e2']);
  const b=master(context([{x:0,y:12},{x:8,y:12},{x:8,y:0},{x:0,y:0}],[0]),[layout([panel('p',rect(4999.8,6999.9,50.5,2500.5))],'e0')],['e0']);
  const x=a.edges[0]!.components[0]!,y=b.edges[0]!.components[0]!;
  expect(x.outwardNormal.map(n=>n+0)).toEqual(y.outwardNormal.map(n=>n+0));expect(x.widthMm).toBeCloseTo(2000.1,10);expect(x.heightMm).toBe(2450);
  for(const [i,j] of [[0,1],[1,0],[2,3],[3,2]])for(let k=0;k<3;k++)expect(x.worldCornersM[i!]![k]).toBeCloseTo(y.worldCornersM[j!]![k]!,10);
  expect(x.mesh?.indices).not.toEqual(y.mesh?.indices);
  auditComponent(x,a.edges[0]!.frame);auditComponent(y,b.edges[0]!.frame);
 });
 it('L frontage 76㎡ with two adjacent explicit edges, distinct normals and no corner filler',()=>{
  const ctx=context([{x:0,y:0},{x:8,y:0},{x:8,y:12},{x:4,y:12},{x:4,y:7},{x:0,y:7}],[1,2]);
  // Exterior common area is not geometry (only reference); 44m² 2m wide band.
  ctx.commonAreas=[{id:'common',name:'共用参考',polygon:[{x:8,y:0},{x:10,y:0},{x:10,y:14},{x:0,y:14},{x:0,y:12},{x:8,y:12}],evidence:src}];
  ctx.edges[2]!.owner='shared';
  const area=(p:Point[])=>Math.abs(p.reduce((s,q,i)=>{const n=p[(i+1)%p.length]!;return s+q.x*n.y-n.x*q.y;},0))/2;
  expect(area(ctx.vertices)).toBe(76);expect(area(ctx.commonAreas[0]!.polygon)).toBe(44);
  const m=master(ctx,[layout([panel('a',rect(0,12000,0,3000))],'e1'),layout([panel('b',rect(0,4000,0,3000),'glass')],'e2')],['e1','e2']);
  expect(m.edges.map(e=>[e.edgeId,e.owner,e.frame.lengthMmExact])).toEqual([['e1','tenant',12000],['e2','shared',4000]]);
  const a=m.edges[0]!.components[0]!,b=m.edges[1]!.components[0]!;
  expect(a.outwardNormal.map(n=>n+0)).toEqual([1,0,0]);expect(b.outwardNormal.map(n=>n+0)).toEqual([0,0,1]);expect(a.worldCornersM[1]).toEqual(b.worldCornersM[0]);expect(a.worldCornersM[2]).toEqual(b.worldCornersM[3]);expect(m.triangles).toBe(4);
  auditComponent(a,m.edges[0]!.frame);auditComponent(b,m.edges[1]!.frame);
 });
 it('diagonal exact irrational endpoint, positive and negative normals in independent world axes',()=>{
  const ctx=context([{x:.0001,y:.0002},{x:5.1234,y:3.9876},{x:2,y:7}],[0]),r=deriveTenantFrontageFrame(ctx,level,'e0');if(!r.ok)throw Error(r.issue);
  const L=r.frame.lengthMmExact;expect(L).not.toBe(Math.round(L*10)/10);
  const m=master(ctx,[layout([panel('diag',rect(.1,L,.1,3000))],'e0')],['e0']),edge=m.edges[0]!,c=edge.components[0]!;
  expect(c.rect.endStationMm).toBe(L);expect(c.worldCornersM[1]![0]).toBeCloseTo(ctx.vertices[1]!.x,10);expect(c.worldCornersM[1]![2]).toBeCloseTo(ctx.vertices[1]!.y,10);expect(c.outwardNormal[0]).toBeGreaterThan(0);expect(c.outwardNormal[2]).toBeLessThan(0);
  auditComponent(c,edge.frame);expect(m.maxRoundTripErrorMm).toBeLessThanOrEqual(1e-5);expect(m.maxFloat32ErrorMm).toBeLessThanOrEqual(.1);
 });
 it('unknown element types including known rect are omitted; typed unknown evidence remains visibly needs-review, no inferred fill',()=>{
  const l=layout([{...panel('known',rect(0,1000,0,1000)),evidence:unknown},{id:'u1',kind:'unknown',rect:rect(1100,2000,0,1000),evidence:unknown},{id:'u2',kind:'unknown',rect:null,evidence:unknown}],'e2',null);
  const m=master(context(),[l],['e2']);expect(m.authoredComponentCount).toBe(3);expect(m.omittedUnknownCount).toBe(2);expect(m.surfaceCount).toBe(1);expect(m.edges[0]!.omittedUnknownIds).toEqual(['u1','u2']);expect(m.edges[0]!.components[0]!.evidenceState).toBe('unknown');expect(m.edges[0]!.status).toBe('needs-review');expect(m.edges[0]!.unallocatedAreaMm2).toBeNull();
 });
 it('invalid, missing, foreign, stale and unknown/landlord edge produce no master and no fallback',()=>{
  const ctx=context(points,[1,2]),a=layout([panel('a',rect(0,1000,0,1000))],'e1'),b=layout([panel('b',rect(0,1000,0,1000))]);
  const derive=(c:unknown,ls:unknown,ids:string[],levels=[level])=>deriveTenantFrontageGeometry(c,levels,ls,ids);
  for(const [c,ls,ids] of [[ctx,[a,b],[]],[ctx,[a,b],['e1','e1']],[ctx,[a,b],['e1','e2','e0']],[ctx,[a,b],['stale']],[ctx,[a,b],['e0']],[null,[a,b],['e1']],[ctx,[a,b,{...a,id:'other'}],['e2']],[ctx,[{...a,edgeId:'stale'}],['stale']]] as [unknown,unknown,string[]][]){
   const r=derive(c,ls,ids);expect(r.ok).toBe(false);expect('master'in r).toBe(false);
  }
  ctx.edges[2]!.owner='unknown';expect(derive(ctx,[a,b],['e1','e2'])).toMatchObject({ok:false,issue:'selected-layout-hold',edgeId:'e2',reason:'owner-unconfirmed'});
  ctx.edges[2]!.owner='landlord';expect(derive(ctx,[a,b],['e2'])).toMatchObject({ok:false,issue:'selected-layout-hold',reason:'landlord-reference-only'});
  expect(derive(ctx,[a,b],['e1'],[{...level,id:'foreign'}])).toMatchObject({ok:false,issue:'selected-layout-hold'});
  expect(master(ctx,[a,b],['e1']).edges.map(e=>e.edgeId)).toEqual(['e1']);
 });
 it('budget counts authored unknowns as well, no partial geometry; tiny elevated float32 collapse HOLD',()=>{
  const unknowns=Array.from({length:129},(_,i):TenantFrontageElementV1=>({id:'unknown-A'+i,kind:'unknown',rect:null,evidence:unknown}));
  const other=unknowns.map((x,i)=>({...x,id:'unknown-B'+i}));
  const ctx=context(points,[1,2]);
  expect(deriveTenantFrontageGeometry(ctx,[level],[layout(unknowns,'e1'),layout(other,'e2')],['e1','e2'])).toMatchObject({ok:false,issue:'budget-limit',reason:'authored-components'});
  const elevated={...level,elevation:5000};const tiny=layout([panel('tiny',rect(0,.1,0,.1))]);
  expect(deriveTenantFrontageGeometry(ctx,[elevated],[tiny],['e2'])).toMatchObject({ok:false,issue:'precision-hold',elementId:'tiny'});
  expect(TENANT_FRONTAGE_GEOMETRY_LIMITS.float32Mm).toBe(.1);
 });
});
