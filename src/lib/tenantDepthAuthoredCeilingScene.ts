import * as THREE from 'three';
import {buildTenantDepthConceptScene} from './tenantDepthConceptScene';
import {prepareTenantDepthFixtureRosterScene} from './tenantDepthFixtureRosterScene';
import type {TenantConceptSceneCandidate} from './tenantConceptThreeScene';
import {deriveTenantDepthAuthoredCeilingAdmission,type TenantDepthAuthoredCeilingAdmission,type TenantDepthAuthoredCeilingChoice,type TenantDepthAuthoredCeilingSource} from './tenantDepthAuthoredCeilingAdmission';
import type {TenantDepthConceptSelection} from './tenantDepthConceptAdmission';
import type {TenantFrontageGeometryMaster} from './tenantFrontageGeometry';
type Input={source:TenantDepthAuthoredCeilingSource;master:TenantFrontageGeometryMaster;selection:TenantDepthConceptSelection;aspect:number;choice:TenantDepthAuthoredCeilingChoice};
type Prepared={candidate:TenantConceptSceneCandidate;ceiling:TenantDepthAuthoredCeilingAdmission['manifest'];depth:TenantDepthAuthoredCeilingAdmission['depth'];expectedRoles:readonly string[]};
type Owned={scope:'owned-authored-ceiling-reference-not-rendered';take:()=>Prepared|null;dispose:()=>void};
type Result={ok:false;reason:string}|{ok:true;owned:Owned};
const close=(a:number,b:number)=>Number.isFinite(a)&&Math.abs(a-b)<=1e-9;
/** Independent CPU candidate only. Reuse M7 / exact M9 ownership, no renderer,
 * material shader, texture allocation, global DFG, app state or normal export.
 * With pair, the eventual caller must separately establish same live normal
 * DFG lease and both existing candidateDrawCurrent checks; this does not. */
