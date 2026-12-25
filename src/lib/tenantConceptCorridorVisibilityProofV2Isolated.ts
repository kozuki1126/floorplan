import * as THREE from 'three';
import type {TenantFrontageGeometryMaster,TenantFrontageSurface} from './tenantFrontageGeometry';
import type {TenantConceptSceneCandidate} from './tenantConceptThreeScene';
import {TENANT_CORRIDOR_VIEWPOINT_PROFILE,type TenantCorridorViewpointResult} from './tenantConceptCorridorViewpointV2';
import {TENANT_CORRIDOR_CAMERA_PROFILE} from './tenantConceptCorridorCameraV1';
/** Independent corridor-only source and WebGL submission-eligibility manifest.
 * Fitted/native expectedDraws and proof are never overwritten. Not visible pixels
 * or physical line-of-sight. Strict 1um sphere-plane ambiguity HOLD. */
export const TENANT_CORRIDOR_SUBMISSION_PROFILE='tenant-corridor-submission-proof-v1';
const MARGIN_M=1e-6;const SPHERE_EPS=1e-9;
type Role=TenantFrontageSurface|'common-floor-reference';
type V=readonly[number,number,number];
type Plane=readonly[number,number,number,number];
const PLANE_NAMES=['right','left','bottom','top','far','near']as const;
type PlaneName=typeof PLANE_NAMES[number];
export interface CorridorBatchManifest{role:Role;meshName:string;sourceElementIds:readonly string[];vertexCount:number;triangles:number;positions:readonly number[];indices:readonly number[];sphere:{centerM:V;radiusM:number};planeDistancesM:readonly number[];classification:'expected-submitted'|'outside-frustum';outsidePlanes:readonly PlaneName[];}
type V2Reference=Extract<TenantCorridorViewpointResult,{ok:true}>['reference'];
export interface CorridorSubmissionManifest{profile:typeof TENANT_CORRIDOR_SUBMISSION_PROFILE;scope:'renderer-submission-eligibility-not-visibility';camera:NonNullable<TenantConceptSceneCandidate['corridorReference']>|(V2Reference['camera']&Pick<V2Reference,'profile'|'scope'|'framing'>);cameraProjectionMatrix:readonly number[];cameraWorldMatrix:readonly number[];frustumPlanes:readonly Plane[];marginM:number;allocatedDraws:number;allocatedTriangles:number;expectedSubmittedDraws:number;expectedSubmittedTriangles:number;expectedSubmittedRoles:readonly Role[];fullyCulledRoles:readonly Role[];batches:readonly CorridorBatchManifest[];negativeElementIds:readonly string[];omittedUnknownIds:readonly string[];hardwareCertification:false;}
export type CorridorSubmissionResult={ok:true;manifest:CorridorSubmissionManifest}|{ok:false;reason:string;role?:string};
const fail=(reason:string,role?:string):CorridorSubmissionResult=>({ok:false,reason,...(role?{role}:{})});
const eq=(a:readonly number[],b:readonly number[])=>a.length===b.length&&a.every((n,i)=>n===b[i]);
const IDENTITY=new THREE.Matrix4().elements;
function sphere(p:readonly number[]){if(!p.length||p.length%3||!p.every(Number.isFinite))return null;const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(let i=0;i<p.length;i++) {const k=i%3;min[k]=Math.min(min[k]!,p[i]!);max[k]=Math.max(max[k]!,p[i]!);}const center=min.map((n,i)=>(n+max[i]!)/2)as unknown as V;let radius=0;for(let i=0;i<p.length;i+=3)radius=Math.max(radius,Math.hypot(p[i]!-center[0],p[i+1]!-center[1],p[i+2]!-center[2]));return {centerM:center,radiusM:radius};}
/** Explicit independent WebGL clip plane extraction from P*V (column-major). */
function planes(m:readonly number[]):Plane[]|null{const row=(k:number)=>[m[k]!,m[k+4]!,m[k+8]!,m[k+12]!];const w=row(3);const ps:Plane[]=[];for(const [axis,sign]of [[0,-1],[0,1],[1,1],[1,-1],[2,-1],[2,1]]as const){const q=row(axis),p=w.map((n,i)=>n+sign*q[i]!),l=Math.hypot(p[0]!,p[1]!,p[2]!);if(!Number.isFinite(l)||l<=0)return null;ps.push(p.map(n=>n/l)as unknown as Plane);}return ps;}
const dist=(p:Plane,c:V)=>p[0]*c[0]+p[1]*c[1]+p[2]*c[2]+p[3];
/** Numerical classification only; caller still verifies exact mesh and Three frustum. */
export function classifyCorridorBatchSphere(radiusM:number,distances:readonly number[]):'outside-frustum'|'expected-submitted'|'ambiguous'{
 if(!Number.isFinite(radiusM)||radiusM<0||distances.length!==6||!distances.every(Number.isFinite))return 'ambiguous';
 if(distances.some(d=>d< -radiusM-MARGIN_M))return 'outside-frustum';
 return distances.some(d=>Math.abs(d+radiusM)<=MARGIN_M)?'ambiguous':'expected-submitted';
}
export function auditTenantCorridorSubmission(candidate:TenantConceptSceneCandidate,master:TenantFrontageGeometryMaster,explicit?:V2Reference):CorridorSubmissionResult{
 const original=candidate.corridorReference,cam=candidate.camera,floor=candidate.commonFloor;
 if(!original||original.profile!==TENANT_CORRIDOR_CAMERA_PROFILE||!floor||master.edges.length!==1||original.edgeId!==master.edges[0]!.edgeId||original.layoutId!==master.edges[0]!.layoutId||original.commonAreaId!==floor.commonAreaId||original.levelId!==floor.levelId||original.tenantId!==floor.tenantId)return fail('not-exact-corridor-source');
 // V2 proof is only an explicit isolated reference; old V1 source guard remains
 // exact and every non-lens coordinate/property must remain equal.
 if(explicit){
  const {profile:_p,scope:_s,framing:_g,verticalFovDeg:_f,...a}=original;
  const {verticalFovDeg:_f2,...b}=explicit.camera;
  if(explicit.profile!==TENANT_CORRIDOR_VIEWPOINT_PROFILE||explicit.scope!=='explicit-customer-point-framing-only'||JSON.stringify(a)!==JSON.stringify(b))return fail('explicit-v2-source-camera-mismatch');
 }
 const ref=explicit?{...explicit.camera,profile:explicit.profile,scope:explicit.scope,framing:explicit.framing}:original;
 if(cam.coordinateSystem!==THREE.WebGLCoordinateSystem||cam.view!==null||cam.zoom!==1||cam.filmOffset!==0||cam.fov!==ref.verticalFovDeg||cam.aspect!==ref.aspect||cam.near!==ref.nearM||cam.far!==ref.farM||!eq(cam.position.toArray(),ref.eyeM)||!eq(cam.up.toArray(),ref.up))return fail('camera-transform-mismatch');
 const expectedCamera=new THREE.PerspectiveCamera(ref.verticalFovDeg,ref.aspect,ref.nearM,ref.farM);expectedCamera.position.set(...ref.eyeM);expectedCamera.up.set(...ref.up);expectedCamera.lookAt(new THREE.Vector3(...ref.targetM));expectedCamera.updateProjectionMatrix();expectedCamera.updateMatrixWorld(true);
 if(!eq(cam.matrixWorld.elements,expectedCamera.matrixWorld.elements)||!eq(cam.matrixWorldInverse.elements,expectedCamera.matrixWorldInverse.elements)||!eq(cam.projectionMatrix.elements,expectedCamera.projectionMatrix.elements))return fail('camera-matrix-mismatch');
 if(candidate.scene.children.length!==1||candidate.scene.children[0]!==candidate.root||!eq(candidate.scene.matrixWorld.elements,IDENTITY)||!eq(candidate.root.matrixWorld.elements,IDENTITY)||candidate.root.children.length!==candidate.expectedDraws||candidate.materialCount!==candidate.expectedDraws||candidate.textureCount!==0)return fail('allocation-mismatch');
 const matrix=new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);const independent=planes(matrix.elements);if(!independent)return fail('frustum-invalid');const crosscheck=new THREE.Frustum().setFromProjectionMatrix(matrix,THREE.WebGLCoordinateSystem);
 const components=master.edges.flatMap(e=>e.components),surface=components.filter(c=>c.role!=='entrance-negative');
 if(candidate.lineage.length!==surface.length||new Set(candidate.lineage.map(l=>l.elementId)).size!==surface.length||candidate.expectedTriangles!==master.triangles+floor.expectedTriangles)return fail('lineage-count-mismatch');
 const roles:Role[]=[...master.meshGroups,'common-floor-reference'];const seen=new Set<Role>(),batches:CorridorBatchManifest[]=[];let allocatedTriangles=0;
 for(const obj of candidate.root.children){
  if(!(obj instanceof THREE.Mesh)||!(obj.geometry instanceof THREE.BufferGeometry)||!(obj.material instanceof THREE.MeshBasicMaterial)||obj.children.length!==0||!obj.visible||!obj.material.visible||!obj.frustumCulled||obj.layers.mask!==cam.layers.mask||!eq(obj.matrixWorld.elements,IDENTITY))return fail('mesh-state-mismatch');
  const role=obj.userData.role as Role;if(!roles.includes(role)||seen.has(role)||obj.userData.exportExcluded!==true||obj.userData.tenantConceptOnly!==true)return fail('unexpected-role',role);seen.add(role);
  const g=obj.geometry,m=obj.material,pos=g.getAttribute('position'),idx=g.getIndex();if(!(pos instanceof THREE.BufferAttribute)||!(pos.array instanceof Float32Array)||pos.itemSize!==3||pos.normalized||!idx||idx.itemSize!==1||idx.normalized||Object.keys(g.attributes).join(',')!=='position'||g.groups.length||g.drawRange.start!==0||g.drawRange.count!==Infinity||m.side!==THREE.FrontSide||m.transparent||m.opacity!==1||!m.depthTest||!m.depthWrite||m.map||m.envMap||m.alphaMap||m.aoMap||m.lightMap||m.specularMap||m.vertexColors||m.wireframe)return fail('geometry-or-material-state-mismatch',role);
  const actualP=Array.from(pos.array),actualI=Array.from(idx.array),wantP:number[]=[],wantI:number[]=[],sourceIds:string[]=[];
  if(role==='common-floor-reference'){wantP.push(...floor.float32VerticesM.flat());wantI.push(...floor.triangles.flat());sourceIds.push(floor.commonAreaId);if(obj.userData.commonAreaId!==floor.commonAreaId||obj.userData.edgeId!==floor.edgeId||obj.userData.layoutId!==floor.layoutId||obj.userData.levelId!==floor.levelId||obj.userData.floorHeightM!==floor.floorHeightM)return fail('floor-source-mismatch',role);}
  else for(const c of surface.filter(c=>c.role===role)){
   if(!c.mesh)return fail('source-surface-missing',role);const vertexStart=wantP.length/3,indexStart=wantI.length;wantP.push(...c.float32CornersM.flat());wantI.push(...c.mesh.indices.map(i=>i+vertexStart));sourceIds.push(c.id);
   const l=candidate.lineage.find(l=>l.elementId===c.id);if(!l||l.edgeId!==c.edgeId||l.layoutId!==c.layoutId||l.role!==role||l.vertexStart!==vertexStart||l.vertexCount!==4||l.indexStart!==indexStart||l.indexCount!==6)return fail('source-lineage-mismatch',role);
  }
  if(!sourceIds.length||!eq(actualP,wantP)||!eq(actualI,wantI)||actualI.length%3)return fail('source-geometry-mismatch',role);
  const s=sphere(actualP),existing=g.boundingSphere;if(!s||!existing||Math.hypot(...s.centerM.map((n,i)=>n-existing.center.getComponent(i)))>SPHERE_EPS||Math.abs(s.radiusM-existing.radius)>SPHERE_EPS)return fail('bounding-sphere-mismatch',role);
  const ds=independent.map(p=>dist(p,s.centerM));const out=PLANE_NAMES.filter((_,i)=>ds[i]!< -s.radiusM-MARGIN_M);
  const classification=classifyCorridorBatchSphere(s.radiusM,ds);if(classification==='ambiguous')return fail('ambiguous-frustum-tangent',role);
  const submitted=classification==='expected-submitted';if(crosscheck.intersectsObject(obj)!==submitted)return fail('frustum-crosscheck-disagrees',role);
  const triangles=actualI.length/3;allocatedTriangles+=triangles;batches.push({role,meshName:obj.name,sourceElementIds:sourceIds,vertexCount:pos.count,triangles,positions:actualP,indices:actualI,sphere:s,planeDistancesM:ds,classification:submitted?'expected-submitted':'outside-frustum',outsidePlanes:out});
 }
 if(seen.size!==roles.length||allocatedTriangles!==candidate.expectedTriangles||batches.length!==candidate.expectedDraws)return fail('full-source-allocation-mismatch');
 const submitted=batches.filter(b=>b.classification==='expected-submitted');if(!submitted.some(b=>b.role!=='common-floor-reference'))return fail('no-facade-submission');
 return {ok:true,manifest:{profile:TENANT_CORRIDOR_SUBMISSION_PROFILE,scope:'renderer-submission-eligibility-not-visibility',camera:ref,cameraProjectionMatrix:[...cam.projectionMatrix.elements],cameraWorldMatrix:[...cam.matrixWorld.elements],frustumPlanes:independent,marginM:MARGIN_M,allocatedDraws:batches.length,allocatedTriangles,expectedSubmittedDraws:submitted.length,expectedSubmittedTriangles:submitted.reduce((n,b)=>n+b.triangles,0),expectedSubmittedRoles:submitted.map(b=>b.role),fullyCulledRoles:batches.filter(b=>b.classification==='outside-frustum').map(b=>b.role),batches,negativeElementIds:components.filter(c=>c.role==='entrance-negative').map(c=>c.id),omittedUnknownIds:master.edges.flatMap(e=>e.omittedUnknownIds),hardwareCertification:false}};
}
