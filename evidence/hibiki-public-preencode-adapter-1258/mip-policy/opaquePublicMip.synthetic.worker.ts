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
import {createArchitecturalAlbedoTexture,createDetailedExportScene,createGlbExportStaging,createLevelPresentationState,exportGlbFromStaging,parseImportedGltfBuffer,fixtureImportRequestsForLod} from '../../src/components/ThreePreview';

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
import {exportDrawableDataTexture} from '../../src/lib/gltfMaterialCompatibility';
const CURRENT='2bdcd1be939dbebf36c39ef8a4b680962b3a1eb3e38ca965e5a79be78e419eb5', ROOT='/tmp/offline-cg-source-package-hibiki-public-mip-1258';
const output='/tmp/hibiki-public-mip-1258-synthetic';
const actualCanvasBackend:ExportOpaqueCanvasBackend={
 isVerifiedCanvas:(x:unknown):x is HTMLCanvasElement|OffscreenCanvas=>x instanceof C.CanvasElement,
 readRgba:(canvas)=>{const p=(canvas as any).getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;return p instanceof Uint8ClampedArray?p:null;},
 createRgba:(w,h,bytes)=>{const canvas=actualCanvas(w,h),ctx=canvas.getContext('2d'),im=ctx.createImageData(w,h);im.data.set(bytes);ctx.putImageData(im,0,0);return canvas;},
};
function freshBase(t:THREE.DataTexture,filter:'srgb-color'|'linear-data'){
 const x=t.image as {data:Uint8Array;width:number;height:number};
 t.source=new THREE.Source({data:x.data.slice(),width:x.width,height:x.height});
 return installRgba8MipChain(t,filter,true);
}
type Row={name:string;material:THREE.MeshStandardMaterial;slot:'map'|'roughnessMap';texture:THREE.Texture};
function fixture(){
 const scene=new THREE.Group(),geometry=new THREE.BoxGeometry(.5,.5,.5),textures=new Set<THREE.Texture>(),rows:Row[]=[];
 function add(name:string,t:THREE.Texture,slot:Row['slot']='map'){
   textures.add(t);
   const m=new THREE.MeshStandardMaterial(slot==='map'?{map:t}:{roughnessMap:t,metalnessMap:t,roughness:.65,metalness:.15});m.name=name;
   const n=new THREE.Mesh(geometry,m);n.name='node-'+name;n.position.x=rows.length;scene.add(n);rows.push({name,material:m,slot,texture:t});
 }
 function albedo(i:number){
   const t=freshBase(createArchitecturalAlbedoTexture('eggshell',16),'srgb-color');
   t.repeat.set(i+1,2);return t;
 }
 add('data-valid-0',albedo(0));add('data-valid-1',albedo(1));
 for(let i=0;i<2;i++){
   const t=albedo(i+2);textures.add(t);
   add('canvas-valid-'+i,exportDrawableDataTexture(t,()=>actualCanvas()));
 }
 const corrupt=albedo(4);
 const l=corrupt.mipmaps[1];const bad=(l.data as Uint8Array).slice();bad[0]^=1;
 corrupt.mipmaps=[...corrupt.mipmaps];corrupt.mipmaps[1]={...l,data:bad};
 add('higher-mip-corrupt',corrupt);
 const flags=albedo(5);flags.generateMipmaps=true;add('flags-conflict',flags);
 const unknown=albedo(6);unknown.userData={...unknown.userData,deterministicCpuMipChain:false};add('metadata-conflict',unknown);
 const truncated=albedo(7);truncated.mipmaps=truncated.mipmaps.slice(0,-1);truncated.userData={...truncated.userData,deterministicCpuMipLevelCount:truncated.mipmaps.length};add('truncated-chain',truncated);
 for(let i=0;i<2;i++){
   const p=createProceduralMaterialTextureSet('brushed-metal',{size:16,repeat:[i+1,2]});textures.add(p.albedo);textures.add(p.normal);
   const t=freshBase(p.roughness,'linear-data');expect(t).toBe(p.metalness);add('packed-valid-'+i,t,'roughnessMap');
 }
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
 const x=t.image as any;
 const y=t instanceof THREE.DataTexture?x.data:x.getContext('2d').getImageData(0,0,x.width,x.height).data;
 check(y instanceof Uint8Array||y instanceof Uint8ClampedArray,'base bytes');
 return sha(new Uint8Array(y.buffer,y.byteOffset,y.byteLength));
}
function snapshot(t:THREE.Texture){
 return {t,source:t.source,sourceVersion:t.source.version,version:t.version,image:t.image,pixelSha:pixelSha(t),
    mipmaps:t.mipmaps,levels:t.mipmaps.map(l=>({l,data:l.data,w:l.width,h:l.height,sha:sha(l.data as Uint8Array)})),
    flags:[t.generateMipmaps,t.minFilter,t.magFilter,t.wrapS,t.wrapT,t.flipY,t.colorSpace,t.channel,t.anisotropy,t.repeat.toArray(),t.offset.toArray(),t.rotation],
    userData:JSON.stringify(t.userData)};
}
function exactSource(s:ReturnType<typeof snapshot>){
 const t=s.t;expect(t.source).toBe(s.source);expect(t.source.version).toBe(s.sourceVersion);expect(t.version).toBe(s.version);expect(t.image).toBe(s.image);
 expect(t.mipmaps).toBe(s.mipmaps);expect(pixelSha(t)).toBe(s.pixelSha);
 expect([t.generateMipmaps,t.minFilter,t.magFilter,t.wrapS,t.wrapT,t.flipY,t.colorSpace,t.channel,t.anisotropy,t.repeat.toArray(),t.offset.toArray(),t.rotation]).toEqual(s.flags);
 expect(JSON.stringify(t.userData)).toBe(s.userData);expect(t.mipmaps.length).toBe(s.levels.length);
 s.levels.forEach((l,i)=>{const got=t.mipmaps[i];expect(got).toBe(l.l);expect(got.data).toBe(l.data);expect(got.width).toBe(l.w);expect(got.height).toBe(l.h);expect(sha(got.data as Uint8Array)).toBe(l.sha);});
}
function sameInventory(){const i=inventory(ROOT);return i.files===1258&&i.sha256===CURRENT;}
test('explicit source-certified mip base sharing, real A0/B/A1 and higher mip/flag/metadata negative controls',async()=>{
 check(process.cwd()===ROOT&&realpathSync(ROOT)===ROOT&&sameInventory(),'exact private source1258 mip');
 check(sha(readFileSync(sourceExporter()))===EXPORTER_SHA,'exact r185 writer');verifyBackend(ROOT);
 const out=env('FP_OPAQUE_STAGING_WITNESS_OUT');check(out===output&&!existsSync(out),'fresh output');mkdirSync(out);
 const receipt:any={terminal:'HOLD',scope:'public staging source-certified mip base-only synthetic; not browser/native/HIBIKI',sourceInventory:inventory(ROOT),arms:[],rendererAdmission:false,videoAdmission:false,packageAdmission:false};
 const save=()=>writeFileSync(join(out,'receipt.json'),JSON.stringify(receipt,null,2)+'\n');save();
 C=req('@napi-rs/canvas');const restore=install();
 let active:ReturnType<typeof createGlbExportStaging>|null=null;
 try{
  await backendWitness();await encodeTail;resetEncoder();
  const caps:any={};const evidence:any={};
  for(const arm of ['A0','B','A1']){
    const f=fixture();
    try{
     const stage=createGlbExportStaging(f.scene,createLevelPresentationState(),{generator:'floorplan v3.0',units:'meters',scope:'source-certified-mip-synthetic'});active=stage;
     let before=f.rows.map(r=>{const m=[...stage.materials].find(x=>x.name===r.name) as THREE.MeshStandardMaterial;const t=m[r.slot]!;return {r,m,t,s:snapshot(t),original:snapshot(r.texture)};});
     for(const q of before)expect(q.t).toBe(q.r.texture);
     if(arm==='B'){
       // Strong same-base negatives before opt-in. Legacy adapter leaves all mipped inputs unchanged.
       const defaults=stageOpaqueExportImages(stage,actualCanvasBackend,()=>true);
       expect(defaults.report.directReplacements).toBe(0);expect(defaults.report.packedMaterials).toBe(0);
       // Disposable wrapper would dispose underlying stage, so use the explicit source policy
       // on a separate fresh stage. Here the legacy probe made zero patches and owns zero sources.
       defaults.staging.dispose();active=null;
       const next=createGlbExportStaging(f.scene,createLevelPresentationState(),{generator:'floorplan v3.0',units:'meters',scope:'source-certified-mip-synthetic'});active=next;
       const rows=f.rows.map(r=>{const m=[...next.materials].find(x=>x.name===r.name) as THREE.MeshStandardMaterial;return {r,m,t:m[r.slot]!,s:snapshot(m[r.slot]!),original:snapshot(r.texture)};});
       before=rows;
       const result=stageOpaqueExportImages(next,actualCanvasBackend,(t)=>rows.some(r=>r.t===t),{sourceCertifiedMipBaseSharing:true});
       active=result.staging;evidence.adapter=result.report;
       const get=(n:string)=>rows.find(x=>x.r.name===n)!;
       for(const q of rows){exactSource(q.s);exactSource(q.original);}
       const positives=['data-valid-0','data-valid-1','canvas-valid-0','canvas-valid-1','packed-valid-0','packed-valid-1'];
       const negatives=['higher-mip-corrupt','flags-conflict','metadata-conflict','truncated-chain'];
       for(const n of positives){const q=get(n),t=q.m[q.r.slot]!;expect(t).not.toBe(q.t);expect(t.source).not.toBe(q.t.source);
         expect(pixelSha(t)).toBe(q.s.pixelSha);expect(t.mipmaps).not.toBe(q.t.mipmaps);expect(t.mipmaps.length).toBe(q.t.mipmaps.length);
         expect(t.mipmaps.every((l,i)=>l===q.t.mipmaps[i])).toBe(true);
         expect([t.generateMipmaps,t.minFilter,t.magFilter,t.wrapS,t.wrapT,t.flipY,t.colorSpace,t.channel,t.anisotropy,t.repeat.toArray(),t.offset.toArray(),t.rotation]).toEqual(q.s.flags);
         if(q.r.slot==='roughnessMap')expect(q.m.metalnessMap).toBe(t);
       }
       for(const n of negatives){const q=get(n);expect(q.m[q.r.slot]).toBe(q.t);expect(q.s.pixelSha).toBe(get('data-valid-0').s.pixelSha);}
       expect(get('higher-mip-corrupt').s.levels[1].sha).not.toBe(get('data-valid-0').s.levels[1].sha);
       expect(get('flags-conflict').t.generateMipmaps).toBe(true);
       const shared=(a:string,b:string)=>expect(get(a).m[get(a).r.slot]!.source).toBe(get(b).m[get(b).r.slot]!.source);
       shared('data-valid-0','data-valid-1');shared('canvas-valid-0','canvas-valid-1');shared('packed-valid-0','packed-valid-1');
       expect(get('data-valid-0').m.map!.source).not.toBe(get('canvas-valid-0').m.map!.source);
       expect(result.report.sourceCertifiedMipReads).toBe(6);expect(result.report.rejectedMipReads).toBe(4);expect(result.report.directReplacements).toBe(8);
       expect(result.report.packedMaterials).toBe(0);expect(result.report.normalUntouched).toBe(0);
       evidence.positives=positives;evidence.negatives=negatives;evidence.sourcePreserved=true;
     }
     const raw=Buffer.from(await(await exportGlbFromStaging(active!)).arrayBuffer());active=null;await encodeTail;
     for(const q of before){exactSource(q.s);exactSource(q.original);expect(q.m[q.r.slot]).toBe(q.t);if(q.r.slot==='roughnessMap')expect(q.m.metalnessMap).toBe(q.t);}
     const queue=queueReceipt(),semantics=await logical(raw);caps[arm]={raw,queue,semantics};
     writeFileSync(join(out,arm+'.glb'),raw,{flag:'wx'});receipt.arms.push({arm,sha256:sha(raw),bytes:raw.length,queue,images:semantics.imageCount,logicalTextures:semantics.logicalCount});save();
     expect(queue.maxActive).toBe(1);expect(queue.rejected).toBe(0);resetEncoder();
    }finally{active?.dispose();active=null;f.dispose();}
  }
  const a=caps.A0,b=caps.B,a1=caps.A1;expect(a.raw.equals(a1.raw)).toBe(true);
  const {imageCount:ia,...xa}=a.semantics,{imageCount:ib,...xb}=b.semantics;
  expect(xa).toEqual(xb);expect(ia).toBe(10);expect(ib).toBe(7);expect(a.queue.enqueued).toBe(10);expect(b.queue.enqueued).toBe(7);
  check(sameInventory(),'source unchanged');receipt.evidence=evidence;receipt.legacyA0A1RawExact=true;receipt.logicalExact=true;receipt.terminal='PUBLIC_MIP_BASE_SHARING_SYNTHETIC_LOGICAL_EXACT_ONLY';save();
 }catch(e){receipt.error=String(e);save();throw e;}
 finally{await encodeTail;active?.dispose();restore();}
},120000);
