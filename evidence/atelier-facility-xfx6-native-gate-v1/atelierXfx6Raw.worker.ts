/**
 * Private diagnostic test runner only. Never add to application runtime.
 * Real Node/Skia Canvas2D, official source scene/import/staging/export.
 * Run in isolated exact-source copy, no browser/WebGL and no production admission.
 */
import {test,expect} from 'vitest';
import {inventory,SOURCE_INVENTORY,checkNativeRoster,readPinned,verifySource,verifyBackend,TOOL_PINS} from './contract.mjs';
import {deriveExteriorShellOwnership} from '../../src/lib/exteriorShellOwnership';
import {deriveFacadeDesign,facadeStoreyRoleForLevel} from '../../src/lib/facadeDesign';
import {deriveFacadeAssembly,facadeOpeningIntervalsFromPlans} from '../../src/lib/facadeAssembly';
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

const ORIGINAL_NATIVE_SHA='464a7b04ab0bf52c01ceee51754f0df447aa7769435de5c328759fb6e8ab4dc0', ORIGINAL_CANONICAL_SHA='e05fd22069eebdd71f63f327f55206bd3163447cd64b8d1b9b56335f6e1c92e4';
const ORIGINAL_ROSTER={
  "assets": [
    {
      "id": "builtin-first-comabo-cm691-yellow-open-0.1.2-near-0ad68a4830ea",
      "sha": "0ad68a4830ea162c106ef2cf6d74766cc9fabb1ed81d06911146b69b63ca2524",
      "size": 104400
    },
    {
      "id": "builtin-ikea-kallax-20351884-white-upright-0.1.0-near-60439b0b8e0f",
      "sha": "60439b0b8e0faa1c2d0f6d8ae9be3368fd21a942ffcbcd12d97dc321e2af574b",
      "size": 76888
    },
    {
      "id": "builtin-okamura-63y6am-za75-0.1.2-near-563d2489ec9e",
      "sha": "563d2489ec9e37d051de3ab65288babe6159f7a7eea083fe862d4a17b2ba35e8",
      "size": 224940
    },
    {
      "id": "builtin-storeexpress-61-139-7-1-shoe-mirror-stool-0.1.1-near-5d3cf7f97c4f",
      "sha": "5d3cf7f97c4fee707f6db2981ba562b7fccc98f7b8dd74319b5fdf6e843b90f3",
      "size": 121396
    },
    {
      "id": "builtin-storeexpress-61-427-34-1-white-curtainless-0.1.3-near-4febfd48ddf8",
      "sha": "4febfd48ddf8061d74c3b5ec81b152dfcdee1185ed086b3efb4dcae2387d1b04",
      "size": 245208
    },
    {
      "id": "builtin-storeexpress-61-818-91-2-black-min1160-0.1.2-near-848a3eb24633",
      "sha": "848a3eb24633b44eed3e432ae0b89621d77e141fb57de3e04c6b7d1fcd42fde6",
      "size": 138252
    },
    {
      "id": "builtin-storeexpress-61-830-18-1-white-smalltop-open-h1100-0.1.0-near-aa53d4ee1900",
      "sha": "aa53d4ee19006db63b0d1ab9a1fcb8885e37ad247847f936833ec7d4a878e7f2",
      "size": 85952
    },
    {
      "id": "builtin-storeexpress-lateral-showcase-90-180-0.1.2-near-4b867f20384e",
      "sha": "4b867f20384e4611899b4cbc6d66217d600c5bc9ece6114648d677019e8590c2",
      "size": 299048
    }
  ],
  "fixtures": [
    {
      "id": "fx-atelier-checkout",
      "assetId": "builtin-storeexpress-61-830-18-1-white-smalltop-open-h1100-0.1.0-near-aa53d4ee1900",
      "assetSha": "aa53d4ee19006db63b0d1ab9a1fcb8885e37ad247847f936833ec7d4a878e7f2",
      "levelId": "level_ground"
    },
    {
      "id": "fx-atelier-fitting1",
      "assetId": "builtin-storeexpress-61-427-34-1-white-curtainless-0.1.3-near-4febfd48ddf8",
      "assetSha": "4febfd48ddf8061d74c3b5ec81b152dfcdee1185ed086b3efb4dcae2387d1b04",
      "levelId": "level_ground"
    },
    {
      "id": "fx-atelier-fitting2",
      "assetId": "builtin-storeexpress-61-427-34-1-white-curtainless-0.1.3-near-4febfd48ddf8",
      "assetSha": "4febfd48ddf8061d74c3b5ec81b152dfcdee1185ed086b3efb4dcae2387d1b04",
      "levelId": "level_ground"
    },
    {
      "id": "fx-atelier-kallax",
      "assetId": "builtin-ikea-kallax-20351884-white-upright-0.1.0-near-60439b0b8e0f",
      "assetSha": "60439b0b8e0faa1c2d0f6d8ae9be3368fd21a942ffcbcd12d97dc321e2af574b",
      "levelId": "level_ground"
    },
    {
      "id": "fx-atelier-left1",
      "assetId": "builtin-storeexpress-61-818-91-2-black-min1160-0.1.2-near-848a3eb24633",
      "assetSha": "848a3eb24633b44eed3e432ae0b89621d77e141fb57de3e04c6b7d1fcd42fde6",
      "levelId": "level_ground"
    },
    {
      "id": "fx-atelier-left2",
      "assetId": "builtin-storeexpress-61-818-91-2-black-min1160-0.1.2-near-848a3eb24633",
      "assetSha": "848a3eb24633b44eed3e432ae0b89621d77e141fb57de3e04c6b7d1fcd42fde6",
      "levelId": "level_ground"
    },
    {
      "id": "fx-atelier-left3",
      "assetId": "builtin-storeexpress-61-818-91-2-black-min1160-0.1.2-near-848a3eb24633",
      "assetSha": "848a3eb24633b44eed3e432ae0b89621d77e141fb57de3e04c6b7d1fcd42fde6",
      "levelId": "level_ground"
    },
    {
      "id": "fx-atelier-mirror",
      "assetId": "builtin-storeexpress-61-139-7-1-shoe-mirror-stool-0.1.1-near-5d3cf7f97c4f",
      "assetSha": "5d3cf7f97c4fee707f6db2981ba562b7fccc98f7b8dd74319b5fdf6e843b90f3",
      "levelId": "level_ground"
    },
    {
      "id": "fx-atelier-right1",
      "assetId": "builtin-storeexpress-61-818-91-2-black-min1160-0.1.2-near-848a3eb24633",
      "assetSha": "848a3eb24633b44eed3e432ae0b89621d77e141fb57de3e04c6b7d1fcd42fde6",
      "levelId": "level_ground"
    },
    {
      "id": "fx-atelier-right2",
      "assetId": "builtin-storeexpress-61-818-91-2-black-min1160-0.1.2-near-848a3eb24633",
      "assetSha": "848a3eb24633b44eed3e432ae0b89621d77e141fb57de3e04c6b7d1fcd42fde6",
      "levelId": "level_ground"
    },
    {
      "id": "fx-atelier-sign",
      "assetId": "builtin-first-comabo-cm691-yellow-open-0.1.2-near-0ad68a4830ea",
      "assetSha": "0ad68a4830ea162c106ef2cf6d74766cc9fabb1ed81d06911146b69b63ca2524",
      "levelId": "level_ground"
    },
    {
      "id": "fx-atelier-stock",
      "assetId": "builtin-okamura-63y6am-za75-0.1.2-near-563d2489ec9e",
      "assetSha": "563d2489ec9e37d051de3ab65288babe6159f7a7eea083fe862d4a17b2ba35e8",
      "levelId": "level_ground"
    },
    {
      "id": "fx-atelier-windowdisplay",
      "assetId": "builtin-storeexpress-lateral-showcase-90-180-0.1.2-near-4b867f20384e",
      "assetSha": "4b867f20384e4611899b4cbc6d66217d600c5bc9ece6114648d677019e8590c2",
      "levelId": "level_ground"
    }
  ],
  "projectId": "fiction-atelier-facility-reference-v1",
  "version": 4,
  "registeredCeilingIds": ["ceiling-atelier-facility-fitout-reference"]
};
const B_ROSTER={
  "assets": [
    {
      "id": "builtin-first-comabo-cm691-yellow-open-0.1.2-near-0ad68a4830ea",
      "sha": "0ad68a4830ea162c106ef2cf6d74766cc9fabb1ed81d06911146b69b63ca2524",
      "size": 104400
    },
    {
      "id": "builtin-ikea-kallax-20351884-white-upright-0.1.0-near-60439b0b8e0f",
      "sha": "60439b0b8e0faa1c2d0f6d8ae9be3368fd21a942ffcbcd12d97dc321e2af574b",
      "size": 76888
    },
    {
      "id": "builtin-okamura-63y6am-za75-0.1.2-near-563d2489ec9e",
      "sha": "563d2489ec9e37d051de3ab65288babe6159f7a7eea083fe862d4a17b2ba35e8",
      "size": 224940
    },
    {
      "id": "builtin-panasonic-xfx450denle9-0.1.1-near-319c2fe0d1eb",
      "sha": "319c2fe0d1ebf6a4c6948d4c68686574d453a00af76851fa527bd85914b2919e",
      "size": 71212
    },
    {
      "id": "builtin-storeexpress-61-139-7-1-shoe-mirror-stool-0.1.1-near-5d3cf7f97c4f",
      "sha": "5d3cf7f97c4fee707f6db2981ba562b7fccc98f7b8dd74319b5fdf6e843b90f3",
      "size": 121396
    },
    {
      "id": "builtin-storeexpress-61-427-34-1-white-curtainless-0.1.3-near-4febfd48ddf8",
      "sha": "4febfd48ddf8061d74c3b5ec81b152dfcdee1185ed086b3efb4dcae2387d1b04",
      "size": 245208
    },
    {
      "id": "builtin-storeexpress-61-818-91-2-black-min1160-0.1.2-near-848a3eb24633",
      "sha": "848a3eb24633b44eed3e432ae0b89621d77e141fb57de3e04c6b7d1fcd42fde6",
      "size": 138252
    },
    {
      "id": "builtin-storeexpress-61-830-18-1-white-smalltop-open-h1100-0.1.0-near-aa53d4ee1900",
      "sha": "aa53d4ee19006db63b0d1ab9a1fcb8885e37ad247847f936833ec7d4a878e7f2",
      "size": 85952
    },
    {
      "id": "builtin-storeexpress-lateral-showcase-90-180-0.1.2-near-4b867f20384e",
      "sha": "4b867f20384e4611899b4cbc6d66217d600c5bc9ece6114648d677019e8590c2",
      "size": 299048
    }
  ],
  "fixtures": [
    {
      "id": "fixture-fictional-atelier-facility-xfx6-entry-cashier",
      "assetId": "builtin-panasonic-xfx450denle9-0.1.1-near-319c2fe0d1eb",
      "assetSha": "319c2fe0d1ebf6a4c6948d4c68686574d453a00af76851fa527bd85914b2919e",
      "levelId": "level_ground"
    },
    {
      "id": "fixture-fictional-atelier-facility-xfx6-entry-seasonal",
      "assetId": "builtin-panasonic-xfx450denle9-0.1.1-near-319c2fe0d1eb",
      "assetSha": "319c2fe0d1ebf6a4c6948d4c68686574d453a00af76851fa527bd85914b2919e",
      "levelId": "level_ground"
    },
    {
      "id": "fixture-fictional-atelier-facility-xfx6-main-left-front",
      "assetId": "builtin-panasonic-xfx450denle9-0.1.1-near-319c2fe0d1eb",
      "assetSha": "319c2fe0d1ebf6a4c6948d4c68686574d453a00af76851fa527bd85914b2919e",
      "levelId": "level_ground"
    },
    {
      "id": "fixture-fictional-atelier-facility-xfx6-main-left-rear",
      "assetId": "builtin-panasonic-xfx450denle9-0.1.1-near-319c2fe0d1eb",
      "assetSha": "319c2fe0d1ebf6a4c6948d4c68686574d453a00af76851fa527bd85914b2919e",
      "levelId": "level_ground"
    },
    {
      "id": "fixture-fictional-atelier-facility-xfx6-main-right-front",
      "assetId": "builtin-panasonic-xfx450denle9-0.1.1-near-319c2fe0d1eb",
      "assetSha": "319c2fe0d1ebf6a4c6948d4c68686574d453a00af76851fa527bd85914b2919e",
      "levelId": "level_ground"
    },
    {
      "id": "fixture-fictional-atelier-facility-xfx6-main-right-rear",
      "assetId": "builtin-panasonic-xfx450denle9-0.1.1-near-319c2fe0d1eb",
      "assetSha": "319c2fe0d1ebf6a4c6948d4c68686574d453a00af76851fa527bd85914b2919e",
      "levelId": "level_ground"
    },
    {
      "id": "fx-atelier-checkout",
      "assetId": "builtin-storeexpress-61-830-18-1-white-smalltop-open-h1100-0.1.0-near-aa53d4ee1900",
      "assetSha": "aa53d4ee19006db63b0d1ab9a1fcb8885e37ad247847f936833ec7d4a878e7f2",
      "levelId": "level_ground"
    },
    {
      "id": "fx-atelier-fitting1",
      "assetId": "builtin-storeexpress-61-427-34-1-white-curtainless-0.1.3-near-4febfd48ddf8",
      "assetSha": "4febfd48ddf8061d74c3b5ec81b152dfcdee1185ed086b3efb4dcae2387d1b04",
      "levelId": "level_ground"
    },
    {
      "id": "fx-atelier-fitting2",
      "assetId": "builtin-storeexpress-61-427-34-1-white-curtainless-0.1.3-near-4febfd48ddf8",
      "assetSha": "4febfd48ddf8061d74c3b5ec81b152dfcdee1185ed086b3efb4dcae2387d1b04",
      "levelId": "level_ground"
    },
    {
      "id": "fx-atelier-kallax",
      "assetId": "builtin-ikea-kallax-20351884-white-upright-0.1.0-near-60439b0b8e0f",
      "assetSha": "60439b0b8e0faa1c2d0f6d8ae9be3368fd21a942ffcbcd12d97dc321e2af574b",
      "levelId": "level_ground"
    },
    {
      "id": "fx-atelier-left1",
      "assetId": "builtin-storeexpress-61-818-91-2-black-min1160-0.1.2-near-848a3eb24633",
      "assetSha": "848a3eb24633b44eed3e432ae0b89621d77e141fb57de3e04c6b7d1fcd42fde6",
      "levelId": "level_ground"
    },
    {
      "id": "fx-atelier-left2",
      "assetId": "builtin-storeexpress-61-818-91-2-black-min1160-0.1.2-near-848a3eb24633",
      "assetSha": "848a3eb24633b44eed3e432ae0b89621d77e141fb57de3e04c6b7d1fcd42fde6",
      "levelId": "level_ground"
    },
    {
      "id": "fx-atelier-left3",
      "assetId": "builtin-storeexpress-61-818-91-2-black-min1160-0.1.2-near-848a3eb24633",
      "assetSha": "848a3eb24633b44eed3e432ae0b89621d77e141fb57de3e04c6b7d1fcd42fde6",
      "levelId": "level_ground"
    },
    {
      "id": "fx-atelier-mirror",
      "assetId": "builtin-storeexpress-61-139-7-1-shoe-mirror-stool-0.1.1-near-5d3cf7f97c4f",
      "assetSha": "5d3cf7f97c4fee707f6db2981ba562b7fccc98f7b8dd74319b5fdf6e843b90f3",
      "levelId": "level_ground"
    },
    {
      "id": "fx-atelier-right1",
      "assetId": "builtin-storeexpress-61-818-91-2-black-min1160-0.1.2-near-848a3eb24633",
      "assetSha": "848a3eb24633b44eed3e432ae0b89621d77e141fb57de3e04c6b7d1fcd42fde6",
      "levelId": "level_ground"
    },
    {
      "id": "fx-atelier-right2",
      "assetId": "builtin-storeexpress-61-818-91-2-black-min1160-0.1.2-near-848a3eb24633",
      "assetSha": "848a3eb24633b44eed3e432ae0b89621d77e141fb57de3e04c6b7d1fcd42fde6",
      "levelId": "level_ground"
    },
    {
      "id": "fx-atelier-sign",
      "assetId": "builtin-first-comabo-cm691-yellow-open-0.1.2-near-0ad68a4830ea",
      "assetSha": "0ad68a4830ea162c106ef2cf6d74766cc9fabb1ed81d06911146b69b63ca2524",
      "levelId": "level_ground"
    },
    {
      "id": "fx-atelier-stock",
      "assetId": "builtin-okamura-63y6am-za75-0.1.2-near-563d2489ec9e",
      "assetSha": "563d2489ec9e37d051de3ab65288babe6159f7a7eea083fe862d4a17b2ba35e8",
      "levelId": "level_ground"
    },
    {
      "id": "fx-atelier-windowdisplay",
      "assetId": "builtin-storeexpress-lateral-showcase-90-180-0.1.2-near-4b867f20384e",
      "assetSha": "4b867f20384e4611899b4cbc6d66217d600c5bc9ece6114648d677019e8590c2",
      "levelId": "level_ground"
    }
  ],
  "projectId": "fiction-atelier-facility-reference-v1",
  "version": 4,
  "registeredCeilingIds": [
    "ceiling-atelier-facility-fitout-reference"
  ]
};
const same=(a:any,b:any)=>JSON.stringify(a)===JSON.stringify(b);
function stable(x:any):any{return Array.isArray(x)?x.map(stable):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,stable(x[k])])):x;}
function planAudit(doc:any){
 const level=doc.levels[0],s=deriveExteriorShellOwnership({project:{...doc.project,floorElevation:level.elevation,ceilingHeight:level.height},levelId:level.id,zones:doc.zones,walls:doc.walls,openings:doc.openings});
 const d=deriveFacadeDesign({project:{...doc.project,floorElevation:level.elevation,ceilingHeight:level.height},level,walls:doc.walls,openings:doc.openings,storeyRole:facadeStoreyRoleForLevel(doc.levels,level.id)});
 check(d.ok,'facade source derivation');if(!d.ok)throw Error('facade');
 const intervals=facadeOpeningIntervalsFromPlans(d.design,s.exteriorOpeningPlans3D),a=deriveFacadeAssembly({design:d.design,storeyRole:d.design.storeyRole,actualOpeningIntervals:intervals});
 const elevations=new Map(d.design.facadeElevations.map(e=>[e.id,e.edgeId]));
 const rows=a.elements.filter(e=>e.kind==='glazing'||e.layer==='canopy').map(e=>({id:e.id,kind:e.kind,role:e.role,edgeId:elevations.get(e.elevationId),rect:e.rect,projectionMm:e.projectionMm??null,sourceOpeningId:e.sourceOpeningId??null})).sort((a,b)=>a.id.localeCompare(b.id));
 return {rows,sourceOpeningIds:s.exteriorOpeningPlans3D.map(p=>p.opening.id).sort(),authoredWallIds:[...s.exteriorAuthoredWallIds].sort(),edgeRows:d.design.edges.map(e=>({id:e.id,orientation:e.orientation,isPrimary:e.isPrimary}))};
}
function rawRoleAudit(j:any,plan:any){
 const roles=new Map<string,any>(),collisions:any[]=[];
 const add=(u:any,node:number)=>{if(!u?.facadeAssemblyElementId||!(u.facadeAssemblyElementKind==='glazing'||u.facadeAssemblyLayer==='canopy'))return;
 const row={id:u.facadeAssemblyElementId,kind:u.facadeAssemblyElementKind,role:u.facadeAssemblyElementRole,edgeId:u.facadeEdgeId,rect:u.facadeAssemblyRectMm,projectionMm:u.projectionMm??null,sourceOpeningId:u.sourceOpeningId??null};
 if(roles.has(row.id)&&!same(roles.get(row.id),row))collisions.push({id:row.id,node});else roles.set(row.id,row);
 };
 for(const [i,n] of (j.nodes??[]).entries()){const u=n.extras??{};if(n.mesh!==undefined||u.facadeAssemblyBatch){add(u,i);for(const v of u.facadeAssemblyInstanceMetadata??[])add(v,i);}}
 const observed=[...roles.values()].sort((a,b)=>a.id.localeCompare(b.id));
 const missing=plan.rows.filter((p:any)=>!roles.has(p.id)), unexpected=observed.filter(x=>!plan.rows.some((p:any)=>same(p,x)));
 const facadeRoots=(j.nodes??[]).filter((n:any)=>n.extras?.facadeDesign===true&&n.extras?.facadeAssemblyElevationId&&n.mesh===undefined).map((n:any)=>({name:n.name,edge:n.extras.facadeEdgeId,actualOpeningIds:n.extras.actualOpeningIds,actualOpeningRects:n.extras.facadeActualOpeningRectsMm}));
 const orientation=(edgeId:string)=>plan.edgeRows.find((e:any)=>e.id===edgeId)?.orientation??'unknown';
 const genericGlass=observed.filter(x=>x.kind==='glazing'&&!x.sourceOpeningId),canopy=observed.filter(x=>x.kind.startsWith('canopy-')||x.role==='canopy-drip');
 return {observed,missing,unexpected,collisions,facadeRoots,exactPredictedRoleRows:same(observed,plan.rows),genericGlazingByOrientation:Object.fromEntries(['north','east','south','west'].map(k=>[k,genericGlass.filter(x=>orientation(x.edgeId)===k).length])),canopy,ordinaryAuthorityHold:genericGlass.length>0||canopy.length>0};
}
const FABRIC_SHA='b1ec6c4c4fce321b3642841455e391a050a7f0601cab2d201213ddaac98c8ebc';
const FABRIC_RGBA='9dcaf1a9eb63bde9253acf34c7ab26c6094a297d1bf20d13910e9ef97c4fe87c';
const decodedCanvas=new WeakSet<object>();const decodeRows:any[]=[];
const oldProbeSha='7e41bfbe67201d6e6dbe32e10ca7921adaba939e763f4df3829189a02dc616e2';
function installExactImageBitmapBridge(){
 const keys=['self','createImageBitmap','fetch'],saved=new Map(keys.map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));
 const originalFetch=globalThis.fetch;
 check(typeof originalFetch==='function'&&typeof URL.createObjectURL==='function'&&typeof URL.revokeObjectURL==='function','real Node Blob URL');
 Object.defineProperty(globalThis,'self',{value:globalThis,configurable:true,writable:true});
 Object.defineProperty(globalThis,'fetch',{configurable:true,writable:true,value:async function(input:RequestInfo|URL,init?:RequestInit){
  check(typeof input==='string'&&input.startsWith('blob:nodedata:'),'no external/no unpinned URI in embedded texture route');
  return originalFetch(input,init);
 }});
 Object.defineProperty(globalThis,'createImageBitmap',{configurable:true,writable:true,value:async function(blob:Blob,opts?:ImageBitmapOptions){
  check(arguments.length===2&&blob instanceof Blob&&blob.type==='image/png'&&blob.size===105892,'exact source image encoding size/type');
  check(opts?.premultiplyAlpha==='none'&&opts?.colorSpaceConversion==='none'&&(opts.imageOrientation===undefined||opts.imageOrientation==='none')&&opts.resizeWidth===undefined&&opts.resizeHeight===undefined,'no image transform/premultiplication');
  const raw=Buffer.from(await blob.arrayBuffer());check(sha(raw)===FABRIC_SHA,'exact embedded image bytes');
  const img=await C.loadImage(raw);check(img.width===256&&img.height===256,'exact decoded image dimensions');
  const c=actualCanvas(img.width,img.height),ctx=c.getContext('2d');ctx.drawImage(img,0,0);
  const px=ctx.getImageData(0,0,256,256).data;check(sha(px)===FABRIC_RGBA,'Skia actual decoded RGBA bytes equal independent PNG decode');
  check(px.every((v:number,i:number)=>i%4!==3||v===255),'opaque source alpha');
  decodedCanvas.add(c);decodeRows.push({embeddedSha:sha(raw),decodedRgbaSha:sha(px),width:256,height:256,options:{...opts},bytes:raw.length});return c;
 }});
 return ()=>{for(const [k,d] of saved){if(d)Object.defineProperty(globalThis,k,d);else delete (globalThis as any)[k];}};
}
function fabricMapWitness(root:THREE.Group){
 const found:any[]=[];
 root.traverse(node=>{if(!(node instanceof THREE.Mesh))return;for(const m of Array.isArray(node.material)?node.material:[node.material]){
  const map=(m as THREE.MeshStandardMaterial).map;if(!map)return;
  check(m.name==='Neutral charcoal carpet stage','exact source carpet material');
  const c=map.image;check(c&&decodedCanvas.has(c)&&c.width===256&&c.height===256,'actual decoded native texture linkage');
  const px=c.getContext('2d').getImageData(0,0,256,256).data;
  check(sha(px)===FABRIC_RGBA&&map.colorSpace===THREE.SRGBColorSpace&&map.flipY===false,'texture bytes/color space/UV flip exact');
  found.push({material:m.name,rgbaSha:sha(px),colorSpace:map.colorSpace,flipY:map.flipY});
 }});
 check(found.length>0,'actual material texture linked');return found;
}


