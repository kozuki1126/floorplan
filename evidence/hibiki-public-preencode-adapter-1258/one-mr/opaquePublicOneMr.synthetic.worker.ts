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
import {createArchitecturalRoughnessTexture,createDetailedExportScene,createGlbExportStaging,createLevelPresentationState,exportGlbFromStaging,parseImportedGltfBuffer,fixtureImportRequestsForLod} from '../../src/components/ThreePreview';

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
const EXPORTER_SHA='318c588c527d03528a60610a4fc420018375a5c1bcf520e48f3666c5bc28d90d';
const sourceExporter=()=>req.resolve('three/examples/jsm/exporters/GLTFExporter.js');
const exact=(a:any,b:any)=>JSON.stringify(a)===JSON.stringify(b);
function resetEncoder(){
 check(encoderActive===0&&encoderRejected===0,'encoder drained');
 encoderMaxActive=encoderEnqueued=encoderResolved=encoderRejected=encodedRgbaBudget=0;encodeTail=Promise.resolve();
}
import {installRgba8MipChain} from '../../src/lib/textureMipChain';
import {createProceduralMaterialTextureSet} from '../../src/lib/proceduralMaterialMaps';
const CURRENT='544d6390d0497ad8dcd40c4737c7971055b1d135b392ecd0d207eed21e5b6b07', ROOT='/tmp/offline-cg-source-package-hibiki-public-one-mr-1258';
const output='/tmp/hibiki-public-one-mr-1258-synthetic';
const actualCanvasBackend:ExportOpaqueCanvasBackend={
 isVerifiedCanvas:(x:unknown):x is HTMLCanvasElement|OffscreenCanvas=>x instanceof C.CanvasElement,
 readRgba:(canvas)=>{const p=(canvas as any).getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;return p instanceof Uint8ClampedArray?p:null;},
 createRgba:(w,h,bytes)=>{const canvas=actualCanvas(w,h),ctx=canvas.getContext('2d'),im=ctx.createImageData(w,h);im.data.set(bytes);ctx.putImageData(im,0,0);return canvas;},
};
function freshBase(t:THREE.DataTexture){
 const x=t.image as {data:Uint8Array;width:number;height:number};
 t.source=new THREE.Source({data:x.data.slice(),width:x.width,height:x.height});
 return installRgba8MipChain(t,'linear-data',true);
}
type Slot='metalnessMap'|'roughnessMap';
type Row={name:string;material:THREE.MeshStandardMaterial;slot:Slot;texture:THREE.Texture;positive:boolean};
function fixture(){
 const scene=new THREE.Group(),geometry=new THREE.BoxGeometry(.5,.5,.5),textures=new Set<THREE.Texture>(),rows:Row[]=[];
 function normal(){const c=actualCanvas(16,16);const x=c.getContext('2d');x.fillStyle='#8090ff';x.fillRect(0,0,16,16);const t=new THREE.CanvasTexture(c);textures.add(t);return t;}
 function add(name:string,t:THREE.Texture,slot:Slot,positive:boolean,withNormal=false){
   textures.add(t);const m=new THREE.MeshStandardMaterial({[slot]:t,roughness:.65,metalness:.15,normalMap:withNormal?normal():null});m.name=name;
   if(withNormal)m.normalScale.set(-.5,.7);
   const n=new THREE.Mesh(geometry,m);n.name='node-'+name;n.position.x=rows.length;scene.add(n);rows.push({name,material:m,slot,texture:t,positive});
 }
 function rough(i:number){
   const t=freshBase(createArchitecturalRoughnessTexture('eggshell',16));
   t.repeat.set(i+1,2);return t;
 }
 function metal(i:number){
   const p=createProceduralMaterialTextureSet('brushed-metal',{size:16,repeat:[i+1,2]});textures.add(p.albedo);textures.add(p.normal);
   const t=freshBase(p.metalness);expect(t).toBe(p.roughness);return t;
 }
 add('rough-positive-0',rough(0),'roughnessMap',true,true);
 add('rough-positive-1',rough(1),'roughnessMap',true);
 add('metal-positive-0',metal(2),'metalnessMap',true);
 add('metal-positive-1',metal(3),'metalnessMap',true);
 const bad=rough(4),l=bad.mipmaps[1],pixels=(l.data as Uint8Array).slice();pixels[0]^=1;
 bad.mipmaps=[...bad.mipmaps];bad.mipmaps[1]={...l,data:pixels};add('mip-corrupt',bad,'roughnessMap',false,true);
 const refused=rough(5);add('source-refused',refused,'roughnessMap',false);
 const srgb=rough(6);srgb.colorSpace=THREE.SRGBColorSpace;add('srgb-refused',srgb,'roughnessMap',false);
 const alpha=actualCanvas(16,16),ctx=alpha.getContext('2d');ctx.fillStyle='rgba(81,131,177,.5)';ctx.fillRect(0,0,16,16);const at=new THREE.CanvasTexture(alpha);at.colorSpace=THREE.NoColorSpace;at.name='alpha-refused';add('alpha-refused',at,'metalnessMap',false);
 return {scene,rows,dispose:()=>{geometry.dispose();rows.forEach(r=>r.material.dispose());textures.forEach(t=>t.dispose());}};
}
async function logical(raw:Buffer){
 const {j,view,images}=await imageAudit(raw);
 // Preserve every logical material/texture/sampler/transform/geometry field. Only physical images
 // and buffer-view positions may compact. Texture indices must remain exactly ordered.
 const textureRows=(j.textures??[]).map((t:any)=>{
  const {source,...others}=t;check(Number.isInteger(source)&&images[source],'texture image source');
  const im=images[source];return {...others,image:{sha:im.decodedRgbaSha,w:im.width,h:im.height,visible:im.visiblePixels,format:'image/png'}};
 });
 const accessorRows=(j.accessors??[]).map((a:any)=>{
  const {bufferView,...others}=a;check(Number.isInteger(bufferView),'accessor view');return {...others,bytes:sha(view(bufferView))};
 });
 return {nodes:j.nodes,meshes:j.meshes,materials:j.materials,samplers:j.samplers,scenes:j.scenes,scene:j.scene,textureRows,accessorRows,extensionsUsed:j.extensionsUsed,extensionsRequired:j.extensionsRequired,imageCount:images.length,logicalCount:textureRows.length};
}


