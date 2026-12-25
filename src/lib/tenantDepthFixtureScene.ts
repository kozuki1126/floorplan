import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {authenticateVerifiedNativeAsset} from './verifiedImportRegistry';
import {verifiedImportedFixtureScale} from './verifiedImportScale';
import {deriveTenantDepthFixtureAdmission,TENANT_FIXTURE_PILOT,type TenantDepthFixtureSource} from './tenantDepthFixtureAdmission';
import {prepareTenantDepthFixtureBytes} from './tenantDepthFixturePreflight';
import {buildTenantDepthConceptScene} from './tenantDepthConceptScene';
import type {TenantDepthConceptSelection} from './tenantDepthConceptAdmission';
import type {TenantFrontageGeometryMaster} from './tenantFrontageGeometry';
import type {TenantConceptSceneCandidate} from './tenantConceptThreeScene';
type Inputs={source:TenantDepthFixtureSource;master:TenantFrontageGeometryMaster;selection:TenantDepthConceptSelection;aspect:number;fixtureId:string};
type Prepared={candidate:TenantConceptSceneCandidate;fixture:NonNullable<Extract<ReturnType<typeof deriveTenantDepthFixtureAdmission>,{ok:true}>['manifest']>;expectedRoles:readonly string[];lightingScope:'illustrative-fixed-unshadowed-no-optical-approval'};
type Transfer={scope:'owned-single-authored-fixture-candidate-not-rendered';take:()=>Prepared|null;dispose:()=>void};
type Result={ok:false;reason:string}|{ok:true;owned:Transfer};
type NativeMesh=THREE.Mesh<THREE.BufferGeometry,THREE.MeshStandardMaterial>;
const roles=new Map<string,readonly[number,number,readonly number[],number,number]>([
 ['dark_fittings',[72,144,[0.054999999701976776,0.057999998331069946,0.05700000002980232],0.550000011920929,0.03999999910593033]],
 ['silver_lock',[28,48,[0.5799999833106995,0.5899999737739563,0.6000000238418579],0.3499999940395355,0.550000011920929]],
 ['white_melamine',[96,192,[0.8899999856948853,0.8899999856948853,0.8650000095367432],0.5,0]],
 ['white_paper',[300,600,[0.8199999928474426,0.8199999928474426,0.7950000166893005],0.6399999856948853,0]],
]);
const close=(a:number,b:number,tol=1e-6)=>Number.isFinite(a)&&Math.abs(a-b)<=tol;
const same=(a:readonly number[],b:readonly number[])=>a.length===b.length&&a.every((x,i)=>close(x,b[i]!));
function releaseFreshTree(root:THREE.Object3D){
 const geometries=new Set<THREE.BufferGeometry>(),materials=new Set<THREE.Material>(),textures=new Set<THREE.Texture>();
 root.traverse(x=>{if(x instanceof THREE.Mesh){geometries.add(x.geometry);for(const m of Array.isArray(x.material)?x.material:[x.material]){materials.add(m);for(const v of Object.values(m))if(v instanceof THREE.Texture)textures.add(v);}}});
 let disposed=false;
 return ()=>{if(disposed)return;disposed=true;for(const g of geometries)g.dispose();for(const m of materials)m.dispose();for(const t of textures)t.dispose();root.clear();};
}
/** A stricter isolated parse check after exact byte authentication; it is NOT
 * a replacement for the normal renderer/importer's existing role admission. */
function inspectFreshNative(root:THREE.Group):NativeMesh[]|null{
 root.updateMatrixWorld(true);const out:NativeMesh[]=[],seen=new Set<string>(),identity=new THREE.Matrix4();let ok=true;
 root.traverse(o=>{
  if(!o.matrixWorld.equals(identity)||o instanceof THREE.Light||o instanceof THREE.Camera||o instanceof THREE.Line||o instanceof THREE.Points||o instanceof THREE.Sprite||o instanceof THREE.Bone)ok=false;
  if(!(o instanceof THREE.Mesh))return;
  const g=o.geometry,m=o.material,spec=roles.get(o.name);
  if(!spec||seen.has(o.name)||Array.isArray(m)||!(m instanceof THREE.MeshStandardMaterial)||m instanceof THREE.MeshPhysicalMaterial||o instanceof THREE.SkinnedMesh||o instanceof THREE.InstancedMesh||!g.index||g.groups.length!==0||Object.keys(g.attributes).sort().join(',')!=='normal,position'||Object.keys(g.morphAttributes).length!==0){ok=false;return;}
  const [tri,vertices,rgb,rough,metal]=spec,pos=g.getAttribute('position'),normal=g.getAttribute('normal');
  if(m.name!==o.name||g.index.count!==tri*3||pos.count!==vertices||normal.count!==vertices||pos.itemSize!==3||normal.itemSize!==3||m.vertexColors||!same(m.color.toArray(),rgb)||!close(m.roughness,rough)||!close(m.metalness,metal)||m.emissive.getHex()!==0||m.transparent||m.opacity!==1||m.side!==THREE.DoubleSide||!m.depthWrite||!m.depthTest||!m.colorWrite||m.alphaTest!==0||m.alphaHash||m.forceSinglePass||m.blending!==THREE.NormalBlending||Object.values(m).some(v=>v instanceof THREE.Texture)){ok=false;return;}
  for(let k=0;k<vertices;k++){const p=[pos.getX(k),pos.getY(k),pos.getZ(k)],n=[normal.getX(k),normal.getY(k),normal.getZ(k)];if(!p.every(Number.isFinite)||!n.every(Number.isFinite)||!close(Math.hypot(...n),1,1e-5))ok=false;}
  for(let k=0;k<g.index.count;k++){const v=g.index.getX(k);if(!Number.isInteger(v)||v<0||v>=vertices)ok=false;}
  if(g.drawRange.start!==0||g.drawRange.count!==Infinity||o.castShadow||o.receiveShadow||!o.visible||!o.frustumCulled)ok=false;
  seen.add(o.name);out.push(o as NativeMesh);
 });
 return ok&&seen.size===4&&out.length===4?out:null;
}
/** Prepare CPU-only isolated candidate. The caller must NOT use a new renderer
 * or bypass the M7 proof lease. No ordinary cache, normal scene or app changes.
 * Current generation, AbortSignal and serialized authoring input all gate
 * ownership. A ready candidate is still NOT actual WebGL or visible proof. */
