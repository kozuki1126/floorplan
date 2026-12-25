import * as THREE from 'three';
import type {Level} from '../types';
import {deriveTenantConceptCommonFloor,type TenantCommonFloorManifest} from './tenantConceptCommonFloor';
export const TENANT_COMMON_FLOOR_COLOR=0x44515a;
export type TenantConceptCommonFloorInput={context:unknown;levels:readonly Pick<Level,'id'|'height'|'elevation'>[];commonAreaId:string};
import type {TenantFrontageGeometryMaster,TenantFrontageSurface} from './tenantFrontageGeometry';
import {TENANT_FRONTAGE_GEOMETRY_LIMITS,TENANT_FRONTAGE_GEOMETRY_PROFILE} from './tenantFrontageGeometry';
import {projectTenantFrontageConcept,type TenantFrontageProjectionView} from './tenantFrontageProjection';
import {deriveTenantCorridorCameraReference,type TenantCorridorCameraInput,type TenantCorridorCameraReference} from './tenantConceptCorridorCameraV1';
/** Optional intent is used solely by the isolated corridor candidate. */
export type TenantCorridorSceneIntent=Pick<TenantCorridorCameraInput,'edgeId'|'commonAreaId'|'stationMm'|'normalOffsetMm'>;
/** CPU allocation only. No renderer, no normal scene or app/store/export reference. */
export type TenantConceptMeshLineage={edgeId:string;layoutId:string;elementId:string;role:TenantFrontageSurface;vertexStart:number;vertexCount:4;indexStart:number;indexCount:6};
export type TenantConceptSceneCandidate={scene:THREE.Scene;camera:THREE.PerspectiveCamera;root:THREE.Group;expectedDraws:number;expectedTriangles:number;materialCount:number;textureCount:0;expectedRoleIds?:readonly string[];lineage:readonly TenantConceptMeshLineage[];commonFloor?:TenantCommonFloorManifest;corridorReference?:TenantCorridorCameraReference;maxVertexErrorMm:number;view:TenantFrontageProjectionView;aspect:number;dispose:()=>void};
export type TenantConceptSceneResult={ok:true;candidate:TenantConceptSceneCandidate}|{ok:false;reason:string};
const LIMITS=TENANT_FRONTAGE_GEOMETRY_LIMITS;
const roleColor:Record<TenantFrontageSurface,number>={'panel-opaque':0x596879,'panel-glass-schematic':0x285f75,'sign-overlay':0xa46d31,'shutter-closed-overlay':0x82738e};
const roleOrder:readonly TenantFrontageSurface[]=['panel-opaque','panel-glass-schematic','sign-overlay','shutter-closed-overlay'];
const fail=(reason:string):TenantConceptSceneResult=>({ok:false,reason});
/** Exact Float32 geometry; schematic opaque color surfaces only. Entry has no
 * triangles. Overlay depth order is a raster policy, NOT a metric displacement. */
