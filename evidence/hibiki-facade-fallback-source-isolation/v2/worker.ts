/**
 * Private diagnostic test runner only. Never add to application runtime.
 * Real Node/Skia Canvas2D, official source scene/import/staging/export.
 * Run in isolated exact-source copy, no browser/WebGL and no production admission.
 */
import {test} from 'vitest';
import {readPinned,inventory,verifySource,verifyBackend,checkNativeRoster} from './contract.mjs';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {existsSync,mkdirSync,readFileSync,writeFileSync,appendFileSync,lstatSync,realpathSync} from 'node:fs';
import {join,isAbsolute,dirname} from 'node:path';
import * as THREE from 'three';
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
const trackedContexts=new WeakSet<object>(),ownedCanvases=new WeakSet<object>();
let encodingPermitted=false;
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
  if(name==='convertToBlob'){check(encodingPermitted,'NO-ENCODE GUARD: attempted before exact prospective gate');return enqueueRealEncode(this,original,args,id);}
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
  const canvas=C.createCanvas(w,h);ownedCanvases.add(canvas);trace('canvas:create:after',{canvas:id,width:w,height:h});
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
import {stageOpaqueExportImages,type ExportOpaqueCanvasBackend} from '../../src/lib/exportOpaqueImageStagingAdapter';
const HIBIKI={
  "projectId": "fictional-mini-super-hibiki-20261227",
  "version": 4,
  "registeredCeilingIds": [],
  "assets": [
    {
      "id": "builtin-makitech-mpr3-c-cage-8576561700-reference-0.1.1-near-f58200791ab4",
      "sha": "f58200791ab4174a932c29404dd34a29b8ba921c6df6b8c5bccf649d87c973bc",
      "size": 216688,
      "triangles": 3976,
      "file": "src/assets/builtin/makitech-mpr3-c-cage-8576561700-reference-v0.1.1-near.glb"
    },
    {
      "id": "builtin-tanico-tre-pr-150-0.1.0-near-cd173f5ecf9c",
      "sha": "cd173f5ecf9caad79791ed41acd4003247dc1605e4e1ae4f8fedc3b65194df35",
      "size": 338364,
      "triangles": 5232,
      "file": "src/assets/builtin/tanico-tre-pr-150-v0.1.0-near.glb"
    },
    {
      "id": "builtin-jcm-jcmc310-closed-0.1.2-near-2cfcdfe81d7f",
      "sha": "2cfcdfe81d7f8b571b326c638d2cc7a5905cb5f8b4fa4ce82b4b3e7a3f0def32",
      "size": 71868,
      "triangles": 1368,
      "file": "src/assets/builtin/jcm-jcmc310-closed-v0.1.2-near.glb"
    },
    {
      "id": "builtin-hoshizaki-hr120bt-handle683-0.1.0-near-53735430e539",
      "sha": "53735430e5395689eca6fd531e28046a993c663cec7e5b0b499cde383439bd64",
      "size": 118700,
      "triangles": 1824,
      "file": "src/assets/builtin/hoshizaki-hr120bt-handle683-v0.1.0-near.glb"
    },
    {
      "id": "builtin-tanico-tre-wt150nb-0.1.0-near-3e21cdca239a",
      "sha": "3e21cdca239a063934374af34548a76255cd2b9b78f5d02d0e74c90b1d24a8cd",
      "size": 70140,
      "triangles": 1428,
      "file": "src/assets/builtin/tanico-tre-wt150nb-v0.1.0-near.glb"
    },
    {
      "id": "builtin-maruzen-bs2-126n-0.1.1-near-53d8110509d3",
      "sha": "53d8110509d3d920663c99c653059435e277d8bb334e8db836542bd4794a1c4a",
      "size": 173480,
      "triangles": 3376,
      "file": "src/assets/builtin/maruzen-bs2-126n-v0.1.1-near.glb"
    },
    {
      "id": "builtin-storeexpress-61-535-29-1-black-board-double-0.1.0-near-e59d895709fc",
      "sha": "e59d895709fce2bbef029a8c71dac5020213f3e09471970ec02dcade94575adf",
      "size": 61876,
      "triangles": 1108,
      "file": "src/assets/builtin/storeexpress-61-535-29-1-black-board-double-v0.1.0-near.glb"
    },
    {
      "id": "builtin-storeexpress-61-651-3-4-black-net-double-0.1.0-near-efc53dee714c",
      "sha": "efc53dee714ce7a12302cbd5830a7c40e5d10a410aa95c0154063afd1e8421e0",
      "size": 81440,
      "triangles": 1628,
      "file": "src/assets/builtin/storeexpress-61-651-3-4-black-net-double-v0.1.0-near.glb"
    },
    {
      "id": "builtin-aichi-display-nkb120-back-open-box-shelf-reference-0.1.1-near-a5844ca1e882",
      "sha": "a5844ca1e882d5d2708710f1dfa8aeb12e9d6836f7288e1a03933b9cd8ef622a",
      "size": 63396,
      "triangles": 1132,
      "file": "src/assets/builtin/aichi-display-nkb120-back-open-box-shelf-reference-v0.1.1-near.glb"
    },
    {
      "id": "builtin-galilei-mrs060fwsr2-15-closed-rear7435-reference-0.1.0-near-c2494bf24e7d",
      "sha": "c2494bf24e7d745aeb8c8f8ee2dc00d6f93c964263335c87efbb760f443703ff",
      "size": 41032,
      "triangles": 712,
      "file": "src/assets/builtin/galilei-mrs060fwsr2-15-closed-rear7435-reference-v0.1.0-near.glb"
    },
    {
      "id": "builtin-panasonic-sar350tvc-open-three-shelf-glass-sides-0.1.0-near-69496f02330c",
      "sha": "69496f02330cc5f27808a25f33c0f9e914b7744b786f85cf754bbdee39b3696f",
      "size": 66852,
      "triangles": 1242,
      "file": "src/assets/builtin/panasonic-sar350tvc-open-three-shelf-glass-sides-v0.1.0-near.glb"
    },
    {
      "id": "builtin-panasonic-sar-es120fu-open-glass-0.1.2-near-f69eec6328e1",
      "sha": "f69eec6328e195344c1c6c1b19383f639399fce5bc03ac389671f1da3f9973f2",
      "size": 155608,
      "triangles": 2854,
      "file": "src/assets/builtin/panasonic-sar-es120fu-open-glass-v0.1.2-near.glb"
    },
    {
      "id": "builtin-storeexpress-61-838-6-1-black-flat-open-h910-reference-0.1.2-near-dde04b95c22b",
      "sha": "dde04b95c22b8b80aa04fbe91b2b695e822c54d0068848af74586fb108c073e6",
      "size": 43716,
      "triangles": 956,
      "file": "src/assets/builtin/storeexpress-61-838-6-1-black-flat-open-h910-reference-v0.1.2-near.glb"
    },
    {
      "id": "builtin-storeexpress-61-809-53-2-white-0.1.0-near-0ac46a5af954",
      "sha": "0ac46a5af954c0514caed114ce19b2eb97c172c440cce4e07a5cf5ca188d249e",
      "size": 147636,
      "triangles": 2496,
      "file": "src/assets/builtin/storeexpress-61-809-53-2-white-v0.1.0-near.glb"
    }
  ],
  "fixtures": [
    {
      "id": "fixture-fictional-mini-super-hibiki-20261227-cage-a",
      "assetId": "builtin-makitech-mpr3-c-cage-8576561700-reference-0.1.1-near-f58200791ab4",
      "assetSha": "f58200791ab4174a932c29404dd34a29b8ba921c6df6b8c5bccf649d87c973bc",
      "levelId": "level_ground",
      "rawTriangles": 3976
    },
    {
      "id": "fixture-fictional-mini-super-hibiki-20261227-stock-a",
      "assetId": "builtin-tanico-tre-pr-150-0.1.0-near-cd173f5ecf9c",
      "assetSha": "cd173f5ecf9caad79791ed41acd4003247dc1605e4e1ae4f8fedc3b65194df35",
      "levelId": "level_ground",
      "rawTriangles": 5232
    },
    {
      "id": "fixture-fictional-mini-super-hibiki-20261227-stock-b",
      "assetId": "builtin-tanico-tre-pr-150-0.1.0-near-cd173f5ecf9c",
      "assetSha": "cd173f5ecf9caad79791ed41acd4003247dc1605e4e1ae4f8fedc3b65194df35",
      "levelId": "level_ground",
      "rawTriangles": 5232
    },
    {
      "id": "fixture-fictional-mini-super-hibiki-20261227-freezer-back",
      "assetId": "builtin-jcm-jcmc310-closed-0.1.2-near-2cfcdfe81d7f",
      "assetSha": "2cfcdfe81d7f8b571b326c638d2cc7a5905cb5f8b4fa4ce82b4b3e7a3f0def32",
      "levelId": "level_ground",
      "rawTriangles": 1368
    },
    {
      "id": "fixture-fictional-mini-super-hibiki-20261227-fridge-back",
      "assetId": "builtin-hoshizaki-hr120bt-handle683-0.1.0-near-53735430e539",
      "assetSha": "53735430e5395689eca6fd531e28046a993c663cec7e5b0b499cde383439bd64",
      "levelId": "level_ground",
      "rawTriangles": 1824
    },
    {
      "id": "fixture-fictional-mini-super-hibiki-20261227-prep",
      "assetId": "builtin-tanico-tre-wt150nb-0.1.0-near-3e21cdca239a",
      "assetSha": "3e21cdca239a063934374af34548a76255cd2b9b78f5d02d0e74c90b1d24a8cd",
      "levelId": "level_ground",
      "rawTriangles": 1428
    },
    {
      "id": "fixture-fictional-mini-super-hibiki-20261227-sink",
      "assetId": "builtin-maruzen-bs2-126n-0.1.1-near-53d8110509d3",
      "assetSha": "53d8110509d3d920663c99c653059435e277d8bb334e8db836542bd4794a1c4a",
      "levelId": "level_ground",
      "rawTriangles": 3376
    },
    {
      "id": "fixture-fictional-mini-super-hibiki-20261227-cage-b",
      "assetId": "builtin-makitech-mpr3-c-cage-8576561700-reference-0.1.1-near-f58200791ab4",
      "assetSha": "f58200791ab4174a932c29404dd34a29b8ba921c6df6b8c5bccf649d87c973bc",
      "levelId": "level_ground",
      "rawTriangles": 3976
    },
    {
      "id": "fixture-fictional-mini-super-hibiki-20261227-low-1",
      "assetId": "builtin-storeexpress-61-535-29-1-black-board-double-0.1.0-near-e59d895709fc",
      "assetSha": "e59d895709fce2bbef029a8c71dac5020213f3e09471970ec02dcade94575adf",
      "levelId": "level_ground",
      "rawTriangles": 1108
    },
    {
      "id": "fixture-fictional-mini-super-hibiki-20261227-low-2",
      "assetId": "builtin-storeexpress-61-535-29-1-black-board-double-0.1.0-near-e59d895709fc",
      "assetSha": "e59d895709fce2bbef029a8c71dac5020213f3e09471970ec02dcade94575adf",
      "levelId": "level_ground",
      "rawTriangles": 1108
    },
    {
      "id": "fixture-fictional-mini-super-hibiki-20261227-low-3",
      "assetId": "builtin-storeexpress-61-535-29-1-black-board-double-0.1.0-near-e59d895709fc",
      "assetSha": "e59d895709fce2bbef029a8c71dac5020213f3e09471970ec02dcade94575adf",
      "levelId": "level_ground",
      "rawTriangles": 1108
    },
    {
      "id": "fixture-fictional-mini-super-hibiki-20261227-low-4",
      "assetId": "builtin-storeexpress-61-535-29-1-black-board-double-0.1.0-near-e59d895709fc",
      "assetSha": "e59d895709fce2bbef029a8c71dac5020213f3e09471970ec02dcade94575adf",
      "levelId": "level_ground",
      "rawTriangles": 1108
    },
    {
      "id": "fixture-fictional-mini-super-hibiki-20261227-high-1",
      "assetId": "builtin-storeexpress-61-651-3-4-black-net-double-0.1.0-near-efc53dee714c",
      "assetSha": "efc53dee714ce7a12302cbd5830a7c40e5d10a410aa95c0154063afd1e8421e0",
      "levelId": "level_ground",
      "rawTriangles": 1628
    },
    {
      "id": "fixture-fictional-mini-super-hibiki-20261227-high-2",
      "assetId": "builtin-storeexpress-61-651-3-4-black-net-double-0.1.0-near-efc53dee714c",
      "assetSha": "efc53dee714ce7a12302cbd5830a7c40e5d10a410aa95c0154063afd1e8421e0",
      "levelId": "level_ground",
      "rawTriangles": 1628
    },
    {
      "id": "fixture-fictional-mini-super-hibiki-20261227-high-3",
      "assetId": "builtin-storeexpress-61-651-3-4-black-net-double-0.1.0-near-efc53dee714c",
      "assetSha": "efc53dee714ce7a12302cbd5830a7c40e5d10a410aa95c0154063afd1e8421e0",
      "levelId": "level_ground",
      "rawTriangles": 1628
    },
    {
      "id": "fixture-fictional-mini-super-hibiki-20261227-high-4",
      "assetId": "builtin-storeexpress-61-651-3-4-black-net-double-0.1.0-near-efc53dee714c",
      "assetSha": "efc53dee714ce7a12302cbd5830a7c40e5d10a410aa95c0154063afd1e8421e0",
      "levelId": "level_ground",
      "rawTriangles": 1628
    },
    {
      "id": "fixture-fictional-mini-super-hibiki-20261227-wood-1",
      "assetId": "builtin-aichi-display-nkb120-back-open-box-shelf-reference-0.1.1-near-a5844ca1e882",
      "assetSha": "a5844ca1e882d5d2708710f1dfa8aeb12e9d6836f7288e1a03933b9cd8ef622a",
      "levelId": "level_ground",
      "rawTriangles": 1132
    },
    {
      "id": "fixture-fictional-mini-super-hibiki-20261227-wood-2",
      "assetId": "builtin-aichi-display-nkb120-back-open-box-shelf-reference-0.1.1-near-a5844ca1e882",
      "assetSha": "a5844ca1e882d5d2708710f1dfa8aeb12e9d6836f7288e1a03933b9cd8ef622a",
      "levelId": "level_ground",
      "rawTriangles": 1132
    },
    {
      "id": "fixture-fictional-mini-super-hibiki-20261227-wood-3",
      "assetId": "builtin-aichi-display-nkb120-back-open-box-shelf-reference-0.1.1-near-a5844ca1e882",
      "assetSha": "a5844ca1e882d5d2708710f1dfa8aeb12e9d6836f7288e1a03933b9cd8ef622a",
      "levelId": "level_ground",
      "rawTriangles": 1132
    },
    {
      "id": "fixture-fictional-mini-super-hibiki-20261227-freezer-shop",
      "assetId": "builtin-galilei-mrs060fwsr2-15-closed-rear7435-reference-0.1.0-near-c2494bf24e7d",
      "assetSha": "c2494bf24e7d745aeb8c8f8ee2dc00d6f93c964263335c87efbb760f443703ff",
      "levelId": "level_ground",
      "rawTriangles": 712
    },
    {
      "id": "fixture-fictional-mini-super-hibiki-20261227-chilled-1",
      "assetId": "builtin-panasonic-sar350tvc-open-three-shelf-glass-sides-0.1.0-near-69496f02330c",
      "assetSha": "69496f02330cc5f27808a25f33c0f9e914b7744b786f85cf754bbdee39b3696f",
      "levelId": "level_ground",
      "rawTriangles": 1242
    },
    {
      "id": "fixture-fictional-mini-super-hibiki-20261227-chilled-2",
      "assetId": "builtin-panasonic-sar350tvc-open-three-shelf-glass-sides-0.1.0-near-69496f02330c",
      "assetSha": "69496f02330cc5f27808a25f33c0f9e914b7744b786f85cf754bbdee39b3696f",
      "levelId": "level_ground",
      "rawTriangles": 1242
    },
    {
      "id": "fixture-fictional-mini-super-hibiki-20261227-island-1",
      "assetId": "builtin-panasonic-sar-es120fu-open-glass-0.1.2-near-f69eec6328e1",
      "assetSha": "f69eec6328e195344c1c6c1b19383f639399fce5bc03ac389671f1da3f9973f2",
      "levelId": "level_ground",
      "rawTriangles": 2854
    },
    {
      "id": "fixture-fictional-mini-super-hibiki-20261227-island-2",
      "assetId": "builtin-panasonic-sar-es120fu-open-glass-0.1.2-near-f69eec6328e1",
      "assetSha": "f69eec6328e195344c1c6c1b19383f639399fce5bc03ac389671f1da3f9973f2",
      "levelId": "level_ground",
      "rawTriangles": 2854
    },
    {
      "id": "fixture-fictional-mini-super-hibiki-20261227-cash-1",
      "assetId": "builtin-storeexpress-61-838-6-1-black-flat-open-h910-reference-0.1.2-near-dde04b95c22b",
      "assetSha": "dde04b95c22b8b80aa04fbe91b2b695e822c54d0068848af74586fb108c073e6",
      "levelId": "level_ground",
      "rawTriangles": 956
    },
    {
      "id": "fixture-fictional-mini-super-hibiki-20261227-cash-2",
      "assetId": "builtin-storeexpress-61-838-6-1-black-flat-open-h910-reference-0.1.2-near-dde04b95c22b",
      "assetSha": "dde04b95c22b8b80aa04fbe91b2b695e822c54d0068848af74586fb108c073e6",
      "levelId": "level_ground",
      "rawTriangles": 956
    },
    {
      "id": "fixture-fictional-mini-super-hibiki-20261227-bag-aux-1",
      "assetId": "builtin-storeexpress-61-809-53-2-white-0.1.0-near-0ac46a5af954",
      "assetSha": "0ac46a5af954c0514caed114ce19b2eb97c172c440cce4e07a5cf5ca188d249e",
      "levelId": "level_ground",
      "rawTriangles": 2496
    },
    {
      "id": "fixture-fictional-mini-super-hibiki-20261227-bag-aux-2",
      "assetId": "builtin-storeexpress-61-809-53-2-white-0.1.0-near-0ac46a5af954",
      "assetSha": "0ac46a5af954c0514caed114ce19b2eb97c172c440cce4e07a5cf5ca188d249e",
      "levelId": "level_ground",
      "rawTriangles": 2496
    }
  ],
  "openingIds": [
    "opening-fictional-mini-super-hibiki-20261227-cold-refill",
    "opening-fictional-mini-super-hibiki-20261227-entry",
    "opening-fictional-mini-super-hibiki-20261227-exit",
    "opening-fictional-mini-super-hibiki-20261227-receiving",
    "opening-fictional-mini-super-hibiki-20261227-refill",
    "opening-fictional-mini-super-hibiki-20261227-show-center",
    "opening-fictional-mini-super-hibiki-20261227-show-left"
  ],
  "rawTriangles": 56560
};
const ROOT='/tmp/offline-cg-source-package-hibiki-facade-fallback-isolation-1258';
const NATIVE_SHA='1b7fec7027a4beaf35c559b470f0f95e8a6090404cdaffeedb02930ed58a7ddd';
const SOURCE_SHA='0cf97960e1081dd14c012aa3f8a8ee84c0ec26b7cc81cccffbfc431e7de72f63';
const PREVIOUS_MEMO_SOURCE_SHA='dd652a043312e8ffdfcc650f24ca39b6a61ac4fc7a80901e00ef5f56c6a28443';
const exact=(a:any,b:any)=>JSON.stringify(a)===JSON.stringify(b);
const close=(a:number,b:number,t=0.0001)=>Number.isFinite(a)&&Math.abs(a-b)<=t;
test('HIBIKI original native exact fallback Source isolation candidate raw only',async()=>{
 const mp=env('FP_HIBIKI_MANIFEST'),mh=env('FP_HIBIKI_MANIFEST_SHA'),out=env('FP_HIBIKI_OUT');
 check(process.cwd()===ROOT&&realpathSync(ROOT)===ROOT,'private exact root');
 const rawM=readPinned(mp,mh,65536),m=JSON.parse(rawM.toString('utf8'));
 check(rawM.equals(Buffer.from(JSON.stringify(m,null,2)+'\n'))&&m.schemaVersion===1&&m.scope==='hibiki-facade-fallback-isolation-native-raw-only'&&m.sourceRoot===ROOT&&m.sourceSha===SOURCE_SHA&&m.nativeSha===NATIVE_SHA,'manifest identity');
 check(m.outputDir===out&&dirname(out)==='/tmp'&&out==='/tmp/hibiki-retail-1258-facade-fallback-isolation-native-raw-v2'&&!existsSync(out),'fresh exact output');
 const receipt:any={terminal:'HOLD',scope:'HIBIKI source1258 exact fallback Source isolation candidate raw only; unchanged caps/strict source guard; no browser/renderer/video/package admission',rendererAdmission:false,videoAdmission:false,packageAdmission:false};
 mkdirSync(out);const rec=()=>writeFileSync(join(out,'receipt.json'),JSON.stringify(receipt,null,2)+'\n');rec();
 let restore:undefined|(()=>void),scene:Awaited<ReturnType<typeof createDetailedExportScene>>|undefined,staged:ReturnType<typeof createGlbExportStaging>|undefined;
 try{
  receipt.sourceInventory=inventory(ROOT);check(receipt.sourceInventory.files===1258&&receipt.sourceInventory.sha256===SOURCE_SHA,'source inventory exact');
  receipt.backend=verifyBackend(ROOT);readPinned(join(ROOT,'scripts/offline-cg/hibikiFacadeFallbackIsolationNativeRaw.worker.ts'),m.workerSha,65536);readPinned(join(ROOT,'scripts/offline-cg/vitest.hibiki-facade-fallback-isolation-native-raw.config.ts'),m.configSha,65536);
  check(sha(readFileSync(req.resolve('three/examples/jsm/exporters/GLTFExporter.js')))==='318c588c527d03528a60610a4fc420018375a5c1bcf520e48f3666c5bc28d90d','exact r185 writer source');
  readPinned(join(ROOT,'src/lib/exportOpaqueImageStagingAdapter.ts'),m.adapterSha,65536);readPinned(join(ROOT,'src/lib/exportOpaqueImagePlanning.ts'),m.plannerSha,65536);
  const prior=JSON.parse(readPinned('/tmp/hibiki-retail-1255-A-raw/receipt.json','b0fffee21e5c09810b603d8e0b0fda1ed5e5f3616bcad44ac4ca1bee40300deb',65536).toString('utf8'));
  check(prior.terminal==='HOLD'&&prior.error==='Error: native encoder count/RGBA budget'&&prior.nativeSha===NATIVE_SHA&&prior.canonicalSha==='ddec6440da2409dff107d7d3b1682e0068c53981b97ed88b3ab7d8ed52e51217','exact A HOLD original');
  const scopes=[
    ['/tmp/hibiki-public-adapter-1258-synthetic/receipt.json','772e30fd627e5143dbe9d4429c928c810d6d5cd79278d8fc51502b8147711b51','PUBLIC_STAGING_ADAPTER_SYNTHETIC_LOGICAL_EXACT_ONLY','2cb0c3f224ec3fea4d09ed267fbf2b91c47201e0379f663dfdb80b4b60e74681'],
    ['/tmp/hibiki-public-mip-1258-synthetic/receipt.json','185b2a4105ee2190d8638e9a51cfa4bd935bef0c9435943ffcd0af5c25dbc693','PUBLIC_MIP_BASE_SHARING_SYNTHETIC_LOGICAL_EXACT_ONLY','2bdcd1be939dbebf36c39ef8a4b680962b3a1eb3e38ca965e5a79be78e419eb5'],
    ['/tmp/hibiki-public-one-mr-1258-synthetic/receipt.json','7d6ed4a9bc94cb0c92e692c8e7e0758c61ea944e666175bfb6f0fa27cd3943b2','PUBLIC_ONE_MR_STAGING_SYNTHETIC_LOGICAL_EXACT_ONLY','544d6390d0497ad8dcd40c4737c7971055b1d135b392ecd0d207eed21e5b6b07'],
    ['/tmp/hibiki-public-normal-1258-synthetic/receipt.json','67236e9fa99920a9641fa3ffe7072aa1e477ddbfa2705364e65e9aec9db783be','PUBLIC_NORMAL_SIGN_BAKE_SYNTHETIC_LOGICAL_EXACT_ONLY','6399edd86d62155b55631edb21c2df9da0466ace60c5e8b02cd2e0cf89eebb97'],
    ['/tmp/hibiki-public-memo-v2-1258-synthetic/receipt.json','2a2be72779964069437336a63a1102694cc6c8cc3ee6686e28c2b140a6b93b19','PUBLIC_DERIVED_MEMO_SYNTHETIC_LOGICAL_EXACT_ONLY',PREVIOUS_MEMO_SOURCE_SHA]
  ];
  check(exact(m.syntheticScopes,scopes),'manifest exact five synthetic proofs');
  for(const [file,hash,terminal,source] of scopes){const w=JSON.parse(readPinned(file,hash,65536).toString('utf8'));
    check(w.terminal===terminal&&w.sourceInventory.sha256===source&&w.logicalExact===true&&w.legacyA0A1RawExact===true&&w.rendererAdmission===false&&w.arms[1].queue.enqueued<w.arms[0].queue.enqueued&&w.arms[1].queue.rejected===0,'independent synthetic proof '+terminal);}
  const oldPublic=JSON.parse(readPinned('/tmp/hibiki-retail-1258-public-stage-B-raw/receipt.json','f461d17f8127feb6f359d186365300ed4ee4842c7542e8e7b7abbeb90b69a2e7',65536).toString('utf8'));
  check(oldPublic.terminal==='HOLD'&&oldPublic.error==='Error: native encoder count/RGBA budget'&&oldPublic.nativeSha===NATIVE_SHA&&oldPublic.canonicalSha===prior.canonicalSha,'previous public native HOLD');
  const oldCensus=JSON.parse(readPinned('/tmp/hibiki-retail-1258-combined-noencode-census/receipt.json','34df5abbe959b350f3536c094d7d7481919f1bc42decabef9bfd54e832959886',65536).toString('utf8'));
  check(oldCensus.terminal==='HOLD'&&oldCensus.error==='Error: Opaque export source read budget'&&oldCensus.atomicSourceRestored===true&&oldCensus.nativeSha===NATIVE_SHA&&oldCensus.encoderQueue.enqueued===0,'prior combined source census native HOLD');
  const oldRosterRaw=readPinned('/tmp/hibiki-retail-1258-combined-noencode-census/source-identity-roster.json','0dce18295c333b2bd20293eddab7d5c5f0dc8d8bc0537bbafdf929da7ab74228',4*1024*1024).toString('utf8');
  // Previous original contains literal backslash+n suffix only; keep original
  // bytes/hash and explicitly decode exactly that representation.
  check(oldRosterRaw.endsWith('\\n'),'old roster representation');
  const oldRoster=JSON.parse(oldRosterRaw.slice(0,-2));
  check(oldRosterRaw===JSON.stringify(oldRoster,null,2)+'\\n','exact old roster reconstruction');
  receipt.previousIdentityCensusSha='34df5abbe959b350f3536c094d7d7481919f1bc42decabef9bfd54e832959886';receipt.previousIdentityRosterSha='0dce18295c333b2bd20293eddab7d5c5f0dc8d8bc0537bbafdf929da7ab74228';
  receipt.oldHoldReceiptSha='b0fffee21e5c09810b603d8e0b0fda1ed5e5f3616bcad44ac4ca1bee40300deb';receipt.oldPublicHoldReceiptSha='f461d17f8127feb6f359d186365300ed4ee4842c7542e8e7b7abbeb90b69a2e7';receipt.syntheticScopes=scopes;
  // Real previous same-native prospective PASS and private preencode B are independently pinned.
  const memoDir='/tmp/hibiki-retail-1258-memo-v2-noencode-census',privateDir='/tmp/hibiki-retail-1255-A-preencode-B-raw';
  const memoSha='62b69fb5910343b70f36eceddb538b627b4627ea3d19134adad36a397d82a668',memoRosterSha='25df8323bf50bcd8807e964543325e1706236758f357f8681678f1637b4c4e36',privateSha='b960812a065a76afd3a3553947cb93a1514097949294113ce13319f2e410a170';
  check(m.memoReceiptSha===memoSha&&m.memoRosterSha===memoRosterSha&&m.privateReferenceReceiptSha===privateSha&&m.privateReferenceRawSha==='1620cde65d016947df9df24cb8c11fae547c5c11cbd777ebe5ffe9c1a1784758','explicit actual prior evidence manifest');
  const memo=JSON.parse(readPinned(join(memoDir,'receipt.json'),memoSha,65536).toString('utf8')),memoRosterRaw=readPinned(join(memoDir,'source-identity-roster.json'),memoRosterSha,4*1024*1024);
  check(memo.terminal==='HIBIKI_MEMO_V2_STAGE_PROSPECTIVE_BUDGET_PASS_NO_ENCODE_ONLY'&&memo.sourceInventory.sha256===PREVIOUS_MEMO_SOURCE_SHA&&memo.nativeSha===NATIVE_SHA&&memo.canonicalSha===prior.canonicalSha&&memo.identityRosterSha===memoRosterSha&&memo.priorIdentityCensusExact===true&&memo.atomicSourceRestored===true&&memo.encoderQueue.enqueued===0&&memo.encoderQueue.resolved===0&&memo.encoderQueue.rejected===0&&memo.projectedEncoder.imageCount===19&&memo.projectedEncoder.rgbaBytes===7094272&&memo.projectedEncoder.unresolved.length===0,'exact previous memo V2 prospective PASS only');
  const privateReference=JSON.parse(readPinned(join(privateDir,'receipt.json'),privateSha,8*1024*1024).toString('utf8'));
  check(privateReference.terminal==='HIBIKI_RETAIL_A_PREENCODE_RAW_DIAGNOSTIC_ONLY'&&privateReference.nativeSha===NATIVE_SHA&&privateReference.canonicalSha===memo.canonicalSha&&privateReference.output.fileSha===m.privateReferenceRawSha&&privateReference.serializedEncoder.enqueued===19&&privateReference.serializedEncoder.encodedRgbaBudget===7094272,'exact prior private preencode B');
  readPinned(join(privateDir,'offline-diagnostic.glb'),m.privateReferenceRawSha,32*1024*1024);
  receipt.memoReceiptSha=memoSha;receipt.memoRosterSha=memoRosterSha;receipt.privateReferenceReceiptSha=privateSha;receipt.privateReferenceRawSha=m.privateReferenceRawSha;
  const holdDir='/tmp/hibiki-retail-1258-memo-v2-native-raw',envHoldDir='/tmp/hibiki-retail-1258-memo-v2-native-raw-hold-symlink';
  const holdSha='59248832e0ccad29a06cef6c0326bd928c506d97d979a627818e2b47ef2c7391',envHoldSha='641705b04bcc065b56a33501891ada54db33ecbe239af07a8e348d493294e560';
  check(m.holdReceiptSha===holdSha&&m.envHoldReceiptSha===envHoldSha,'previous HOLD manifest controls');
  const hold=JSON.parse(readPinned(join(holdDir,'receipt.json'),holdSha,8*1024*1024).toString('utf8')),envHold=JSON.parse(readPinned(join(envHoldDir,'receipt.json'),envHoldSha,65536).toString('utf8'));
  check(hold.terminal==='HOLD'&&hold.error==='Error: source texture reference/version unchanged'&&hold.nativeSha===NATIVE_SHA&&hold.output.fileSha===m.privateReferenceRawSha&&hold.serializedEncoder.enqueued===19&&hold.serializedEncoder.encodedRgbaBudget===7094272&&envHold.terminal==='HOLD'&&envHold.error==='Error: nonregular/symlink input'&&envHold.rawOutputAbsent===true,'both previous HOLDs preserved');
  check(readPinned(join(holdDir,'offline-diagnostic.glb'),m.privateReferenceRawSha,32*1024*1024).equals(readPinned(join(privateDir,'offline-diagnostic.glb'),m.privateReferenceRawSha,32*1024*1024)),'prior actual HOLD raw byte exact private reference');
  receipt.holdReceiptSha=holdSha;receipt.envHoldReceiptSha=envHoldSha;
  const instrumentDir='/tmp/hibiki-retail-1258-memo-v2-native-raw-mutation-diagnostic',instrumentSha='2ef788f62556c3daa2066f4e5286d4c9e20f435456f64669ad6038a63b7f3487';
  check(m.instrumentHoldReceiptSha===instrumentSha,'instrumented HOLD control pin');
  const ins=JSON.parse(readPinned(join(instrumentDir,'receipt.json'),instrumentSha,8*1024*1024).toString('utf8'));
  const obs=ins.sourceMutationObservations;check(ins.terminal==='HOLD'&&ins.error==='Error: source texture reference/version unchanged'&&exact(obs.map((o:any)=>o.changedCount),[0,1,1,1])&&obs.slice(1).every((o:any)=>{const q=o.changed[0];return q.materialIdentity===430&&q.textureIdentity===410&&q.originalSourceIdentity===411&&q.currentSourceIdentity===411&&q.originalImageIdentity===412&&q.currentImageIdentity===412&&q.sourceVersionBefore===0&&q.sourceVersionNow===1&&q.textureVersionBefore===q.textureVersionNow&&Object.values(q.refs).every(Boolean)&&q.slotRestored&&q.normalMapRestored&&q.normalScaleRestored;}),'actual instrumented single version-only HOLD exact');
  check(ins.output.fileSha===m.privateReferenceRawSha&&readPinned(join(instrumentDir,'offline-diagnostic.glb'),m.privateReferenceRawSha,32*1024*1024).equals(readPinned(join(privateDir,'offline-diagnostic.glb'),m.privateReferenceRawSha,32*1024*1024)),'instrumented raw exact private reference');
  check(typeof m.syntheticIsolationReceiptSha==='string'&&/^[a-f0-9]{64}$/.test(m.syntheticIsolationReceiptSha),'explicit fresh actual synthetic receipt SHA');
  const syn=JSON.parse(readPinned('/tmp/hibiki-facade-fallback-isolation-synthetic/receipt.json',m.syntheticIsolationReceiptSha,65536).toString('utf8'));
  check(syn.terminal==='PASS_HIBIKI_FACADE_FALLBACK_SOURCE_ISOLATION_SYNTHETIC_ONLY'&&syn.sourceInventory.sha256===SOURCE_SHA&&syn.exactA0BA1RawBytes===true&&syn.arms.length===3&&syn.negatives.length===10&&syn.negatives.every((q:any)=>q.noFallbackIsolation&&q.sourceExact)&&syn.arms.every((q:any,i:number)=>q.posteriorSourceVersion-q.priorSourceVersion===(i===1?0:1)&&q.sourceBaseAndMipBytesExact&&q.originalSlotsRestored&&q.queue.enqueued===1&&q.queue.encodedRgbaBudget===16384)&&!syn.rendererAdmission&&!syn.nativeAdmission,'actual synthetic A0/B/A1 isolation proof and negatives');
  receipt.instrumentHoldReceiptSha=instrumentSha;receipt.syntheticIsolationReceiptSha=m.syntheticIsolationReceiptSha;
  const raw=readPinned(m.native,NATIVE_SHA,2*1024*1024);receipt.nativeSha=sha(raw);receipt.rawRoster=checkNativeRoster(raw,HIBIKI);
  const doc=parseDocument(raw.toString('utf8'));check(doc&&doc.version===4,'actual native parse');if(!doc)throw Error('native parse');
  check(exact(parseDocument(JSON.stringify(doc)),doc),'parse twice exact');
  check(doc.project.id===HIBIKI.projectId&&doc.project.frontage===12.8&&doc.project.depth===16.4&&doc.project.ceilingHeight===3.3&&doc.fixtures.length===28&&doc.assets.length===14&&doc.walls.length===5&&doc.openings.length===7&&doc.zones.length===9&&doc.ceilings.length===0&&doc.levels.length===1&&!doc.project.planningReference&&!doc.project.tenantContext,'exact original imported roster');
  const canonical=walkthroughSourceCanonicalV1(doc);check(canonical!==null,'canonical source');
  receipt.canonicalSha=sha(canonical!);writeFileSync(join(out,'canonical-source.json'),canonical!,{flag:'wx'});writeFileSync(join(out,'parsed-source.json'),JSON.stringify(doc),{flag:'wx'});
  check(readFileSync(join(out,'canonical-source.json')).equals(readPinned(join(memoDir,'canonical-source.json'),memo.canonicalSha,2*1024*1024))&&readFileSync(join(out,'parsed-source.json')).equals(readPinned(join(memoDir,'parsed-source.json'),'6ec800914c07233f7af5660c29a3acf9e006cf5f26a073d06d6bc065d4660980',2*1024*1024)),'memo native parse/canonical exact');
  check(readFileSync(join(out,'canonical-source.json')).equals(readFileSync(join(privateDir,'canonical-source.json')))&&readFileSync(join(out,'parsed-source.json')).equals(readFileSync(join(privateDir,'parsed-source.json'))),'private reference native source exact');
  const before=JSON.stringify(doc),requests=fixtureImportRequestsForLod('detailed',doc.fixtures,doc.fixtureTypes,doc.assets);check(requests.length===28&&requests.every(r=>r.asset?.storageKey.startsWith('builtin:')),'all28 native requests');
  C=req('@napi-rs/canvas');restore=install();receipt.noEncodeBeforeProjectedGate=true;rec();
  const assets=new Map<string,any>();
  for(const request of requests){const a=request.asset!;if(assets.has(a.id))continue;const e=HIBIKI.assets.find(x=>x.id===a.id);check(e,'exact independent raw asset');if(!e)throw Error('unknown asset');const b=await getBuiltinAssetBlob(a.storageKey);check(b&&b.size===e.size&&b.size===a.byteLength,'builtin size');const bytes=await b!.arrayBuffer(),v=await authenticateVerifiedNativeAsset(bytes);check(v&&v.sha256===e.sha&&v.sha256===sha(new Uint8Array(bytes))&&v.lod==='near'&&a.storageKey.endsWith(v.sha256.slice(0,12)),'builtin certified near exact');const j=structural(Buffer.from(bytes)).j;check((j.images??[]).length===0&&(j.textures??[]).length===0,'source asset texture-free prior audit');assets.set(a.id,{id:a.id,sha:e.sha,bytes,size:e.size});}
  check(assets.size===14,'all14 source assets');receipt.assetRoster=[...assets.values()].map(({bytes,...a})=>a);rec();
  tracePath=join(out,'trace.jsonl');receipt.stage='before-detailed-scene';rec();trace('hibiki:scene:before');
  scene=await createDetailedExportScene({project:doc.project,levels:doc.levels,verticalConnections:doc.verticalConnections,activeLevelId:'level_ground',zones:doc.zones,fixtures:doc.fixtures,fixtureTypes:doc.fixtureTypes,obstacles:doc.obstacles,walls:doc.walls,openings:doc.openings,ceilings:doc.ceilings,materials:doc.materials,assets:doc.assets,viewSettings:doc.viewSettings,cgOptions:{ceilingPolicy:'include-registered'},maxAnisotropy:1,loadGltfScene:async a=>{const entry=assets.get(a.id);check(entry,'unadmitted asset');return parseImportedGltfBuffer(entry.bytes.slice(0));}});
  check(scene.importedCount===28&&!scene.failedImports&&!scene.cancelled&&scene.cgEvidence,'all28 detailed source imported');
  const rows=fixtureRows(scene.root,doc,assets);receipt.fixtureRows=rows;
  check(rows.reduce((n,r)=>n+r.triangleCount,0)===HIBIKI.rawTriangles,'actual source triangles 56560');
  for(const row of rows){const f=doc.fixtures.find(x=>x.id===row.id),e=HIBIKI.fixtures.find(x=>x.id===row.id);check(f&&e&&row.triangleCount===e.rawTriangles&&row.sha===e.assetSha,'fixture identity/triangles');if(!f)throw Error('missing fixture');const swap=f.rotation%180!==0,rw=swap?f.depth:f.width,rd=swap?f.width:f.depth,cx=f.x+f.width/2,cy=f.y+f.depth/2;const plan=[row.worldAabbM.min[0]+6.4,row.worldAabbM.min[2]+8.2,row.worldAabbM.max[0]+6.4,row.worldAabbM.max[2]+8.2];check(plan.every((v,i)=>close(v,[cx-rw/2,cy-rd/2,cx+rw/2,cy+rd/2][i]))&&close(row.worldAabbM.min[1],0)&&close(row.worldAabbM.max[1],f.height)&&close(row.rotationY,-f.rotation*Math.PI/180,1e-9),'0.1mm native fixture AABB '+row.id);}
  receipt.cgEvidence=scene.cgEvidence;check(exact(receipt.fixtureRows,prior.fixtureRows)&&exact(receipt.assetRoster,prior.assetRoster)&&exact(receipt.cgEvidence,prior.cgEvidence)&&receipt.canonicalSha===prior.canonicalSha,'A source prior pre-staging exact');check(scene.cgEvidence!.passiveCeiling===undefined,'zero registered ceiling source');receipt.stage='before-staging';rec();
  const staging=createGlbExportStaging(scene.root,createLevelPresentationState(),{generator:'floorplan v3.0',units:'meters',projectName:doc.project.name,storeType:doc.project.storeType,exportQuality:'detailed',importedFixtureCount:scene.importedCount,cgExport:scene.cgEvidence});
  staged=staging;
  const backend:ExportOpaqueCanvasBackend={
   isVerifiedCanvas:(v:unknown):v is HTMLCanvasElement|OffscreenCanvas=>v!==null&&typeof v==='object'&&v instanceof C.CanvasElement&&ownedCanvases.has(v),
   readRgba:(canvas)=>{const p=(canvas as any).getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;return p instanceof Uint8ClampedArray?p:null;},
   createRgba:(w,h,bytes)=>{const c=actualCanvas(w,h),x=c.getContext('2d'),p=x.createImageData(w,h);p.data.set(bytes);x.putImageData(p,0,0);return c;},
  };
  const allow=(t:THREE.Texture)=> {
    const u=t.userData;
    if(t instanceof THREE.DataTexture)return u.deterministic===true&&Boolean(u.proceduralPbrProfile||u.architecturalAlbedoSurface||u.architecturalMicroSurface||u.architecturalRoughnessSurface||u.architecturalNormalSurface||u.architecturalFloorPresentation||u.architecturalCanonicalSource);
    return backend.isVerifiedCanvas(t.image); // all14 verified texture-free native assets; current-scene actual owned Canvas only
  };
  // Identity-only source roster. No pixels are read by the census, no identity
  // is treated as a byte proof; actual adapter retains its original byte budgets.
  const ids=new Map<object,number>();const id=(o:unknown)=>{if(typeof o!=='object'||o===null)return null;let n=ids.get(o);if(n===undefined){n=ids.size+1;ids.set(o,n);}return n;};
  const visible=new Map<THREE.Material,Set<boolean|'unknown'>>();
  const mark=(mat:THREE.Material,flag:boolean|'unknown')=>{const signs=visible.get(mat)??new Set<boolean|'unknown'>();signs.add(flag);visible.set(mat,signs);};
  staging.root.traverseVisible(o=>{
   const q=o as THREE.Mesh,m=q.material,g=q.geometry;if(!m)return;
   const a=Array.isArray(m)?m:[m];
   if(q.type!=='Mesh'||!g?.hasAttribute('position')){a.forEach(x=>mark(x,'unknown'));return;}
   if(Array.isArray(m)){
    if(!g.groups.length||g.groups.some(x=>!Number.isInteger(x.materialIndex)||x.materialIndex!<0||x.materialIndex!>=a.length)){a.forEach(x=>mark(x,'unknown'));return;}
    for(const x of g.groups)mark(a[x.materialIndex!],g.hasAttribute('tangent'));
   }else mark(m,g.hasAttribute('tangent'));
  });
  function row(t:THREE.Texture,key:string){
   const i=t.image as any,w=i?.width,h=i?.height,m=t.mipmaps as any[];
   const n=typeof w==='number'&&typeof h==='number'&&Number.isSafeInteger(w)&&Number.isSafeInteger(h)&&w>0&&h>0?w*h*4:null;
   return {key,texture:id(t),source:id(t.source),image:id(i),baseData:id(i?.data),mipArray:id(m),mip0Data:id(m[0]?.data),levels:m.map(l=>({identity:id(l),data:id(l.data),bytes:l.data?.byteLength,w:l.width,h:l.height})),
    width:w,height:h,baseRgbaBytes:n,chainBytes:m.reduce((a,l)=>a+(l.data?.byteLength??0),0),type:t.type,format:t.format,color:t.colorSpace,flip:t.flipY,mime:t.userData.mimeType??'image/png',
    generateMipmaps:t.generateMipmaps,min:t.minFilter,mag:t.magFilter,wrapS:t.wrapS,wrapT:t.wrapT,
    name:t.name,kind:t instanceof THREE.DataTexture?'data':backend.isVerifiedCanvas(i)?'owned-canvas':'unknown',approved:allow(t),
    mipFilter:t.userData.deterministicCpuMipFilter??null,deterministic:t.userData.deterministic===true,tileable:t.userData.tileable===true,provenMipMetadata:t.userData.deterministicCpuMipChain===true};
  }
  const snapshots:any[]=[],materialRows:any[]=[];
  for(const m of staging.materials){
   const p=m as THREE.MeshStandardMaterial,ts=Object.entries(m).filter(([,v])=>v instanceof THREE.Texture) as [string,THREE.Texture][];
   const slots=ts.map(([key,t])=>row(t,key));
   materialRows.push({id:id(m),name:m.name,visibleFlags:[...(visible.get(m)??[])],normalScale:p.normalScale?.toArray()??null,normalMapType:p.normalMapType??null,
      mr:p.metalnessMap&&p.roughnessMap?(p.metalnessMap===p.roughnessMap?'packed':'separate'):(p.metalnessMap?'metal-only':p.roughnessMap?'rough-only':'none'),slots});
   for(const [key,t]of ts)snapshots.push({m,key,t,source:t.source,sourceVersion:t.source.version,version:t.version,image:t.image,mips:t.mipmaps,levels:t.mipmaps.map(l=>({l,data:l.data})),normal:p.normalMap,normalScale:p.normalScale?.toArray()});
  }
  const slots=materialRows.flatMap(m=>m.slots),group=(key:string,bytesKey:string)=>{
    const map=new Map<number,any>();for(const r of slots){const k=r[key];if(k===null)continue;const x=map.get(k)??{id:k,slots:0,bytes:r[bytesKey],roles:new Set<string>(),images:new Set<number>(),names:new Set<string>()};x.slots++;x.roles.add(r.key);x.images.add(r.image);x.names.add(r.name);map.set(k,x);}
    return [...map.values()].map(x=>({...x,roles:[...x.roles].sort(),images:[...x.images],names:[...x.names].sort()}));
  };
  const byTexture=group('texture','baseRgbaBytes'),byImage=group('image','baseRgbaBytes'),bySource=group('source','baseRgbaBytes'),byMip0=group('mip0Data','baseRgbaBytes');
  const levelBytes=new Map<number,number>();for(const r of slots)for(const l of r.levels)if(l.data!==null&&typeof l.bytes==='number'){const old=levelBytes.get(l.data);check(old===undefined||old===l.bytes,'same mip level byte length');levelBytes.set(l.data,l.bytes);}
  const sum=(a:any[],k:string)=>a.reduce((n,x)=>n+(x[k]??0),0);
  const unique=byTexture.map(t=>slots.find(r=>r.texture===t.id)!);
  const census={scope:'identity observations, not byte equivalence or encoder prediction',materials:materialRows.length,visibleMaterials:materialRows.filter(m=>m.visibleFlags.length).length,slots:slots.length,uniqueTextures:byTexture.length,uniqueImages:byImage.length,uniqueSources:bySource.length,
    uniqueMip0Data:byMip0.length,uniqueLevelData:levelBytes.size,assignedBaseBytes:sum(slots,'baseRgbaBytes'),uniqueTextureBaseBytes:sum(byTexture,'bytes'),uniqueImageBaseBytes:sum(byImage,'bytes'),uniqueSourceBaseBytes:sum(bySource,'bytes'),uniqueMip0BaseBytes:sum(byMip0,'bytes'),uniqueLevelBytes:[...levelBytes.values()].reduce((a,b)=>a+b,0),
    uniqueTextureFullChainBytes:sum(unique,'chainBytes'),conservativeOncePerWrapperReadCost:sum(unique,'baseRgbaBytes')+2*sum(unique,'chainBytes'),caps:{sourceRead:128*1024*1024,canonical:8*1024*1024,encodeCount:512,encodeRgba:128*1024*1024},
    mipSlots:slots.filter(x=>x.levels.length>0).length,mr:materialRows.reduce((o,m)=>(o[m.mr]=(o[m.mr]??0)+1,o),{} as Record<string,number>),normalMixed:materialRows.filter(m=>m.visibleFlags.includes(true)&&m.visibleFlags.includes(false)&&m.slots.some(x=>x.key==='normalMap')).length};
  const currentRoster={materialRows,byTexture,byImage,bySource,byMip0};
  check(exact(census,oldCensus.identityCensus)&&exact(currentRoster,oldRoster),'exact prior identity roster and census');
  receipt.priorIdentityCensusExact=true;check(exact(census,memo.identityCensus)&&exact(currentRoster,JSON.parse(memoRosterRaw.toString('utf8'))),'actual memo identity exact');
  writeFileSync(join(out,'source-identity-roster.json'),JSON.stringify(currentRoster,null,2)+'\n',{flag:'wx'});
  check(exact(JSON.parse(readFileSync(join(out,'source-identity-roster.json'),'utf8')),currentRoster),'strict JSON roster readback');
  receipt.identityCensus=census;receipt.identityRosterSha=sha(readFileSync(join(out,'source-identity-roster.json')));check(readFileSync(join(out,'source-identity-roster.json')).equals(memoRosterRaw),'actual memo identity bytes exact');receipt.stage='identity-census-before-adapter';rec();
  // Observation only: object references and versions are read, never touched.
  // Preserve the original strict assertions below exactly.
  // Exactly one previously observed fallback source. Additional independent proof
  // reads are accounted under the unchanged 128MiB source-read budget.
  const fallbackRows=snapshots.filter(q=>id(q.m)===430&&q.key==='roughnessMap'&&id(q.t)===410&&id(q.source)===411&&id(q.image)===412);
  check(fallbackRows.length===1,'exact actual isolated fallback target identity');
  const fallback=fallbackRows[0],fallbackMat=fallback.m as THREE.MeshStandardMaterial;
  let fallbackProofReadBytes=0;const fallbackProofRows:any[]=[];
  const readFallbackBytes=()=>{
   const image=fallback.t.image as any;check(backend.isVerifiedCanvas(image)&&image.width===128&&image.height===32,'exact fallback owned source dimensions');
   const p=backend.readRgba(image);check(p&&p.length===16384,'fallback base bytes');
   const levels=fallback.t.mipmaps.map(l=>{check(l.data instanceof Uint8Array,'exact fallback mip data');return {w:l.width,h:l.height,bytes:l.data.byteLength,sha:sha(l.data)}});
   fallbackProofReadBytes+=p!.byteLength+levels.reduce((n,l)=>n+l.bytes,0);
   check(fallbackProofReadBytes+(receipt.adapter?.rawReadBytes??0)<=128*1024*1024,'combined original source-read cap including fallback proof');
   return {baseSha:sha(p!),levels,sourceVersion:fallback.t.source.version,textureVersion:fallback.t.version,metadata:JSON.stringify(fallback.t.userData)};
  };
  const fallbackBaseline=readFallbackBytes();let detachedWriter:THREE.Texture|undefined,detachedSource:THREE.Source<unknown>|undefined,detachedMips:THREE.Texture['mipmaps']|undefined;
  function proveFallback(boundary:string,isolated:boolean){
   const proof=readFallbackBytes();check(exact(proof,fallbackBaseline),'fallback original bytes/mip/versions exact');
   const live=fallbackMat.roughnessMap!;if(boundary==='after-adapter-before-export'){detachedWriter=live;detachedSource=live.source;detachedMips=live.mipmaps;}
   const writer=isolated?detachedWriter!:live;
   check(live===(boundary==='after-adapter-before-export'?detachedWriter:fallback.t),'actual export callback restored original slot');
   check(fallbackMat.metalnessMap===null,'legacy one-MR null metal retained');
   if(isolated){check(writer!==fallback.t&&writer.source===detachedSource&&writer.mipmaps===detachedMips&&writer.source!==fallback.source&&writer.image===fallback.image&&writer.mipmaps!==fallback.mips&&writer.mipmaps.length===fallback.levels.length&&writer.mipmaps.every((l,i)=>l===fallback.levels[i].l&&l.data===fallback.levels[i].data),'only fallback writer Source wrapper isolated');}
   else check(writer===fallback.t,'original fallback slot restored');
   fallbackProofRows.push({boundary,isolated,sourceProof:proof,liveSlotRestored:live===fallback.t,writerSourceVersion:writer.source.version});receipt.fallbackProofRows=fallbackProofRows;receipt.fallbackProofReadBytes=fallbackProofReadBytes;rec();
  }
  const sourceMutationObservations:any[]=[];
  function observeSource(restored:boolean,boundary:string){
   const changed=[];
   for(const q of snapshots){
    const p=q.m as THREE.MeshStandardMaterial;
    const refs={source:q.t.source===q.source,image:q.t.image===q.image,mips:q.t.mipmaps===q.mips,levelCount:q.t.mipmaps.length===q.levels.length,levels:q.levels.every((l:any,i:number)=>q.t.mipmaps[i]===l.l&&q.t.mipmaps[i]?.data===l.data)};
    const sourceVersionSame=q.t.source.version===q.sourceVersion,textureVersionSame=q.t.version===q.version;
    const slotRestored=(q.m as any)[q.key]===q.t,normalMapRestored=p.normalMap===q.normal,normalScaleRestored=exact(p.normalScale?.toArray(),q.normalScale);
    if(!Object.values(refs).every(Boolean)||!sourceVersionSame||!textureVersionSame||(restored&&(!slotRestored||!normalMapRestored||!normalScaleRestored))){
     changed.push({materialIdentity:id(q.m),materialName:q.m.name,key:q.key,textureIdentity:id(q.t),textureName:q.t.name,originalSourceIdentity:id(q.source),currentSourceIdentity:id(q.t.source),originalImageIdentity:id(q.image),currentImageIdentity:id(q.t.image),refs,sourceVersionBefore:q.sourceVersion,sourceVersionNow:q.t.source.version,textureVersionBefore:q.version,textureVersionNow:q.t.version,slotRestored,normalMapRestored,normalScaleRestored});
    }
   }
   const row={boundary,restoredExpected:restored,sourceSlots:snapshots.length,changedCount:changed.length,changed};
   sourceMutationObservations.push(row);receipt.sourceMutationObservations=sourceMutationObservations;rec();
  }
  function sourceUntouched(restored:boolean,boundary:string){
   observeSource(restored,boundary);
   for(const q of snapshots){check(q.t.source===q.source&&q.t.source.version===q.sourceVersion&&q.t.version===q.version&&q.t.image===q.image&&q.t.mipmaps===q.mips&&q.t.mipmaps.length===q.levels.length&&q.levels.every((l:any,i:number)=>q.t.mipmaps[i]===l.l&&q.t.mipmaps[i].data===l.data),'source texture reference/version unchanged');
     if(restored){check((q.m as any)[q.key]===q.t,'original stage slot restored');const p=q.m as THREE.MeshStandardMaterial;check(p.normalMap===q.normal&&exact(p.normalScale?.toArray(),q.normalScale),'original normal restored');}}
  }
  let adapted:ReturnType<typeof stageOpaqueExportImages>|null=null;
  try{
    adapted=stageOpaqueExportImages(staging,backend,allow,{sourceCertifiedMipBaseSharing:true,sourceCertifiedOneMrPacking:true,sourceCertifiedNormalBake:true,sourceCertifiedDerivedMemo:true,sourceCertifiedFacadeFallbackSourceIsolation:true});
    staged=adapted.staging;receipt.adapter=adapted.report;sourceUntouched(false,'after-adapter-before-projection');const {facadeFallbackSourceIsolated,...unchangedAdapter}=receipt.adapter;check(facadeFallbackSourceIsolated===1&&exact(unchangedAdapter,memo.adapter),'only one source wrapper isolation; previous memo adapter report exact');
    proveFallback('after-adapter-before-export',true);
    receipt.stage='combined-adapter-budget-pass-before-encode';rec();
    // Prospective identity count after adapter. Only known standard material
    // map/MR/normal/emissive/AO roles. For any remaining writer-derived MR or
    // sign normal, reserve a unique canvas per visible material/tangent key.
    // Other extensions are unresolved, not assumed free.
    const imageKeys=new Map<string,number>(),unknown:string[]=[];
    const addImage=(t:THREE.Texture,key?:string)=>{const a=t.image as any,w=a?.width,h=a?.height;check(Number.isSafeInteger(w)&&Number.isSafeInteger(h)&&w>0&&h>0,'projected image dimensions');const k=key??[id(a),t.userData.mimeType??'image/png',t.flipY].join(':');imageKeys.set(k,w*h*4);};
    for(const m of staging.materials){
     const tags=visible.get(m);if(!tags?.size)continue;
     const p=m as THREE.MeshStandardMaterial;if(!(m instanceof THREE.MeshStandardMaterial||m instanceof THREE.MeshBasicMaterial)){unknown.push('material:'+id(m));continue;}
     for(const [k,v]of Object.entries(m))if(v instanceof THREE.Texture&&!['map','emissiveMap','aoMap','metalnessMap','roughnessMap','normalMap'].includes(k))unknown.push(k+':'+id(m));
     for(const k of ['map','emissiveMap','aoMap']){const t=(p as any)[k];if(t instanceof THREE.Texture)addImage(t);}
     const metal=p.metalnessMap,rough=p.roughnessMap;
     if(metal||rough){if(metal&&metal===rough)addImage(metal);else{
       if(metal&&rough&&((metal.image as any).width!==(rough.image as any).width||(metal.image as any).height!==(rough.image as any).height)){unknown.push('MR-size:'+id(m));}
       for(const flag of tags){if(flag==='unknown'){unknown.push('MR-tangent:'+id(m));continue;}addImage((metal??rough)!,'MR-derived:'+id(m)+':'+(p.normalMap?flag:'single'));}}}
     if(p.normalMap)for(const flag of tags){if(flag==='unknown'){unknown.push('normal-tangent:'+id(m));continue;}const flip=p.normalScale.x<0||(flag?p.normalScale.y<0:p.normalScale.y>0);addImage(p.normalMap,flip?'normal-derived:'+id(m)+':'+flag:undefined);}
    }
    const projected={scope:'prospective image identity count only, not encoder performance or byte equivalence',imageCount:imageKeys.size,rgbaBytes:[...imageKeys.values()].reduce((a,b)=>a+b,0),unresolved:unknown,admission:false};
    receipt.projectedEncoder=projected;receipt.stage='prospective-census-complete';rec();
    receipt.priorPerformanceTarget32Prospective=projected.imageCount<=32;rec();
    check(exact(projected,memo.projectedEncoder)&&!unknown.length&&projected.imageCount===19&&projected.rgbaBytes===7094272&&projected.imageCount<=MAX_ENCODE_COUNT&&projected.rgbaBytes<=MAX_ENCODE_RGBA,'exact projected memo and original caps');
    check(encoderEnqueued===0&&encoderResolved===0&&encoderRejected===0&&encodedRgbaBudget===0,'no encoder calls before exact gate');
    check(receipt.adapter.stats.highWaterBytes<=8*1024*1024&&receipt.adapter.stats.entries<=128&&receipt.adapter.rawReadBytes<=128*1024*1024,'bounded source staging read/cache limits unchanged');
    receipt.stage='actual-native-raw-before-export';rec();encodingPermitted=true;
    const result=await exportGlbFromStaging(adapted.staging);await encodeTail;encodingPermitted=false;
    check(result.type==='model/gltf-binary'&&result.size<=MAX_GLB_BYTES,'GLB cap unchanged');const output=Buffer.from(await result.arrayBuffer());writeFileSync(join(out,'offline-diagnostic.glb'),output,{flag:'wx'});receipt.stage='raw-written-before-audit';rec();observeSource(true,'after-export-before-image-audit');proveFallback('after-export-before-image-audit',true);check(sha(output)===m.privateReferenceRawSha&&output.equals(readPinned(join(privateDir,'offline-diagnostic.glb'),m.privateReferenceRawSha,32*1024*1024)),'actual raw exact prior private B after isolated fallback');
  receipt.output=await summary(output);const {j}=structural(output),nodes=j.nodes??[],roots=nodes.filter((n:any)=>n.name==='Floorplan_DetailedExportModel');
  check(roots.length===1&&roots[0].extras?.importedFixtureCount===28&&roots[0].extras?.cgExport?.ceilingPolicy==='include-registered'&&exact(roots[0].extras.cgExport.includedCeilingIds,[]),'raw root exact');
  const rawFixtures=nodes.filter((n:any)=>n.extras?.importedAssetVerifiedSha256!==undefined);
  check(rawFixtures.length===28&&new Set(rawFixtures.map((n:any)=>n.extras.selectableId)).size===28,'raw imported roster exact');
  for(const n of rawFixtures){const u=n.extras,r=rows.find(r=>r.id===u.selectableId);check(r&&u.importedAssetId===r.asset&&u.importedAssetVerifiedSha256===r.sha&&u.importedAssetVerifiedLod==='near'&&u.importedAssetUniformScaleMicrounits===1000000&&u.levelId==='level_ground'&&u.importedAssetRenderedTriangleCount===r.triangleCount,'raw source identity');check(Array.isArray(n.matrix)&&n.matrix.length===16&&n.matrix.every(Number.isFinite),'raw matrix');if(!r)throw Error('missing raw fixture');const t=new THREE.Matrix4().compose(new THREE.Vector3(...r.position),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),r.rotationY),new THREE.Vector3(1,1,1));check(n.matrix.every((v:number,i:number)=>close(v,t.elements[i],1e-7)),'raw transform');}
  const openings=nodes.filter((n:any)=>n.extras?.selectableType==='opening'&&n.mesh===undefined).map((n:any)=>n.extras.selectableId).sort();
  check(exact(openings,HIBIKI.openingIds),'all seven authored opening groups once');
  const proxies=nodes.filter((n:any)=>n.name?.startsWith('Fixture_')&&!n.name.startsWith('Fixture_ContactShadow')&&n.extras?.selectableType==='fixture'&&!n.extras?.importedAssetVerifiedSha256);check(proxies.length===0,'no fixture proxy');
  check(nodes.filter((n:any)=>n.extras?.selectableType==='ceiling').length===0,'no invented authored ceiling');
  receipt.rawRoles={fixtureRoots:rawFixtures.length,openingGroups:openings,proxyCount:proxies.length,ceilingCount:0};await encodeTail;receipt.serializedEncoder={...queueReceipt(),encodedRgbaBudget};rec();
  check(receipt.output.imageCount>0&&receipt.serializedEncoder.maxActive===1&&receipt.serializedEncoder.active===0&&receipt.serializedEncoder.rejected===0&&receipt.serializedEncoder.enqueued===receipt.serializedEncoder.resolved,'real nonempty images serialized');
    check(receipt.serializedEncoder.enqueued===projected.imageCount&&receipt.serializedEncoder.resolved===projected.imageCount&&receipt.serializedEncoder.encodedRgbaBudget===projected.rgbaBytes&&receipt.output.imageCount===projected.imageCount,'actual exact19 and 7,094,272 projected budget');
    check(exact(receipt.fixtureRows,privateReference.fixtureRows)&&exact(receipt.assetRoster,privateReference.assetRoster)&&exact(receipt.cgEvidence,privateReference.cgEvidence)&&exact(receipt.rawRoles,privateReference.rawRoles),'private reference native identities and actual raw role roster exact');
    sourceUntouched(true,'after-image-audit-before-dispose');proveFallback('after-image-audit-before-dispose',true);staged.dispose();staged=undefined;sourceUntouched(true,'success-after-dispose');proveFallback('success-after-dispose',false);check(sourceMutationObservations.every(o=>o.changedCount===0)&&fallbackProofRows[1].writerSourceVersion===fallbackProofRows[0].writerSourceVersion+1&&fallbackProofRows[2].writerSourceVersion===fallbackProofRows[1].writerSourceVersion&&fallbackProofRows[3].writerSourceVersion===fallbackBaseline.sourceVersion,'only detached Source version increment, all original atomic restoration');
    check(fallbackProofRows.every((q,i)=>q.liveSlotRestored===(i!==0)),'actual dispose callback restored slots before awaited resolution');
    receipt.sourceRestoredBeforeTerminal=true;rec();
  }catch(e){encodingPermitted=false;await encodeTail;receipt.adapterBudgetProjectionOrActualError=String(e);rec();if(adapted&&staged){staged.dispose();staged=undefined;}sourceUntouched(true,'failure-after-dispose');receipt.atomicSourceRestored=true;rec();throw e;}
  receipt.atomicSourceRestored=true;
  check(JSON.stringify(doc)===before&&sha(readFileSync(m.native))===NATIVE_SHA&&inventory(ROOT).sha256===SOURCE_SHA,'source unchanged');
  check(encoderEnqueued===19&&encoderResolved===19&&encoderRejected===0&&encodedRgbaBudget===7094272&&existsSync(join(out,'offline-diagnostic.glb'))&&!encodingPermitted,'bounded actual native encoder and raw');
  receipt.encoderQueue=queueReceipt();receipt.terminal='HIBIKI_FACADE_FALLBACK_ISOLATION_NATIVE_RAW_DIAGNOSTIC_ONLY';receipt.stage='complete';rec();
 }catch(e){receipt.error=String(e);receipt.encoderQueue=queueReceipt();receipt.rawOutputAbsent=!existsSync(join(out,'offline-diagnostic.glb'));rec();throw e;}finally{staged?.dispose();scene?.dispose();restore?.();tracePath=null;}
},120000);
