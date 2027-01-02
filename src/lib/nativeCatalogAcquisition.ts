import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {releaseAssetUrl,releasePackUrl,verifyReleaseBytes,type CatalogEntry,type Lod} from './nativeCatalogRelease';
import {extractNativeModelPack} from './nativeCatalogPack';

const cancelled=()=>new DOMException('参照モデルの取得を中止しました','AbortError');
function check(signal:AbortSignal){if(signal.aborted)throw cancelled();}
const toHex=(v:ArrayBuffer)=>Array.from(new Uint8Array(v),n=>n.toString(16).padStart(2,'0')).join('');
async function fetchExact(url:URL,expected:number,max:number,types:readonly string[],signal:AbortSignal,request:typeof fetch,missingAllowed:boolean):Promise<Uint8Array<ArrayBuffer>|null>{
 check(signal);if(!Number.isSafeInteger(expected)||expected<20||expected>max)throw Error('モデルファイルサイズが一致しません');
 const response=await request(url,{signal,redirect:'error',credentials:'omit',cache:'force-cache'});
 if(response.redirected||response.url!==url.href)throw Error('モデルファイル取得先が一致しません');
 if(!response.ok){
  if(missingAllowed&&(response.status===404||response.status===410)){await response.body?.cancel().catch(()=>undefined);check(signal);return null;}
  throw Error('モデルファイル取得に失敗しました');
 }
 const type=response.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
 if(!type||!types.includes(type))throw Error('モデルファイル形式が一致しません');
 const declared=response.headers.get('content-length');
 if(declared!==null&&(!/^\d+$/.test(declared)||Number(declared)!==expected))throw Error('モデルファイルサイズが一致しません');
 if(!response.body)throw Error('モデルファイルの取得に対応していません');
 const out=new Uint8Array(expected),reader=response.body.getReader();let off=0,ok=false;
 try{
  for(;;){check(signal);const {done,value}=await reader.read();if(done)break;if(!value||off+value.byteLength>out.byteLength)throw Error('モデルファイルサイズが一致しません');out.set(value,off);off+=value.byteLength;}
  if(off!==out.byteLength)throw Error('モデルファイルサイズが一致しません');check(signal);ok=true;return out;
 }finally{if(!ok)await reader.cancel().catch(()=>undefined);reader.releaseLock();}
}
const digest=async(bytes:Uint8Array)=>toHex(await crypto.subtle.digest('SHA-256',bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength) as ArrayBuffer));
export async function acquireNativeReference(e:CatalogEntry,baseUri:string,signal:AbortSignal,request:typeof fetch=fetch):Promise<Uint8Array<ArrayBuffer>>{
 return acquireNativeReferenceRole(e,'near',baseUri,signal,request);
}
export async function acquireNativeReferenceRole(e:CatalogEntry,lod:Lod,baseUri:string,signal:AbortSignal,request:typeof fetch=fetch):Promise<Uint8Array<ArrayBuffer>>{
 check(signal);const c=e.lods[lod];if(!c)throw Error('指定LODの公開用GLBはありません');
 // A manifest pack entry explicitly selects packed distribution. Only missing (404/410) may fall back.
 // Integrity, MIME, malformed ZIP, redirects and cancellations never try the other transport.
 if(c.pack){
  const packed=await fetchExact(releasePackUrl(baseUri,c.pack.sha256),c.pack.bytes,2*1024*1024,['application/zip','application/x-zip-compressed','application/octet-stream'],signal,request,true);
  if(packed){
   if(await digest(packed)!==c.pack.sha256)throw Error('公開用ZIP SHA mismatch');check(signal);
   const bytes=await extractNativeModelPack(packed,c,signal);await verifyReleaseBytes(c,bytes,digest);check(signal);return bytes;
  }
 }
 const bytes=await fetchExact(releaseAssetUrl(baseUri,c.sha256),c.bytes,16*1024*1024,['model/gltf-binary','application/octet-stream'],signal,request,false);
 if(!bytes)throw Error('公開用GLBがありません');await verifyReleaseBytes(c,bytes,digest);check(signal);return bytes;
}
/** Only resources owned by a one-shot independent reference GLTF decode. Never dispose app preview resources. */
export function disposeNativeReference(root:THREE.Object3D):void{
 const geometries=new Set<THREE.BufferGeometry>(),materials=new Set<THREE.Material>(),textures=new Set<THREE.Texture>(),bitmaps=new Set<ImageBitmap>();
 root.traverse(o=>{if(!(o instanceof THREE.Mesh))return;geometries.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material]){
  materials.add(m);for(const v of Object.values(m))if(v instanceof THREE.Texture){textures.add(v);const image=v.source.data;if(typeof ImageBitmap!=='undefined'&&image instanceof ImageBitmap)bitmaps.add(image);}
 }});
 geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());bitmaps.forEach(b=>b.close());
}
/** Actual GLTF parse + independently specified signed source datum check. No rescaling/translation. */
const verifiedNativeReferenceScenes=new WeakMap<THREE.Group,string>();
export function isVerifiedNativeReferenceScene(e:CatalogEntry,scene:THREE.Group){return verifiedNativeReferenceScenes.get(scene)===e.lods.near.sha256;}
export async function decodeNativeReference(e:CatalogEntry,bytes:Uint8Array<ArrayBuffer>,signal:AbortSignal):Promise<THREE.Group>{
 check(signal);
 // Caller must first authenticate bytes via acquisition. Reverify on direct call to prevent mistaken use.
 await verifyReleaseBytes(e.lods.near,bytes,async b=>toHex(await crypto.subtle.digest('SHA-256',b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength) as ArrayBuffer)));
 check(signal);
 const {scene}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
 try{
  check(signal);scene.updateMatrixWorld(true);
  const box=new THREE.Box3().setFromObject(scene,true),min=box.min.toArray(),max=box.max.toArray();
  if(!min.every((v,i)=>Number.isFinite(v)&&Math.abs(v*1000-e.modeledMinMm[i])<=.1)||!max.every((v,i)=>Number.isFinite(v)&&Math.abs(v*1000-e.modeledMaxMm[i])<=.1))throw Error('モデルの原点・外形寸法が一致しません');
  let triangles=0;scene.traverse(o=>{if(o instanceof THREE.Mesh&&o.visible)triangles+=(o.geometry.index?.count??o.geometry.attributes.position?.count??0)/3;});
  if(!Number.isFinite(triangles)||triangles<1)throw Error('表示可能な実モデル形状がありません');
  verifiedNativeReferenceScenes.set(scene,e.lods.near.sha256);
  return scene;
 }catch(err){disposeNativeReference(scene);throw err;}
}
