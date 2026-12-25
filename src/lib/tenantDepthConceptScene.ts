import * as THREE from 'three';
import {buildTenantConceptThreeScene,type TenantConceptSceneCandidate} from './tenantConceptThreeScene';
import {auditTenantCorridorSubmission} from './tenantConceptCorridorVisibilityProofV2Isolated';
import {deriveTenantDepthConceptAdmission,type TenantDepthConceptSource,type TenantDepthConceptSelection,type TenantDepthConceptAdmission}from './tenantDepthConceptAdmission';
import type {TenantFrontageGeometryMaster}from './tenantFrontageGeometry';
type Result={ok:false;reason:string}|{ok:true;candidate:TenantConceptSceneCandidate;depth:TenantDepthConceptAdmission;expectedRoles:readonly string[]};
const same=(a:readonly number[],b:readonly number[])=>a.length===b.length&&a.every((x,i)=>x===b[i]);
/** Explicit-only app lease candidate. Full allocated role submission required;
 * existing fitted and normal proof counts never altered for crop. */
export function buildTenantDepthConceptScene(source:TenantDepthConceptSource,master:TenantFrontageGeometryMaster,selection:TenantDepthConceptSelection,aspect:number):Result{
 const depth=deriveTenantDepthConceptAdmission(source,master,selection,aspect);if(!depth.ok)return depth;
 const {viewpoint,interior,floor}=depth,v=viewpoint.camera;
 const built=buildTenantConceptThreeScene(depth.master,'front',aspect,{context:source.project.tenantContext,levels:source.levels,commonAreaId:selection.commonAreaId},{edgeId:v.edgeId,commonAreaId:v.commonAreaId,stationMm:v.stationMm,normalOffsetMm:v.normalOffsetMm});
 if(!built.ok)return built;const c=built.candidate,fail=(reason:string):Result=>{c.dispose();return{ok:false,reason};};
 c.camera.fov=v.verticalFovDeg;c.camera.updateProjectionMatrix();c.camera.updateMatrixWorld(true);
 const old=auditTenantCorridorSubmission(c,depth.master,viewpoint);if(!old.ok)return fail('base-'+old.reason);
 const base=old.manifest;if(base.expectedSubmittedDraws!==base.allocatedDraws||base.expectedSubmittedTriangles!==base.allocatedTriangles)return fail('cropped-role-budget-hold');
 if(!c.commonFloor||c.commonFloor.floorHeightM!==floor.floorHeightM||JSON.stringify(c.commonFloor.sourcePolygonM)!==JSON.stringify(floor.sourceCommonPolygonM))return fail('common-interior-reference-mismatch');
 const wallsMaterial=new THREE.MeshBasicMaterial({color:interior.materialSource.baseColor,side:THREE.FrontSide,transparent:false,opacity:1,depthTest:true,depthWrite:true,toneMapped:false});
 const floorMaterial=new THREE.MeshBasicMaterial({color:0x67756d,side:THREE.FrontSide,transparent:false,opacity:1,depthTest:true,depthWrite:true,toneMapped:false});
 const own:THREE.Mesh<THREE.BufferGeometry,THREE.MeshBasicMaterial>[]=[];let disposed=false;const original=c.dispose;
 c.dispose=()=>{if(disposed)return;disposed=true;for(const mesh of own){mesh.geometry.dispose();mesh.removeFromParent();}wallsMaterial.dispose();floorMaterial.dispose();original();};
 const newRoles:string[]=[],frustum=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(c.camera.projectionMatrix,c.camera.matrixWorldInverse),THREE.WebGLCoordinateSystem);
 let addedTriangles=0;
 try{
  function append(role:string,vertices:readonly (readonly[number,number,number])[],indices:readonly number[],mat:THREE.MeshBasicMaterial){
   if(newRoles.includes(role)||indices.length%3!==0||!vertices.length)return false;
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices.flat(),3));g.setIndex([...indices]);g.computeBoundingBox();g.computeBoundingSphere();
   const m=new THREE.Mesh(g,mat);m.name='TenantDepth_'+role;m.userData={role,tenantConceptOnly:true,exportExcluded:true};m.renderOrder=0;c.root.add(m);own.push(m);m.updateMatrixWorld(true);
   if(!same(Array.from(g.getAttribute('position').array),vertices.flat())||!same(Array.from(g.getIndex()!.array),indices)||!m.frustumCulled)return false;
   const center=[0,1,2].map(k=>(Math.min(...vertices.map(v=>v[k]!))+Math.max(...vertices.map(v=>v[k]!)))/2),radius=Math.max(...vertices.map(v=>Math.hypot(...v.map((q,k)=>q-center[k]!)))),distance=base.frustumPlanes.map(p=>p[0]*center[0]!+p[1]*center[1]!+p[2]*center[2]!+p[3]);
   if(!g.boundingSphere||Math.abs(g.boundingSphere.radius-radius)>1e-9||Math.hypot(...g.boundingSphere.center.toArray().map((v,k)=>v-center[k]!))>1e-9||!distance.every(x=>x+radius>1e-6)||!frustum.intersectsObject(m))return false;
   newRoles.push(role);addedTriangles+=indices.length/3;return true;
  }
  for(const s of interior.solids)if(!append(s.role,s.float32VerticesM,s.indices,wallsMaterial))return fail('interior-source-or-frustum-hold');
  if(!append(floor.role,floor.float32VerticesM,floor.triangles.flat(),floorMaterial))return fail('interior-floor-source-or-frustum-hold');
  if(newRoles.length!==4||addedTriangles!==interior.expectedTriangles+floor.expectedTriangles)return fail('depth-allocation-count-hold');
  const roles=[...base.expectedSubmittedRoles,...newRoles];if(new Set(roles).size!==roles.length||c.root.children.length!==roles.length)return fail('depth-role-identity-hold');
  c.expectedDraws+=newRoles.length;c.expectedTriangles+=addedTriangles;c.materialCount+=2;c.expectedRoleIds=Object.freeze(roles);
  return {ok:true,candidate:c,depth,expectedRoles:roles};
 }catch{return fail('depth-allocation-hold');}
}
