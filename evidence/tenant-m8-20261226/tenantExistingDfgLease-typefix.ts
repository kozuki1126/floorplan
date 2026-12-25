import * as THREE from 'three';
import type {TenantConceptSceneCandidate} from './tenantConceptThreeScene';
const DFG_SHA='b41ba8e2bd29fa007dfbf034d4d58b853f378062183847846b1f6d228f2c7e79';
type Lut={texture:THREE.DataTexture;handle:WebGLTexture;words:Uint16Array};
const validMetadata=(t:unknown):t is THREE.DataTexture=>t instanceof THREE.DataTexture&&t.name==='DFG_LUT'&&t.format===THREE.RGFormat&&t.type===THREE.HalfFloatType&&t.minFilter===THREE.LinearFilter&&t.magFilter===THREE.LinearFilter&&t.wrapS===THREE.ClampToEdgeWrapping&&t.wrapT===THREE.ClampToEdgeWrapping&&!t.generateMipmaps;
export function tenantDfgCanonicalBytes(t:unknown):Uint8Array|null {
 if(!validMetadata(t))return null;
 const q=t.image as {data:unknown;width:number;height:number};if(q.width!==16||q.height!==16||!(q.data instanceof Uint16Array)||q.data.length!==512)return null;
 const bytes=new Uint8Array(1024),d=new DataView(bytes.buffer);for(let i=0;i<q.data.length;i++)d.setUint16(i*2,q.data[i]!,true);return bytes;
}
const sameBytes=(a:Uint8Array,b:Uint8Array)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
const materialList=(o:THREE.Object3D):THREE.MeshStandardMaterial[]=>o instanceof THREE.Mesh?(Array.isArray(o.material)?o.material:[o.material]).filter((m):m is THREE.MeshStandardMaterial=>m instanceof THREE.MeshStandardMaterial):[];
function inspect(renderer:THREE.WebGLRenderer,m:THREE.Material):Lut|null {
 const p=renderer.properties;if(!p.has(m))return null;
 const t=(p.get(m) as {uniforms?:{dfgLUT?:{value?:unknown}}}).uniforms?.dfgLUT?.value;
 if(!validMetadata(t)||!tenantDfgCanonicalBytes(t)||!p.has(t))return null;
 const handle=(p.get(t) as {__webglTexture?:unknown}).__webglTexture,gl=renderer.getContext();
 if(typeof WebGLTexture==='undefined'||!(handle instanceof WebGLTexture)||gl.isContextLost()||!gl.isTexture(handle))return null;
 return{texture:t,handle,words:(t.image as {data:Uint16Array}).data};
}
const sameIdentity=(a:Lut,b:Lut)=>a.texture===b.texture&&a.handle===b.handle&&a.words===b.words;
function currentMesh(root:THREE.Object3D,mesh:THREE.Object3D){
 let o:THREE.Object3D|null=mesh;while(o){if(!o.visible)return false;if(o===root)return true;o=o.parent;}return false;
}
export type TenantExistingDfgLease=Readonly<{scope:'existing-normal-renderer-dfg-only';sha256:string;byteLength:1024;textureCount:number;current:()=>boolean;candidateDrawCurrent:(candidate:TenantConceptSceneCandidate,fixtureId:string)=>boolean}>;
/** Read-only use of already allocated normal-renderer DFG singleton. No calls
 * to render/compile/initTexture/texture.dispose, no resource writes or global
 * ownership. Missing exact live handle is HOLD, never a prewarm fallback. */
export async function captureTenantExistingDfgLease(renderer:THREE.WebGLRenderer,normalRoot:THREE.Object3D,sourceCurrent:()=>boolean):Promise<TenantExistingDfgLease|null>{
 try{
  if(!(renderer instanceof THREE.WebGLRenderer)||THREE.REVISION!=='185'||!sourceCurrent()||renderer.getContext().isContextLost()||renderer.info.memory.textures<1)return null;
  const rows:{mesh:THREE.Object3D;material:THREE.MeshStandardMaterial;lut:Lut}[]=[];
  normalRoot.traverse(o=>{if(!currentMesh(normalRoot,o))return;for(const material of materialList(o)){const lut=inspect(renderer,material);if(lut)rows.push({mesh:o,material,lut});}});
  const first=rows[0];if(!first||!rows.every(r=>sameIdentity(first.lut,r.lut)))return null;
  const textureCount=renderer.info.memory.textures,bytes=tenantDfgCanonicalBytes(first.lut.texture);if(!bytes||!globalThis.crypto?.subtle)return null;
  const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new Uint8Array(bytes).buffer))).map(n=>n.toString(16).padStart(2,'0')).join('');
  if(digest!==DFG_SHA)return null;
  const current=()=>{try{
   if(!sourceCurrent()||renderer.getContext().isContextLost()||renderer.info.memory.textures!==textureCount)return false;
   if(!currentMesh(normalRoot,first.mesh)||!materialList(first.mesh).includes(first.material))return false;
   const actual=inspect(renderer,first.material),live=tenantDfgCanonicalBytes(first.lut.texture);
   return !!actual&&sameIdentity(actual,first.lut)&&!!live&&sameBytes(live,bytes);
  }catch{return false;}};
  if(!current())return null;
  return Object.freeze({scope:'existing-normal-renderer-dfg-only',sha256:digest,byteLength:1024,textureCount,current,candidateDrawCurrent:(candidate,fixtureId)=>{
   if(!current()||!fixtureId)return false;
   const matches=candidate.root.children.filter(o=>String(o.userData.role).startsWith('fixture-reference:'+fixtureId+':'));
   if(matches.length!==4)return false;
   return matches.every(o=>{if(!(o instanceof THREE.Mesh)||Array.isArray(o.material)||!(o.material instanceof THREE.MeshStandardMaterial)||Object.values(o.material).some(v=>v instanceof THREE.Texture))return false;const actual=inspect(renderer,o.material);return !!actual&&sameIdentity(actual,first.lut);});
  }});
 }catch{return null;}
}
