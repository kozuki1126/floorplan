/**
 * Private diagnostic test runner only. Never add to application runtime.
 * Real Node/Skia Canvas2D, official source scene/import/staging/export.
 * Run in isolated exact-source copy, no browser/WebGL and no production admission.
 */
import {test,expect} from 'vitest';
import {readPinned,inventory,verifySource,verifyBackend,checkNativeRoster} from './contract.mjs';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {existsSync,mkdirSync,readFileSync,writeFileSync,appendFileSync,lstatSync,realpathSync} from 'node:fs';
import {join,isAbsolute,dirname} from 'node:path';
import * as THREE from 'three';
import {GLTFExporter} from 'three/examples/jsm/exporters/GLTFExporter.js';
import {parseDocument} from '../../src/lib/storage';
import {walkthroughSourceCanonicalV1} from '../../src/lib/walkthroughPlanV1';
import {getBuiltinAssetBlob} from '../../src/lib/builtinAssets';
import {authenticateVerifiedNativeAsset} from '../../src/lib/verifiedImportRegistry';
import {createArchitecturalRoughnessTexture,createArchitecturalNormalTexture,createDetailedExportScene,createGlbExportStaging,createLevelPresentationState,exportGlbFromStaging,parseImportedGltfBuffer,fixtureImportRequestsForLod} from '../../src/components/ThreePreview';

