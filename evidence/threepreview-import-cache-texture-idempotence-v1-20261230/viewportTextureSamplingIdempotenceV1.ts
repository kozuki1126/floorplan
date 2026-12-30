import * as THREE from 'three';

export const TEXTURE_SAMPLING_TRIAL_V1=Object.freeze({
 presetId:'storeexpress-61-427-34-1-white-curtainless',revision:'0.1.3',lod:'near' as const,
 sha256:'4febfd48ddf8061d74c3b5ec81b152dfcdee1185ed086b3efb4dcae2387d1b04',byteLength:245208,
});
type TrustedViewportAdmission=Readonly<{
 /** Must come from private verifiedNativeScenes after byte authentication, not root/user asset metadata. */
 verified:Readonly<{presetId:string;revision:string;lod:string;sha256:string;byteLength:number}>;
 viewportDetailedOnly:boolean;
}>;
type Legacy=(root:THREE.Object3D,maxAnisotropy:number)=>number;
type Fingerprint=readonly unknown[];
const equal=(a:Fingerprint,b:Fingerprint)=>a.length===b.length&&a.every((v,i)=>Object.is(v,b[i]));
function gather(root:THREE.Object3D):Set<THREE.Texture>{
 const textures=new Set<THREE.Texture>();
 root.traverse(object=>{if(!(object instanceof THREE.Mesh))return;
  const materials=Array.isArray(object.material)?object.material:[object.material];
  materials.forEach(m=>Object.values(m as unknown as Record<string,unknown>).forEach(v=>{if(v instanceof THREE.Texture)textures.add(v)}));
 });return textures;
}
function fingerprint(t:THREE.Texture):Fingerprint{
 // Strict equality only. Uploaded/source version and identity, dimensions/sampler,
 // transform and flags all remain part of the comparison. Exact static asset only.
 return [t.source,t.source.data,t.source.version,t.source.dataReady,t.version,t.image,
  t.mapping,t.channel,t.wrapS,t.wrapT,t.magFilter,t.minFilter,t.anisotropy,t.format,t.internalFormat,t.type,t.colorSpace,
  t.generateMipmaps,t.flipY,t.premultiplyAlpha,t.unpackAlignment,t.matrixAutoUpdate,
  t.offset.x,t.offset.y,t.repeat.x,t.repeat.y,t.center.x,t.center.y,t.rotation,...t.matrix.elements,
  t.mipmaps,t.mipmaps.length,...t.mipmaps,t.onUpdate,t.name,t.userData,t.userData.importedAssetSampling,t.userData.importedAssetAnisotropy];
}
function admitted(a:TrustedViewportAdmission):boolean{
 const s=TEXTURE_SAMPLING_TRIAL_V1,v=a.verified;
 return a.viewportDetailedOnly&&v.presetId===s.presetId&&v.revision===s.revision&&v.lod===s.lod&&v.sha256===s.sha256&&v.byteLength===s.byteLength;
}
/** Dormant source candidate: one renderer-local guard for the exact fitting-room near PNG.
 * No asset-cache changes, no strong texture roster, no budget/LOD changes. First/changed calls
 * preserve the exact existing sampler function. Reset upon context loss/restore/unmount;
 * export, focused detail, fast, arbitrary/custom and unsupported materials use legacy untouched. */
export function createViewportTextureSamplingIdempotenceV1(legacy:Legacy){
 let previous=new WeakMap<THREE.Texture,Fingerprint>();
 let forwarded=0,skippedSame=0,resets=0,disposeInvalidations=0;
 const disposed=(event:THREE.Event<'dispose',THREE.Texture>)=>{
  const t=event.target;previous.delete(t);t.removeEventListener('dispose',disposed);disposeInvalidations++;
 };
 const forward=(root:THREE.Object3D,max:number)=>{forwarded++;return legacy(root,max)};
 const reset=()=>{previous=new WeakMap();resets++};
 return {
  /** Call only from verified detailed viewport path; callback never used by detailed/CG export. */
  configure(root:THREE.Object3D,max:number,admission:TrustedViewportAdmission){
   if(!admitted(admission))return forward(root,max);
   const textures=gather(root);if(textures.size!==1)return forward(root,max);
   const t=[...textures][0]!;
   // Exact static image texture only; no dynamic/data/array/video/render target/source types.
   if(t.constructor!==THREE.Texture||t.isRenderTargetTexture||!t.source||!t.source.data||t.userData.sharedResource!==true)return forward(root,max);
   const desired=THREE.MathUtils.clamp(Number.isFinite(max)?Math.round(max):1,1,8);
   const prior=previous.get(t),now=fingerprint(t);
   if(prior&&t.anisotropy===desired&&t.userData.importedAssetSampling===true&&t.userData.importedAssetAnisotropy===desired&&t.version>0&&equal(prior,now)){
    skippedSame++;return 1;
   }
   const count=forward(root,max);
   if(count===1&&t.anisotropy===desired&&t.userData.importedAssetSampling===true&&t.userData.importedAssetAnisotropy===desired&&t.version>0){
    previous.set(t,fingerprint(t));t.addEventListener('dispose',disposed);
   }else previous.delete(t);
   return count;
  },
  reset,
  /** Counters only; setter skips are not measured uploads or VRAM. */
  stats:()=>({forwarded,skippedSame,resets,disposeInvalidations}),
 };
}
