/** Export-only staging adapter candidate. Not imported by production/default exporter.
 * Public THREE texture/material/source objects only; no GLTFWriter or plugin hooks.
 * Requires explicit source-approved texture and real-canvas snapshot callbacks.
 * Preserves staged material identity, normalMap/normalScale, geometry, UV and texture wrapper flags.
 */
import * as THREE from 'three';
import {createRgba8MipChain} from './textureMipChain';
import {createOpaqueExportImagePlan,EXACT_OPAQUE_EXPORT_CAPS,planOpaquePackedMetalRough,type OpaqueExportImage,type OpaqueExportImageRole} from './exportOpaqueImagePlanning';

type Stage = {root:THREE.Group;materials:Set<THREE.Material>;dispose:()=>void};
type Canvas = HTMLCanvasElement | OffscreenCanvas;
export type ExportOpaqueCanvasBackend = Readonly<{
  /** Must establish source-specific opaque same-size, same-color-path real canvas. */
  isVerifiedCanvas(image:unknown): image is Canvas;
  readRgba(canvas:Canvas): Uint8Array | Uint8ClampedArray | null;
  createRgba(width:number,height:number,pixels:Uint8Array):Canvas;
}>;
export type ExportOpaqueSourceAdmission = (texture:THREE.Texture, purpose:'direct'|'metal'|'rough'|'normal')=>boolean;
const MAX_CANONICAL_BYTES=8*1024*1024; // two owned snapshots <=16MiB, plus bounded transient reads
const DIRECT:Readonly<Record<string,OpaqueExportImageRole>>=Object.freeze({map:'albedo',emissiveMap:'emissive',aoMap:'occlusion'});
const hashableNumber=(n:number)=>Number.isFinite(n)&&Number.isSafeInteger(n);
const exactly=(a:Uint8Array|Uint8ClampedArray,b:Uint8Array)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
function uvSamplerToken(t:THREE.Texture):string|null{
  // Do not call updateMatrix() on source wrappers. Capture authored transform fields and matrix.
  const a=[t.channel,t.mapping,t.wrapS,t.wrapT,t.magFilter,t.minFilter,t.anisotropy,t.rotation,
    t.offset.x,t.offset.y,t.center.x,t.center.y,t.repeat.x,t.repeat.y,...t.matrix.elements];
  if(a.some(n=>!Number.isFinite(n)))return null;
  return JSON.stringify([a,t.flipY,t.matrixAutoUpdate,t.generateMipmaps,t.premultiplyAlpha,t.unpackAlignment,t.colorSpace,t.format,t.type,t.userData.mimeType??'image/png']);
}
function roleColor(t:THREE.Texture):'none'|'srgb'|null{
  return t.colorSpace===THREE.NoColorSpace?'none':t.colorSpace===THREE.SRGBColorSpace?'srgb':null;
}
function candidateTexture(t:THREE.Texture,allowMip:boolean):boolean{
  return t instanceof THREE.Texture && !(t instanceof THREE.CompressedTexture) && !(t instanceof THREE.VideoTexture)
   && !(t instanceof THREE.CubeTexture) && t.mapping===THREE.UVMapping && t.format===THREE.RGBAFormat
   && t.type===THREE.UnsignedByteType && t.source.dataReady===true && !t.isRenderTargetTexture && !t.isArrayTexture && t.renderTarget===null && (t.mipmaps.length===0||allowMip) && t.premultiplyAlpha===false && roleColor(t)!==null
   && (t.userData.mimeType===undefined||t.userData.mimeType==='image/png')
   && typeof t.flipY==='boolean' && uvSamplerToken(t)!==null;
}