export async function prepareTenantDepthFixtureScene(input:Inputs,current:()=>boolean,signal:AbortSignal):Promise<Result>{
 const hold=(reason:string):Result=>({ok:false,reason});let snapshot:string;
 try{snapshot=JSON.stringify(input);}catch{return hold('fixture-scene-snapshot-hold');}
 const valid=()=>{try{return !signal.aborted&&current()&&JSON.stringify(input)===snapshot;}catch{return false;}};
 if(!valid())return hold('fixture-scene-stale-hold');
 let releaseNative:(()=>void)|undefined,candidate:TenantConceptSceneCandidate|undefined,ready:Prepared|null=null,transferred=false;
 const dispose=()=>{if(transferred)return;ready=null;if(candidate){candidate.dispose();candidate=undefined;}releaseNative?.();releaseNative=undefined;signal.removeEventListener('abort',dispose);};
 signal.addEventListener('abort',dispose,{once:true});
 const reject=(reason:string)=>{dispose();return hold(reason);};
 try{
  const pre=await prepareTenantDepthFixtureBytes(input,valid,signal);if(!pre.ok)return reject(pre.reason);
  const bytes=pre.owned.take();pre.owned.dispose();if(!bytes||!valid())return reject('fixture-scene-byte-transfer-hold');
  const auth=await authenticateVerifiedNativeAsset(bytes),pilot=TENANT_FIXTURE_PILOT;
  if(!valid()||!auth||auth.sha256!==pilot.sha256||auth.byteLength!==pilot.byteLength||auth.presetId!==pilot.presetId||auth.revision!==pilot.revision||auth.lod!==pilot.lod||auth.placementMode!=='floor')return reject('fixture-scene-byte-auth-hold');
  const gltf=await new GLTFLoader().parseAsync(bytes,'');
  releaseNative=releaseFreshTree(gltf.scene);
  if(!valid()||gltf.animations.length!==0||gltf.scenes.length!==1||gltf.cameras.length!==0)return reject('fixture-scene-parse-hold');
  const native=inspectFreshNative(gltf.scene);if(!native)return reject('fixture-scene-exact-material-role-hold');
  const box=new THREE.Box3().setFromObject(gltf.scene,true);
  if(verifiedImportedFixtureScale(auth,box,{width:1.2,depth:.6,height:.9})!==1||!same(box.min.toArray(),[-.6,0,-.3])||!same(box.max.toArray(),[.6,.9,.3]))return reject('fixture-scene-native-bounds-hold');
  const admitted=deriveTenantDepthFixtureAdmission(input.source,input.master,input.selection,input.aspect,input.fixtureId);
  if(!admitted.ok||!valid())return reject('fixture-scene-current-admission-hold');
  const base=buildTenantDepthConceptScene(input.source,input.master,input.selection,input.aspect);
  if(!base.ok)return reject('fixture-scene-base-'+base.reason);
  candidate=base.candidate;const c=candidate,baseDispose=c.dispose,disposeNative=releaseNative;releaseNative=undefined;
  // Single native tree resource ownership captured BEFORE transferring any mesh;
  // never dispose cached viewport resources. The normal M7 base still owns all
  // its original meshes; c.dispose closes both disjoint allocations once.
  let closed=false;const attached:NativeMesh[]=[];
  c.dispose=()=>{if(closed)return;closed=true;for(const m of attached)m.removeFromParent();disposeNative?.();baseDispose();};
  const roleIds=[...base.expectedRoles],f=admitted.manifest;
  const matrix=new THREE.Matrix4().multiplyMatrices(c.camera.projectionMatrix,c.camera.matrixWorldInverse),frustum=new THREE.Frustum().setFromProjectionMatrix(matrix,THREE.WebGLCoordinateSystem);
  let added=0;
  for(const m of native){
   const id='fixture-reference:'+f.fixtureId+':'+m.name;
   if(roleIds.includes(id))return reject('fixture-scene-role-identity-hold');
   m.position.set(...f.centerM);m.rotation.set(0,f.rotationY,0);m.scale.setScalar(1);
   m.userData={role:id,tenantConceptOnly:true,exportExcluded:true,fixtureId:f.fixtureId,sourceSha256:auth.sha256};
   c.root.add(m);attached.push(m);m.updateMatrixWorld(true);m.geometry.computeBoundingBox();m.geometry.computeBoundingSphere();
   const sphere=m.geometry.boundingSphere;if(!sphere)return reject('fixture-scene-native-sphere-hold');
   const world=sphere.clone().applyMatrix4(m.matrixWorld),pos=m.geometry.getAttribute('position');
   // Separate raw vertex sphere and clip-plane calculation, then compare to
   // Three's implementation. No tangent acceptance or disabling culling.
   const rawMin=[Infinity,Infinity,Infinity],rawMax=[-Infinity,-Infinity,-Infinity],raw:number[][]=[];
   for(let i=0;i<pos.count;i++){const p=[pos.getX(i),pos.getY(i),pos.getZ(i)];raw.push(p);for(let k=0;k<3;k++){rawMin[k]=Math.min(rawMin[k]!,p[k]!);rawMax[k]=Math.max(rawMax[k]!,p[k]!);}}
   const rawCenter=rawMin.map((v,k)=>(v+rawMax[k]!)/2),radius=Math.max(...raw.map(p=>Math.hypot(...p.map((v,k)=>v-rawCenter[k]!))));
   const cos=Math.cos(f.rotationY),sin=Math.sin(f.rotationY),center=[f.centerM[0]+rawCenter[0]!*cos+rawCenter[2]!*sin,f.centerM[1]+rawCenter[1]!,f.centerM[2]-rawCenter[0]!*sin+rawCenter[2]!*cos];
   const e=matrix.elements,r0=[e[0]!,e[4]!,e[8]!,e[12]!],r1=[e[1]!,e[5]!,e[9]!,e[13]!],r2=[e[2]!,e[6]!,e[10]!,e[14]!],r3=[e[3]!,e[7]!,e[11]!,e[15]!];
   const independent=[r0,r1,r2].flatMap(r=>[-1,1].map(sign=>{const p=r3.map((v,i)=>v+sign*r[i]!);const norm=Math.hypot(p[0]!,p[1]!,p[2]!);return p.map(v=>v/norm);}));
   if(!Number.isFinite(radius)||radius<=0||!close(world.radius,radius,1e-9)||!same(world.center.toArray(),center)||!independent.every(p=>p.every(Number.isFinite)&&p[0]!*center[0]!+p[1]!*center[1]!+p[2]!*center[2]!+p[3]!+radius>1e-6)||!frustum.planes.every(p=>p.distanceToPoint(world.center)+world.radius>1e-6)||!frustum.intersectsObject(m))return reject('fixture-scene-frustum-role-hold');
   added+=m.geometry.index!.count/3;roleIds.push(id);
  }
  if(added!==pilot.triangles||attached.length!==pilot.draws||new Set(roleIds).size!==roleIds.length||c.root.children.length!==roleIds.length)return reject('fixture-scene-exact-budget-hold');
  // Fixed illustrative light affects only the four authored PBR meshes; M7
  // semantic MeshBasicMaterial stays unchanged. No textures/shadow/environment.
  const ambient=new THREE.AmbientLight(0xffffff,.65),key=new THREE.DirectionalLight(0xffffff,1.6);
  key.target.position.set(f.centerM[0],f.centerM[1]+.45,f.centerM[2]);key.position.copy(key.target.position).add(new THREE.Vector3(2.8,6.5,5.7));key.castShadow=false;c.scene.add(ambient,key,key.target);
  c.expectedDraws+=pilot.draws;c.expectedTriangles+=pilot.triangles;c.materialCount+=4;c.expectedRoleIds=Object.freeze(roleIds);
  if(!valid())return reject('fixture-scene-stale-after-build-hold');
  ready={candidate:c,fixture:f,expectedRoles:c.expectedRoleIds,lightingScope:'illustrative-fixed-unshadowed-no-optical-approval'};
  const owned:Transfer=Object.freeze({scope:'owned-single-authored-fixture-candidate-not-rendered',take:()=>{if(!ready||!valid()){dispose();return null;}const result=ready;ready=null;transferred=true;candidate=undefined;signal.removeEventListener('abort',dispose);return result;},dispose});
  return {ok:true,owned};
 }catch{return reject('fixture-scene-unexpected-preparation-hold');}
}
