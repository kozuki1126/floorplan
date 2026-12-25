import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {builtinAssetForPreset,builtinManifestForPreset,getBuiltinAssetBlob} from './builtinAssets';
import {authenticateVerifiedNativeAsset} from './verifiedImportRegistry';
import {verifiedImportedFixtureScale} from './verifiedImportScale';
import {deriveTenantDepthRosterAdmission,TENANT_ROSTER_PROFILES,type TenantDepthRosterSource,type TenantDepthRosterAdmission} from './tenantDepthFixtureRosterAdmission';
import {buildTenantDepthConceptScene} from './tenantDepthConceptScene';
import type {TenantDepthConceptSelection} from './tenantDepthConceptAdmission';
import type {TenantFrontageGeometryMaster} from './tenantFrontageGeometry';
import type {TenantConceptSceneCandidate} from './tenantConceptThreeScene';
type Inputs={source:TenantDepthRosterSource;master:TenantFrontageGeometryMaster;selection:TenantDepthConceptSelection;aspect:number;fixtureIds:readonly string[]};
type Manifest=TenantDepthRosterAdmission['manifest'];type Member=Manifest['roster'][number];
type Prepared={candidate:TenantConceptSceneCandidate;roster:Manifest;expectedRoles:readonly string[];lightingScope:'illustrative-fixed-unshadowed-no-optical-approval'};
type Owned={scope:'owned-exact-two-authored-fixtures-not-rendered';take:()=>Prepared|null;dispose:()=>void};
type Result={ok:false;reason:string;disposedSourceIds:readonly string[]}|{ok:true;owned:Owned};
type NativeMesh=THREE.Mesh<THREE.BufferGeometry,THREE.MeshStandardMaterial>;
const checkoutRoles=new Map<string,readonly[number,number,readonly number[],number,number]>([
 ['dark_fittings',[72,144,[0.054999999701976776,0.057999998331069946,0.05700000002980232],0.550000011920929,0.03999999910593033]],
 ['silver_lock',[28,48,[0.5799999833106995,0.5899999737739563,0.6000000238418579],0.3499999940395355,0.550000011920929]],
 ['white_melamine',[96,192,[0.8899999856948853,0.8899999856948853,0.8650000095367432],0.5,0]],
 ['white_paper',[300,600,[0.8199999928474426,0.8199999928474426,0.7950000166893005],0.6399999856948853,0]],
]);
const boardRoles=new Map<string,readonly[number,number,readonly number[],number,number]>([
 ['Dark slit marks and static adjusters',[168,320,[.045,.048,.050],.68,.04]],
 ['Opaque solid resin board',[12,24,[.84,.85,.82],.66,.01]],
 ['Powder coated steel frame and stages',[100,192,[.78,.79,.77],.54,.08]],
 ['Stage edge and panel retainer',[60,120,[.69,.70,.67],.60,.08]],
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
function inspectFreshNative(root:THREE.Group,presetId:string):NativeMesh[]|null{
 const roles=presetId===TENANT_ROSTER_PROFILES[0].presetId?checkoutRoles:presetId===TENANT_ROSTER_PROFILES[1].presetId?boardRoles:null;if(!roles)return null;
 const board=roles===boardRoles;
 root.updateMatrixWorld(true);const out:NativeMesh[]=[],seen=new Set<string>(),identity=new THREE.Matrix4();let ok=true;
 root.traverse(o=>{
  if(!o.matrixWorld.equals(identity)||o instanceof THREE.Light||o instanceof THREE.Camera||o instanceof THREE.Line||o instanceof THREE.Points||o instanceof THREE.Sprite||o instanceof THREE.Bone)ok=false;
  if(!(o instanceof THREE.Mesh))return;
  const g=o.geometry,m=o.material,spec=roles.get(Array.isArray(m)?'':m.name);
  if(!spec||seen.has(Array.isArray(m)?'':m.name)||Array.isArray(m)||!(m instanceof THREE.MeshStandardMaterial)||m instanceof THREE.MeshPhysicalMaterial||o instanceof THREE.SkinnedMesh||o instanceof THREE.InstancedMesh||!g.index||g.groups.length!==0||Object.keys(g.attributes).sort().join(',')!=='normal,position'||Object.keys(g.morphAttributes).length!==0){ok=false;return;}
  const [tri,vertices,rgb,rough,metal]=spec,pos=g.getAttribute('position'),normal=g.getAttribute('normal');
  if(o.name!==(board?'Batch_'+m.name.replace(/ /g,'_'):m.name)||g.index.count!==tri*3||pos.count!==vertices||normal.count!==vertices||pos.itemSize!==3||normal.itemSize!==3||m.vertexColors||!same(m.color.toArray(),rgb)||!close(m.roughness,rough)||!close(m.metalness,metal)||m.emissive.getHex()!==0||m.transparent||m.opacity!==1||m.side!==THREE.DoubleSide||!m.depthWrite||!m.depthTest||!m.colorWrite||m.alphaTest!==0||m.alphaHash||m.forceSinglePass||m.blending!==THREE.NormalBlending||Object.values(m).some(v=>v instanceof THREE.Texture)){ok=false;return;}
  for(let k=0;k<vertices;k++){const p=[pos.getX(k),pos.getY(k),pos.getZ(k)],n=[normal.getX(k),normal.getY(k),normal.getZ(k)];if(!p.every(Number.isFinite)||!n.every(Number.isFinite)||!close(Math.hypot(...n),1,1e-5))ok=false;}
  for(let k=0;k<g.index.count;k++){const v=g.index.getX(k);if(!Number.isInteger(v)||v<0||v>=vertices)ok=false;}
  if(g.drawRange.start!==0||g.drawRange.count!==Infinity||o.castShadow||o.receiveShadow||!o.visible||!o.frustumCulled)ok=false;
  seen.add(m.name);out.push(o as NativeMesh);
 });
 return ok&&seen.size===4&&out.length===4?out:null;
}

/** Independent atomic CPU pair. Retain only authenticated originals, own
 * fresh resources per member; no ordinary cache/render loop/DFG ownership.
 * Any failure or abort disposes every acquired tree, including late parse.
 * Caller must run existing strict proof and existing-live DFG identity gate. */
export async function prepareTenantDepthFixtureRosterScene(input:Inputs,current:()=>boolean,signal:AbortSignal,onProgress?:(fixtureId:string,phase:'native-parsed')=>void):Promise<Result>{
 let snapshot:string;const disposedSourceIds:string[]=[],pending:{member:Member;meshes:NativeMesh[];release:()=>void}[]=[];
 let candidate:TenantConceptSceneCandidate|undefined,ready:Prepared|null=null,transferred=false;
 const releasePending=()=>{for(const item of pending.splice(0))item.release();};
 const dispose=()=>{if(transferred)return;ready=null;if(candidate){candidate.dispose();candidate=undefined;}releasePending();signal.removeEventListener('abort',dispose);};
 const reject=(reason:string):Result=>{dispose();return{ok:false,reason,disposedSourceIds:[...disposedSourceIds]};};
 try{snapshot=JSON.stringify(input);}catch{return reject('roster-scene-snapshot-hold');}
 const valid=()=>{try{return !signal.aborted&&current()&&JSON.stringify(input)===snapshot;}catch{return false;}};
 if(!valid())return reject('roster-scene-stale-hold');
 const derive=()=>deriveTenantDepthRosterAdmission(input.source,input.master,input.selection,input.aspect,input.fixtureIds);
 const start=derive();if(!start.ok)return reject(start.reason);
 const manifestBefore=JSON.stringify(start.manifest);signal.addEventListener('abort',dispose,{once:true});
 try{
  for(const member of start.manifest.roster){
   if(!valid())return reject('roster-scene-stale-before-read');
   const f=member.far,asset=builtinAssetForPreset(f.presetId,'far',f.revision),registered=builtinManifestForPreset(f.presetId,'far',f.revision);
   if(!asset||!registered||registered.sha256!==f.sha256||registered.byteLength!==f.byteLength||registered.revision!==f.revision||registered.lod!=='far'||registered.placementMode!=='floor')return reject('roster-exact-far-registry-hold');
   const blob=await getBuiltinAssetBlob(asset.storageKey);if(!valid()||!blob||blob.size!==f.byteLength)return reject('roster-source-far-read-hold');
   const bytes=await blob.arrayBuffer();if(!valid()||bytes.byteLength!==f.byteLength)return reject('roster-source-far-size-hold');
   const auth=await authenticateVerifiedNativeAsset(bytes);
   if(!valid()||!auth||auth.sha256!==f.sha256||auth.byteLength!==f.byteLength||auth.presetId!==f.presetId||auth.revision!==f.revision||auth.lod!=='far'||auth.placementMode!=='floor')return reject('roster-source-far-auth-hold');
   const gltf=await new GLTFLoader().parseAsync(bytes,'');
   const releaseRaw=releaseFreshTree(gltf.scene);let closed=false;
   const release=()=>{if(closed)return;closed=true;releaseRaw();disposedSourceIds.push(member.fixtureId);};
   // Register ownership immediately, before any validity check or callback.
   const acquired={member,meshes:[] as NativeMesh[],release};pending.push(acquired);
   if(!valid()||gltf.animations.length!==0||gltf.scenes.length!==1||gltf.cameras.length!==0)return reject('roster-source-parse-hold');
   const meshes=inspectFreshNative(gltf.scene,f.presetId);if(!meshes)return reject('roster-source-exact-role-hold');acquired.meshes=meshes;
   const [w,d,h]=member.dimensionsMm.map(v=>v/1000),box=new THREE.Box3().setFromObject(gltf.scene,true);
   if(verifiedImportedFixtureScale(auth,box,{width:w!,depth:d!,height:h!})!==1||!same(box.min.toArray(),[-w!/2,0,-d!/2])||!same(box.max.toArray(),[w!/2,h!,d!/2]))return reject('roster-source-native-bounds-hold');
   onProgress?.(member.fixtureId,'native-parsed');if(!valid())return reject('roster-source-parse-cancelled');
  }
  const fresh=derive();if(!fresh.ok||JSON.stringify(fresh.manifest)!==manifestBefore||!valid()||pending.length!==2)return reject('roster-current-admission-hold');
  const base=buildTenantDepthConceptScene(input.source,input.master,input.selection,input.aspect);if(!base.ok)return reject('roster-scene-base-'+base.reason);
  const c=base.candidate;candidate=c;const original=c.dispose,items=pending.splice(0),attached:NativeMesh[]=[];let closed=false;
  c.dispose=()=>{if(closed)return;closed=true;for(const m of attached)m.removeFromParent();for(const item of items)item.release();original();};
  const roles=[...base.expectedRoles],matrix=new THREE.Matrix4().multiplyMatrices(c.camera.projectionMatrix,c.camera.matrixWorldInverse),frustum=new THREE.Frustum().setFromProjectionMatrix(matrix,THREE.WebGLCoordinateSystem);
  let added=0;
  for(const item of items){
   const f=item.member;
   for(const m of item.meshes){
    const role='fixture-reference:'+f.fixtureId+':'+m.material.name;if(roles.includes(role))return reject('roster-scene-role-identity-hold');
    m.position.set(...f.centerM);m.rotation.set(0,f.rotationY,0);m.scale.setScalar(1);m.userData={role,tenantConceptOnly:true,exportExcluded:true,fixtureId:f.fixtureId,sourceSha256:f.far.sha256};c.root.add(m);attached.push(m);
    m.updateMatrixWorld(true);m.geometry.computeBoundingBox();m.geometry.computeBoundingSphere();const sphere=m.geometry.boundingSphere;if(!sphere)return reject('roster-source-sphere-hold');
   const world=sphere.clone().applyMatrix4(m.matrixWorld),pos=m.geometry.getAttribute('position');
   // Separate raw vertex sphere and clip-plane calculation, then compare to
   // Three's implementation. No tangent acceptance or disabling culling.
   const rawMin=[Infinity,Infinity,Infinity],rawMax=[-Infinity,-Infinity,-Infinity],raw:number[][]=[];
   for(let i=0;i<pos.count;i++){const p=[pos.getX(i),pos.getY(i),pos.getZ(i)];raw.push(p);for(let k=0;k<3;k++){rawMin[k]=Math.min(rawMin[k]!,p[k]!);rawMax[k]=Math.max(rawMax[k]!,p[k]!);}}
   const rawCenter=rawMin.map((v,k)=>(v+rawMax[k]!)/2),radius=Math.max(...raw.map(p=>Math.hypot(...p.map((v,k)=>v-rawCenter[k]!))));
   const cos=Math.cos(f.rotationY),sin=Math.sin(f.rotationY),center=[f.centerM[0]+rawCenter[0]!*cos+rawCenter[2]!*sin,f.centerM[1]+rawCenter[1]!,f.centerM[2]-rawCenter[0]!*sin+rawCenter[2]!*cos];
   const e=matrix.elements,r0=[e[0]!,e[4]!,e[8]!,e[12]!],r1=[e[1]!,e[5]!,e[9]!,e[13]!],r2=[e[2]!,e[6]!,e[10]!,e[14]!],r3=[e[3]!,e[7]!,e[11]!,e[15]!];
   const independent=[r0,r1,r2].flatMap(r=>[-1,1].map(sign=>{const p=r3.map((v,i)=>v+sign*r[i]!);const norm=Math.hypot(p[0]!,p[1]!,p[2]!);return p.map(v=>v/norm);}));
   if(!Number.isFinite(radius)||radius<=0||!close(world.radius,radius,1e-9)||!same(world.center.toArray(),center)||!independent.every(p=>p.every(Number.isFinite)&&p[0]!*center[0]!+p[1]!*center[1]!+p[2]!*center[2]!+p[3]!+radius>1e-6)||!frustum.planes.every(p=>p.distanceToPoint(world.center)+world.radius>1e-6)||!frustum.intersectsObject(m))return reject('roster-scene-frustum-role-hold');

    added+=m.geometry.index!.count/3;roles.push(role);
   }
  }
  if(added!==fresh.manifest.expectedNativeTriangles||attached.length!==fresh.manifest.expectedNativeDraws||new Set(roles).size!==roles.length||c.root.children.length!==roles.length)return reject('roster-scene-exact-budget-hold');
  // Same original M8 reference-light rig, source checkout anchor. No second
  // rig or shadow/environment allocation; unchanged M7 MeshBasic materials.
  const checkout=fresh.manifest.roster[0]!;const ambient=new THREE.AmbientLight(0xffffff,.65),key=new THREE.DirectionalLight(0xffffff,1.6);
  key.target.position.set(checkout.centerM[0],checkout.centerM[1]+.45,checkout.centerM[2]);key.position.copy(key.target.position).add(new THREE.Vector3(2.8,6.5,5.7));key.castShadow=false;c.scene.add(ambient,key,key.target);
  c.expectedDraws+=fresh.manifest.expectedNativeDraws;c.expectedTriangles+=fresh.manifest.expectedNativeTriangles;c.materialCount+=8;c.expectedRoleIds=Object.freeze(roles);
  if(!valid())return reject('roster-scene-stale-after-build-hold');
  ready={candidate:c,roster:fresh.manifest,expectedRoles:c.expectedRoleIds,lightingScope:'illustrative-fixed-unshadowed-no-optical-approval'};
  const owned:Owned=Object.freeze({scope:'owned-exact-two-authored-fixtures-not-rendered',take:()=>{if(!ready||!valid()){dispose();return null;}const result=ready;ready=null;transferred=true;candidate=undefined;signal.removeEventListener('abort',dispose);return result;},dispose});
  return{ok:true,owned};
 }catch{return reject('roster-scene-unexpected-preparation-hold');}
}
