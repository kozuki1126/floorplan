import {describe,it,expect,vi} from 'vitest';
import * as THREE from 'three';
import type {TenantContextV1,TenantFrontageLayoutV1,TenantFrontageElementV1,Point} from '../types';
import {deriveTenantFrontageGeometry} from './tenantFrontageGeometry';
import {buildTenantConceptThreeScene} from './tenantConceptThreeScene';
const evidence={state:'reference',label:'合成QA参考'}as const;
const level={id:'l',elevation:1.2345,height:3};
const points=[{x:0,y:0},{x:8,y:0},{x:8,y:12},{x:0,y:12}];
const context=(pts:Point[]=points,fronts=[2]):TenantContextV1=>{
 const vertices=pts.map((p,i)=>({...p,id:'v'+i}));
 return {schemaVersion:1,coordinateUnit:'m',mode:'commercial-tenant',id:'tenant',levelId:level.id,facilityName:'合成施設',unitName:'QA',evidence,vertices,edges:vertices.map((v,i)=>({id:'e'+i,startVertexId:v.id,endVertexId:vertices[(i+1)%vertices.length]!.id,role:fronts.includes(i)?'mall-front':'unknown',owner:'tenant',evidence})),primaryFrontEdgeId:'e'+fronts[0],commonAreas:[],fixedReferences:[],heightLimits:[],utilityHandoffs:[]};
};
const rect=(s0:number,s1:number,f0:number,f1:number)=>({startStationMm:s0,endStationMm:s1,bottomFlMm:f0,topFlMm:f1});
const panel=(id:string,r:ReturnType<typeof rect>,panelKind:'glass'|'opaque'='opaque'):TenantFrontageElementV1=>({id,kind:'panel',panelKind,rect:r,evidence});
const l=(elements:TenantFrontageElementV1[],edgeId='e2'):TenantFrontageLayoutV1=>({schemaVersion:1,coordinateUnit:'mm',id:'layout-'+edgeId,tenantId:'tenant',levelId:level.id,edgeId,heightMm:2600,evidence,elements});
const master=(ctx:TenantContextV1,ls:TenantFrontageLayoutV1[],ids:string[])=>{const r=deriveTenantFrontageGeometry(ctx,[level],ls,ids);if(!r.ok)throw Error(r.issue);return r.master;};
describe('tenant independent Three scene CPU allocation (not GPU proof)',()=>{
 it('measures 4 role batches / exact 10 triangles; no negative/opening or unknown vertices, no GL/context',()=>{
  const o=rect(2000.1,4000.2,0,2100),m=master(context(),[l([panel('glass',rect(0,2000.1,0,2600),'glass'),{id:'opening',kind:'entrance',rect:o,evidence},panel('opaque',rect(4000.2,8000,0,2600)),panel('above',rect(2000.1,4000.2,2100,2600)),{id:'sign',kind:'sign',rect:rect(2000.1,4000.2,2200,2500),evidence},{id:'shutter',kind:'security-shutter',entranceId:'opening',pose:'closed-reference',rect:o,evidence},{id:'unknown',kind:'unknown',rect:null,evidence:{state:'unknown'}}])],['e2']);
  const before=JSON.stringify(m),r=buildTenantConceptThreeScene(m,'front',1.92);if(!r.ok)throw Error(r.reason);
  const c=r.candidate;expect(c.expectedDraws).toBe(4);expect(c.expectedTriangles).toBe(10);expect(c.materialCount).toBe(4);expect(c.textureCount).toBe(0);expect(c.lineage.map(x=>x.elementId).sort()).toEqual(['above','glass','opaque','shutter','sign']);expect(c.maxVertexErrorMm).toBeLessThanOrEqual(.1);expect(c.scene.environment).toBeNull();expect(c.scene.userData.exportExcluded).toBe(true);
  let tris=0,meshes=0,vertices=0;const disposals:ReturnType<typeof vi.fn>[]=[];
  c.scene.traverse(obj=>{
   if(!(obj instanceof THREE.Mesh))return;meshes++;expect(obj.userData.exportExcluded).toBe(true);expect(obj.material).toBeInstanceOf(THREE.MeshBasicMaterial);expect(obj.material.transparent).toBe(false);expect(obj.material.map).toBeNull();expect(obj.castShadow).toBe(false);expect(obj.receiveShadow).toBe(false);
   const role=obj.userData.role,overlay=role==='sign-overlay'||role==='shutter-closed-overlay';expect(obj.material.polygonOffset).toBe(overlay);expect(obj.renderOrder).toBe(overlay?2:1);
   const p=obj.geometry.getAttribute('position'),i=obj.geometry.getIndex()!;vertices+=p.count;tris+=i.count/3;
   const rows=c.lineage.filter(x=>x.role===role);
   for(const ref of rows){const source=m.edges[0]!.components.find(x=>x.id===ref.elementId)!;
    for(let k=0;k<4;k++){const raw=[p.getX(ref.vertexStart+k),p.getY(ref.vertexStart+k),p.getZ(ref.vertexStart+k)];expect(raw).toEqual(source.float32CornersM[k]);expect(raw[2]).toBe(12);expect(new THREE.Vector3(...raw as [number,number,number]).project(c.camera).x).toBeLessThanOrEqual(.92);}
    for(let k=0;k<6;k++)expect(i.getX(ref.indexStart+k)).toBe(ref.vertexStart+source.mesh!.indices[k]!);
   }
   const g=vi.fn(),mat=vi.fn();obj.geometry.addEventListener('dispose',g);obj.material.addEventListener('dispose',mat);disposals.push(g,mat);
  });
  expect([meshes,tris,vertices]).toEqual([4,10,20]);expect(JSON.stringify(m)).toBe(before);c.dispose();c.dispose();expect(c.scene.children).toHaveLength(0);expect(disposals.every(f=>f.mock.calls.length===1)).toBe(true);
 });
 it('common-side camera fit in portrait and landscape, each canonical vertex inside safe NDC',()=>{
  const m=master(context(points,[1,2]),[l([panel('a',rect(0,12000,0,2600))],'e1'),l([panel('b',rect(0,8000,0,2600),'glass')],'e2')],['e1','e2']);
  for(const aspect of [.47,1.6,2.2])for(const view of ['front','oblique-left','oblique-right']as const){
   const r=buildTenantConceptThreeScene(m,view,aspect);if(!r.ok)throw Error(JSON.stringify([aspect,view,r]));const c=r.candidate;
   expect(c.camera.position.x).toBeGreaterThan(8);expect(c.camera.position.z).toBeGreaterThan(12);
   for(const edge of m.edges)for(const row of edge.components)for(const p of row.float32CornersM){const q=new THREE.Vector3(...p).project(c.camera);expect(Math.abs(q.x)).toBeLessThanOrEqual(.92);expect(Math.abs(q.y)).toBeLessThanOrEqual(.92);expect(Math.abs(q.z)).toBeLessThanOrEqual(1);}
   c.dispose();
  }
 });
 it('opposite common normals, no surfaces and altered Float32 lineage hold before allocation',()=>{
  const m=master(context(points,[0,2]),[l([panel('a',rect(0,8000,0,2600))],'e0'),l([panel('b',rect(0,8000,0,2600))],'e2')],['e0','e2']);
  expect(buildTenantConceptThreeScene(m,'front',1.6)).toEqual({ok:false,reason:'combined-common-side-unresolved'});
  const e=master(context(),[l([{id:'o',kind:'entrance',rect:rect(0,2000,0,2000),evidence}])],['e2']);expect(buildTenantConceptThreeScene(e,'front',1.6)).toEqual({ok:false,reason:'empty-surface-hold'});
  const altered=master(context(),[l([panel('p',rect(0,2000,0,2000))])],['e2']);const c=altered.edges[0]!.components[0]!;
  const bad={...altered,edges:[{...altered.edges[0]!,components:[{...c,float32CornersM:[[100,100,100],...c.float32CornersM.slice(1)] as unknown as typeof c.float32CornersM}]}]};
  expect(buildTenantConceptThreeScene(bad,'front',1.6).ok).toBe(false);expect(buildTenantConceptThreeScene(altered,'front',0)).toEqual({ok:false,reason:'viewport-aspect-hold'});
 });
 it('explicit common FL0 source adds exactly one batch, preserves facade camera/geometry and independent lineage',()=>{
  const ctx=context();ctx.commonAreas=[{id:'common',name:'資料通路',polygon:[{x:0,y:12},{x:8,y:12},{x:8,y:16},{x:0,y:16}],evidence}];
  const m=master(ctx,[l([panel('glass',rect(0,2000.1,0,2600),'glass'),panel('opaque',rect(4000.2,8000,0,2600)),{id:'opening',kind:'entrance',rect:rect(2000.1,4000.2,0,2600),evidence}])],['e2']);
  const raw=JSON.stringify([ctx,m,level]);const src={context:ctx,levels:[level],commonAreaId:'common'};
  for(const aspect of [.47,1.6,2.2])for(const view of ['front','oblique-left','oblique-right']as const){
   const a=buildTenantConceptThreeScene(m,view,aspect),b=buildTenantConceptThreeScene(m,view,aspect,src);
   if(!a.ok||!b.ok)throw Error(JSON.stringify([aspect,view,a.ok?'A-pass':a,b.ok?'B-pass':b]));
   const A=a.candidate,B=b.candidate;
   expect(A.commonFloor).toBeUndefined();expect(B.commonFloor).toMatchObject({commonAreaId:'common',scope:'separate-common-fl0-reference-plane-only',floorHeightM:1.2345,thicknessMm:0,areaM2:32,sharedFrontLengthMm:8000,expectedTriangles:2});
   expect(B.expectedDraws).toBe(A.expectedDraws+1);expect(B.expectedTriangles).toBe(A.expectedTriangles+2);expect(B.materialCount).toBe(A.materialCount+1);expect(B.textureCount).toBe(A.textureCount);expect(B.lineage).toEqual(A.lineage);
   expect(B.camera.matrixWorld.elements).toEqual(A.camera.matrixWorld.elements);expect(B.camera.projectionMatrix.elements).toEqual(A.camera.projectionMatrix.elements);
   const f=B.root.getObjectByName('TenantConcept_CommonFloorReference') as THREE.Mesh<THREE.BufferGeometry,THREE.MeshBasicMaterial>;
   expect(f.userData).toMatchObject({commonAreaId:'common',edgeId:'e2',levelId:'l',exportExcluded:true,tenantConceptOnly:true,floorHeightM:1.2345});
   expect(f.material.side).toBe(THREE.FrontSide);expect(f.material.map).toBeNull();expect(f.material.transparent).toBe(false);expect(f.frustumCulled).toBe(true);expect(f.castShadow).toBe(false);expect(f.receiveShadow).toBe(false);
   expect(Array.from(f.geometry.getAttribute('position').array)).toEqual(B.commonFloor!.float32VerticesM.flat());expect(Array.from(f.geometry.index!.array)).toEqual(B.commonFloor!.triangles.flat());
   for(const role of A.root.children){const am=role as THREE.Mesh<THREE.BufferGeometry,THREE.MeshBasicMaterial>,bm=B.root.getObjectByName(role.name) as typeof am;expect(Array.from(bm.geometry.getAttribute('position').array)).toEqual(Array.from(am.geometry.getAttribute('position').array));expect(Array.from(bm.geometry.index!.array)).toEqual(Array.from(am.geometry.index!.array));expect(bm.material.color.getHex()).toBe(am.material.color.getHex());}
   const dg=vi.fn(),dm=vi.fn();f.geometry.addEventListener('dispose',dg);f.material.addEventListener('dispose',dm);A.dispose();B.dispose();B.dispose();expect(dg).toHaveBeenCalledTimes(1);expect(dm).toHaveBeenCalledTimes(1);expect(B.scene.children).toHaveLength(0);
  }
  expect(JSON.stringify([ctx,m,level])).toBe(raw);
 });
 it('selected invalid floor HOLDs rather than substituting a guessed plane or silent default',()=>{
  const ctx=context();ctx.commonAreas=[{id:'common',name:'資料通路',polygon:[{x:0,y:12},{x:8,y:12},{x:8,y:16},{x:0,y:16}],evidence:{state:'unknown'}}];
  const m=master(ctx,[l([panel('a',rect(0,8000,0,2600))])],['e2']);
  const a=buildTenantConceptThreeScene(m,'front',1.6);if(!a.ok)throw Error(a.reason);expect(a.candidate.commonFloor).toBeUndefined();expect(a.candidate.expectedDraws).toBe(1);a.candidate.dispose();
  expect(buildTenantConceptThreeScene(m,'front',1.6,{context:ctx,levels:[level],commonAreaId:'common'})).toEqual({ok:false,reason:'common-floor-unknown-source'});
  expect(buildTenantConceptThreeScene(m,'front',1.6,{context:ctx,levels:[level],commonAreaId:'stale'})).toEqual({ok:false,reason:'common-floor-common-area-missing'});
 });

});
