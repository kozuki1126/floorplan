import * as THREE from 'three';
import {deriveTenantDepthEntranceRevealAdmission,type TenantEntranceRevealChoice,type TenantDepthEntranceRevealAdmission} from './tenantDepthEntranceRevealAdmission';
import {prepareTenantDepthAuthoredCeilingScene} from './tenantDepthAuthoredCeilingScene';
import {buildTenantDepthConceptScene} from './tenantDepthConceptScene';
import type {TenantDepthAuthoredCeilingSource} from './tenantDepthAuthoredCeilingAdmission';
import type {TenantDepthConceptSelection} from './tenantDepthConceptAdmission';
import type {TenantFrontageGeometryMaster} from './tenantFrontageGeometry';
import type {TenantConceptSceneCandidate} from './tenantConceptThreeScene';
type Input={source:TenantDepthAuthoredCeilingSource;master:TenantFrontageGeometryMaster;selection:TenantDepthConceptSelection;aspect:number;choice:TenantEntranceRevealChoice};
type Prepared={candidate:TenantConceptSceneCandidate;reveal:TenantDepthEntranceRevealAdmission['manifest'];expectedRoles:readonly string[]};
type Owned={scope:'owned-authored-entrance-reveal-not-rendered';take:()=>Prepared|null;dispose:()=>void};
type Result={ok:false;reason:string}|{ok:true;owned:Owned};
const close=(a:number,b:number)=>Number.isFinite(a)&&Math.abs(a-b)<=1e-9;
/** Independent CPU allocation. Base uses only previously verified source host
 * projection, never ordinary app/renderer. No material textures, lighting or GL. */
