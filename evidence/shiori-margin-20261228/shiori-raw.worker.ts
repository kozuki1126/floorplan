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
function fixtureRows(root:THREE.Group,doc:any,assets:Map<string,any>){
 const imported=root.children.filter(n=>n.name.startsWith('Imported_')&&n.visible);
 check(imported.length===doc.fixtures.length,'fixture native root count');
 const seen=new Set<string>();
 return imported.map(n=>{
  const u=n.userData,id=u.selectableId,f=doc.fixtures.find((v:any)=>v.id===id),type=doc.fixtureTypes.find((v:any)=>v.id===f?.fixtureTypeId),a=assets.get(type?.assetModelId);
  check(f&&a&&!seen.has(id)&&u.importedAssetVerifiedSha256===a.sha&&u.importedAssetId===a.id&&u.importedAssetVerifiedLod==='near'&&u.importedAssetUniformScaleMicrounits===1000000&&u.levelId===f.levelId,'fixture exact import evidence '+id);seen.add(id);
  const bb=new THREE.Box3().setFromObject(n),dims=bb.getSize(new THREE.Vector3()).toArray();
  check(dims.every(v=>Number.isFinite(v)&&v>0),'fixture visible bounds '+id);
  return {id,asset:a.id,sha:a.sha,levelId:f.levelId,sourceMm:u.importedAssetSourceSizeMm,targetMm:u.importedAssetTargetEnvelopeMm,fittedMm:u.importedAssetFittedSizeMm,sourceBoundsMm:u.importedAssetSourceBoundsMm,worldAabbM:{min:bb.min.toArray(),max:bb.max.toArray()},worldAabbSizeM:dims,position:n.position.toArray(),rotationY:n.rotation.y,authored:{x:f.x,y:f.y,width:f.width,depth:f.depth,height:f.height,rotation:f.rotation},triangleCount:u.importedAssetRenderedTriangleCount};
 }).sort((a,b)=>a.id.localeCompare(b.id));
}
async function summary(raw:Buffer){
 const {j,view,images}=await imageAudit(raw);
 const primitiveData=j.meshes?.flatMap((m:any)=>m.primitives)??[];
 const accessors=(j.accessors??[]).map((a:any)=>({type:a.type,componentType:a.componentType,count:a.count,min:a.min,max:a.max,byteOffset:a.byteOffset??0,viewSha:a.bufferView!==undefined?sha(view(a.bufferView)):null,sparse:a.sparse??null}));
 const nodes=(j.nodes??[]).map((n:any)=>({name:n.name,children:n.children,translation:n.translation,rotation:n.rotation,scale:n.scale,matrix:n.matrix,mesh:n.mesh,extras:n.extras}));
 const materialRows=(j.materials??[]).map((m:any)=>({sha:sha(JSON.stringify(m)),material:m}));
 return {fileSha:sha(raw),size:raw.length,nodes:nodes.length,meshes:j.meshes?.length??0,primitives:primitiveData.length,accessors:accessors.length,materialCount:materialRows.length,imageCount:images.length,accessorFingerprint:sha(JSON.stringify(accessors)),nodeFingerprint:sha(JSON.stringify(nodes)),materialFingerprint:sha(JSON.stringify(materialRows)),images,materials:materialRows,nodeRows:nodes,asset:j.asset,rawMetadata:nodes.find((n:any)=>n.name==='Floorplan_DetailedExportModel')?.extras??null};
}