export function buildTenantConceptThreeScene(master:TenantFrontageGeometryMaster,view:TenantFrontageProjectionView,aspect:number,commonFloorInput?:TenantConceptCommonFloorInput,corridorIntent?:TenantCorridorSceneIntent):TenantConceptSceneResult{
 if(master.profile!==TENANT_FRONTAGE_GEOMETRY_PROFILE||master.scope!=='isolated-concept-geometry-only'||master.thicknessMm!==0||master.authoredComponentCount>LIMITS.components||master.edges.length>LIMITS.edges||master.triangles>LIMITS.triangles||master.meshGroups.length>LIMITS.groups)return fail('concept-budget-or-profile');
 if(!Number.isFinite(aspect)||aspect<.2||aspect>4)return fail('viewport-aspect-hold');
 const floorResult=commonFloorInput?deriveTenantConceptCommonFloor(commonFloorInput.context,commonFloorInput.levels,master,commonFloorInput.commonAreaId):undefined;
 if(floorResult&&!floorResult.ok)return fail('common-floor-'+floorResult.reason);
 const floor=floorResult?.manifest;
 // Existing pure source gate derives exact bounded world vertices; never
 // accept a caller-authored mesh or transform as a substitute.
 if(floor&&(floor.expectedDraws!==1||floor.expectedTextures!==0||floor.expectedTriangles<=0||floor.expectedTriangles>62||floor.worldVerticesM.length>64))return fail('common-floor-budget-hold');
 const corridor= corridorIntent ? (commonFloorInput&&view==='front'&&commonFloorInput.commonAreaId===corridorIntent.commonAreaId
  ?deriveTenantCorridorCameraReference({...corridorIntent,context:commonFloorInput.context,levels:commonFloorInput.levels,master,aspect}):null):undefined;
 if(corridorIntent&&(!corridor||!corridor.ok))return fail('corridor-'+(corridor&&!corridor.ok?corridor.reason:'explicit-source-hold'));
 const corridorReference=corridor?.ok?corridor.reference:undefined;
 // Isolated corridor reference never invokes existing fit/projection solver.
 const projection=corridorReference?undefined:projectTenantFrontageConcept(master,view);
 if(projection&&!projection.ok)return fail(projection.reason);
 const components=master.edges.flatMap(e=>e.components);
 if(master.omittedUnknownCount+components.length!==master.authoredComponentCount||components.filter(c=>c.role==='entrance-negative').length!==master.negativeCount||components.filter(c=>c.role!=='entrance-negative').length!==master.surfaceCount||master.surfaceCount*2!==master.triangles)return fail('master-count-mismatch');
 if(components.some(c=>c.thicknessMm!==0||(c.role==='entrance-negative'?(c.mesh!==null||c.depthClass!=='negative-area'):(c.mesh===null||c.depthClass!==((c.role==='panel-opaque'||c.role==='panel-glass-schematic')?'base-panel':'overlay-same-plane')))))return fail('master-surface-mismatch');
 // A geometry-only master with negative regions but no surface is not a real
 // renderable proof target. Never substitute invented wall/floor meshes.
 if(!master.surfaceCount)return fail('empty-surface-hold');
 const scene=new THREE.Scene();scene.name='TenantFrontage_ConceptScene';scene.background=new THREE.Color(0x111b25);scene.userData={exportExcluded:true,tenantConceptOnly:true,physicalScope:'unverified'};
 const root=new THREE.Group();root.name='TenantFrontage_ConceptPlanes';root.userData={exportExcluded:true,tenantConceptOnly:true};scene.add(root);
 const owned:THREE.Mesh<THREE.BufferGeometry,THREE.MeshBasicMaterial>[]=[];
 let disposed=false;
 const dispose=()=>{if(disposed)return;disposed=true;for(const m of owned){m.geometry.dispose();m.material.dispose();m.removeFromParent();}scene.clear();root.clear();};
 const failOwned=(reason:string)=>{dispose();return fail(reason);};
 const lineage:TenantConceptMeshLineage[]=[];let maxVertexErrorMm=0,triangleCount=0;
 try{
  for(const role of roleOrder){
   const batch=components.filter(c=>c.role===role);
   if(!batch.length)continue;
   if(!master.meshGroups.includes(role))return failOwned('unexpected-mesh-group');
   const positions:number[]=[],indices:number[]=[];
   for(const c of batch){
    if(!c.mesh||c.worldCornersM.length!==4||c.float32CornersM.length!==4||c.mesh.indices.length!==6)return failOwned('component-shape-mismatch');
    const vertexStart=positions.length/3,indexStart=indices.length;
    if(!c.mesh.indices.every(i=>Number.isInteger(i)&&i>=0&&i<4))return failOwned('component-index-mismatch');
    for(let i=0;i<4;i++){
     const world=c.worldCornersM[i]!,q=c.float32CornersM[i]!;
     if(!world.every(Number.isFinite)||!q.every(Number.isFinite)||q.some((v,k)=>v!==Math.fround(world[k]!)))return failOwned('component-precision-mismatch');
     const error=Math.hypot(q[0]-world[0],q[1]-world[1],q[2]-world[2])*1000;
     if(error>LIMITS.float32Mm)return failOwned('vertex-precision-hold');
     maxVertexErrorMm=Math.max(maxVertexErrorMm,error);positions.push(...q);
    }
    const normal=new THREE.Vector3(...c.outwardNormal);
    for(let i=0;i<6;i+=3){
     const [a,b,d]=[c.mesh.indices[i]!,c.mesh.indices[i+1]!,c.mesh.indices[i+2]!].map(k=>new THREE.Vector3(...c.float32CornersM[k]!));
     if(b!.sub(a!).cross(d!.sub(a!)).dot(normal)<=0)return failOwned('outward-winding-hold');
    }
    indices.push(...c.mesh.indices.map(i=>vertexStart+i));lineage.push({edgeId:c.edgeId,layoutId:c.layoutId,elementId:c.id,role,vertexStart,vertexCount:4,indexStart,indexCount:6});triangleCount+=2;
   }
   const g=new THREE.BufferGeometry();g.name='TenantConcept_'+role;g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeBoundingBox();g.computeBoundingSphere();
   const overlay=role==='sign-overlay'||role==='shutter-closed-overlay';
   const m=new THREE.MeshBasicMaterial({color:roleColor[role],side:THREE.FrontSide,transparent:false,opacity:1,depthTest:true,depthWrite:true,toneMapped:false,polygonOffset:overlay,polygonOffsetFactor:overlay?-1:0,polygonOffsetUnits:overlay?-1:0});
   m.name='TenantConcept_'+role;
   const mesh=new THREE.Mesh(g,m);owned.push(mesh);mesh.name='TenantConcept_'+role;mesh.renderOrder=overlay?2:1;mesh.castShadow=false;mesh.receiveShadow=false;mesh.userData={exportExcluded:true,tenantConceptOnly:true,role};root.add(mesh);
  }
  if(owned.length!==master.meshGroups.length||owned.length>LIMITS.groups||triangleCount!==master.triangles||lineage.length!==master.surfaceCount)return failOwned('batch-budget-or-count');
  let camera:THREE.PerspectiveCamera;
  if(corridorReference){
   const r=corridorReference;camera=new THREE.PerspectiveCamera(r.verticalFovDeg,r.aspect,r.nearM,r.farM);camera.position.set(...r.eyeM);camera.up.set(...r.up);camera.lookAt(new THREE.Vector3(...r.targetM));camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
   const ndc=components.flatMap(c=>c.worldCornersM.map(p=>new THREE.Vector3(...p).project(camera)));
   if(!ndc.length||ndc.some(p=>![p.x,p.y,p.z].every(Number.isFinite)))return failOwned('corridor-projection-hold');
   const bounds=[Math.min(...ndc.map(p=>p.x)),Math.min(...ndc.map(p=>p.y)),Math.max(...ndc.map(p=>p.x)),Math.max(...ndc.map(p=>p.y))];
   if(bounds.some((n,k)=>Math.abs(n-r.framing.ndcBounds[k]!)>1e-8))return failOwned('corridor-projection-mismatch');
  }else{
   if(!projection?.ok)return failOwned('projection-missing');
  // Asset-less exact camera independent of normal OrbitControls and project shell.
  const target=new THREE.Vector3(...projection.targetM),initialEye=new THREE.Vector3(...projection.eyeM),dir=initialEye.clone().sub(target).normalize();
  const points:THREE.Vector3[]=[];
  for(const edge of master.edges){
   const f=edge.frame,y=f.levelElevationM,h=Math.max(0,...edge.components.map(c=>c.rect.topFlMm))/1000;
   points.push(new THREE.Vector3(f.start.x,y,f.start.y),new THREE.Vector3(f.end.x,y,f.end.y),new THREE.Vector3(f.start.x,y+h,f.start.y),new THREE.Vector3(f.end.x,y+h,f.end.y));
   for(const c of edge.components)for(const p of c.float32CornersM)points.push(new THREE.Vector3(...p));
  }
  const radius=Math.max(...points.map(p=>p.distanceTo(target)),.05);
  camera=new THREE.PerspectiveCamera(45,aspect,.01,Math.max(20,radius*10));
  let distance=initialEye.distanceTo(target),accepted=false;
  for(let i=0;i<40;i++,distance*=1.22){
   camera.position.copy(target).addScaledVector(dir,distance);camera.far=Math.max(20,distance+radius*3);camera.updateProjectionMatrix();camera.lookAt(target);camera.updateMatrixWorld(true);
   const common=master.edges.every(e=>(camera.position.x-e.frame.start.x)*e.frame.outwardNormal.x+(camera.position.z-e.frame.start.y)*e.frame.outwardNormal.y>.001);
   if(common&&points.every(p=>{const n=p.clone().project(camera);return Number.isFinite(n.x)&&Number.isFinite(n.y)&&Number.isFinite(n.z)&&Math.abs(n.x)<=.92&&Math.abs(n.y)<=.92&&n.z>=-1&&n.z<=1;})){accepted=true;break;}
  }
  if(!accepted)return failOwned('camera-fit-hold');
  }
  if(floor){
   // Do not change the original facade camera, fit, projection or clipping.
   // An edge-on/out-of-view floor cannot claim visibility; GPU count/visual
   // proof must still independently pass, with normal frustum culling.
   if(camera.position.y<=floor.floorHeightM)return failOwned('common-floor-camera-below-reference');
   const g=new THREE.BufferGeometry();g.name='TenantConcept_CommonFloorReference';g.setAttribute('position',new THREE.Float32BufferAttribute(floor.float32VerticesM.flat(),3));g.setIndex(floor.triangles.flat());g.computeBoundingBox();g.computeBoundingSphere();
   const m=new THREE.MeshBasicMaterial({color:TENANT_COMMON_FLOOR_COLOR,side:THREE.FrontSide,transparent:false,opacity:1,depthTest:true,depthWrite:true,toneMapped:false});m.name='TenantConcept_CommonFloorReference';
   const mesh=new THREE.Mesh(g,m);owned.push(mesh);mesh.name='TenantConcept_CommonFloorReference';mesh.renderOrder=0;mesh.castShadow=false;mesh.receiveShadow=false;
   mesh.userData={exportExcluded:true,tenantConceptOnly:true,role:'common-floor-reference',scope:floor.scope,commonAreaId:floor.commonAreaId,edgeId:floor.edgeId,layoutId:floor.layoutId,levelId:floor.levelId,floorHeightM:floor.floorHeightM,source:floor.source};
   root.add(mesh);triangleCount+=floor.expectedTriangles;maxVertexErrorMm=Math.max(maxVertexErrorMm,floor.maxFloat32ErrorMm);
  }
  scene.updateMatrixWorld(true);
  return {ok:true,candidate:{scene,camera,root,expectedDraws:owned.length,expectedTriangles:triangleCount,materialCount:owned.length,textureCount:0,lineage,...(floor?{commonFloor:floor}:{}),...(corridorReference?{corridorReference}:{}),maxVertexErrorMm,view,aspect,dispose}};
 }catch{return failOwned('concept-allocation-failed');}
}
