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
import {createArchitecturalNormalTexture,createDetailedExportScene,createGlbExportStaging,createLevelPresentationState,exportGlbFromStaging,parseImportedGltfBuffer,fixtureImportRequestsForLod} from '../../src/components/ThreePreview';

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
const CURRENT='6399edd86d62155b55631edb21c2df9da0466ace60c5e8b02cd2e0cf89eebb97', ROOT='/tmp/offline-cg-source-package-hibiki-public-normal-1258';
const output='/tmp/hibiki-public-normal-1258-synthetic';
const actualCanvasBackend:ExportOpaqueCanvasBackend={
 isVerifiedCanvas:(x:unknown):x is HTMLCanvasElement|OffscreenCanvas=>x instanceof C.CanvasElement,
 readRgba:(canvas)=>{const p=(canvas as any).getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;return p instanceof Uint8ClampedArray?p:null;},
 createRgba:(w,h,bytes)=>{const canvas=actualCanvas(w,h),ctx=canvas.getContext('2d'),im=ctx.createImageData(w,h);im.data.set(bytes);ctx.putImageData(im,0,0);return canvas;},
};
type Row={name:string;material:THREE.MeshStandardMaterial;texture:THREE.DataTexture;positive:boolean;tangent:boolean};
function fixture(){
 const scene=new THREE.Group(),no=new THREE.BoxGeometry(.5,.5,.5),yes=no.clone(),grouped=yes.clone(),rows:Row[]=[];
 const tangent=new Float32Array(yes.getAttribute('position').count*4);for(let i=0;i<tangent.length;i+=4){tangent[i]=1;tangent[i+3]=1;}
 yes.setAttribute('tangent',new THREE.BufferAttribute(tangent,4));grouped.setAttribute('tangent',new THREE.BufferAttribute(tangent.slice(),4));
 grouped.clearGroups();grouped.addGroup(0,grouped.index!.count,0); // exact one group material array route
 function normal(i:number){
   const t=createArchitecturalNormalTexture('eggshell',16),x=t.image as {data:Uint8Array;width:number;height:number};
   t.source=new THREE.Source({data:x.data.slice(),width:x.width,height:x.height});installRgba8MipChain(t,'tangent-normal',true);
   t.repeat.set(i+1,2);return t;
 }
 function add(name:string,t:THREE.DataTexture,tangent:boolean,x:number,y:number,positive:boolean,mixed=false,group=false){
   const m=new THREE.MeshStandardMaterial({normalMap:t,roughness:.65,metalness:.15});m.name=name;m.normalScale.set(x,y);
   const n=new THREE.Mesh(group?grouped:tangent?yes:no,group?[m]:m);n.name='node-'+name;n.position.x=rows.length;scene.add(n);
   if(mixed){const second=new THREE.Mesh(tangent?no:yes,m);second.name='node-'+name+'-other';second.position.set(rows.length,1,0);scene.add(second);}
   rows.push({name,material:m,texture:t,positive,tangent});return m;
 }
 add('xy-no',normal(0),false,-.5,.7,true);
 add('xy-yes',normal(1),true,-.5,-.7,true,false,true);
 add('y-no',normal(2),false,.8,.6,true);
 add('y-yes',normal(3),true,.8,-.6,true);
 add('mixed',normal(4),false,-.5,.7,false,true);
 const corrupt=normal(5),l=corrupt.mipmaps[1],pixels=(l.data as Uint8Array).slice();pixels[0]^=1;corrupt.mipmaps=[...corrupt.mipmaps];corrupt.mipmaps[1]={...l,data:pixels};
 add('mip-corrupt',corrupt,false,-.5,.7,false);
 add('source-refused',normal(6),false,-.5,.7,false);
 add('no-flip',normal(7),true,.5,.7,false);
 const unsupported=add('object-space',normal(8),false,-.5,.7,false);unsupported.normalMapType=THREE.ObjectSpaceNormalMap;
 return {scene,rows,dispose:()=>{[no,yes,grouped].forEach(g=>g.dispose());rows.forEach(r=>{r.material.dispose();r.texture.dispose();});}};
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
test('explicit normal derived export staging: signed pixels, mixed tangent conservative, A0/B/A1 exact logical and legacy raw',async()=>{
 check(process.cwd()===ROOT&&realpathSync(ROOT)===ROOT&&sameInventory(),'exact private source1258 normal');
 check(sha(readFileSync(sourceExporter()))===EXPORTER_SHA,'exact r185 writer');verifyBackend(ROOT);
 const out=env('FP_OPAQUE_STAGING_WITNESS_OUT');check(out===output&&!existsSync(out),'fresh output');mkdirSync(out);
 const receipt:any={terminal:'HOLD',scope:'public normal sign-bake synthetic only, not HIBIKI/native/browser/renderer',sourceInventory:inventory(ROOT),arms:[],rendererAdmission:false,videoAdmission:false,packageAdmission:false};
 const save=()=>writeFileSync(join(out,'receipt.json'),JSON.stringify(receipt,null,2)+'\n');save();
 C=req('@napi-rs/canvas');const restore=install();let active:ReturnType<typeof createGlbExportStaging>|null=null;
 try{
  await backendWitness();await encodeTail;resetEncoder();const caps:any={};const evidence:any={};
  for(const arm of ['A0','B','A1']){
    const f=fixture();
    try{
     const stage=createGlbExportStaging(f.scene,createLevelPresentationState(),{generator:'floorplan v3.0',units:'meters',scope:'source-certified-normal-synthetic'});active=stage;
     const makeRows=(s:typeof stage)=>f.rows.map(r=>{const m=[...s.materials].find(x=>x.name===r.name) as THREE.MeshStandardMaterial;const t=m.normalMap!;return {r,m,t,s:snapshot(t),original:snapshot(r.texture),scale:m.normalScale,xy:m.normalScale.toArray(),originalScale:r.material.normalScale,originalXY:r.material.normalScale.toArray(),type:m.normalMapType};});
     let before=makeRows(stage);
     if(arm==='B'){
       const defaults=stageOpaqueExportImages(stage,actualCanvasBackend,()=>true,{sourceCertifiedMipBaseSharing:true,sourceCertifiedOneMrPacking:true});expect(defaults.report.normalDerived).toBe(0);expect(defaults.report.normalUntouched).toBe(9);defaults.staging.dispose();active=null;
       const next=createGlbExportStaging(f.scene,createLevelPresentationState(),{generator:'floorplan v3.0',units:'meters',scope:'source-certified-normal-synthetic'});active=next;
       before=makeRows(next);
       const result=stageOpaqueExportImages(next,actualCanvasBackend,t=>before.some(r=>r.t===t&&r.r.name!=='source-refused'),{sourceCertifiedMipBaseSharing:true,sourceCertifiedNormalBake:true});active=result.staging;evidence.report=result.report;
       for(const q of before){
         exactSource(q.s);exactSource(q.original);expect(q.m.normalScale).toBe(q.scale);
         expect(q.r.material.normalScale).toBe(q.originalScale);expect(q.r.material.normalScale.toArray()).toEqual(q.originalXY);
         expect(q.m.normalMapType).toBe(q.type);
         if(!q.r.positive){expect(q.m.normalMap).toBe(q.t);expect(q.m.normalScale.toArray()).toEqual(q.xy);continue;}
         const t=q.m.normalMap!;expect(t).not.toBe(q.t);expect(t.source).not.toBe(q.t.source);expect(t.name).toBe(q.t.name);
         const a=(q.t.image as any).getContext('2d').getImageData(0,0,q.t.image.width,q.t.image.height).data;
         const b=(t.image as any).getContext('2d').getImageData(0,0,t.image.width,t.image.height).data;
         const expected=Uint8Array.from(a);const [x,y]=q.xy,fx=x<0,fy=q.r.tangent?y<0:y>0;
         for(let i=0;i<expected.length;i+=4){if(fx)expected[i]=255-expected[i];if(fy)expected[i+1]=255-expected[i+1];}
         expect(sha(b)).toBe(sha(expected));expect(t.mipmaps).not.toBe(q.t.mipmaps);expect(t.mipmaps.every((l,i)=>l===q.t.mipmaps[i])).toBe(true);
         expect([t.generateMipmaps,t.minFilter,t.magFilter,t.wrapS,t.wrapT,t.flipY,t.colorSpace,t.channel,t.anisotropy,t.repeat.toArray(),t.offset.toArray(),t.rotation]).toEqual(q.s.flags);
         expect(q.m.normalScale.toArray()).toEqual([Math.abs(x),q.r.tangent?Math.abs(y):-Math.abs(y)]);
       }
       const material=(n:string)=>before.find(x=>x.r.name===n)!.m;
       expect(material('xy-no').normalMap).not.toBe(material('xy-yes').normalMap);
       expect(material('xy-no').normalMap!.source).toBe(material('xy-yes').normalMap!.source);
       expect(material('y-no').normalMap!).not.toBe(material('y-yes').normalMap!);
       expect(material('y-no').normalMap!.source).toBe(material('y-yes').normalMap!.source);
       expect(material('xy-no').normalMap!.source).not.toBe(material('y-no').normalMap!.source);
       expect(result.report.normalDerived).toBe(4);expect(result.report.normalRejected).toBe(4);expect(result.report.normalMixedTangent).toBe(1);expect(result.report.normalUntouched).toBe(5);
       evidence.originalTextureBeforeExportExact=true;evidence.sourceMaterialBeforeExportExact=true;
     }
     const raw=Buffer.from(await(await exportGlbFromStaging(active!)).arrayBuffer());active=null;await encodeTail;
     for(const q of before){
       exactSource(q.s,arm==='B'&&q.r.positive);exactSource(q.original);
       expect(q.m.normalMap).toBe(q.t);expect(q.m.normalScale).toBe(q.scale);expect(q.m.normalScale.toArray()).toEqual(q.xy);
       expect(q.r.material.normalScale).toBe(q.originalScale);expect(q.r.material.normalScale.toArray()).toEqual(q.originalXY);expect(q.m.normalMapType).toBe(q.type);
     }
     const queue=queueReceipt(),semantics=await logical(raw);caps[arm]={raw,queue,semantics};
     writeFileSync(join(out,arm+'.glb'),raw,{flag:'wx'});receipt.arms.push({arm,sha256:sha(raw),bytes:raw.length,queue,images:semantics.imageCount,logicalTextures:semantics.logicalCount});save();
     expect(queue.maxActive).toBe(1);expect(queue.rejected).toBe(0);resetEncoder();
    }finally{active?.dispose();active=null;f.dispose();}
  }
  const a=caps.A0,b=caps.B,a1=caps.A1;expect(a.raw.equals(a1.raw)).toBe(true);
  const {imageCount:ia,...xa}=a.semantics,{imageCount:ib,...xb}=b.semantics;
  expect(xa).toEqual(xb);expect(ia).toBe(10);expect(ib).toBe(8);expect(a.queue.enqueued).toBe(10);expect(b.queue.enqueued).toBe(8);
  check(sameInventory(),'source unchanged');receipt.evidence=evidence;receipt.legacyA0A1RawExact=true;receipt.logicalExact=true;receipt.terminal='PUBLIC_NORMAL_SIGN_BAKE_SYNTHETIC_LOGICAL_EXACT_ONLY';save();
 }catch(e){receipt.error=String(e);save();throw e;}
 finally{await encodeTail;active?.dispose();restore();}
},120000);