// HIBIKI independent first raw discovery; no change to existing admissions.
const HIBIKI={
  "projectId": "fictional-retail-shiori-margin-20261228",
  "version": 4,
  "registeredCeilingIds": [],
  "assets": [
    {
      "id": "builtin-ikea-billy-80-202-0.1.1-near-67f8b22806f2",
      "sha": "67f8b22806f2d2907e3d4c1c7594a4f14dfc5025f8c5f6adc9d20cb68cf8abf0",
      "size": 99820,
      "triangles": 2100,
      "file": "src/assets/builtin/ikea-billy-80-202-v0.1.1-near.glb"
    },
    {
      "id": "builtin-ikea-kallax-20351884-white-upright-0.1.0-near-60439b0b8e0f",
      "sha": "60439b0b8e0faa1c2d0f6d8ae9be3368fd21a942ffcbcd12d97dc321e2af574b",
      "size": 76888,
      "triangles": 1564,
      "file": "src/assets/builtin/ikea-kallax-20351884-white-upright-v0.1.0-near.glb"
    },
    {
      "id": "builtin-ikea-norden-70422394-white-one-leaf-0.1.1-near-79ee08f23fcf",
      "sha": "79ee08f23fcfcc62286af46b508a9d78ce02db5b17e9eec0ca58b32f1ccbba52",
      "size": 154192,
      "triangles": 3096,
      "file": "src/assets/builtin/ikea-norden-70422394-white-one-leaf-v0.1.1-near.glb"
    },
    {
      "id": "builtin-okamura-6h75lg-za75-single1240-0.1.1-near-83fa38b5e530",
      "sha": "83fa38b5e5305c686e83dc7d65e32c2f3cfdd4ce1da8811864c5796d55361b3f",
      "size": 69104,
      "triangles": 1212,
      "file": "src/assets/builtin/okamura-6h75lg-za75-single1240-v0.1.1-near.glb"
    },
    {
      "id": "builtin-storeexpress-61-778-61-2-black-net-basket-three-tier-0.1.2-near-a0a66e89ded6",
      "sha": "a0a66e89ded6a9fb079bd9472cf7575f27f7abea04fca525dc9bfc9dd6365c96",
      "size": 484000,
      "triangles": 10568,
      "file": "src/assets/builtin/storeexpress-61-778-61-2-black-net-basket-three-tier-v0.1.2-near.glb"
    },
    {
      "id": "builtin-storeexpress-61-830-18-1-white-smalltop-open-h1100-0.1.0-near-aa53d4ee1900",
      "sha": "aa53d4ee19006db63b0d1ab9a1fcb8885e37ad247847f936833ec7d4a878e7f2",
      "size": 85952,
      "triangles": 1832,
      "file": "src/assets/builtin/storeexpress-61-830-18-1-white-smalltop-open-h1100-v0.1.0-near.glb"
    },
    {
      "id": "builtin-storeexpress-lateral-showcase-90-180-0.1.2-near-4b867f20384e",
      "sha": "4b867f20384e4611899b4cbc6d66217d600c5bc9ece6114648d677019e8590c2",
      "size": 299048,
      "triangles": 4072,
      "file": "src/assets/builtin/storeexpress-61-830-39-2-v0.1.2-near.glb"
    }
  ],
  "fixtures": [
    {
      "id": "fixture-fictional-retail-shiori-margin-20261228-stock-1",
      "assetId": "builtin-okamura-6h75lg-za75-single1240-0.1.1-near-83fa38b5e530",
      "assetSha": "83fa38b5e5305c686e83dc7d65e32c2f3cfdd4ce1da8811864c5796d55361b3f",
      "levelId": "level_ground",
      "rawTriangles": 1212
    },
    {
      "id": "fixture-fictional-retail-shiori-margin-20261228-stock-2",
      "assetId": "builtin-okamura-6h75lg-za75-single1240-0.1.1-near-83fa38b5e530",
      "assetSha": "83fa38b5e5305c686e83dc7d65e32c2f3cfdd4ce1da8811864c5796d55361b3f",
      "levelId": "level_ground",
      "rawTriangles": 1212
    },
    {
      "id": "fixture-fictional-retail-shiori-margin-20261228-packing-table",
      "assetId": "builtin-ikea-norden-70422394-white-one-leaf-0.1.1-near-79ee08f23fcf",
      "assetSha": "79ee08f23fcfcc62286af46b508a9d78ce02db5b17e9eec0ca58b32f1ccbba52",
      "levelId": "level_ground",
      "rawTriangles": 3096
    },
    {
      "id": "fixture-fictional-retail-shiori-margin-20261228-books-left-1",
      "assetId": "builtin-ikea-billy-80-202-0.1.1-near-67f8b22806f2",
      "assetSha": "67f8b22806f2d2907e3d4c1c7594a4f14dfc5025f8c5f6adc9d20cb68cf8abf0",
      "levelId": "level_ground",
      "rawTriangles": 2100
    },
    {
      "id": "fixture-fictional-retail-shiori-margin-20261228-books-left-2",
      "assetId": "builtin-ikea-billy-80-202-0.1.1-near-67f8b22806f2",
      "assetSha": "67f8b22806f2d2907e3d4c1c7594a4f14dfc5025f8c5f6adc9d20cb68cf8abf0",
      "levelId": "level_ground",
      "rawTriangles": 2100
    },
    {
      "id": "fixture-fictional-retail-shiori-margin-20261228-books-left-3",
      "assetId": "builtin-ikea-billy-80-202-0.1.1-near-67f8b22806f2",
      "assetSha": "67f8b22806f2d2907e3d4c1c7594a4f14dfc5025f8c5f6adc9d20cb68cf8abf0",
      "levelId": "level_ground",
      "rawTriangles": 2100
    },
    {
      "id": "fixture-fictional-retail-shiori-margin-20261228-books-left-4",
      "assetId": "builtin-ikea-billy-80-202-0.1.1-near-67f8b22806f2",
      "assetSha": "67f8b22806f2d2907e3d4c1c7594a4f14dfc5025f8c5f6adc9d20cb68cf8abf0",
      "levelId": "level_ground",
      "rawTriangles": 2100
    },
    {
      "id": "fixture-fictional-retail-shiori-margin-20261228-stationery-right-1",
      "assetId": "builtin-ikea-kallax-20351884-white-upright-0.1.0-near-60439b0b8e0f",
      "assetSha": "60439b0b8e0faa1c2d0f6d8ae9be3368fd21a942ffcbcd12d97dc321e2af574b",
      "levelId": "level_ground",
      "rawTriangles": 1564
    },
    {
      "id": "fixture-fictional-retail-shiori-margin-20261228-stationery-right-2",
      "assetId": "builtin-ikea-kallax-20351884-white-upright-0.1.0-near-60439b0b8e0f",
      "assetSha": "60439b0b8e0faa1c2d0f6d8ae9be3368fd21a942ffcbcd12d97dc321e2af574b",
      "levelId": "level_ground",
      "rawTriangles": 1564
    },
    {
      "id": "fixture-fictional-retail-shiori-margin-20261228-pen-case",
      "assetId": "builtin-storeexpress-lateral-showcase-90-180-0.1.2-near-4b867f20384e",
      "assetSha": "4b867f20384e4611899b4cbc6d66217d600c5bc9ece6114648d677019e8590c2",
      "levelId": "level_ground",
      "rawTriangles": 4072
    },
    {
      "id": "fixture-fictional-retail-shiori-margin-20261228-books-right",
      "assetId": "builtin-ikea-billy-80-202-0.1.1-near-67f8b22806f2",
      "assetSha": "67f8b22806f2d2907e3d4c1c7594a4f14dfc5025f8c5f6adc9d20cb68cf8abf0",
      "levelId": "level_ground",
      "rawTriangles": 2100
    },
    {
      "id": "fixture-fictional-retail-shiori-margin-20261228-new-books-table",
      "assetId": "builtin-ikea-norden-70422394-white-one-leaf-0.1.1-near-79ee08f23fcf",
      "assetSha": "79ee08f23fcfcc62286af46b508a9d78ce02db5b17e9eec0ca58b32f1ccbba52",
      "levelId": "level_ground",
      "rawTriangles": 3096
    },
    {
      "id": "fixture-fictional-retail-shiori-margin-20261228-stationery-table",
      "assetId": "builtin-ikea-norden-70422394-white-one-leaf-0.1.1-near-79ee08f23fcf",
      "assetSha": "79ee08f23fcfcc62286af46b508a9d78ce02db5b17e9eec0ca58b32f1ccbba52",
      "levelId": "level_ground",
      "rawTriangles": 3096
    },
    {
      "id": "fixture-fictional-retail-shiori-margin-20261228-checkout",
      "assetId": "builtin-storeexpress-61-830-18-1-white-smalltop-open-h1100-0.1.0-near-aa53d4ee1900",
      "assetSha": "aa53d4ee19006db63b0d1ab9a1fcb8885e37ad247847f936833ec7d4a878e7f2",
      "levelId": "level_ground",
      "rawTriangles": 1832
    },
    {
      "id": "fixture-fictional-retail-shiori-margin-20261228-small-items",
      "assetId": "builtin-storeexpress-61-778-61-2-black-net-basket-three-tier-0.1.2-near-a0a66e89ded6",
      "assetSha": "a0a66e89ded6a9fb079bd9472cf7575f27f7abea04fca525dc9bfc9dd6365c96",
      "levelId": "level_ground",
      "rawTriangles": 10568
    }
  ],
  "openingIds": [
    "opening-fictional-retail-shiori-margin-20261228-glass-left",
    "opening-fictional-retail-shiori-margin-20261228-glass-right",
    "opening-fictional-retail-shiori-margin-20261228-main-entry",
    "opening-fictional-retail-shiori-margin-20261228-receiving-door",
    "opening-fictional-retail-shiori-margin-20261228-stock-door"
  ],
  "rawTriangles": 41812
};
const ROOT='/tmp/offline-cg-source-package-shiori-1255';
const NATIVE_SHA='19af52d43eafdd823fb705c86f57bf4bd0a8bde8314811933e0cb625a7f526bc';
const SOURCE_SHA='f128aef2c3f0b6df2e03bab15e7899454b630177875e9ac5304a76b509d0d1eb';
const exact=(a:any,b:any)=>JSON.stringify(a)===JSON.stringify(b);
const close=(a:number,b:number,t=0.0001)=>Number.isFinite(a)&&Math.abs(a-b)<=t;
test('SHIORI & MARGIN specialty store first source raw only',async()=>{
 const mp=env('FP_SHIORI_MANIFEST'),mh=env('FP_SHIORI_MANIFEST_SHA'),out=env('FP_SHIORI_OUT');
 check(process.cwd()===ROOT&&realpathSync(ROOT)===ROOT,'private exact root');
 const rawM=readPinned(mp,mh,65536),m=JSON.parse(rawM.toString('utf8'));
 check(rawM.equals(Buffer.from(JSON.stringify(m,null,2)+'\n'))&&m.schemaVersion===1&&m.scope==='shiori-original-first-raw-only'&&m.sourceRoot===ROOT&&m.sourceSha===SOURCE_SHA&&m.nativeSha===NATIVE_SHA,'manifest identity');
 check(m.outputDir===out&&dirname(out)==='/tmp'&&out==='/tmp/shiori-1255-A-raw'&&!existsSync(out),'fresh exact output');
 const receipt:any={terminal:'HOLD',scope:'SHIORI first source raw only; no browser/renderer/video/package admission',rendererAdmission:false,videoAdmission:false,packageAdmission:false};
 mkdirSync(out);const rec=()=>writeFileSync(join(out,'receipt.json'),JSON.stringify(receipt,null,2)+'\n');rec();
 let restore:undefined|(()=>void),scene:Awaited<ReturnType<typeof createDetailedExportScene>>|undefined;
 try{
  receipt.sourceInventory=verifySource(ROOT);check(receipt.sourceInventory.files===1255&&receipt.sourceInventory.sha256===SOURCE_SHA,'source inventory exact');
  receipt.backend=verifyBackend(ROOT);readPinned(join(ROOT,'scripts/offline-cg/shioriRetail.worker.ts'),m.workerSha,65536);readPinned(join(ROOT,'scripts/offline-cg/vitest.shiori-retail.config.ts'),m.configSha,65536);
  const raw=readPinned(m.native,NATIVE_SHA,2*1024*1024);receipt.nativeSha=sha(raw);receipt.rawRoster=checkNativeRoster(raw,HIBIKI);
  const doc=parseDocument(raw.toString('utf8'));check(doc&&doc.version===4,'actual native parse');if(!doc)throw Error('native parse');
  check(exact(parseDocument(JSON.stringify(doc)),doc),'parse twice exact');
  check(doc.project.id===HIBIKI.projectId&&doc.project.frontage===7.2&&doc.project.depth===9.6&&doc.project.ceilingHeight===2.8&&doc.fixtures.length===15&&doc.assets.length===7&&doc.walls.length===5&&doc.openings.length===5&&doc.zones.length===6&&doc.ceilings.length===0&&doc.levels.length===1&&!doc.project.planningReference&&!doc.project.tenantContext,'exact original imported roster');
  const canonical=walkthroughSourceCanonicalV1(doc);check(canonical!==null,'canonical source');
  receipt.canonicalSha=sha(canonical!);writeFileSync(join(out,'canonical-source.json'),canonical!,{flag:'wx'});writeFileSync(join(out,'parsed-source.json'),JSON.stringify(doc),{flag:'wx'});
  const before=JSON.stringify(doc),requests=fixtureImportRequestsForLod('detailed',doc.fixtures,doc.fixtureTypes,doc.assets);check(requests.length===15&&requests.every(r=>r.asset?.storageKey.startsWith('builtin:')),'all15 native requests');
  C=req('@napi-rs/canvas');restore=install();receipt.syntheticTextureWitness=await backendWitness();await encodeTail;check(encoderActive===0&&encoderRejected===0,'synthetic queue drain');encoderMaxActive=encoderEnqueued=encoderResolved=encoderRejected=encodedRgbaBudget=0;encodeTail=Promise.resolve();rec();
  const assets=new Map<string,any>();
  for(const request of requests){const a=request.asset!;if(assets.has(a.id))continue;const e=HIBIKI.assets.find(x=>x.id===a.id);check(e,'exact independent raw asset');if(!e)throw Error('unknown asset');const b=await getBuiltinAssetBlob(a.storageKey);check(b&&b.size===e.size&&b.size===a.byteLength,'builtin size');const bytes=await b!.arrayBuffer(),v=await authenticateVerifiedNativeAsset(bytes);check(v&&v.sha256===e.sha&&v.sha256===sha(new Uint8Array(bytes))&&v.lod==='near'&&a.storageKey.endsWith(v.sha256.slice(0,12)),'builtin certified near exact');const j=structural(Buffer.from(bytes)).j;check((j.images??[]).length===0&&(j.textures??[]).length===0,'source asset texture-free prior audit');assets.set(a.id,{id:a.id,sha:e.sha,bytes,size:e.size});}
  check(assets.size===7,'all7 source assets');receipt.assetRoster=[...assets.values()].map(({bytes,...a})=>a);rec();
  tracePath=join(out,'trace.jsonl');receipt.stage='before-detailed-scene';rec();trace('shiori:scene:before');
  scene=await createDetailedExportScene({project:doc.project,levels:doc.levels,verticalConnections:doc.verticalConnections,activeLevelId:'level_ground',zones:doc.zones,fixtures:doc.fixtures,fixtureTypes:doc.fixtureTypes,obstacles:doc.obstacles,walls:doc.walls,openings:doc.openings,ceilings:doc.ceilings,materials:doc.materials,assets:doc.assets,viewSettings:doc.viewSettings,cgOptions:{ceilingPolicy:'include-registered'},maxAnisotropy:1,loadGltfScene:async a=>{const entry=assets.get(a.id);check(entry,'unadmitted asset');return parseImportedGltfBuffer(entry.bytes.slice(0));}});
  check(scene.importedCount===15&&!scene.failedImports&&!scene.cancelled&&scene.cgEvidence,'all15 detailed source imported');
  const rows=fixtureRows(scene.root,doc,assets);receipt.fixtureRows=rows;
  check(rows.reduce((n,r)=>n+r.triangleCount,0)===HIBIKI.rawTriangles,'actual source triangles 41812');
  for(const row of rows){const f=doc.fixtures.find(x=>x.id===row.id),e=HIBIKI.fixtures.find(x=>x.id===row.id);check(f&&e&&row.triangleCount===e.rawTriangles&&row.sha===e.assetSha,'fixture identity/triangles');if(!f)throw Error('missing fixture');const swap=f.rotation%180!==0,rw=swap?f.depth:f.width,rd=swap?f.width:f.depth,cx=f.x+f.width/2,cy=f.y+f.depth/2;const plan=[row.worldAabbM.min[0]+3.6,row.worldAabbM.min[2]+4.8,row.worldAabbM.max[0]+3.6,row.worldAabbM.max[2]+4.8];check(plan.every((v,i)=>close(v,[cx-rw/2,cy-rd/2,cx+rw/2,cy+rd/2][i]))&&close(row.worldAabbM.min[1],0)&&close(row.worldAabbM.max[1],f.height)&&close(row.rotationY,-f.rotation*Math.PI/180,1e-9),'0.1mm native fixture AABB '+row.id);}
  receipt.cgEvidence=scene.cgEvidence;check(scene.cgEvidence!.passiveCeiling===undefined,'zero registered ceiling source');receipt.stage='before-staging';rec();
  const staging=createGlbExportStaging(scene.root,createLevelPresentationState(),{generator:'floorplan v3.0',units:'meters',projectName:doc.project.name,storeType:doc.project.storeType,exportQuality:'detailed',importedFixtureCount:scene.importedCount,cgExport:scene.cgEvidence});
  const result=await exportGlbFromStaging(staging);check(result.type==='model/gltf-binary'&&result.size<=MAX_GLB_BYTES,'GLB cap unchanged');const output=Buffer.from(await result.arrayBuffer());writeFileSync(join(out,'offline-diagnostic.glb'),output,{flag:'wx'});receipt.stage='raw-written-before-audit';rec();
  receipt.output=await summary(output);const {j}=structural(output),nodes=j.nodes??[],roots=nodes.filter((n:any)=>n.name==='Floorplan_DetailedExportModel');
  check(roots.length===1&&roots[0].extras?.importedFixtureCount===15&&roots[0].extras?.cgExport?.ceilingPolicy==='include-registered'&&exact(roots[0].extras.cgExport.includedCeilingIds,[]),'raw root exact');
  const rawFixtures=nodes.filter((n:any)=>n.extras?.importedAssetVerifiedSha256!==undefined);
  check(rawFixtures.length===15&&new Set(rawFixtures.map((n:any)=>n.extras.selectableId )).size===15,'raw imported roster exact');
  for(const n of rawFixtures){const u=n.extras,r=rows.find(r=>r.id===u.selectableId);check(r&&u.importedAssetId===r.asset&&u.importedAssetVerifiedSha256===r.sha&&u.importedAssetVerifiedLod==='near'&&u.importedAssetUniformScaleMicrounits===1000000&&u.levelId==='level_ground'&&u.importedAssetRenderedTriangleCount===r.triangleCount,'raw source identity');check(Array.isArray(n.matrix)&&n.matrix.length===16&&n.matrix.every(Number.isFinite),'raw matrix');if(!r)throw Error('missing raw fixture');const t=new THREE.Matrix4().compose(new THREE.Vector3(...r.position),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),r.rotationY),new THREE.Vector3(1,1,1));check(n.matrix.every((v:number,i:number)=>close(v,t.elements[i],1e-7)),'raw transform');}
  const openings=nodes.filter((n:any)=>n.extras?.selectableType==='opening'&&n.mesh===undefined).map((n:any)=>n.extras.selectableId).sort();
  check(exact(openings,HIBIKI.openingIds),'all five authored opening groups once');
  const proxies=nodes.filter((n:any)=>n.name?.startsWith('Fixture_')&&!n.name.startsWith('Fixture_ContactShadow')&&n.extras?.selectableType==='fixture'&&!n.extras?.importedAssetVerifiedSha256);check(proxies.length===0,'no fixture proxy');
  check(nodes.filter((n:any)=>n.extras?.selectableType==='ceiling').length===0,'no invented authored ceiling');
  receipt.rawRoles={fixtureRoots:rawFixtures.length,openingGroups:openings,proxyCount:proxies.length,ceilingCount:0};await encodeTail;receipt.serializedEncoder={...queueReceipt(),encodedRgbaBudget};rec();
  check(receipt.output.imageCount>0&&receipt.serializedEncoder.maxActive===1&&receipt.serializedEncoder.active===0&&receipt.serializedEncoder.rejected===0&&receipt.serializedEncoder.enqueued===receipt.serializedEncoder.resolved,'real nonempty images serialized');
  check(JSON.stringify(doc)===before&&sha(readFileSync(m.native))===NATIVE_SHA&&verifySource(ROOT).sha256===SOURCE_SHA,'source unchanged');
  receipt.terminal='SHIORI_RETAIL_A_RAW_DIAGNOSTIC_ONLY';receipt.stage='raw-discovery-complete';rec();
 }catch(e){receipt.error=String(e);rec();throw e;}finally{scene?.dispose();restore?.();tracePath=null;}
},120000);