// r185 GLTFExporter processImage exports only the base image. This policy is
// explicit and export-only; unknown/custom mip chains remain untouched.
// Fresh recomputation from an owned base copy avoids the producer WeakMap cache.
function sourceCertifiedMip(t:THREE.Texture,role:OpaqueExportImageRole,pixels:Uint8Array|Uint8ClampedArray,w:number,h:number,reserve:(n:number)=>void,oneRole:'metal'|'rough'|null=null):boolean{
 const d=t.userData;
 const filter=role==='albedo'&&t.colorSpace===THREE.SRGBColorSpace?'srgb-color':
   role==='packed-mr'&&t.colorSpace===THREE.NoColorSpace?'linear-data':
   role==='normal'&&t.colorSpace===THREE.NoColorSpace?'tangent-normal':null;
 if(!filter||d.deterministic!==true||d.tileable!==true||d.deterministicCpuMipChain!==true||
    d.deterministicCpuMipFilter!==filter||d.driverMipmapGenerationSkipped!==true||
    t.generateMipmaps!==false||t.minFilter!==THREE.LinearMipmapLinearFilter||t.magFilter!==THREE.LinearFilter||
    t.wrapS!==THREE.RepeatWrapping||t.wrapT!==THREE.RepeatWrapping)return false;
 const producer=role==='normal'?
    ((typeof d.architecturalNormalSurface==='string'&&t.name==='ArchitecturalNormal_'+d.architecturalNormalSurface)||
     (typeof d.proceduralPbrProfile==='string'&&d.proceduralPbrMapRole==='normal'&&t.name==='ProceduralPBR_'+d.proceduralPbrProfile+'_normal')):
    role==='albedo'?
    ((typeof d.architecturalAlbedoSurface==='string'&&t.name==='ArchitecturalAlbedo_'+d.architecturalAlbedoSurface)||
     (typeof d.architecturalFloorPresentation==='string'&&t.name==='ArchitecturalFloorAlbedo_'+d.architecturalFloorPresentation)||
     (typeof d.proceduralPbrProfile==='string'&&d.proceduralPbrMapRole==='albedo'&&t.name==='ProceduralPBR_'+d.proceduralPbrProfile+'_albedo')):
    ((typeof d.proceduralPbrProfile==='string'&&d.proceduralPbrMapRole==='surface'&&t.name==='ProceduralPBR_'+d.proceduralPbrProfile+'_surface')||
      (oneRole==='rough'&&typeof d.architecturalRoughnessSurface==='string'&&t.name==='ArchitecturalRoughness_'+d.architecturalRoughnessSurface));
 if(!producer||!Number.isInteger(d.deterministicCpuMipLevelCount)||d.deterministicCpuMipLevelCount!==t.mipmaps.length)return false;
 if(!pixels.every((v,i)=>i%4!==3||v===255))return false;
 const levels=t.mipmaps as unknown as readonly {width:number;height:number;data:unknown}[];
 let x=w,y=h,bytes=0,index=0;
 for(;;){
   const l=levels[index++];
   if(!l||l.width!==x||l.height!==y||!(l.data instanceof Uint8Array)||l.data.length!==x*y*4)return false;
   bytes+=x*y*4;
   if(x===1&&y===1)break;
   x=Math.max(1,Math.floor(x/2));y=Math.max(1,Math.floor(y/2));
 }
 if(index!==levels.length)return false;
 // Count both level comparisons and fresh exact recomputation inside the same
 // original 128 MiB source-read gate, including the temporary base copy.
 reserve(bytes*2);
 if(!exactly(pixels,levels[0].data as Uint8Array))return false;
 const expected=createRgba8MipChain(Uint8Array.from(pixels),w,h,filter,true);
 return expected.length===levels.length&&expected.every((l,i)=>exactly(l.data,levels[i].data as Uint8Array));
}


// r185 processMeshAsync material roster: a single material applies to the
// geometry; material arrays use explicit geometry.groups[].materialIndex.
// Unsupported drawable/group cases are conservative unknown, never guessed.
function normalTangentRoster(root:THREE.Group){
 const out=new Map<THREE.Material,Set<boolean|'unknown'>>();
 const add=(m:THREE.Material,v:boolean|'unknown')=>{const a=out.get(m)??new Set<boolean|'unknown'>();a.add(v);out.set(m,a);};
 root.traverseVisible(o=>{
   const item=o as THREE.Object3D&{material?:THREE.Material|THREE.Material[];geometry?:THREE.BufferGeometry};
   if(!item.material)return;
   const list=Array.isArray(item.material)?item.material:[item.material];
   const g=item.geometry;
   if(item.type!=='Mesh'||!(g instanceof THREE.BufferGeometry)||!g.hasAttribute('position')){
     list.forEach(m=>add(m,'unknown'));return;
   }
   const has=g.hasAttribute('tangent'),t=g.getAttribute('tangent'),p=g.getAttribute('position');
   if(has&&(!t||t.itemSize!==4||t.count!==p.count)){
     list.forEach(m=>add(m,'unknown'));return;
   }
   if(!Array.isArray(item.material)){add(item.material,has);return;}
   if(!g.groups.length||g.groups.some(x=>!Number.isInteger(x.materialIndex)||x.materialIndex!<0||x.materialIndex!>=list.length||
       !Number.isSafeInteger(x.start)||x.start<0||!Number.isSafeInteger(x.count)||x.count<0)){
     list.forEach(m=>add(m,'unknown'));return;
   }
   for(const group of g.groups)add(list[group.materialIndex!],has);
 });
 return out;
}
type NormalScalePatch={m:THREE.MeshStandardMaterial;oldX:number;oldY:number;x:number;y:number};