function pixelSha(t:THREE.Texture){
 const x=t.image as any;const y=t instanceof THREE.DataTexture?x.data:x.getContext('2d').getImageData(0,0,x.width,x.height).data;
 check(y instanceof Uint8Array||y instanceof Uint8ClampedArray,'base bytes');return sha(new Uint8Array(y.buffer,y.byteOffset,y.byteLength));
}
function snapshot(t:THREE.Texture){
 return {t,source:t.source,sourceVersion:t.source.version,version:t.version,image:t.image,pixelSha:pixelSha(t),mipmaps:t.mipmaps,
    levels:t.mipmaps.map(l=>({l,data:l.data,w:l.width,h:l.height,sha:sha(l.data as Uint8Array)})),
    flags:[t.generateMipmaps,t.minFilter,t.magFilter,t.wrapS,t.wrapT,t.flipY,t.colorSpace,t.channel,t.anisotropy,t.repeat.toArray(),t.offset.toArray(),t.rotation],
    userData:JSON.stringify(t.userData)};
}
function exactSource(s:ReturnType<typeof snapshot>,versions=true){
 const t=s.t;expect(t.source).toBe(s.source);if(versions){expect(t.source.version).toBe(s.sourceVersion);expect(t.version).toBe(s.version);}expect(t.image).toBe(s.image);
 expect(t.mipmaps).toBe(s.mipmaps);expect(pixelSha(t)).toBe(s.pixelSha);
 expect([t.generateMipmaps,t.minFilter,t.magFilter,t.wrapS,t.wrapT,t.flipY,t.colorSpace,t.channel,t.anisotropy,t.repeat.toArray(),t.offset.toArray(),t.rotation]).toEqual(s.flags);
 expect(JSON.stringify(t.userData)).toBe(s.userData);expect(t.mipmaps.length).toBe(s.levels.length);
 s.levels.forEach((l,i)=>{const got=t.mipmaps[i];expect(got).toBe(l.l);expect(got.data).toBe(l.data);expect(got.width).toBe(l.w);expect(got.height).toBe(l.h);expect(sha(got.data as Uint8Array)).toBe(l.sha);});
}
function sameInventory(){const i=inventory(ROOT);return i.files===1258&&i.sha256===CURRENT;}
test('one-MR explicit staging: real r185 channel defaults, normal untouched, A0/B/A1 logical and legacy raw exact',async()=>{
 check(process.cwd()===ROOT&&realpathSync(ROOT)===ROOT&&sameInventory(),'exact private source1258 one-MR');
 check(sha(readFileSync(sourceExporter()))===EXPORTER_SHA,'exact r185 writer');verifyBackend(ROOT);
 const out=env('FP_OPAQUE_STAGING_WITNESS_OUT');check(out===output&&!existsSync(out),'fresh output');mkdirSync(out);
 const receipt:any={terminal:'HOLD',scope:'public staging one-MR synthetic only, not HIBIKI/native/browser',sourceInventory:inventory(ROOT),arms:[],rendererAdmission:false,videoAdmission:false,packageAdmission:false};
 const save=()=>writeFileSync(join(out,'receipt.json'),JSON.stringify(receipt,null,2)+'\n');save();
 C=req('@napi-rs/canvas');const restore=install();let active:ReturnType<typeof createGlbExportStaging>|null=null;
 try{
  await backendWitness();await encodeTail;resetEncoder();const caps:any={};const evidence:any={};
  for(const arm of ['A0','B','A1']){
    const f=fixture();
    try{
     const stage=createGlbExportStaging(f.scene,createLevelPresentationState(),{generator:'floorplan v3.0',units:'meters',scope:'source-certified-one-mr-synthetic'});active=stage;
     const makeRows=(s:typeof stage)=>f.rows.map(r=>{const m=[...s.materials].find(x=>x.name===r.name) as THREE.MeshStandardMaterial;const t=m[r.slot]!;return {r,m,t,s:snapshot(t),original:snapshot(r.texture),normal:m.normalMap,normalSnapshot:m.normalMap?snapshot(m.normalMap):null,normalScale:m.normalScale.toArray(),rough:m.roughness,metal:m.metalness};});
     let before=makeRows(stage);
     if(arm==='B'){
       // Mip opt-in alone must not silently admit one-MR inputs.
       const defaults=stageOpaqueExportImages(stage,actualCanvasBackend,()=>true,{sourceCertifiedMipBaseSharing:true});expect(defaults.report.oneMrPacked).toBe(0);expect(defaults.report.directReplacements).toBe(0);defaults.staging.dispose();active=null;
       const next=createGlbExportStaging(f.scene,createLevelPresentationState(),{generator:'floorplan v3.0',units:'meters',scope:'source-certified-one-mr-synthetic'});active=next;
       before=makeRows(next);
       const result=stageOpaqueExportImages(next,actualCanvasBackend,t=>before.some(r=>r.t===t&&r.r.name!=='source-refused'),{sourceCertifiedMipBaseSharing:true,sourceCertifiedOneMrPacking:true});active=result.staging;evidence.report=result.report;
       for(const q of before){
         exactSource(q.s);exactSource(q.original);if(q.normalSnapshot)exactSource(q.normalSnapshot);
         expect(q.m.normalMap).toBe(q.normal);expect(q.m.normalScale.toArray()).toEqual(q.normalScale);
         expect(q.m.roughness).toBe(q.rough);expect(q.m.metalness).toBe(q.metal);
         const missing=q.r.slot==='roughnessMap'?'metalnessMap':'roughnessMap',t=q.m[q.r.slot]!;
         if(!q.r.positive){expect(t).toBe(q.t);expect(q.m[missing]).toBeNull();continue;}
         expect(t).not.toBe(q.t);expect(t.source).not.toBe(q.t.source);expect(q.m[missing]).toBe(t);
         const old=(q.t.image as any).getContext('2d').getImageData(0,0,q.t.image.width,q.t.image.height).data;
         const packed=(t.image as any).getContext('2d').getImageData(0,0,t.image.width,t.image.height).data;
         const expected=new Uint8Array(old.length);for(let i=0;i<old.length;i+=4){expected[i]=0;expected[i+1]=q.r.slot==='roughnessMap'?old[i+1]:255;expected[i+2]=q.r.slot==='metalnessMap'?old[i+2]:255;expected[i+3]=255;}
         expect(sha(packed)).toBe(sha(expected));expect(t.name).toBe(q.t.name);
         expect(t.mipmaps).not.toBe(q.t.mipmaps);expect(t.mipmaps.every((l,i)=>l===q.t.mipmaps[i])).toBe(true);
         expect([t.generateMipmaps,t.minFilter,t.magFilter,t.wrapS,t.wrapT,t.flipY,t.colorSpace,t.channel,t.anisotropy,t.repeat.toArray(),t.offset.toArray(),t.rotation]).toEqual(q.s.flags);
       }
       const material=(n:string)=>before.find(x=>x.r.name===n)!.m;
       expect(material('rough-positive-0').roughnessMap).not.toBe(material('rough-positive-1').roughnessMap);
       expect(material('rough-positive-0').roughnessMap!.source).toBe(material('rough-positive-1').roughnessMap!.source);
       expect(material('metal-positive-0').metalnessMap).not.toBe(material('metal-positive-1').metalnessMap);
       expect(material('metal-positive-0').metalnessMap!.source).toBe(material('metal-positive-1').metalnessMap!.source);
       expect(result.report.oneMrPacked).toBe(4);expect(result.report.oneMrRejected).toBe(4);expect(result.report.packedMaterials).toBe(0);expect(result.report.directReplacements).toBe(0);expect(result.report.normalUntouched).toBe(2);
       evidence.originalSourcesBeforeExportExact=true;evidence.normalUntouchedBeforeExport=true;
     }
     const raw=Buffer.from(await(await exportGlbFromStaging(active!)).arrayBuffer());active=null;await encodeTail;
     for(const q of before){
       // r185 legacy one-MR and flipped normal cloning can increment the old
       // Source version; preserve original exact bytes/flags in all arms. Only
       // the explicit B positive one-MR path promises no such version change.
       exactSource(q.s,arm==='B'&&q.r.positive);exactSource(q.original,q.original.t!==q.t||(arm==='B'&&q.r.positive));
       const missing=q.r.slot==='roughnessMap'?'metalnessMap':'roughnessMap';expect(q.m[q.r.slot]).toBe(q.t);expect(q.m[missing]).toBeNull();
       expect(q.m.normalMap).toBe(q.normal);expect(q.m.normalScale.toArray()).toEqual(q.normalScale);
       if(q.normalSnapshot)exactSource(q.normalSnapshot,false);
     }
     const queue=queueReceipt(),semantics=await logical(raw);caps[arm]={raw,queue,semantics};
     writeFileSync(join(out,arm+'.glb'),raw,{flag:'wx'});receipt.arms.push({arm,sha256:sha(raw),bytes:raw.length,queue,images:semantics.imageCount,logicalTextures:semantics.logicalCount});save();
     expect(queue.maxActive).toBe(1);expect(queue.rejected).toBe(0);resetEncoder();
    }finally{active?.dispose();active=null;f.dispose();}
  }
  const a=caps.A0,b=caps.B,a1=caps.A1;expect(a.raw.equals(a1.raw)).toBe(true);
  const {imageCount:ia,...xa}=a.semantics,{imageCount:ib,...xb}=b.semantics;
  expect(xa).toEqual(xb);expect(ia).toBe(10);expect(ib).toBe(8);expect(a.queue.enqueued).toBe(10);expect(b.queue.enqueued).toBe(8);
  check(sameInventory(),'source unchanged');receipt.evidence=evidence;receipt.legacyA0A1RawExact=true;receipt.logicalExact=true;receipt.terminal='PUBLIC_ONE_MR_STAGING_SYNTHETIC_LOGICAL_EXACT_ONLY';save();
 }catch(e){receipt.error=String(e);save();throw e;}
 finally{await encodeTail;active?.dispose();restore();}
},120000);
