/**
 * Private diagnostic test runner only. Never add to application runtime.
 * Real Node/Skia Canvas2D, official source scene/import/staging/export.
 * Run in isolated exact-source copy, no browser/WebGL and no production admission.
 */
import {test,expect} from 'vitest';
import {readPinned,verifySource,verifyBackend,checkNativeRoster} from './contract.mjs';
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
import {createDetailedExportScene,createGlbExportStaging,createLevelPresentationState,exportGlbFromStaging,parseImportedGltfBuffer,fixtureImportRequestsForLod} from '../../src/components/ThreePreview';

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

import {attachExactOpaqueImageNormalization} from './exactOpaqueImageNormalization';
const EXPORTER_SHA='318c588c527d03528a60610a4fc420018375a5c1bcf520e48f3666c5bc28d90d';
const sourceExporter=()=>req.resolve('three/examples/jsm/exporters/GLTFExporter.js');
const exact=(a:any,b:any)=>JSON.stringify(a)===JSON.stringify(b);
function resetEncoder(){
 check(encoderActive===0&&encoderRejected===0,'encoder drained');
 encoderMaxActive=encoderEnqueued=encoderResolved=encoderRejected=encodedRgbaBudget=0;encodeTail=Promise.resolve();
}
function opaqueCanvas(kind:string){
 const c=actualCanvas(16,16),ctx=c.getContext('2d');const im=ctx.createImageData(16,16);
 for(let i=0;i<im.data.length;i+=4){im.data[i]=81;im.data[i+1]=131;im.data[i+2]=177;im.data[i+3]=kind==='alpha'?128:255;}
 if(kind==='different')im.data[4]=82;ctx.putImageData(im,0,0);return c;
}
function map(kind:string,name:string,repeat:number,flipY:boolean){
 const t=new THREE.CanvasTexture(opaqueCanvas(kind));t.name=name;t.colorSpace=THREE.NoColorSpace;t.wrapS=THREE.RepeatWrapping;t.wrapT=THREE.ClampToEdgeWrapping;t.repeat.set(repeat,1);t.flipY=flipY;return t;
}
function dataMap(name:string){
 const a=new Uint8Array(16*16*4);for(let i=0;i<a.length;i+=4){a[i]=81;a[i+1]=131;a[i+2]=177;a[i+3]=255;}
 const t=new THREE.DataTexture(a,16,16,THREE.RGBAFormat);t.name=name;t.colorSpace=THREE.NoColorSpace;t.flipY=false;t.needsUpdate=true;return t;
}
function sceneFixture(){
 const scene=new THREE.Group();const mats:THREE.MeshStandardMaterial[]=[];const textures:THREE.Texture[]=[];const g=new THREE.BoxGeometry(.5,.5,.5);
 const kinds=['same','same','different','alpha','alpha','same','data'];
 for(let i=0;i<kinds.length;i++){
  const k=kinds[i],repeat=i+1,flip=i===5;
  const mapT=k==='data'?dataMap('base-'+i):map(k,'base-'+i,repeat,flip);
  const normal=map('same','normal-'+i,repeat,flip);const rough=map('same','rough-'+i,repeat,flip);const metal=map('same','metal-'+i,repeat,flip);
  const m=new THREE.MeshStandardMaterial({map:mapT,normalMap:normal,roughnessMap:rough,metalnessMap:metal,roughness:.65,metalness:.15});m.name='synthetic-'+i;m.normalScale.set(1,1);
  const n=new THREE.Mesh(g,m);n.name='node-'+i;n.position.x=i;scene.add(n);mats.push(m);textures.push(mapT,normal,rough,metal);
 }
 return {scene,dispose:()=>{g.dispose();mats.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());}};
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
test('independent actual r185 exact opaque image normalization synthetic source invariance',async()=>{
 check(sha(readFileSync(sourceExporter()))===EXPORTER_SHA,'exact private exporter source pin');
 const root=process.cwd();check(verifySource(root).sha256==='f128aef2c3f0b6df2e03bab15e7899454b630177875e9ac5304a76b509d0d1eb','source exact1255');verifyBackend(root);
 C=req('@napi-rs/canvas');const restore=install();let a:any,b:any;
 try{
  await backendWitness();await encodeTail;resetEncoder();
  a=sceneFixture();const rawA=Buffer.from(await new GLTFExporter().parseAsync(a.scene,{binary:true,onlyVisible:true,truncateDrawRange:true}) as ArrayBuffer);await encodeTail;const queueA=queueReceipt();const logicalA=await logical(rawA);resetEncoder();
  b=sceneFixture();const exporter=new GLTFExporter();const norm=attachExactOpaqueImageNormalization(exporter,C.CanvasElement);const rawB=Buffer.from(await exporter.parseAsync(b.scene,{binary:true,onlyVisible:true,truncateDrawRange:true}) as ArrayBuffer);await encodeTail;const queueB=queueReceipt();const logicalB=await logical(rawB);
  const {imageCount:aImages,...x}=logicalA,{imageCount:bImages,...y}=logicalB;
  expect(x).toEqual(y);expect(bImages).toBeLessThan(aImages);expect(queueB.enqueued).toBeLessThan(queueA.enqueued);
  expect(queueA.maxActive).toBe(1);expect(queueB.maxActive).toBe(1);expect(queueA.rejected).toBe(0);expect(queueB.rejected).toBe(0);
  expect(norm.stats.duplicates).toBeGreaterThan(0);expect(norm.stats.passthrough).toBeGreaterThan(0);expect(norm.stats.cacheHighWaterBytes).toBeLessThanOrEqual(norm.limits.bytes);expect(norm.stats.cacheEntries).toBeLessThanOrEqual(norm.limits.entries);
  // Distinct source texture name and UV transforms survive; alpha, flipped and source class never
  // use opaque aliases even if pixels or sampled hashes would otherwise match.
  const ja=structural(rawA).j,jb=structural(rawB).j;
  for(const idx of [2,3,4,5,6]){const at=ja.materials.find((m:any)=>m.name==='synthetic-'+idx).pbrMetallicRoughness.baseColorTexture.index,bt=jb.materials.find((m:any)=>m.name==='synthetic-'+idx).pbrMetallicRoughness.baseColorTexture.index;expect(at).toBe(bt);}
  const baseIndices=(j:any)=>[0,1,2,3,4,5,6].map(i=>j.textures[j.materials.find((m:any)=>m.name==='synthetic-'+i).pbrMetallicRoughness.baseColorTexture.index].source);
  const q=baseIndices(jb);expect(q[0]).toBe(q[1]);expect(q[2]).not.toBe(q[0]);expect(q[3]).not.toBe(q[4]);expect(q[5]).not.toBe(q[0]);expect(q[6]).not.toBe(q[0]);
  console.log(JSON.stringify({terminal:'PRIVATE_EXACT_OPAQUE_SYNTHETIC_ONLY',logicalExact:true,logicalTextures:logicalB.logicalCount,imagesA:aImages,imagesB:bImages,queueA,queueB,normalization:norm.stats,limits:norm.limits,rendererAdmission:false,videoAdmission:false,packageAdmission:false}));
 }finally{await encodeTail;a?.dispose();b?.dispose();restore();}
},120000);