type Patch={material:THREE.Material;key:string;old:THREE.Texture|null;next:THREE.Texture};
type Report=Readonly<{
  terminal:'STAGED_OPAQUE_REFERENCE_ONLY';
  directReplacements:number;packedMaterials:number;normalUntouched:number;otherUntouchedSlots:number;passthrough:number;
  sourceCertifiedMipReads:number;rejectedMipReads:number;oneMrPacked:number;oneMrRejected:number;facadeFallbackSourceIsolated?:number;normalDerived:number;normalRejected:number;normalMixedTangent:number;derivedMemoHits:number;derivedMemoProofs:number;
  rawReadBytes:number;canonicalSourceCount:number;canonicalSnapshotBytes:number;
  stats:ReturnType<ReturnType<typeof createOpaqueExportImagePlan>['stats']>;
  rendererAdmission:false;nativeAdmission:false;
}>;
/** Stages an atomic optional candidate. Caller must export only the returned stage and dispose
 * it after the exporter callback, or on cancellation before starting export. Legacy stage not
 * passed through this function remains exact. Unsupported slots are reported, not certified.
 * On budget/source/readback failure, original staged material slots are unchanged.
 */
export function stageOpaqueExportImages(
  stage:Stage,backend:ExportOpaqueCanvasBackend,admit:ExportOpaqueSourceAdmission,
  options:Readonly<{sourceCertifiedMipBaseSharing?:boolean;sourceCertifiedOneMrPacking?:boolean;sourceCertifiedNormalBake?:boolean;sourceCertifiedDerivedMemo?:boolean;sourceCertifiedFacadeFallbackSourceIsolation?:boolean}>={},
):{staging:Stage;report:Report}{
 const cache=createOpaqueExportImagePlan({maxCacheBytes:MAX_CANONICAL_BYTES});
 const sources=new Map<number,THREE.Source<unknown>>(),owned=new Set<THREE.Texture>(),patches:Patch[]=[];
 const clonedDirect=new Map<THREE.Texture,THREE.Texture>(),normalScales:NormalScalePatch[]=[];
 const tangents=options.sourceCertifiedNormalBake===true?normalTangentRoster(stage.root):null;
 let sourceCertifiedMipReads=0,rejectedMipReads=0,oneMrPacked=0,oneMrRejected=0,facadeFallbackSourceIsolated=0,normalDerived=0,normalRejected=0,normalMixedTangent=0,derivedMemoHits=0,derivedMemoProofs=0;
 const reserve=(n:number)=>{if(reads+n>EXACT_OPAQUE_EXPORT_CAPS.maxScannedBytes)throw Error('Opaque export source read budget');reads+=n;};
 let reads=0,directReplacements=0,packedMaterials=0,normalUntouched=0,otherUntouchedSlots=0,passthrough=0;
 const seenRoles=new Map<THREE.Texture,Set<string>>();
 const register=(t:THREE.Texture,key:string)=>{const ks=seenRoles.get(t)??new Set<string>();ks.add(key);seenRoles.set(t,ks);};
 const typed=(m:THREE.Material)=>m as unknown as Record<string,unknown>;
 for(const m of stage.materials){
   for(const key of Object.keys(m)){const v=typed(m)[key];if(v instanceof THREE.Texture){register(v,key);if(!(key in DIRECT)&&key!=='normalMap'&&key!=='metalnessMap'&&key!=='roughnessMap')otherUntouchedSlots++;}}
 }
 const read=(t:THREE.Texture,role:OpaqueExportImageRole,purpose:'direct'|'metal'|'rough'|'normal',oneRole:'metal'|'rough'|null=null):OpaqueExportImage|null=>{
   const allowMip=options.sourceCertifiedMipBaseSharing===true&&(purpose==='direct'||(purpose==='normal'&&options.sourceCertifiedNormalBake===true)||(options.sourceCertifiedOneMrPacking===true&&oneRole===purpose));
   if(!candidateTexture(t,allowMip)||!admit(t,purpose))return null;
   const image=t.image as unknown as {width?:number;height?:number;data?:unknown};
   if(!image||!hashableNumber(image.width??NaN)||!hashableNumber(image.height??NaN))return null;
   const width=image.width!,height=image.height!;
   if(width<1||height<1||width>EXACT_OPAQUE_EXPORT_CAPS.maxDimension||height>EXACT_OPAQUE_EXPORT_CAPS.maxDimension)return null;
   const n=width*height*4;reserve(n);
   let pixels:Uint8Array|Uint8ClampedArray|null=null;let sourceKind:OpaqueExportImage['sourceKind'];
   if(t instanceof THREE.DataTexture){
     if(!(image.data instanceof Uint8Array||image.data instanceof Uint8ClampedArray))return null;
     pixels=image.data;sourceKind='rgba-data';
   }else{
     if(!backend.isVerifiedCanvas(image))return null;
     pixels=backend.readRgba(image);sourceKind='canvas-rgba';
   }
   if(!pixels||pixels.length!==n)return null;
   if(t.mipmaps.length){
     if(!allowMip||!sourceCertifiedMip(t,role,pixels,width,height,reserve,oneRole)){rejectedMipReads++;return null;}
     sourceCertifiedMipReads++;
   }
   return {sourceKind,format:'rgba8',mime:'image/png',role,colorSpace:roleColor(t)!,width,height,flipY:t.flipY,pixels};
 };
 const immutableSource=(image:OpaqueExportImage):THREE.Source<unknown>|null=>{
   const r=cache.intern(image);
   if(!r.ok){if(r.reason==='unsupported')return null;throw Error('Opaque export '+r.reason+' budget');}
   const prior=sources.get(r.id);if(prior)return prior;
   const pixels=cache.copyPixels(r.id);if(!pixels)throw Error('Missing opaque snapshot');
   let candidate:Canvas|{data:Uint8Array;width:number;height:number};
   if(image.sourceKind==='rgba-data')candidate={data:pixels,width:image.width,height:image.height};
   else{
     const c=backend.createRgba(image.width,image.height,pixels);
     if(!backend.isVerifiedCanvas(c)||c.width!==image.width||c.height!==image.height)throw Error('Canvas snapshot identity');
     const roundTrip=backend.readRgba(c);
     if(!roundTrip||!exactly(roundTrip,pixels))throw Error('Canvas snapshot byte mismatch');
     candidate=c;
   }
   const source=new THREE.Source(candidate);sources.set(r.id,source);return source;
 };

// Memo stores no additional image bytes. For an exact reversible derivation,
// the already verified canonical output is the witness for every original base
// byte. A second full source-chain check before any staged writes proves that
// the source stayed unchanged during this synchronous, read-only source lease.
 const certifiedLevelData=(level:unknown):Uint8Array=>{
   if(typeof level!=='object'||level===null||!('data' in level)||!(level.data instanceof Uint8Array))
     throw Error('Opaque derived memo certified mip level changed');
   return level.data;
 };
 type DerivedPurpose='metal'|'rough'|'normal';
 type DerivedProof={
   t:THREE.Texture;source:THREE.Source<unknown>;image:unknown;sourceVersion:number;textureVersion:number;
   mips:THREE.Texture['mipmaps'];levels:{level:unknown;data:Uint8Array}[];token:string|null;metadata:string;name:string;
   purpose:DerivedPurpose;role:OpaqueExportImageRole;candidate:THREE.Source<unknown>;
   derive:(i:OpaqueExportImage)=>OpaqueExportImage|null;reversible:(i:OpaqueExportImage)=>boolean;
 };
 const derivedMemo=new Map<THREE.Texture,Map<string,DerivedProof>>();
 const sameProofRefs=(p:DerivedProof)=>{
   const t=p.t;
   if(t.source!==p.source||t.image!==p.image||t.source.version!==p.sourceVersion||t.version!==p.textureVersion||
      t.mipmaps!==p.mips||t.mipmaps.length!==p.levels.length||!p.levels.every((l,i)=>t.mipmaps[i]===l.level&&certifiedLevelData(t.mipmaps[i])===l.data)||
      uvSamplerToken(t)!==p.token||JSON.stringify(t.userData)!==p.metadata||t.name!==p.name)throw Error('Opaque derived memo source changed');
 };
 const deriveSource=(t:THREE.Texture,key:string,purpose:DerivedPurpose,role:OpaqueExportImageRole,
    derive:DerivedProof['derive'],reversible:DerivedProof['reversible']):THREE.Source<unknown>|null=>{
   // Only certified full-chain mips on a prior B-qualified reversible path.
   // No async work, renderer, global cache, user-supplied source or cap increase.
   const enabled=options.sourceCertifiedDerivedMemo===true&&options.sourceCertifiedMipBaseSharing===true&&t.mipmaps.length>0;
   const prior=enabled?derivedMemo.get(t)?.get(key):undefined;
   if(prior){sameProofRefs(prior);derivedMemoHits++;return prior.candidate;}
   const image=read(t,role,purpose,purpose==='normal'?null:purpose);if(!image)return null;
   const output=derive(image);if(!output)return null;
   const source=immutableSource(output);if(!source)throw Error('Derived opaque image unsupported');
   if(enabled&&reversible(image)){
     const proof:DerivedProof={t,source:t.source,image:t.image,sourceVersion:t.source.version,textureVersion:t.version,
       mips:t.mipmaps,levels:t.mipmaps.map(level=>({level,data:certifiedLevelData(level)})),token:uvSamplerToken(t),metadata:JSON.stringify(t.userData),name:t.name,
       purpose,role,candidate:source,derive,reversible};
     const map=derivedMemo.get(t)??new Map<string,DerivedProof>();map.set(key,proof);derivedMemo.set(t,map);
   }
   return source;
 };
 const verifyDerivedMemo=()=>{
   // All source/chain bytes rechecked under the original read cap. For normal
   // inversion every channel is reversible; for single-MR ONLY original opaque
   // grayscale is eligible, so present G/B plus fixed alpha reconstructs RGB.
   // Compare against canonical output readback; no lossy hash or private writer.
   for(const map of derivedMemo.values())for(const proof of map.values()){
     sameProofRefs(proof);
     const v=proof.candidate.data;if(!backend.isVerifiedCanvas(v))throw Error('Opaque derived memo canonical source');
     reserve(v.width*v.height*4);const pixels=backend.readRgba(v);
     if(!pixels||pixels.length!==v.width*v.height*4)throw Error('Opaque derived memo canonical read');
     const fresh=read(proof.t,proof.role,proof.purpose,proof.purpose==='normal'?null:proof.purpose);
     if(!fresh||!proof.reversible(fresh))throw Error('Opaque derived memo source proof changed');
     const expected=proof.derive(fresh);
     if(!expected||expected.width!==v.width||expected.height!==v.height||!exactly(pixels,expected.pixels as Uint8Array))throw Error('Opaque derived memo source bytes changed');
     sameProofRefs(proof);derivedMemoProofs++;
   }
   for(const map of derivedMemo.values())for(const proof of map.values())sameProofRefs(proof);
 };
 const opaqueCanvasInput=(i:OpaqueExportImage)=>i.sourceKind==='canvas-rgba'&&i.colorSpace==='none'&&i.pixels.every((v,k)=>k%4!==3||v===255);
 const grayInput=(i:OpaqueExportImage)=>opaqueCanvasInput(i)&&i.pixels.every((v,k)=>k%4!==0||(v===i.pixels[k+1]&&v===i.pixels[k+2]));

 const clone=(t:THREE.Texture,source:THREE.Source<unknown>)=>{
   // Texture.clone()/copy() assigns the original Source and then needsUpdate=true
   // (r185 increments the shared Source version). Build a new wrapper using public
   // fields instead, so this optional staging action never touches source.version.
   const c:THREE.Texture=t instanceof THREE.DataTexture?new THREE.DataTexture():
     t instanceof THREE.CanvasTexture?new THREE.CanvasTexture(source.data as Canvas):new THREE.Texture();
   owned.add(c);c.source=source;c.name=t.name;c.mapping=t.mapping;c.channel=t.channel;
   c.wrapS=t.wrapS;c.wrapT=t.wrapT;c.magFilter=t.magFilter;c.minFilter=t.minFilter;c.anisotropy=t.anisotropy;
   c.format=t.format;c.internalFormat=t.internalFormat;c.type=t.type;c.normalized=t.normalized;
   c.offset.copy(t.offset);c.repeat.copy(t.repeat);c.center.copy(t.center);c.rotation=t.rotation;
   c.matrixAutoUpdate=t.matrixAutoUpdate;c.matrix.copy(t.matrix);c.generateMipmaps=t.generateMipmaps;
   c.mipmaps=t.mipmaps.slice(); // original mip arrays and bytes stay intact; writer reads base only
   c.premultiplyAlpha=t.premultiplyAlpha;c.flipY=t.flipY;c.unpackAlignment=t.unpackAlignment;c.colorSpace=t.colorSpace;
   c.userData=JSON.parse(JSON.stringify(t.userData));c.needsUpdate=true;return c;
 };
 const add=(m:THREE.Material,key:string,old:THREE.Texture|null,next:THREE.Texture)=>patches.push({material:m,key,old,next});
 const discard=()=>{owned.forEach(t=>t.dispose());owned.clear();sources.clear();derivedMemo.clear();cache.dispose();};
 // R185 derives single-map MR via reference.clone(), which first shares and
 // increments the original Source.version before replacing the clone's Source.
 // Keep the previously rejected nonperiodic porcelain-accent map on the legacy
 // writer path, with a distinct private Source wrapper only. No mip/packing
 // eligibility is widened, no pixel/source object is changed, no version reset.
 const isolateRejectedFacadeRoughness=(m:THREE.MeshStandardMaterial,ref:THREE.Texture,roles:Set<string>|undefined):boolean=>{
   if(options.sourceCertifiedFacadeFallbackSourceIsolation!==true||m.metalnessMap!==null||m.roughnessMap!==ref||
      !roles||roles.size!==1||!roles.has('roughnessMap')||ref.constructor!==THREE.Texture||
      !candidateTexture(ref,true)||!admit(ref,'rough')||m.name!=='FacadeMaterial_facade-pbr-v1_porcelain_accent'||
      ref.name!=='FacadeNonPeriodicRoughness_facade-pbr-v1_porcelain_accent')return false;
   const profile='facade-pbr-v1:porcelain:accent',d=ref.userData,u=m.userData,image=ref.image;
   if(u.facadeMaterialProfileId!==profile||u.facadeMaterialRole!=='accent'||u.facadeNonPeriodicRoughness!==true||
      d.facadeMaterialProfileId!==profile||d.facadeNonPeriodicRoughness!==true||!Number.isInteger(d.facadeMaterialMicrostructureSeed)||
      d.facadeMaterialMicrostructureSeed!==u.facadeMaterialMicrostructureSeed||d.deterministic!==true||d.tileable!==false||
      d.directionalBanding!==false||d.deterministicCpuMipChain!==true||d.deterministicCpuMipFilter!=='linear-data'||
      d.deterministicCpuMipLevelCount!==8||d.driverMipmapGenerationSkipped!==true||
      ref.colorSpace!==THREE.NoColorSpace||ref.wrapS!==THREE.ClampToEdgeWrapping||ref.wrapT!==THREE.ClampToEdgeWrapping||
      ref.generateMipmaps!==false||ref.minFilter!==THREE.LinearMipmapLinearFilter||ref.magFilter!==THREE.LinearFilter||
      ref.flipY!==false||!backend.isVerifiedCanvas(image)||image.width!==128||image.height!==32||ref.mipmaps.length!==8)return false;
   // Structural level checks ONLY. The legacy writer still derives base MR;
   // the nonperiodic chain is not certified or re-packed by this isolation.
   const dims=[[128,32],[64,16],[32,8],[16,4],[8,2],[4,1],[2,1],[1,1]];
   for(let i=0;i<dims.length;i++){const l=ref.mipmaps[i] as THREE.CompressedTextureMipmap,wh=dims[i];if(l.width!==wh[0]||l.height!==wh[1]||!(l.data instanceof Uint8Array)||l.data.length!==wh[0]*wh[1]*4)return false;}
   const original=ref.source,version=original.version,textureVersion=ref.version,mips=ref.mipmaps;
   // A new Source owns only the public wrapper, not an additional pixel snapshot.
   // The writer draws from this same verified Canvas and mutates only its clone.
   const detached=new THREE.Source(image),next=clone(ref,detached);
   if(ref.source!==original||original.version!==version||ref.version!==textureVersion||ref.image!==image||ref.mipmaps!==mips||
      next===ref||next.source!==detached||next.source===original||next.image!==image||next.mipmaps===mips||
      next.mipmaps.length!==mips.length||!next.mipmaps.every((l,i)=>l===mips[i])||
      uvSamplerToken(next)!==uvSamplerToken(ref)||JSON.stringify(next.userData)!==JSON.stringify(d))throw Error('Facade fallback source isolation identity proof');
   add(m,'roughnessMap',ref,next);facadeFallbackSourceIsolated++;return true;
 };
 try{
  for(const m of stage.materials){
    if(!(m instanceof THREE.MeshStandardMaterial||m instanceof THREE.MeshBasicMaterial))continue;
    if(m instanceof THREE.MeshStandardMaterial){
      if(m.normalMap){
        const t=m.normalMap,roster=tangents?.get(m),roles=seenRoles.get(t),x=m.normalScale.x,y=m.normalScale.y;
        if(options.sourceCertifiedNormalBake!==true){normalUntouched++;}
        else if(!roster||roster.size!==1||roster.has('unknown')||!roles||roles.size!==1||!roles.has('normalMap')||
                !Number.isFinite(x)||!Number.isFinite(y)||m.normalMapType!==THREE.TangentSpaceNormalMap){
          normalUntouched++;normalRejected++;
          if(roster?.has(true)&&roster.has(false))normalMixedTangent++;
        }else{
          const hasTangent=roster.has(true),flipX=x<0,flipY=hasTangent?y<0:y>0;
          // Only writer-derived maps are scoped. A no-flip map remains legacy.
          if(!flipX&&!flipY)normalUntouched++;
          else{
            const source=deriveSource(t,'normal:'+Number(flipX)+':'+Number(flipY),'normal','normal',image=>{
              if(!opaqueCanvasInput(image))return null;
              reserve(image.pixels.byteLength);
              const pixels=Uint8Array.from(image.pixels);
              for(let i=0;i<pixels.length;i+=4){if(flipX)pixels[i]=255-pixels[i];if(flipY)pixels[i+1]=255-pixels[i+1];}
              return {...image,pixels};
            },opaqueCanvasInput);
            if(!source){normalUntouched++;normalRejected++;}
            else{
              const next=clone(t,source);
              // Exact r185 exporter signs: x>=0, tangent y>=0, non-tangent y<=0.
              // Keep abs(x), texture metadata and original object; restore signs
              // only on staging clone disposal. Never send this clone to renderer.
              add(m,'normalMap',t,next);
              normalScales.push({m,oldX:x,oldY:y,x:Math.abs(x),y:hasTangent?Math.abs(y):-Math.abs(y)});
              normalDerived++;
            }
          }
        }
      }
      const metal=m.metalnessMap,rough=m.roughnessMap;
      if(metal||rough){
        if(metal&&rough&&metal===rough){
          // Existing packed map can be shared by image Source while its texture wrapper stays distinct.
          const roles=seenRoles.get(metal);
          if(roles&&[...roles].every(k=>k==='roughnessMap'||k==='metalnessMap')){
            let next=clonedDirect.get(metal);
            if(!next){
              const image=read(metal,'packed-mr','direct');const source=image?immutableSource(image):null;
              if(source){next=clone(metal,source);clonedDirect.set(metal,next);}
            }
            if(next){add(m,'metalnessMap',metal,next);add(m,'roughnessMap',rough,next);directReplacements+=2;}else passthrough++;
          }else passthrough++;
        }else if(!metal||!rough){
          const ref=metal??rough!,purpose=metal?'metal':'rough',slot=metal?'metalnessMap':'roughnessMap';
          const roles=seenRoles.get(ref);
          // Explicit one-map opt-in. Writer creates one fresh texture per material
          // and fills the absent channel with 255. Preserve that wrapper identity
          // and reference UV/sampler/factors; share only verified derived image.
          if(options.sourceCertifiedOneMrPacking!==true||!roles||roles.size!==1||!roles.has(slot)){
            passthrough++;if(options.sourceCertifiedOneMrPacking===true)oneMrRejected++;
          }else{
            const token=uvSamplerToken(ref);
            const source=deriveSource(ref,'one-MR:'+purpose,purpose,'packed-mr',image=>{
              const input=token?{image,uvSamplerToken:token}:null;
              const packed=input?planOpaquePackedMetalRough(metal?input:null,rough?input:null):null;
              return packed?{sourceKind:'canvas-rgba',format:'rgba8',mime:'image/png',colorSpace:'none',role:'packed-mr',width:packed.width,height:packed.height,flipY:packed.flipY,pixels:packed.pixels}:null;
            },grayInput);
            if(!source){oneMrRejected++;passthrough++;if(!metal&&rough)isolateRejectedFacadeRoughness(m,ref,roles);}
            else{
              const next=clone(ref,source);
              // The legacy exporter clone retains reference wrapper fields and mip
              // metadata but exports the derived base canvas only. Never render this
              // private material; restore its original nullable slots on disposal.
              add(m,'metalnessMap',metal,next);add(m,'roughnessMap',rough,next);oneMrPacked++;
            }
          }
        }
        else{
          const mi=metal?read(metal,'packed-mr','metal'):null,ri=rough?read(rough,'packed-mr','rough'):null;
          const mt=metal?uvSamplerToken(metal):null,rt=rough?uvSamplerToken(rough):null;
          if((metal&&(!mi||!mt))||(rough&&(!ri||!rt))){passthrough++;}
          else{
            const packed=planOpaquePackedMetalRough(mi&&mt?{image:mi,uvSamplerToken:mt}:null,ri&&rt?{image:ri,uvSamplerToken:rt}:null);
            if(!packed){passthrough++;}
            else{
              const ref=packed.reference==='metal'?metal:rough;
              if(!ref)throw Error('Packed MR reference absent');
              const source=immutableSource({sourceKind:'canvas-rgba',format:'rgba8',mime:'image/png',colorSpace:'none',role:'packed-mr',width:packed.width,height:packed.height,flipY:packed.flipY,pixels:packed.pixels});
              if(!source)throw Error('Packed opaque MR unexpectedly unsupported');
              const next=clone(ref,source);
              // Only two present maps are admitted; one-map null-to-nonnull remains deferred.
              add(m,'metalnessMap',metal,next);add(m,'roughnessMap',rough,next);packedMaterials++;
            }
          }
        }
      }
    }
    for(const [key,role] of Object.entries(DIRECT)){
      const texture=typed(m)[key];if(!(texture instanceof THREE.Texture))continue;
      // A texture shared with another semantic slot is left untouched (including normal/extension).
      if(seenRoles.get(texture)?.size!==1) {passthrough++;continue;}
      let next=clonedDirect.get(texture);
      if(!next){
        const image=read(texture,role,'direct'),source=image?immutableSource(image):null;
        if(source){next=clone(texture,source);clonedDirect.set(texture,next);}
      }
      if(next){add(m,key,texture,next);directReplacements++;}else passthrough++;
    }
  }
  verifyDerivedMemo();
  // All reads/snapshots validated before the first staged write.
  for(const p of patches)if(typed(p.material)[p.key]!==p.old)throw Error('Staged material changed before apply');
  for(const p of normalScales)if(!Object.is(p.m.normalScale.x,p.oldX)||!Object.is(p.m.normalScale.y,p.oldY))throw Error('Staged normalScale changed before apply');
 }catch(e){discard();throw e;}
 let applied=0,scalesApplied=0;
 try{
   for(const p of patches){typed(p.material)[p.key]=p.next;applied++;}
   for(const p of normalScales){p.m.normalScale.set(p.x,p.y);scalesApplied++;}
 }
 catch(e){for(let i=scalesApplied-1;i>=0;i--){const p=normalScales[i];p.m.normalScale.set(p.oldX,p.oldY);}
   for(let i=applied-1;i>=0;i--){const p=patches[i];typed(p.material)[p.key]=p.old;}discard();throw e;}
 const stats=cache.stats();
 let disposed=false;
 // No global ownership: the original staging callback still owns staged materials and prior copies.
 const staging:Stage={root:stage.root,materials:stage.materials,dispose:()=>{
   if(disposed)return;disposed=true;
   try{
     // Restore prior private slots before its established disposal path.
     for(const p of normalScales)p.m.normalScale.set(p.oldX,p.oldY);
     for(const p of patches)typed(p.material)[p.key]=p.old;
     stage.dispose();
   }finally{discard();}
 }};
 return {staging,report:{terminal:'STAGED_OPAQUE_REFERENCE_ONLY',directReplacements,packedMaterials,normalUntouched,otherUntouchedSlots,passthrough,
   sourceCertifiedMipReads,rejectedMipReads,oneMrPacked,oneMrRejected,...(options.sourceCertifiedFacadeFallbackSourceIsolation===true?{facadeFallbackSourceIsolated}:{}),normalDerived,normalRejected,normalMixedTangent,derivedMemoHits,derivedMemoProofs,rawReadBytes:reads,canonicalSourceCount:sources.size,canonicalSnapshotBytes:stats.cacheBytes,stats,rendererAdmission:false,nativeAdmission:false}};
}