test('ATELIER XFX6 private source raw A0/B/A1 only; no app/render admission',async()=>{
 const out=env('FP_ATELIER_OUT'),native=env('FP_ATELIER_NATIVE'),arm=env('FP_ATELIER_ARM');
 check(['A0','B','A1'].includes(arm),'explicit independent arm');
 const ordinary=false, candidate=arm==='B', expectedCount=candidate?19:13, expectedAssetCount=candidate?9:8;
 const NATIVE_SHA=candidate?'241bb112e42ccf440687757b1dafd6045be5e379084f38249e341ad8c1df4465':ORIGINAL_NATIVE_SHA;
 const CANONICAL_SHA=candidate?'b795da1d57931a9f42e73af5c2269717369b68c035d663d8372d731fb924e87d':ORIGINAL_CANONICAL_SHA;
 const ROSTER=candidate?B_ROSTER:ORIGINAL_ROSTER;
 const expectedInventory=SOURCE_INVENTORY;
 check(process.cwd().startsWith('/tmp/offline-cg-source-')&&realpathSync(process.cwd())===process.cwd(),'private root');
 check(/^\/tmp\/atelier-xfx6-native-[a-z0-9-]+$/.test(out)&&!existsSync(out)&&isAbsolute(native),'fresh output');
 const receipt:any={terminal:'HOLD',arm,scope:'ATELIER independent fictional facility raw source reference only; no renderer/browser/video/package admission',rendererAdmission:false,videoAdmission:false,packageAdmission:false};
 mkdirSync(out);const rec=()=>writeFileSync(join(out,'receipt.json'),JSON.stringify(receipt,null,2)+'\n');
 let restoreBridge:undefined|(()=>void),restore:undefined|(()=>void),scene:Awaited<ReturnType<typeof createDetailedExportScene>>|undefined;
 try{
  receipt.sourceInventory=verifySource(process.cwd());verifyBackend(process.cwd());check(same(receipt.sourceInventory,expectedInventory),'exact arm source inventory');
  check(sha(readFileSync('vite.config.ts'))===TOOL_PINS.baseViteConfigSha256&&sha(readFileSync('package-lock.json'))==='2fa1935afbdf4d32802e55b05903a842f7284c5221ff5027ba5d80be0291ef5d','exact base config and lock');
  const raw=readPinned(native,NATIVE_SHA,2*1024*1024);receipt.nativeSha=sha(raw);
  receipt.rawRoster=checkNativeRoster(raw,ROSTER);
  const parsed=parseDocument(raw.toString('utf8'));check(parsed&&parsed.version===4,'native parse');if(!parsed)throw Error('parse');
  const doc=parsed,canonical=walkthroughSourceCanonicalV1(doc);check(canonical!==null,'canonical');receipt.canonicalSha=sha(canonical!);check(receipt.canonicalSha===CANONICAL_SHA,'canonical exact');
  check(doc.project.id==='fiction-atelier-facility-reference-v1'&&doc.fixtures.length===expectedCount&&doc.assets.length===expectedAssetCount&&doc.levels.length===1&&doc.levels[0].id==='level_ground'&&doc.levels[0].elevation===4.2&&doc.walls.length===6&&doc.openings.length===4&&doc.ceilings.length===1&&doc.ceilings[0].id==='ceiling-atelier-facility-fitout-reference'&&doc.ceilings[0].elevation===2.74&&doc.ceilings[0].thickness===0.06&&doc.fixtures.find(f=>f.id==='fx-atelier-mirror')?.x===7.48,'exact roster/FL');
  check(same(stable(JSON.parse(JSON.stringify(doc))),stable(JSON.parse(raw.toString('utf8')))),'exact parsed source semantic content');
  const before=JSON.stringify(doc),requests=fixtureImportRequestsForLod('detailed',doc.fixtures,doc.fixtureTypes,doc.assets);
  check(requests.length===expectedCount&&requests.every(r=>r.asset?.storageKey.startsWith('builtin:')),'all actual near builtin requests');
  receipt.plan=planAudit(doc);
  check(same(receipt.plan.sourceOpeningIds,['opening-atelier-entry','opening-atelier-left-glass','opening-atelier-right-glass'])&&same(receipt.plan.authoredWallIds,['wall-atelier-facility-east-reference','wall-atelier-facility-rear-reference','wall-atelier-facility-west-reference','wall-atelier-front']),'authored opening owner');
  C=req('@napi-rs/canvas');receipt.backend={version:req('@napi-rs/canvas/package.json').version,node:process.versions.node,three:THREE.REVISION,nativeSha:sha(readFileSync(req.resolve('@napi-rs/canvas-linux-x64-gnu')))};
  check(receipt.backend.version==='0.1.100'&&receipt.backend.nativeSha===NATIVE_BINARY_SHA&&receipt.backend.node==='24.24.0'&&receipt.backend.three==='185','backend exact');
  restore=install();receipt.syntheticTextureWitness=await backendWitness();rec();
  await encodeTail;check(encoderActive===0&&encoderRejected===0,'synthetic queue drain');
  encoderMaxActive=encoderEnqueued=encoderResolved=encoderRejected=encodedRgbaBudget=0;encodeTail=Promise.resolve();
  const assets=new Map<string,any>();
  for(const request of requests){const a=request.asset!;if(assets.has(a.id))continue;const b=await getBuiltinAssetBlob(a.storageKey);check(b&&b.size===a.byteLength,'builtin exact size');const bytes=await b!.arrayBuffer(),verified=await authenticateVerifiedNativeAsset(bytes);check(verified&&verified.sha256===sha(new Uint8Array(bytes))&&verified.lod==='near'&&a.storageKey.endsWith(verified.sha256.slice(0,12)),'builtin exact manifest');assets.set(a.id,{id:a.id,sha:verified!.sha256,bytes,size:a.byteLength});}
  receipt.assetRoster=[...assets.values()].map(({bytes,...a})=>a).sort((a,b)=>a.id.localeCompare(b.id));check(same(receipt.assetRoster,ROSTER.assets),'exact admitted asset roster');
  check(receipt.assetRoster.reduce((n:number,a:any)=>n+a.size,0)<=8*1024*1024&&receipt.assetRoster.every((a:any)=>a.size<=1024*1024),'asset budget');rec();
  const priorRaw=readPinned(env('FP_ATELIER_PRIOR_IMAGE_RECEIPT'),'97cb4f16c425e7b1a74b374122338c73fd9933fe4e2a794bfedd8fe853a7012a',2*1024*1024),prior=JSON.parse(priorRaw.toString('utf8'));
  check(prior.terminal==='ATELIER_NODE_SKIA_EMBEDDED_IMPORT_REFERENCE_PASS_ONLY'&&prior.nativeSha==='c7090c33818523224691d958ac35ee2972c59787b3f989f8af724aca05d6eb17'&&prior.canonicalSha==='2809a904be90143482f8c495d5ea8d32138dc343f70b3c25e5e06b0feb822d9e'&&prior.importPass===13&&prior.importHold===0&&prior.embeddedDecodeRows.length===2&&prior.embeddedDecodeRows.every((r:any)=>r.embeddedSha===FABRIC_SHA&&r.decodedRgbaSha===FABRIC_RGBA),'exact prior real image import proof');
  receipt.priorImageImportReceiptSha=sha(priorRaw);const priorB=readPinned(env('FP_ATELIER_ORIGINAL_B_RECEIPT'),'c70960efd966a27e56f86a990a2e5f336d8105cad99349bdad400d7e1cd18a8c',2*1024*1024),base=JSON.parse(priorB.toString('utf8'));check(base.terminal==='OFFLINE_ATELIER_AUTHORED_REFERENCE_ARM_PASS_ONLY'&&base.arm==='B'&&base.output.fileSha==='c07742095ba1539a58b85712ef97e92606bb48203386c43e628712ff3eccc22b'&&same(base.sourceInventory,{files:1226,sha256:'2cd36c503253f9c972d6848dde36e335e0e14e2eb15e246f3b52ebd73663dae0',algorithm:SOURCE_INVENTORY.algorithm})&&base.fixtureRows.length===13,'exact earlier B raw source receipt');receipt.originalBReceiptSha=sha(priorB);restoreBridge=installExactImageBitmapBridge();
  scene=await createDetailedExportScene({project:doc.project,levels:doc.levels,verticalConnections:doc.verticalConnections,activeLevelId:'level_ground',zones:doc.zones,fixtures:doc.fixtures,fixtureTypes:doc.fixtureTypes,obstacles:doc.obstacles,walls:doc.walls,openings:doc.openings,ceilings:doc.ceilings,materials:doc.materials,assets:doc.assets,viewSettings:doc.viewSettings,...(ordinary?{}:{cgOptions:{ceilingPolicy:'include-registered' as const,ceilingSurfacePolicy:'passive-registered-white' as const}}),...(!ordinary?{tenantAuthoredGeometryReference:{profile:'tenant-authored-reference-only-v1',tenantId:'tenant-atelier',levelId:'level_ground',frontEdgeId:'atelier-e2',unknownFacilityGeometry:'omit-and-report'} as const}:{}),maxAnisotropy:1,loadGltfScene:async a=>{const entry=assets.get(a.id);check(entry,'unadmitted asset');const model=await parseImportedGltfBuffer(entry.bytes.slice(0));if(a.id==='builtin-storeexpress-61-427-34-1-white-curtainless-0.1.3-near-4febfd48ddf8')receipt.sourceFabricMap=fabricMapWitness(model);return model;}});
  check(scene.importedCount===expectedCount&&!scene.failedImports&&!scene.cancelled&&Boolean(scene.cgEvidence)===!ordinary,'exact detailed scene');receipt.fixtureRows=fixtureRows(scene.root,doc,assets);receipt.cgEvidence=scene.cgEvidence;
  receipt.embeddedDecodeRows=decodeRows;check(decodeRows.length===1&&receipt.sourceFabricMap?.length>0,'one source asset decoded for shared fitting roots');
  receipt.fittingImportedFabricRows=scene.root.children.filter(n=>n.userData.selectableId==='fx-atelier-fitting1'||n.userData.selectableId==='fx-atelier-fitting2').map(n=>({id:n.userData.selectableId,materials:fabricMapWitness(n as THREE.Group)}));
  check(same(receipt.fittingImportedFabricRows.map((r:any)=>r.id).sort(),['fx-atelier-fitting1','fx-atelier-fitting2']),'both exact fitting instances have original textile');
  check(same(receipt.fixtureRows.map((f:any)=>({id:f.id,assetId:f.asset,assetSha:f.sha,levelId:f.levelId})),ROSTER.fixtures),'exact roster after real import');rec();
  tracePath=join(out,'trace.jsonl');receipt.stage='before-staging';rec();trace('staging:before',{fixtures:scene.importedCount});
  const staging=createGlbExportStaging(scene.root,createLevelPresentationState(),{generator:'floorplan v3.0',units:'meters',projectName:doc.project.name,storeType:doc.project.storeType,exportQuality:'detailed',importedFixtureCount:scene.importedCount,cgExport:scene.cgEvidence});
  receipt.stage='after-staging-before-export';rec();trace('staging:after',{materials:staging.materials.size});
  const result=await exportGlbFromStaging(staging);check(result.type==='model/gltf-binary'&&result.size<=MAX_GLB_BYTES,'raw MIME and size budget');
  const output=Buffer.from(await result.arrayBuffer());writeFileSync(join(out,'offline-diagnostic.glb'),output,{flag:'wx'});
  receipt.output=await summary(output);check(receipt.output.imageCount>0,'actual textures');
  const rawJ=structural(output).j;
  const carpetMaterials=(rawJ.materials??[]).map((m:any,i:number)=>({m,i})).filter(({m}:any)=>m.name==='Neutral charcoal carpet stage');
  receipt.serializedFabricRows=carpetMaterials.map(({m,i}:any)=>{const t=m.pbrMetallicRoughness?.baseColorTexture?.index;check(Number.isInteger(t),'real serialized carpet texture');const imageIndex=rawJ.textures[t]?.source,im=receipt.output.images.find((x:any)=>x.i===imageIndex);check(im&&im.width===256&&im.height===256&&im.decodedRgbaSha===FABRIC_RGBA,'actual exported carpet pixels equal original');check(rawJ.meshes.some((m:any)=>m.primitives?.some((p:any)=>p.material===i)),'material linked to raw primitive');return {materialIndex:i,textureIndex:t,imageIndex,decodedRgbaSha:im.decodedRgbaSha};});
  check(receipt.serializedFabricRows.length>0,'actual serialized fitting carpet');rec();
  receipt.roleAudit=rawRoleAudit(structural(output).j,receipt.plan);rec();
  await encodeTail;receipt.serializedEncoder={...queueReceipt(),encodedRgbaBudget};check(encoderMaxActive===1&&encoderActive===0&&encoderEnqueued===encoderResolved&&encoderEnqueued>0&&encoderRejected===0,'serial native queue');
  check(JSON.stringify(doc)===before&&sha(readFileSync(native))===NATIVE_SHA&&same(inventory(process.cwd()),expectedInventory),'source exact/no writes');
  if(!ordinary){
   check(receipt.roleAudit.observed.length===0&&receipt.roleAudit.facadeRoots.length===0&&receipt.roleAudit.collisions.length===0,'zero automatic facade role in explicit authored reference');
   const rows=receipt.output.nodeRows;check(!rows.some((n:any)=>n.name?.startsWith('Shell_Wall_')||n.name?.startsWith('Facade_')||n.extras?.facadeAssemblyId||n.extras?.facadeDesign||n.extras?.exteriorShellSolid!==undefined||n.extras?.exteriorShellBaseboard!==undefined||n.extras?.facadeShellCell!==undefined||n.extras?.facadeShellCutIds!==undefined),'no generated shell or facade');
   const evidence=receipt.cgEvidence?.tenantAuthoredReference;check(evidence?.profile==='tenant-authored-reference-only-v1'&&same(evidence.authoredWallIds,['wall-atelier-facility-east-reference','wall-atelier-facility-rear-reference','wall-atelier-facility-west-reference','wall-atelier-front','wall-atelier-stock-front','wall-atelier-stock-side'])&&same(evidence.authoredOpeningIds,['opening-atelier-entry','opening-atelier-left-glass','opening-atelier-right-glass','opening-atelier-stock'])&&same(evidence.unmodeledBoundaryEdgeIds,[])&&evidence.frontOwner==='shared'&&same(evidence.unknownHeightReferenceIds,['atelier-height'])&&evidence.walkthrough==='not-admitted','explicit authority receipt, unknown geometry retained');
   const wallIds=[...new Set(rows.filter((n:any)=>n.mesh!==undefined&&n.extras?.selectableType==='wall').map((n:any)=>n.extras.selectableId))].sort();check(same(wallIds,evidence.authoredWallIds),'serialized authored wall IDs');
   const openingIds=rows.filter((n:any)=>n.extras?.selectableType==='opening'&&n.mesh===undefined).map((n:any)=>n.extras.selectableId).sort();check(same(openingIds,evidence.authoredOpeningIds),'serialized opening group IDs');
   const ceilingId='ceiling-atelier-facility-fitout-reference';check(same(receipt.cgEvidence?.includedCeilingIds,[ceilingId])&&same(receipt.cgEvidence?.passiveCeiling,{policy:'passive-registered-white',changedCeilingIds:[ceilingId],untouchedCeilingIds:[]}),'registered white ceiling, explicit passive no fill');
  }else{
   check(receipt.roleAudit.exactPredictedRoleRows&&receipt.roleAudit.collisions.length===0,'raw semantic role lineage exact');
   check(same(receipt.roleAudit.genericGlazingByOrientation,{north:6,east:7,south:4,west:7})&&receipt.roleAudit.canopy.length===8,'predicted unwanted facade role counts');
   const rawRows=receipt.output.nodeRows;const shellEvidence={solid:rawRows.filter((n:any)=>n.extras?.exteriorShellSolid===true).length,baseboards:rawRows.filter((n:any)=>n.extras?.exteriorShellBaseboard===true).length,cutRows:rawRows.filter((n:any)=>n.extras?.facadeShellCutIds!==undefined).length};receipt.automaticShellEvidence=shellEvidence;
   check(shellEvidence.solid>0&&shellEvidence.baseboards>0&&shellEvidence.cutRows>0,'ordinary source retains actual automatic shell role markers');
   check(!receipt.cgEvidence?.tenantAuthoredReference,'absent option stays absent');
  }
  receipt.terminal='PASS_ATELIER_XFX6_NATIVE_RAW_ARM_ONLY';receipt.stage='terminal';trace('terminal');rec();
 }catch(e){receipt.error=String(e);rec();throw e;}finally{scene?.dispose();restoreBridge?.();restore?.();tracePath=null;}
},120000);