const req=createRequire(import.meta.url);
let C:any; // Do not load the external native Canvas backend until the private supervisor handshake is verified.
const sha=(b:Uint8Array|string)=>createHash('sha256').update(b).digest('hex');
const env=(k:string)=>{const v=process.env[k];if(!v)throw Error('missing '+k);return v;};
const check=(ok:unknown,m:string)=>{if(!ok)throw Error(m);};
const NATIVE_BINARY_SHA='059a0873c1114a8a59195f6c4bc76eab9c4e928251003cd501b59bc8aaaf3fa0';
let tracePath:string|null=null,traceSeq=0,canvasSeq=0;
const trackedContexts=new WeakSet<object>();
let encodeTail:Promise<unknown>=Promise.resolve(),encoderActive=0,encoderMaxActive=0,encoderEnqueued=0,encoderResolved=0,encoderRejected=0,encodedRgbaBudget=0;
const MAX_ENCODE_COUNT=512, MAX_IMAGE_SIDE=2048, MAX_ENCODE_RGBA=128*1024*1024,MAX_GLB_BYTES=32*1024*1024;
function queueReceipt(){return {maxActive:encoderMaxActive,active:encoderActive,enqueued:encoderEnqueued,resolved:encoderResolved,rejected:encoderRejected};}
function enqueueRealEncode(target:any,original:Function,args:any[],id:number){
 const width=target.width,height=target.height;
 check(Number.isSafeInteger(width)&&Number.isSafeInteger(height)&&width>0&&height>0&&width<=MAX_IMAGE_SIDE&&height<=MAX_IMAGE_SIDE,'encode canvas dimension budget');
 check(encoderEnqueued<MAX_ENCODE_COUNT&&encodedRgbaBudget+width*height*4<=MAX_ENCODE_RGBA,'native encoder count/RGBA budget');
 encodedRgbaBudget+=width*height*4;
 const request=++encoderEnqueued;
 trace('native:convertToBlob:queued',{canvas:id,request,...queueReceipt()});
 const job=encodeTail.then(async()=>{
  encoderActive++;encoderMaxActive=Math.max(encoderMaxActive,encoderActive);
  check(encoderActive===1,'native encoder concurrency');
  trace('native:convertToBlob:before',{canvas:id,request,...queueReceipt()});
  try{
   const b=await Reflect.apply(original,target,args) as Blob;
   check(b instanceof Blob&&b.size>0,'native encoder Blob');
   encoderResolved++;trace('native:convertToBlob:resolved',{canvas:id,request,bytes:b.size,mime:b.type});
   return b;
  }catch(error){encoderRejected++;trace('native:convertToBlob:rejected',{canvas:id,request,error:String(error)});throw error;}
  finally{encoderActive--;trace('native:convertToBlob:finished',{canvas:id,request,...queueReceipt()});}
 });
 encodeTail=job.then(()=>undefined,()=>undefined);
 return job;
}
function trace(stage:string,details:Record<string,unknown>={}){
 if(!tracePath)return;
 // Diagnostic timing is not a performance test. Durable bounded markers before/after native operations.
 if(traceSeq>=20000)return;
 appendFileSync(tracePath,JSON.stringify({seq:++traceSeq,stage,timeMs:performance.now(),memory:process.memoryUsage(),...details})+'\n');
}
function observeNative(target:any,name:string,id:number){
 const original=target[name];if(typeof original!=='function')throw Error('native canvas API '+name);
 Object.defineProperty(target,name,{configurable:true,value:function(this:any,...args:any[]){
  if(name==='convertToBlob')return enqueueRealEncode(this,original,args,id);
  const shapes=args.map(a=>typeof a==='object'&&a!==null?{type:a.constructor?.name,width:a.width,height:a.height,dataBytes:a.data instanceof Uint8ClampedArray?a.data.byteLength:undefined}:typeof a==='number'||typeof a==='string'||typeof a==='boolean'?a:typeof a);
  trace('native:'+name+':before',{canvas:id,args:shapes});
  const result=Reflect.apply(original,this,args);
  trace('native:'+name+':returned',{canvas:id,resultType:result?.constructor?.name});
  return result;
 }});
}
function actualCanvas(w=1,h=1){
  check(Number.isSafeInteger(w)&&Number.isSafeInteger(h)&&w>0&&h>0&&w*h<=16777216,'canvas limits');
  const id=++canvasSeq;trace('canvas:create:before',{canvas:id,width:w,height:h});
  const canvas=C.createCanvas(w,h);trace('canvas:create:after',{canvas:id,width:w,height:h});
  // Native method .data() is not an HTMLCanvas API. Three r185 otherwise
  // branches to DataTexture and serializes undefined channels as transparent 0.
  Object.defineProperty(canvas,'data',{value:undefined,configurable:false});
  const getContext=canvas.getContext;
  Object.defineProperty(canvas,'getContext',{configurable:true,value:function(this:any,...args:any[]){
   check(Number.isSafeInteger(this.width)&&Number.isSafeInteger(this.height)&&this.width>0&&this.height>0&&this.width<=MAX_IMAGE_SIDE&&this.height<=MAX_IMAGE_SIDE,'actual canvas dimension budget');
   trace('native:getContext:before',{canvas:id,width:this.width,height:this.height,kind:args[0]});
   const ctx=Reflect.apply(getContext,this,args);trace('native:getContext:after',{canvas:id,context:ctx?.constructor?.name});
   if(ctx&&!trackedContexts.has(ctx)){trackedContexts.add(ctx);
    for(const n of ['createImageData','putImageData','getImageData','drawImage','fillRect','translate','scale'])observeNative(ctx,n,id);
   }return ctx;
  }});
  observeNative(canvas,'convertToBlob',id);
  return canvas;
}
class BlobFileReader {
  result:ArrayBuffer|null=null;
  onloadend:(()=>void)|null=null;
  readAsArrayBuffer(blob:Blob){check(blob instanceof Blob,'FileReader expects Blob');trace('FileReader:before',{bytes:blob.size});void blob.arrayBuffer().then(b=>{trace('FileReader:resolved',{bytes:b.byteLength});this.result=b;this.onloadend?.();trace('FileReader:loadend-returned',{bytes:b.byteLength});});}
}
function install(){
  const old=new Map<string,PropertyDescriptor|undefined>();
  const values:Record<string,unknown>={document:{createElement(tag:string){if(tag!=='canvas')throw Error('unsupported DOM '+tag);return actualCanvas();}},
  HTMLCanvasElement:C.CanvasElement,OffscreenCanvas:C.CanvasElement,ImageData:C.ImageData,FileReader:BlobFileReader};
  for(const [name,value] of Object.entries(values)){old.set(name,Object.getOwnPropertyDescriptor(globalThis,name));Object.defineProperty(globalThis,name,{value,writable:true,configurable:true});}
  return ()=>{for(const [name,desc] of old){if(desc)Object.defineProperty(globalThis,name,desc);else delete (globalThis as any)[name];}};
}
function structural(raw:Buffer){
  check(raw.length>=28&&raw.readUInt32LE(0)===0x46546c67&&raw.readUInt32LE(4)===2&&raw.readUInt32LE(8)===raw.length,'GLB header');
  const len=raw.readUInt32LE(12);check(len%4===0&&raw.readUInt32LE(16)===0x4e4f534a&&20+len+8<=raw.length,'JSON chunk');
  const j=JSON.parse(raw.subarray(20,20+len).toString('utf8')),binStart=28+len;
  const binLen=raw.readUInt32LE(20+len);check(raw.readUInt32LE(24+len)===0x004e4942&&binStart+binLen===raw.length,'BIN chunk');
  const bin=raw.subarray(binStart);
  const view=(i:number)=>{const v=j.bufferViews[i];check(v&&v.buffer===0&&Number.isInteger(v.byteOffset??0)&&Number.isInteger(v.byteLength)&&v.byteLength>0&&(v.byteOffset??0)>=0&&(v.byteOffset??0)+v.byteLength<=bin.length,'bufferView bounds');return bin.subarray(v.byteOffset??0,(v.byteOffset??0)+v.byteLength);};
  return {j,view};
}
async function imageAudit(raw:Buffer){
  const {j,view}=structural(raw);
  const images=[];
  for(const [i,im] of (j.images??[]).entries()){
    check(im.mimeType==='image/png'&&Number.isInteger(im.bufferView)&&im.uri===undefined,'embedded PNG only');
    const b=view(im.bufferView);check(b.subarray(0,8).toString('hex')==='89504e470d0a1a0a','PNG exact signature');
    const decoded=await C.loadImage(b);check(decoded.width>0&&decoded.height>0&&decoded.width*decoded.height<=16777216,'decoded size');
    const c=actualCanvas(decoded.width,decoded.height),ctx=c.getContext('2d');ctx.drawImage(decoded,0,0);
    const p=ctx.getImageData(0,0,decoded.width,decoded.height).data;
    let visible=0;for(let k=3;k<p.length;k+=4)if(p[k]!==0)visible++;
    check(visible>0,'blank image '+i);
    images.push({i,byteSha:sha(b),decodedRgbaSha:sha(p),width:decoded.width,height:decoded.height,visiblePixels:visible,firstPixel:Array.from(p.slice(0,4))});
  }return {j,view,images};
}
async function backendWitness(){
 const make=(color:string)=>{const c=actualCanvas(16,16),x=c.getContext('2d');x.fillStyle=color;x.fillRect(0,0,16,16);return new THREE.CanvasTexture(c);};
 const g=new THREE.BoxGeometry(1,1,1),m=new THREE.MeshStandardMaterial({map:make('#aa3333'),roughnessMap:make('#cccccc'),metalnessMap:make('#555555'),normalMap:make('#8080ff')});
 try{
  const scene=new THREE.Group();scene.add(new THREE.Mesh(g,m));
  const raw=Buffer.from(await new GLTFExporter().parseAsync(scene,{binary:true,onlyVisible:true,truncateDrawRange:true}) as ArrayBuffer);
  const {j,images}=await imageAudit(raw);const material=j.materials[0],pick=(t:any)=>images[j.textures[t.index].source];
  const base=pick(material.pbrMetallicRoughness.baseColorTexture),mr=pick(material.pbrMetallicRoughness.metallicRoughnessTexture),normal=pick(material.normalTexture);
  // Exact r185 source: composite initialized #00ffff; normal Y flipped 255-G for no tangent.
  expect(base.firstPixel).toEqual([170,51,51,255]);expect(mr.firstPixel).toEqual([0,204,85,255]);expect(normal.firstPixel).toEqual([128,127,255,255]);expect(new Set(images.map(i=>i.decodedRgbaSha)).size).toBe(3);
  expect(queueReceipt().enqueued).toBe(3);expect(queueReceipt().resolved).toBe(3);expect(queueReceipt().maxActive).toBe(1);expect(queueReceipt().rejected).toBe(0);
  expect(base.decodedRgbaSha).toBe('b210b4f0264e4bce205a43b5cf6b814d5c91ab3f31fe42c6cb28265e8ba42300');expect(mr.decodedRgbaSha).toBe('7f92999f328659eb1301c9659d50056cee4e8ec099236c0b81840db178d16c81');expect(normal.decodedRgbaSha).toBe('b7a8af2963a41ba863fa9251381f3114edb28e02f1a23ce01232ca59e5ba0604');
  return {scope:'synthetic real texture witness only',sha:sha(raw),images,queue:queueReceipt()};
 }finally{g.dispose();for(const map of [m.map,m.roughnessMap,m.metalnessMap,m.normalMap])map?.dispose();m.dispose();}
}

