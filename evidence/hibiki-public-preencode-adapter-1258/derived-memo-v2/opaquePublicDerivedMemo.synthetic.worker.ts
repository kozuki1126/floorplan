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
const EXPORTER_SHA='318c588c527d03528a60610a4fc420018375a5c1bcf520e48f3666c5bc28d90d';
const sourceExporter=()=>req.resolve('three/examples/jsm/exporters/GLTFExporter.js');
const exact=(a:any,b:any)=>JSON.stringify(a)===JSON.stringify(b);
function resetEncoder(){
 check(encoderActive===0&&encoderRejected===0,'encoder drained');
 encoderMaxActive=encoderEnqueued=encoderResolved=encoderRejected=encodedRgbaBudget=0;encodeTail=Promise.resolve();
}
import {installRgba8MipChain} from '../../src/lib/textureMipChain';
import {createProceduralMaterialTextureSet} from '../../src/lib/proceduralMaterialMaps';
const CURRENT='dd652a043312e8ffdfcc650f24ca39b6a61ac4fc7a80901e00ef5f56c6a28443', ROOT='/tmp/offline-cg-source-package-hibiki-public-memo-v2-1258';
const output='/tmp/hibiki-public-memo-v2-1258-synthetic';
const backend:ExportOpaqueCanvasBackend={
 isVerifiedCanvas:(x:unknown):x is HTMLCanvasElement|OffscreenCanvas=>x instanceof C.CanvasElement,
 readRgba:(canvas)=>{const p=(canvas as any).getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;return p instanceof Uint8ClampedArray?p:null;},
 createRgba:(w,h,bytes)=>{const canvas=actualCanvas(w,h),ctx=canvas.getContext('2d'),im=ctx.createImageData(w,h);im.data.set(bytes);ctx.putImageData(im,0,0);return canvas;},
};
function baseCopy(t:THREE.DataTexture,filter:'linear-data'|'tangent-normal'){
 const x=t.image as {data:Uint8Array;width:number;height:number};t.source=new THREE.Source({data:x.data.slice(),width:x.width,height:x.height});return installRgba8MipChain(t,filter,true);
}
function fixture(){
 const scene=new THREE.Group(),g=new THREE.BoxGeometry(.5,.5,.5),mats:THREE.MeshStandardMaterial[]=[];
 const rough=baseCopy(createArchitecturalRoughnessTexture('eggshell',16),'linear-data');
 const normal=baseCopy(createArchitecturalNormalTexture('eggshell',16),'tangent-normal');
 const p=createProceduralMaterialTextureSet('brushed-metal',{size:16});const metal=baseCopy(p.metalness,'linear-data');
 const rgba=(metal.image as any).data as Uint8Array;check(rgba.some((v,i)=>i%4===0&&(v!==rgba[i+1]||v!==rgba[i+2])),'non-grayscale metal negative memo');
 function add(name:string,roughMap:THREE.Texture|null,metalMap:THREE.Texture|null,normalMap:THREE.Texture|null,x:number){
  const m=new THREE.MeshStandardMaterial({roughnessMap:roughMap,metalnessMap:metalMap,normalMap,roughness:.65,metalness:.15});m.name=name;m.normalScale.set(x,.6);
  const n=new THREE.Mesh(g,m);n.name='node-'+name;n.position.x=mats.length;scene.add(n);mats.push(m);
 }
 for(let i=0;i<4;i++)add('repeated-'+i,rough,null,normal,-.5);
 for(let i=0;i<2;i++)add('non-gray-'+i,null,metal,null,1);
 for(let i=0;i<2;i++)add('other-sign-'+i,null,null,normal,.8);
 return {scene,mats,dispose:()=>{g.dispose();mats.forEach(m=>m.dispose());[rough,normal,metal,p.albedo,p.normal].forEach(t=>t.dispose());}};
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


function rgba(t:THREE.Texture){const a=t.image as any;return t instanceof THREE.DataTexture?a.data:a.getContext('2d').getImageData(0,0,a.width,a.height).data;}
function snap(t:THREE.Texture){return {t,source:t.source,version:t.source.version,textureVersion:t.version,image:t.image,base:sha(rgba(t)),mips:t.mipmaps,levels:t.mipmaps.map(l=>({l,d:l.data,sha:sha(l.data as Uint8Array)})),metadata:JSON.stringify(t.userData)};}
function verify(s:ReturnType<typeof snap>,versions=true){const t=s.t;expect(t.source).toBe(s.source);if(versions){expect(t.source.version).toBe(s.version);expect(t.version).toBe(s.textureVersion);}expect(t.image).toBe(s.image);expect(sha(rgba(t))).toBe(s.base);expect(t.mipmaps).toBe(s.mips);expect(t.mipmaps.length).toBe(s.levels.length);expect(JSON.stringify(t.userData)).toBe(s.metadata);s.levels.forEach((l,i)=>{expect(t.mipmaps[i]).toBe(l.l);expect(t.mipmaps[i].data).toBe(l.d);expect(sha(t.mipmaps[i].data as Uint8Array)).toBe(l.sha);});}
const options={sourceCertifiedMipBaseSharing:true,sourceCertifiedOneMrPacking:true,sourceCertifiedNormalBake:true,sourceCertifiedDerivedMemo:true};
function sameInventory(){const i=inventory(ROOT);return i.files===1258&&i.sha256===CURRENT;}
function rows(stage:ReturnType<typeof createGlbExportStaging>){return [...stage.materials].map(m=>{const p=m as THREE.MeshStandardMaterial;return {m:p,normal:p.normalMap,rough:p.roughnessMap,metal:p.metalnessMap,xy:p.normalScale.toArray(),scale:p.normalScale,source:[p.normalMap,p.roughnessMap,p.metalnessMap].filter((t):t is THREE.Texture=>!!t).map(snap)};});}
function restored(r:ReturnType<typeof rows>,versions=true){for(const q of r){expect(q.m.normalMap).toBe(q.normal);expect(q.m.roughnessMap).toBe(q.rough);expect(q.m.metalnessMap).toBe(q.metal);expect(q.m.normalScale).toBe(q.scale);expect(q.m.normalScale.toArray()).toEqual(q.xy);q.source.forEach(t=>verify(t,versions));}}
test('public derived memo exact repeated source lease, normal sign separation and non-gray no memo; real A0/B/A1 and atomic stale negative',async()=>{
 check(process.cwd()===ROOT&&realpathSync(ROOT)===ROOT&&sameInventory(),'exact private source1258 memo');verifyBackend(ROOT);
 check(sha(readFileSync(sourceExporter()))===EXPORTER_SHA,'exact r185 writer');
 const out=env('FP_OPAQUE_STAGING_WITNESS_OUT');check(out===output&&!existsSync(out),'fresh output');mkdirSync(out);
 const receipt:any={terminal:'HOLD',scope:'public reversible derived memo synthetic only',sourceInventory:inventory(ROOT),arms:[],rendererAdmission:false,videoAdmission:false,packageAdmission:false};
 const save=()=>writeFileSync(join(out,'receipt.json'),JSON.stringify(receipt,null,2)+'\n');save();
 C=req('@napi-rs/canvas');const restore=install();let active:ReturnType<typeof createGlbExportStaging>|null=null;
 try{
  await backendWitness();await encodeTail;resetEncoder();const caps:any={};const evidence:any={};
  for(const arm of ['A0','B','A1']){
   const f=fixture();try{
    const s=createGlbExportStaging(f.scene,createLevelPresentationState(),{generator:'floorplan v3.0',units:'meters',scope:'derived-memo-synthetic'});active=s;const before=rows(s);
    if(arm==='B'){
     const result=stageOpaqueExportImages(s,backend,()=>true,options);active=result.staging;evidence.report=result.report;
     expect(result.report.derivedMemoHits).toBe(7);expect(result.report.derivedMemoProofs).toBe(3);expect(result.report.oneMrPacked).toBe(6);expect(result.report.normalDerived).toBe(6);
     for(const q of before){q.source.forEach(x=>verify(x));if(q.normal){expect(q.m.normalMap).not.toBe(q.normal);expect(q.m.normalScale).toBe(q.scale);expect(q.m.normalScale.x).toBe(Math.abs(q.xy[0]));expect(q.m.normalScale.y).toBe(-Math.abs(q.xy[1]));}
       if(q.rough||q.metal){expect(q.m.roughnessMap).toBe(q.m.metalnessMap);expect(q.m.roughnessMap).not.toBe(q.rough??q.metal);}}
     const n=(x:string)=>before.find(q=>q.m.name===x)!.m;
     expect(n('repeated-0').normalMap).not.toBe(n('repeated-1').normalMap);expect(n('repeated-0').normalMap!.source).toBe(n('repeated-1').normalMap!.source);
     expect(n('repeated-0').normalMap!.source).not.toBe(n('other-sign-0').normalMap!.source);
     expect(n('repeated-0').roughnessMap).not.toBe(n('repeated-1').roughnessMap);expect(n('repeated-0').roughnessMap!.source).toBe(n('repeated-1').roughnessMap!.source);
    }
    const raw=Buffer.from(await(await exportGlbFromStaging(active!)).arrayBuffer());active=null;await encodeTail;
    restored(before,arm==='B'); // legacy writer may increment the stage Source version during its clone
    const queue=queueReceipt(),semantics=await logical(raw);caps[arm]={raw,queue,semantics};
    writeFileSync(join(out,arm+'.glb'),raw,{flag:'wx'});receipt.arms.push({arm,sha256:sha(raw),bytes:raw.length,queue,images:semantics.imageCount,logicalTextures:semantics.logicalCount});save();
    expect(queue.maxActive).toBe(1);expect(queue.rejected).toBe(0);resetEncoder();
   }finally{active?.dispose();active=null;f.dispose();}
  }
  const a=caps.A0,b=caps.B,a1=caps.A1;expect(a.raw.equals(a1.raw)).toBe(true);const {imageCount:ia,...xa}=a.semantics,{imageCount:ib,...xb}=b.semantics;
  expect(xa).toEqual(xb);expect(ia).toBe(12);expect(ib).toBe(4);expect(a.queue.enqueued).toBe(12);expect(b.queue.enqueued).toBe(4);
  // Private synthetic adversarial source changes after first proof (same wrapper
  // identity). The adapter must throw before all stage patches. Restore original
  // deliberately touched test input independently; no actual native source change.
  for(const mode of ['version','base-pixel']){
   const f=fixture();try{
    const s=createGlbExportStaging(f.scene,createLevelPresentationState(),{});active=s;const before=rows(s),rep=before.find(q=>q.m.name==='repeated-0')!,target=rep.normal!;
    const canvas=target.image as any,ctx=canvas.getContext('2d'),old=ctx.getImageData(0,0,canvas.width,canvas.height);
    let touched=false,raised='';
    try{stageOpaqueExportImages(s,backend,t=>{
      if(!touched&&t===before.find(q=>q.m.name==='non-gray-0')!.metal){
        touched=true;
        if(mode==='version')target.source.needsUpdate=true;
        else{const changed=ctx.getImageData(0,0,canvas.width,canvas.height);changed.data[0]^=1;ctx.putImageData(changed,0,0);}
      }return true;
    },options);}catch(e){raised=String(e);}
    expect(touched).toBe(true);expect(raised).toMatch(/Opaque derived memo source (changed|proof changed|bytes changed)/);
    if(mode==='base-pixel')ctx.putImageData(old,0,0);
    restored(before,false);
    evidence[mode]={error:raised,noStageMutation:true};s.dispose();active=null;
   }finally{active?.dispose();active=null;f.dispose();}
  }
  check(sameInventory(),'source unchanged');receipt.evidence=evidence;receipt.legacyA0A1RawExact=true;receipt.logicalExact=true;receipt.terminal='PUBLIC_DERIVED_MEMO_SYNTHETIC_LOGICAL_EXACT_ONLY';save();
 }catch(e){receipt.error=String(e);save();throw e;}
 finally{await encodeTail;active?.dispose();restore();}
},120000);