export async function prepareTenantDepthAuthoredCeilingScene(input:Input,current:()=>boolean,signal:AbortSignal):Promise<Result>{
 let snapshot:string;let ready:Prepared|null=null,candidate:TenantConceptSceneCandidate|undefined,transferred=false;
 const dispose=()=>{if(transferred)return;ready=null;candidate?.dispose();candidate=undefined;signal.removeEventListener('abort',dispose);};
 const fail=(reason:string):Result=>{dispose();return{ok:false,reason};};
 try{snapshot=JSON.stringify(input);}catch{return fail('ceiling-scene-snapshot-hold');}
 const valid=()=>{try{return !signal.aborted&&current()&&JSON.stringify(input)===snapshot;}catch{return false;}};
 if(!valid())return fail('ceiling-scene-stale-hold');
 const derive=()=>deriveTenantDepthAuthoredCeilingAdmission(input.source,input.master,input.selection,input.aspect,input.choice);
 const first=derive();if(!first.ok)return fail(first.reason);
 const pin=JSON.stringify(first.manifest);
 signal.addEventListener('abort',dispose,{once:true});
 try{
  if(first.manifest.roster){
   const pair=await prepareTenantDepthFixtureRosterScene({source:input.source,master:input.master,selection:input.selection,aspect:input.aspect,fixtureIds:input.choice.fixtureIds},valid,signal);
   if(!pair.ok)return fail('ceiling-'+pair.reason);
   if(!valid()){pair.owned.dispose();return fail('ceiling-scene-pair-stale-hold');}
   const taken=pair.owned.take();if(!taken){pair.owned.dispose();return fail('ceiling-scene-pair-take-hold');}
   candidate=taken.candidate;
   if(JSON.stringify(taken.roster)!==JSON.stringify(first.manifest.roster))return fail('ceiling-scene-pair-source-mismatch');
  }else{
   const base=buildTenantDepthConceptScene(input.source,input.master,input.selection,input.aspect);if(!base.ok)return fail('ceiling-'+base.reason);
   candidate=base.candidate;
  }
  if(!valid())return fail('ceiling-scene-stale-before-allocation');
  const fresh=derive();if(!fresh.ok||JSON.stringify(fresh.manifest)!==pin)return fail('ceiling-scene-source-changed-hold');
  const c=candidate,m=fresh.manifest,prior=c.expectedRoleIds;
  if(!prior||prior.length!==c.expectedDraws||c.root.children.length!==prior.length||prior.includes(m.role)||new Set(prior).size!==prior.length)return fail('ceiling-scene-base-role-hold');
  const geometry=new THREE.BufferGeometry();const mat=new THREE.MeshBasicMaterial({color:m.material.baseColor,side:THREE.FrontSide,transparent:false,opacity:1,depthTest:true,depthWrite:true,toneMapped:false});
  const original=c.dispose;let released=false;let mesh:THREE.Mesh|undefined;
  c.dispose=()=>{if(released)return;released=true;mesh?.removeFromParent();geometry.dispose();mat.dispose();original();};
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(m.float32VerticesM.flat(),3));geometry.setIndex([...m.indices]);geometry.computeBoundingBox();geometry.computeBoundingSphere();
  if(!geometry.index||geometry.index.count!==36||geometry.getAttribute('position').count!==8||Array.from(geometry.getAttribute('position').array).some((v,i)=>v!==m.float32VerticesM.flat()[i])||Array.from(geometry.index.array).some((v,i)=>v!==m.indices[i]))return fail('ceiling-scene-raw-shape-hold');
  // Explicit outward winding for every triangle; no visual convenience
  // DoubleSide or hidden-culling bypass. Face normals, not smoothed vertex normals.
  const center=new THREE.Vector3((m.worldVerticesM[0]![0]+m.worldVerticesM[6]![0])/2,(m.absoluteY[0]+m.absoluteY[1])/2,(m.worldVerticesM[0]![2]+m.worldVerticesM[6]![2])/2);
  for(let i=0;i<36;i+=3){
   const a=new THREE.Vector3(...m.float32VerticesM[m.indices[i]!]!),b=new THREE.Vector3(...m.float32VerticesM[m.indices[i+1]!]!),d=new THREE.Vector3(...m.float32VerticesM[m.indices[i+2]!]!);
   const n=b.clone().sub(a).cross(d.clone().sub(a)),p=a.clone().add(b).add(d).multiplyScalar(1/3).sub(center);
   if(n.lengthSq()<=0||n.dot(p)<=0)return fail('ceiling-scene-winding-hold');
  }
  mesh=new THREE.Mesh(geometry,mat);mesh.name='TenantDepth_Ceiling_'+m.ceilingId;mesh.userData={role:m.role,tenantConceptOnly:true,exportExcluded:true,ceilingId:m.ceilingId};mesh.castShadow=false;mesh.receiveShadow=false;c.root.add(mesh);mesh.updateMatrixWorld(true);
  const verts=m.float32VerticesM,matrix=new THREE.Matrix4().multiplyMatrices(c.camera.projectionMatrix,c.camera.matrixWorldInverse),frustum=new THREE.Frustum().setFromProjectionMatrix(matrix,THREE.WebGLCoordinateSystem);
  const rawCenter=[0,1,2].map(k=>(Math.min(...verts.map(v=>v[k]!))+Math.max(...verts.map(v=>v[k]!)))/2),radius=Math.max(...verts.map(v=>Math.hypot(...v.map((x,k)=>x-rawCenter[k]!))));
  const e=matrix.elements,r0=[e[0]!,e[4]!,e[8]!,e[12]!],r1=[e[1]!,e[5]!,e[9]!,e[13]!],r2=[e[2]!,e[6]!,e[10]!,e[14]!],r3=[e[3]!,e[7]!,e[11]!,e[15]!];
  const planes=[r0,r1,r2].flatMap(r=>[-1,1].map(sign=>{const p=r3.map((v,i)=>v+sign*r[i]!);const norm=Math.hypot(p[0]!,p[1]!,p[2]!);return p.map(v=>v/norm);}));
  if(!geometry.boundingSphere||!close(geometry.boundingSphere.radius,radius)||!geometry.boundingSphere.center.toArray().every((x,i)=>close(x,rawCenter[i]!))||!planes.every(p=>p.every(Number.isFinite)&&p[0]!*rawCenter[0]!+p[1]!*rawCenter[1]!+p[2]!*rawCenter[2]!+p[3]!+radius>1e-6)||!frustum.intersectsObject(mesh)||!mesh.frustumCulled)return fail('ceiling-scene-frustum-hold');
  const roles=Object.freeze([...prior,m.role]);c.expectedDraws+=1;c.expectedTriangles+=12;c.materialCount+=1;c.expectedRoleIds=roles;c.maxVertexErrorMm=Math.max(c.maxVertexErrorMm,m.maxVertexErrorMm);
  if(c.root.children.length!==roles.length||!valid())return fail('ceiling-scene-final-source-hold');
  ready={candidate:c,ceiling:m,depth:fresh.depth,expectedRoles:roles};
  const owned:Owned=Object.freeze({scope:'owned-authored-ceiling-reference-not-rendered',take:()=>{if(!ready||!valid()){dispose();return null;}const result=ready;ready=null;transferred=true;candidate=undefined;signal.removeEventListener('abort',dispose);return result;},dispose});
  return {ok:true,owned};
 }catch{return fail('ceiling-scene-unexpected-hold');}
}
