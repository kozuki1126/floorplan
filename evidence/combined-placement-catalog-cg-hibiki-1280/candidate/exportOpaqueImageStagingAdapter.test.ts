import * as THREE from 'three';
import {describe,expect,it,vi} from 'vitest';
import {stageOpaqueExportImages,type ExportOpaqueCanvasBackend} from './exportOpaqueImageStagingAdapter';
import {createRgba8MipChain} from './textureMipChain';

// Structural unit witness only: no browser canvas or GLTFExporter identity claim.
// Real synthetic/native output proofs are kept independently in evidence.
type Fake={width:number;height:number;pixels:Uint8Array};
function fixture(kind='match'){
 const owned=new WeakSet<object>();
 const make=(w:number,h:number,pixels:Uint8Array)=>{
  const c:Fake={width:w,height:h,pixels:pixels.slice()};owned.add(c);return c as unknown as HTMLCanvasElement;
 };
 const w=kind==='size'?64:128,h=32,pixels=new Uint8Array(w*h*4);
 for(let i=0;i<pixels.length;i+=4){const v=211+(i/4)%25;pixels.set([v,v,v,255],i);}
 const image=make(w,h,pixels),t=new THREE.Texture(image);
 t.name='FacadeNonPeriodicRoughness_facade-pbr-v1_porcelain_accent';
 t.userData={facadeNonPeriodicRoughness:true,facadeMaterialProfileId:'facade-pbr-v1:porcelain:accent',facadeMaterialMicrostructureSeed:1799211145,deterministic:true,tileable:false,directionalBanding:false,deterministicCpuMipChain:true,deterministicCpuMipFilter:'linear-data',deterministicCpuMipLevelCount:w===128?8:7,driverMipmapGenerationSkipped:true};
 t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;t.flipY=false;t.generateMipmaps=false;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;
 t.mipmaps=[...createRgba8MipChain(pixels,w,h,'linear-data',false)] as THREE.CompressedTextureMipmap[];
 const m=new THREE.MeshStandardMaterial({roughnessMap:t});m.name='FacadeMaterial_facade-pbr-v1_porcelain_accent';
 m.userData={facadeMaterialProfileId:t.userData.facadeMaterialProfileId,facadeMaterialRole:'accent',facadeNonPeriodicRoughness:true,facadeMaterialMicrostructureSeed:1799211145};
 switch(kind){
  case 'profile':t.userData.facadeMaterialProfileId='fake';break;
  case 'seed':t.userData.facadeMaterialMicrostructureSeed++;break;
  case 'name':t.name='fake';break;
  case 'material':m.name='fake';break;
  case 'role':m.userData.facadeMaterialRole='wall';break;
  case 'shared':m.normalMap=t;break;
  case 'packed':m.metalnessMap=t;break;
  case 'tileable':t.userData.tileable=true;break;
 }
 const root=new THREE.Group(),g=new THREE.BoxGeometry();root.add(new THREE.Mesh(g,m));
 const dispose=vi.fn(),create=vi.fn(make);
 const backend:ExportOpaqueCanvasBackend={isVerifiedCanvas:(v:unknown):v is HTMLCanvasElement=>kind!=='unowned'&&v!==null&&typeof v==='object'&&owned.has(v),readRgba:c=>(c as unknown as Fake).pixels.slice(),createRgba:create};
 return {t,m,root,g,backend,create,stage:{root,materials:new Set<THREE.Material>([m]),dispose},dispose};
}
const opts={sourceCertifiedMipBaseSharing:true,sourceCertifiedOneMrPacking:true,sourceCertifiedNormalBake:true,sourceCertifiedDerivedMemo:true};
describe('dormant opaque export adapter structural scope',()=>{
 it.each([{},opts,{...opts,sourceCertifiedFacadeFallbackSourceIsolation:false}])('does not isolate without explicit opt-in %p',options=>{
  const f=fixture(),source=f.t.source,version=source.version,mips=f.t.mipmaps;
  const a=stageOpaqueExportImages(f.stage,f.backend,()=>true,options);
  expect(a.report.facadeFallbackSourceIsolated??0).toBe(0);expect(f.m.roughnessMap).toBe(f.t);expect(f.m.metalnessMap).toBeNull();
  expect(f.t.source).toBe(source);expect(source.version).toBe(version);expect(f.t.mipmaps).toBe(mips);a.staging.dispose();a.staging.dispose();expect(f.dispose).toHaveBeenCalledTimes(1);
 });
 it('isolates only private wrapper and restores without any source pixel creation',()=>{
  const f=fixture(),t=f.t,source=t.source,version=source.version,tv=t.version,mips=t.mipmaps,bytes=(mips as THREE.CompressedTextureMipmap[]).map(l=>Array.from(l.data as Uint8Array));
  const a=stageOpaqueExportImages(f.stage,f.backend,()=>true,{...opts,sourceCertifiedFacadeFallbackSourceIsolation:true});
  const writer=f.m.roughnessMap!;expect(a.report.facadeFallbackSourceIsolated).toBe(1);expect(a.report.oneMrRejected).toBe(1);expect(a.report.oneMrPacked).toBe(0);
  expect(writer).not.toBe(t);expect(writer.source).not.toBe(source);expect(writer.image).toBe(t.image);expect(writer.mipmaps).not.toBe(mips);writer.mipmaps.forEach((l,i)=>expect(l).toBe(mips[i]));
  expect(f.create).not.toHaveBeenCalled();expect(f.m.metalnessMap).toBeNull();writer.needsUpdate=true;
  expect(source.version).toBe(version);expect(t.version).toBe(tv);a.staging.dispose();a.staging.dispose();expect(f.dispose).toHaveBeenCalledTimes(1);
  expect(f.m.roughnessMap).toBe(t);expect(t.source).toBe(source);expect(t.mipmaps).toBe(mips);expect((mips as THREE.CompressedTextureMipmap[]).map(l=>Array.from(l.data as Uint8Array))).toEqual(bytes);
 });
 it.each(['profile','seed','name','material','role','size','tileable','shared','packed','unowned'])('rejects fallback selector mismatch %s',kind=>{
  const f=fixture(kind),source=f.t.source,version=source.version,mips=f.t.mipmaps;
  const a=stageOpaqueExportImages(f.stage,f.backend,()=>true,{...opts,sourceCertifiedFacadeFallbackSourceIsolation:true});
  expect(a.report.facadeFallbackSourceIsolated).toBe(0);expect(f.t.source).toBe(source);expect(source.version).toBe(version);
  a.staging.dispose();expect(f.m.roughnessMap).toBe(f.t);expect(f.t.mipmaps).toBe(mips);
 });
 it('does not apply patches when ownership/readback fails',()=>{
  const f=fixture(),source=f.t.source,version=source.version;
  const backend={...f.backend,readRgba:()=>{throw Error('source readback failed');}};
  expect(()=>stageOpaqueExportImages(f.stage,backend,()=>true,{...opts,sourceCertifiedFacadeFallbackSourceIsolation:true})).toThrow('source readback failed');
  expect(f.m.roughnessMap).toBe(f.t);expect(source.version).toBe(version);expect(f.dispose).not.toHaveBeenCalled();
 });
});