import {stageOpaqueExportImages,type ExportOpaqueCanvasBackend} from '../../src/lib/exportOpaqueImageStagingAdapter';
import {installRgba8MipChain} from '../../src/lib/textureMipChain';
import {exportDrawableDataTexture} from '../../src/lib/gltfMaterialCompatibility';
import {resolveFacadeMaterialProfile} from '../../src/lib/facadeMaterialProfiles';
const ROOT='/tmp/offline-cg-source-package-hibiki-facade-fallback-isolation-1258',SHA='0cf97960e1081dd14c012aa3f8a8ee84c0ec26b7cc81cccffbfc431e7de72f63';
const OUT='/tmp/hibiki-facade-fallback-isolation-synthetic';
const equal=(a:any,b:any)=>JSON.stringify(a)===JSON.stringify(b);
const opts={sourceCertifiedMipBaseSharing:true,sourceCertifiedOneMrPacking:true,sourceCertifiedNormalBake:true,sourceCertifiedDerivedMemo:true};
function resetEncoder(){check(encoderActive===0&&encoderRejected===0,'encoder drained');encoderMaxActive=encoderEnqueued=encoderResolved=encoderRejected=encodedRgbaBudget=0;encodeTail=Promise.resolve();}
function fixture(kind='match'){
 const profile=resolveFacadeMaterialProfile('porcelain','accent','neutral');
 const w=kind==='wrong-size'?64:128,h=32,pixels=new Uint8Array(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=4*(y*w+x),v=211+(x*17+y*11)%25;pixels.set([v,v,v,255],i);}
 const t=new THREE.DataTexture(pixels,w,h,THREE.RGBAFormat,THREE.UnsignedByteType);t.name='FacadeNonPeriodicRoughness_facade-pbr-v1_porcelain_accent';
 t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;t.userData={facadeNonPeriodicRoughness:true,facadeMaterialProfileId:profile.id,facadeMaterialMicrostructureSeed:profile.microstructureSeed,deterministic:true,tileable:false,directionalBanding:false,roughnessVariationRange:[0.824,0.98]};
 if(kind==='wrong-profile')t.userData.facadeMaterialProfileId='facade-pbr-v1:timber:accent';
 if(kind==='wrong-seed')t.userData.facadeMaterialMicrostructureSeed=profile.microstructureSeed+1;
 if(kind==='wrong-name')t.name='UnrelatedTexture';
 if(kind==='tileable')t.userData.tileable=true;
 installRgba8MipChain(t,'linear-data',false);
 const m=new THREE.MeshPhysicalMaterial({roughnessMap:t,roughness:.85,metalness:.05,color:0x9a826f});m.name='FacadeMaterial_facade-pbr-v1_porcelain_accent';
 m.userData={facadeMaterialProfileId:profile.id,facadeMaterialRole:'accent',facadeNonPeriodicRoughness:true,facadeMaterialMicrostructureSeed:profile.microstructureSeed};
 if(kind==='wrong-material')m.name='UnrelatedMaterial';
 if(kind==='wrong-role')m.userData.facadeMaterialRole='wall';
 if(kind==='shared-slot')m.normalMap=t;
 const packedDrawable=kind==='packed'?exportDrawableDataTexture(t,()=>actualCanvas()):null;
 if(packedDrawable){m.roughnessMap=packedDrawable;m.metalnessMap=packedDrawable;}
 const g=new THREE.BoxGeometry(.8,.4,.2),mesh=new THREE.Mesh(g,m);mesh.name='Synthetic_authored_negative_witness';const root=new THREE.Group();root.add(mesh);
 const stage=createGlbExportStaging(root,createLevelPresentationState(),{scope:'synthetic fallback isolation witness only'});
 const p=[...stage.materials][0] as THREE.MeshStandardMaterial;check(stage.materials.size===1&&p.roughnessMap?.constructor===THREE.Texture,'one regular staged rough wrapper');
 const backend:ExportOpaqueCanvasBackend={isVerifiedCanvas:(v:unknown):v is HTMLCanvasElement|OffscreenCanvas=>kind!=='not-owned'&&v instanceof C.CanvasElement,
  readRgba:(canvas)=>{const d=(canvas as any).getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;return d instanceof Uint8ClampedArray?d:null;},
  createRgba:(w,h,pixels)=>{const c=actualCanvas(w,h),ctx=c.getContext('2d'),img=ctx.createImageData(w,h);img.data.set(pixels);ctx.putImageData(img,0,0);return c;}};
 return {root,stage,p,ref:p.roughnessMap!,backend,dispose:()=>{stage.dispose();g.dispose();m.dispose();packedDrawable?.dispose();t.dispose();}};
}
function snapshot(t:THREE.Texture){
 const i=t.image as any;return {source:t.source,sourceVersion:t.source.version,textureVersion:t.version,image:t.image,baseSha:sha(i.getContext('2d').getImageData(0,0,i.width,i.height).data),mips:t.mipmaps,levels:t.mipmaps.map(l=>({l,data:l.data,sha:sha(l.data as Uint8Array)})),metadata:JSON.stringify(t.userData)}
}
function exactSnapshot(t:THREE.Texture,s:ReturnType<typeof snapshot>,sourceDelta:number){
 const a=snapshot(t);expect(a.source).toBe(s.source);expect(a.sourceVersion).toBe(s.sourceVersion+sourceDelta);expect(a.textureVersion).toBe(s.textureVersion);expect(a.image).toBe(s.image);expect(a.baseSha).toBe(s.baseSha);expect(a.mips).toBe(s.mips);expect(a.metadata).toBe(s.metadata);expect(a.levels.length).toBe(s.levels.length);
 a.levels.forEach((x,i)=>{expect(x.l).toBe(s.levels[i].l);expect(x.data).toBe(s.levels[i].data);expect(x.sha).toBe(s.levels[i].sha)});
}
test('one source-certified facade fallback Source isolation, original rejection preserved, actual Skia raw exact and negatives',async()=>{
 check(process.cwd()===ROOT&&realpathSync(ROOT)===ROOT&&inventory(ROOT).files===1258&&inventory(ROOT).sha256===SHA,'exact source isolation private stage');verifyBackend(ROOT);
 check(sha(readFileSync(req.resolve('three/examples/jsm/exporters/GLTFExporter.js')))==='318c588c527d03528a60610a4fc420018375a5c1bcf520e48f3666c5bc28d90d','exact writer');
 const out=env('FP_OPAQUE_STAGING_WITNESS_OUT');check(out===OUT&&!existsSync(out),'fresh synthetic output');mkdirSync(out);
 C=req('@napi-rs/canvas');const restore=install();const result:any={terminal:'HOLD',sourceInventory:inventory(ROOT),scope:'synthetic fallback isolation only',rendererAdmission:false,nativeAdmission:false,packageAdmission:false,videoAdmission:false,arms:[],negatives:[]};
 const rec=()=>writeFileSync(join(out,'receipt.json'),JSON.stringify(result,null,2)+'\n');rec();
 try{
  const raw:Buffer[]=[];
  for(const arm of ['A0','B','A1']){
   const f=fixture(),before=snapshot(f.ref),b=arm==='B';let adapted:ReturnType<typeof stageOpaqueExportImages>|undefined;
   try{
    adapted=stageOpaqueExportImages(f.stage,f.backend,()=>true,{...opts,...(b?{sourceCertifiedFacadeFallbackSourceIsolation:true}:{})});
    expect(adapted.report.oneMrRejected).toBe(1);expect(adapted.report.oneMrPacked).toBe(0);expect(adapted.report.passthrough).toBe(1);expect(adapted.report.packedMaterials).toBe(0);expect(adapted.report.rejectedMipReads).toBe(1);expect(adapted.report.canonicalSourceCount).toBe(0);
    expect(adapted.report.facadeFallbackSourceIsolated).toBe(b?1:undefined);expect(f.p.metalnessMap).toBeNull();
    const writer=f.p.roughnessMap!;if(b){expect(writer).not.toBe(f.ref);expect(writer.source).not.toBe(f.ref.source);expect(writer.image).toBe(f.ref.image);expect(writer.mipmaps).not.toBe(f.ref.mipmaps);writer.mipmaps.forEach((l,i)=>expect(l).toBe(f.ref.mipmaps[i]));}else expect(writer).toBe(f.ref);
    exactSnapshot(f.ref,before,0);const writerVersion=writer.source.version;
    const blob=await exportGlbFromStaging(adapted.staging);await encodeTail;const bytes=Buffer.from(await blob.arrayBuffer());const im=await imageAudit(bytes);
    expect(im.images).toHaveLength(1);expect(encoderEnqueued).toBe(1);expect(encoderResolved).toBe(1);expect(encoderRejected).toBe(0);expect(encodedRgbaBudget).toBe(16384);expect(encoderMaxActive).toBe(1);
    expect(writer.source.version).toBe(writerVersion+1);exactSnapshot(f.ref,before,b?0:1);
    adapted.staging.dispose();adapted=undefined;expect(f.p.roughnessMap).toBe(f.ref);expect(f.p.metalnessMap).toBeNull();exactSnapshot(f.ref,before,b?0:1);
    raw.push(bytes);writeFileSync(join(out,arm+'.glb'),bytes,{flag:'wx'});result.arms.push({arm,rawSHA256:sha(bytes),bytes:bytes.length,queue:{...queueReceipt(),encodedRgbaBudget},priorSourceVersion:before.sourceVersion,posteriorSourceVersion:f.ref.source.version,legacyWriterVersionDelta:1,sourceBaseAndMipBytesExact:true,originalSlotsRestored:true});rec();resetEncoder();
   }finally{adapted?.staging.dispose();f.dispose();}
  }
  expect(raw[0].equals(raw[1])).toBe(true);expect(raw[0].equals(raw[2])).toBe(true);result.exactA0BA1RawBytes=true;
  for(const k of ['wrong-profile','wrong-seed','wrong-name','wrong-material','wrong-role','wrong-size','tileable','shared-slot','packed','not-owned']){
   const f=fixture(k),s=snapshot(f.ref);let adapted:ReturnType<typeof stageOpaqueExportImages>|undefined;
   try{adapted=stageOpaqueExportImages(f.stage,f.backend,()=>true,{...opts,sourceCertifiedFacadeFallbackSourceIsolation:true});expect(adapted.report.facadeFallbackSourceIsolated).toBe(0);exactSnapshot(f.ref,s,0);adapted.staging.dispose();adapted=undefined;expect(f.p.roughnessMap).toBe(f.ref);exactSnapshot(f.ref,s,0);result.negatives.push({kind:k,noFallbackIsolation:true,sourceExact:true});}
   finally{adapted?.staging.dispose();f.dispose();}
  }
  expect(encoderEnqueued).toBe(0);expect(inventory(ROOT).sha256).toBe(SHA);result.terminal='PASS_HIBIKI_FACADE_FALLBACK_SOURCE_ISOLATION_SYNTHETIC_ONLY';rec();
 }catch(e){result.error=String(e);rec();throw e;}finally{restore();}
},120000);