export async function prepareTenantDepthEntranceRevealScene(input:Input,current:()=>boolean,signal:AbortSignal):Promise<Result>{
 let snapshot:string;let ready:Prepared|null=null,candidate:TenantConceptSceneCandidate|undefined,transferred=false;
 const dispose=()=>{if(transferred)return;ready=null;candidate?.dispose();candidate=undefined;signal.removeEventListener('abort',dispose);};
 const fail=(reason:string):Result=>{dispose();return{ok:false,reason};};
 try{snapshot=JSON.stringify(input);}catch{return fail('reveal-scene-snapshot-hold');}
 const valid=()=>{try{return !signal.aborted&&current()&&JSON.stringify(input)===snapshot;}catch{return false;}};
 if(!valid())return fail('reveal-scene-stale-hold');
 const derive=()=>deriveTenantDepthEntranceRevealAdmission(input.source,input.master,input.selection,input.aspect,input.choice),first=derive();
 if(!first.ok)return fail(first.reason);
 const pin=JSON.stringify(first.manifest);
 signal.addEventListener('abort',dispose,{once:true});
 try{
  if(first.manifest.ceiling&&input.choice.ceilingId){
   const r=await prepareTenantDepthAuthoredCeilingScene({source:first.baseSource,master:input.master,selection:input.selection,aspect:input.aspect,choice:{ceilingId:input.choice.ceilingId,fixtureIds:[]}},valid,signal);
   if(!r.ok)return fail('reveal-'+r.reason);
   if(!valid()){r.owned.dispose();return fail('reveal-scene-base-stale-hold');}
   const t=r.owned.take();if(!t){r.owned.dispose();return fail('reveal-scene-base-transfer-hold');}
   candidate=t.candidate;
   if(JSON.stringify(t.ceiling)!==JSON.stringify(first.manifest.ceiling))return fail('reveal-scene-ceiling-source-hold');
  }else{
   const r=buildTenantDepthConceptScene(first.baseSource,input.master,input.selection,input.aspect);
   if(!r.ok)return fail('reveal-'+r.reason);candidate=r.candidate;
  }
  if(!valid())return fail('reveal-scene-stale-before-allocation');
  const fresh=derive();if(!fresh.ok||JSON.stringify(fresh.manifest)!==pin)return fail('reveal-scene-source-changed-hold');
  const c=candidate,m=fresh.manifest,prior=c.expectedRoleIds;
  if(!prior||prior.length!==c.expectedDraws||c.root.children.length!==prior.length||new Set(prior).size!==prior.length||m.solids.length!==3)return fail('reveal-scene-base-role-hold');
  const mat=new THREE.MeshBasicMaterial({color:m.materialSource.baseColor,side:THREE.FrontSide,transparent:false,opacity:1,depthTest:true,depthWrite:true,toneMapped:false}),own:THREE.Mesh[]=[];
  const geos:THREE.BufferGeometry[]=[],original=c.dispose;let released=false;
  c.dispose=()=>{if(released)return;released=true;for(const o of own)o.removeFromParent();for(const g of geos)g.dispose();mat.dispose();original();};
  const matrix=new THREE.Matrix4().multiplyMatrices(c.camera.projectionMatrix,c.camera.matrixWorldInverse),frustum=new THREE.Frustum().setFromProjectionMatrix(matrix,THREE.WebGLCoordinateSystem);
  const e=matrix.elements,r0=[e[0]!,e[4]!,e[8]!,e[12]!],r1=[e[1]!,e[5]!,e[9]!,e[13]!],r2=[e[2]!,e[6]!,e[10]!,e[14]!],r3=[e[3]!,e[7]!,e[11]!,e[15]!];
  const planes=[r0,r1,r2].flatMap(r=>[-1,1].map(sign=>{const p=r3.map((v,i)=>v+sign*r[i]!);const norm=Math.hypot(p[0]!,p[1]!,p[2]!);return p.map(v=>v/norm);}));
  const roles=[...prior];
  for(const s of m.solids){
   if(roles.includes(s.role))return fail('reveal-scene-role-collision-hold');
   const g=new THREE.BufferGeometry();geos.push(g);g.setAttribute('position',new THREE.Float32BufferAttribute(s.float32VerticesM.flat(),3));g.setIndex([...s.indices]);g.computeBoundingBox();g.computeBoundingSphere();
   if(!g.index||g.index.count!==36||g.getAttribute('position').count!==8||Array.from(g.getAttribute('position').array).some((v,i)=>v!==s.float32VerticesM.flat()[i])||Array.from(g.index.array).some((v,i)=>v!==s.indices[i]))return fail('reveal-scene-raw-shape-hold');
   const vv=s.float32VerticesM,center=[0,1,2].map(k=>(Math.min(...vv.map(v=>v[k]!))+Math.max(...vv.map(v=>v[k]!)))/2),cc=new THREE.Vector3(...center as [number,number,number]),radius=Math.max(...vv.map(v=>Math.hypot(...v.map((x,k)=>x-center[k]!))));
   for(let i=0;i<36;i+=3){const a=new THREE.Vector3(...vv[s.indices[i]!]!),b=new THREE.Vector3(...vv[s.indices[i+1]!]!),d=new THREE.Vector3(...vv[s.indices[i+2]!]!),n=b.clone().sub(a).cross(d.clone().sub(a));if(n.lengthSq()<=0||n.dot(a.clone().add(b).add(d).multiplyScalar(1/3).sub(cc))<=0)return fail('reveal-scene-winding-hold');}
   const mesh=new THREE.Mesh(g,mat);mesh.name='TenantDepth_Reveal_'+s.role;mesh.userData={role:s.role,tenantConceptOnly:true,exportExcluded:true,frontWallId:m.frontWallId,frontOpeningId:m.frontOpeningId};mesh.castShadow=false;mesh.receiveShadow=false;c.root.add(mesh);own.push(mesh);mesh.updateMatrixWorld(true);
   if(!g.boundingSphere||!close(g.boundingSphere.radius,radius)||!g.boundingSphere.center.toArray().every((x,i)=>close(x,center[i]!))||!planes.every(p=>p.every(Number.isFinite)&&p[0]!*center[0]!+p[1]!*center[1]!+p[2]!*center[2]!+p[3]!+radius>1e-6)||!frustum.intersectsObject(mesh)||!mesh.frustumCulled)return fail('reveal-scene-frustum-hold');
   roles.push(s.role);
  }
  c.expectedDraws+=3;c.expectedTriangles+=36;c.materialCount+=1;c.expectedRoleIds=Object.freeze(roles);c.maxVertexErrorMm=Math.max(c.maxVertexErrorMm,m.maxFloat32ErrorMm);
  if(c.root.children.length!==roles.length||!valid())return fail('reveal-scene-final-source-hold');
  ready={candidate:c,reveal:m,expectedRoles:c.expectedRoleIds};
  const owned:Owned=Object.freeze({scope:'owned-authored-entrance-reveal-not-rendered',take:()=>{if(!ready||!valid()){dispose();return null;}const v=ready;ready=null;transferred=true;candidate=undefined;signal.removeEventListener('abort',dispose);return v;},dispose});
  return{ok:true,owned};
 }catch{return fail('reveal-scene-unexpected-hold');}
}
