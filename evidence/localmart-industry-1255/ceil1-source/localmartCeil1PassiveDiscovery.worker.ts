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
const NATIVE_SHA='c386f9cf7ae453360be704bf6ed663dd489e4d9380c2030c9fa6ed41715988c0', SOURCE_SHA='f128aef2c3f0b6df2e03bab15e7899454b630177875e9ac5304a76b509d0d1eb';
const OLD_SOURCE_SHA='f128aef2c3f0b6df2e03bab15e7899454b630177875e9ac5304a76b509d0d1eb',CEIL_NATIVE_SHA='65ac124202139d34ff6a516cdc28ddf3b2662f7e0be87c667bfb72d0a923cc6a',CEIL_CANONICAL_SHA='5c1eee47134d7ef826283c9540f33eaa2a96b1fd8a8ef1dd9f23f07aa9184d61',CEIL_ID='ceiling-mart-fitout-reference-ceil1',PREP_SHA='fced0d9affe3dc19bee0fad0882d72fffaec017697a2c6f9e75053604f2cb4f1';
const CEIL_NATIVE_ID='fiction-localmart';
const ROSTER={
  "assets": [
    {
      "id": "builtin-galilei-mrs060fwsr2-15-closed-rear7435-reference-0.1.0-near-c2494bf24e7d",
      "sha": "c2494bf24e7d745aeb8c8f8ee2dc00d6f93c964263335c87efbb760f443703ff",
      "size": 41032
    },
    {
      "id": "builtin-okamura-63y6am-za75-0.1.2-near-563d2489ec9e",
      "sha": "563d2489ec9e37d051de3ab65288babe6159f7a7eea083fe862d4a17b2ba35e8",
      "size": 224940
    },
    {
      "id": "builtin-panasonic-sar-es120fu-open-glass-0.1.2-near-f69eec6328e1",
      "sha": "f69eec6328e195344c1c6c1b19383f639399fce5bc03ac389671f1da3f9973f2",
      "size": 155608
    },
    {
      "id": "builtin-panasonic-sar350tvc-open-three-shelf-glass-sides-0.1.0-near-69496f02330c",
      "sha": "69496f02330cc5f27808a25f33c0f9e914b7744b786f85cf754bbdee39b3696f",
      "size": 66852
    },
    {
      "id": "builtin-storeexpress-61-26-5-1-white-board-single-0.1.0-near-02516fa40faa",
      "sha": "02516fa40faa511c3b7a34c4f07821cfdd8d693f40fd35afd1d846b10ea8019b",
      "size": 42424
    },
    {
      "id": "builtin-storeexpress-61-535-29-1-black-board-double-0.1.0-near-e59d895709fc",
      "sha": "e59d895709fce2bbef029a8c71dac5020213f3e09471970ec02dcade94575adf",
      "size": 61876
    },
    {
      "id": "builtin-storeexpress-61-778-61-2-black-net-basket-three-tier-0.1.2-near-a0a66e89ded6",
      "sha": "a0a66e89ded6a9fb079bd9472cf7575f27f7abea04fca525dc9bfc9dd6365c96",
      "size": 484000
    },
    {
      "id": "builtin-tanico-tre-pr-150-0.1.0-near-cd173f5ecf9c",
      "sha": "cd173f5ecf9caad79791ed41acd4003247dc1605e4e1ae4f8fedc3b65194df35",
      "size": 338364
    },
    {
      "id": "builtin-teraoka-webspeeza-sl-s-0.1.2-near-67a6dadf195b",
      "sha": "67a6dadf195bccf4d913bd6c0902e3636201686e956d7bf446e216572db3bb77",
      "size": 218204
    },
    {
      "id": "builtin-yamato-pvn901ec100-0.1.2-near-38cbd1f19218",
      "sha": "38cbd1f19218ce412274eb245c7e993ed629ca6a42bcec6b081e87e143178ebe",
      "size": 115448
    }
  ],
  "fixtures": [
    {
      "id": "fx-mart-basket",
      "assetId": "builtin-storeexpress-61-778-61-2-black-net-basket-three-tier-0.1.2-near-a0a66e89ded6",
      "assetSha": "a0a66e89ded6a9fb079bd9472cf7575f27f7abea04fca525dc9bfc9dd6365c96",
      "levelId": "level_ground"
    },
    {
      "id": "fx-mart-cart",
      "assetId": "builtin-yamato-pvn901ec100-0.1.2-near-38cbd1f19218",
      "assetSha": "38cbd1f19218ce412274eb245c7e993ed629ca6a42bcec6b081e87e143178ebe",
      "levelId": "level_ground"
    },
    {
      "id": "fx-mart-chilled1",
      "assetId": "builtin-panasonic-sar350tvc-open-three-shelf-glass-sides-0.1.0-near-69496f02330c",
      "assetSha": "69496f02330cc5f27808a25f33c0f9e914b7744b786f85cf754bbdee39b3696f",
      "levelId": "level_ground"
    },
    {
      "id": "fx-mart-chilled2",
      "assetId": "builtin-panasonic-sar350tvc-open-three-shelf-glass-sides-0.1.0-near-69496f02330c",
      "assetSha": "69496f02330cc5f27808a25f33c0f9e914b7744b786f85cf754bbdee39b3696f",
      "levelId": "level_ground"
    },
    {
      "id": "fx-mart-chilled3",
      "assetId": "builtin-panasonic-sar350tvc-open-three-shelf-glass-sides-0.1.0-near-69496f02330c",
      "assetSha": "69496f02330cc5f27808a25f33c0f9e914b7744b786f85cf754bbdee39b3696f",
      "levelId": "level_ground"
    },
    {
      "id": "fx-mart-chilled4",
      "assetId": "builtin-panasonic-sar350tvc-open-three-shelf-glass-sides-0.1.0-near-69496f02330c",
      "assetSha": "69496f02330cc5f27808a25f33c0f9e914b7744b786f85cf754bbdee39b3696f",
      "levelId": "level_ground"
    },
    {
      "id": "fx-mart-chilled5",
      "assetId": "builtin-panasonic-sar350tvc-open-three-shelf-glass-sides-0.1.0-near-69496f02330c",
      "assetSha": "69496f02330cc5f27808a25f33c0f9e914b7744b786f85cf754bbdee39b3696f",
      "levelId": "level_ground"
    },
    {
      "id": "fx-mart-chilled6",
      "assetId": "builtin-panasonic-sar350tvc-open-three-shelf-glass-sides-0.1.0-near-69496f02330c",
      "assetSha": "69496f02330cc5f27808a25f33c0f9e914b7744b786f85cf754bbdee39b3696f",
      "levelId": "level_ground"
    },
    {
      "id": "fx-mart-freezer",
      "assetId": "builtin-galilei-mrs060fwsr2-15-closed-rear7435-reference-0.1.0-near-c2494bf24e7d",
      "assetSha": "c2494bf24e7d745aeb8c8f8ee2dc00d6f93c964263335c87efbb760f443703ff",
      "levelId": "level_ground"
    },
    {
      "id": "fx-mart-gondola1-1",
      "assetId": "builtin-storeexpress-61-535-29-1-black-board-double-0.1.0-near-e59d895709fc",
      "assetSha": "e59d895709fce2bbef029a8c71dac5020213f3e09471970ec02dcade94575adf",
      "levelId": "level_ground"
    },
    {
      "id": "fx-mart-gondola1-2",
      "assetId": "builtin-storeexpress-61-535-29-1-black-board-double-0.1.0-near-e59d895709fc",
      "assetSha": "e59d895709fce2bbef029a8c71dac5020213f3e09471970ec02dcade94575adf",
      "levelId": "level_ground"
    },
    {
      "id": "fx-mart-gondola1-3",
      "assetId": "builtin-storeexpress-61-535-29-1-black-board-double-0.1.0-near-e59d895709fc",
      "assetSha": "e59d895709fce2bbef029a8c71dac5020213f3e09471970ec02dcade94575adf",
      "levelId": "level_ground"
    },
    {
      "id": "fx-mart-gondola2-1",
      "assetId": "builtin-storeexpress-61-535-29-1-black-board-double-0.1.0-near-e59d895709fc",
      "assetSha": "e59d895709fce2bbef029a8c71dac5020213f3e09471970ec02dcade94575adf",
      "levelId": "level_ground"
    },
    {
      "id": "fx-mart-gondola2-2",
      "assetId": "builtin-storeexpress-61-535-29-1-black-board-double-0.1.0-near-e59d895709fc",
      "assetSha": "e59d895709fce2bbef029a8c71dac5020213f3e09471970ec02dcade94575adf",
      "levelId": "level_ground"
    },
    {
      "id": "fx-mart-gondola2-3",
      "assetId": "builtin-storeexpress-61-535-29-1-black-board-double-0.1.0-near-e59d895709fc",
      "assetSha": "e59d895709fce2bbef029a8c71dac5020213f3e09471970ec02dcade94575adf",
      "levelId": "level_ground"
    },
    {
      "id": "fx-mart-island",
      "assetId": "builtin-panasonic-sar-es120fu-open-glass-0.1.2-near-f69eec6328e1",
      "assetSha": "f69eec6328e195344c1c6c1b19383f639399fce5bc03ac389671f1da3f9973f2",
      "levelId": "level_ground"
    },
    {
      "id": "fx-mart-pos",
      "assetId": "builtin-teraoka-webspeeza-sl-s-0.1.2-near-67a6dadf195b",
      "assetSha": "67a6dadf195bccf4d913bd6c0902e3636201686e956d7bf446e216572db3bb77",
      "levelId": "level_ground"
    },
    {
      "id": "fx-mart-receiving-rack",
      "assetId": "builtin-tanico-tre-pr-150-0.1.0-near-cd173f5ecf9c",
      "assetSha": "cd173f5ecf9caad79791ed41acd4003247dc1605e4e1ae4f8fedc3b65194df35",
      "levelId": "level_ground"
    },
    {
      "id": "fx-mart-stock",
      "assetId": "builtin-okamura-63y6am-za75-0.1.2-near-563d2489ec9e",
      "assetSha": "563d2489ec9e37d051de3ab65288babe6159f7a7eea083fe862d4a17b2ba35e8",
      "levelId": "level_ground"
    },
    {
      "id": "fx-mart-wall-single1",
      "assetId": "builtin-storeexpress-61-26-5-1-white-board-single-0.1.0-near-02516fa40faa",
      "assetSha": "02516fa40faa511c3b7a34c4f07821cfdd8d693f40fd35afd1d846b10ea8019b",
      "levelId": "level_ground"
    },
    {
      "id": "fx-mart-wall-single2",
      "assetId": "builtin-storeexpress-61-26-5-1-white-board-single-0.1.0-near-02516fa40faa",
      "assetSha": "02516fa40faa511c3b7a34c4f07821cfdd8d693f40fd35afd1d846b10ea8019b",
      "levelId": "level_ground"
    }
  ],
  "projectId": "fiction-localmart",
  "version": 4,
  "registeredCeilingIds": []
};
const FIXTURE_EXPECTED=[
  {
    "id": "fx-mart-basket",
    "nominalMm": [
      320,
      345,
      900
    ],
    "rotatedAabbPlanMm": [
      3250,
      8600,
      3570,
      8945
    ],
    "centerPlanMm": [
      3410,
      8772.5
    ],
    "rotationDeg": 0,
    "rawTriangles": 10568
  },
  {
    "id": "fx-mart-cart",
    "nominalMm": [
      521,
      571,
      951
    ],
    "rotatedAabbPlanMm": [
      2350,
      3000,
      2871,
      3571
    ],
    "centerPlanMm": [
      2610.5,
      3285.5
    ],
    "rotationDeg": 0,
    "rawTriangles": 3128
  },
  {
    "id": "fx-mart-chilled1",
    "nominalMm": [
      890,
      600,
      1500
    ],
    "rotatedAabbPlanMm": [
      3500,
      250,
      4390,
      850
    ],
    "centerPlanMm": [
      3945,
      550
    ],
    "rotationDeg": 180,
    "rawTriangles": 1242
  },
  {
    "id": "fx-mart-chilled2",
    "nominalMm": [
      890,
      600,
      1500
    ],
    "rotatedAabbPlanMm": [
      4410,
      250,
      5300,
      850
    ],
    "centerPlanMm": [
      4855,
      550
    ],
    "rotationDeg": 180,
    "rawTriangles": 1242
  },
  {
    "id": "fx-mart-chilled3",
    "nominalMm": [
      890,
      600,
      1500
    ],
    "rotatedAabbPlanMm": [
      5320,
      250,
      6210,
      850
    ],
    "centerPlanMm": [
      5765,
      550
    ],
    "rotationDeg": 180,
    "rawTriangles": 1242
  },
  {
    "id": "fx-mart-chilled4",
    "nominalMm": [
      890,
      600,
      1500
    ],
    "rotatedAabbPlanMm": [
      6230,
      250,
      7120,
      850
    ],
    "centerPlanMm": [
      6675,
      550
    ],
    "rotationDeg": 180,
    "rawTriangles": 1242
  },
  {
    "id": "fx-mart-chilled5",
    "nominalMm": [
      890,
      600,
      1500
    ],
    "rotatedAabbPlanMm": [
      7140,
      250,
      8030,
      850
    ],
    "centerPlanMm": [
      7585,
      550
    ],
    "rotationDeg": 180,
    "rawTriangles": 1242
  },
  {
    "id": "fx-mart-chilled6",
    "nominalMm": [
      890,
      600,
      1500
    ],
    "rotatedAabbPlanMm": [
      8050,
      250,
      8940,
      850
    ],
    "centerPlanMm": [
      8495,
      550
    ],
    "rotationDeg": 180,
    "rawTriangles": 1242
  },
  {
    "id": "fx-mart-freezer",
    "nominalMm": [
      602,
      743.5,
      1500
    ],
    "rotatedAabbPlanMm": [
      9450,
      5800,
      10193.5,
      6402
    ],
    "centerPlanMm": [
      9821.75,
      6101
    ],
    "rotationDeg": 90,
    "rawTriangles": 712
  },
  {
    "id": "fx-mart-gondola1-1",
    "nominalMm": [
      1226,
      876,
      1200
    ],
    "rotatedAabbPlanMm": [
      3200,
      3000,
      4076,
      4226
    ],
    "centerPlanMm": [
      3638,
      3613
    ],
    "rotationDeg": 90,
    "rawTriangles": 1108
  },
  {
    "id": "fx-mart-gondola1-2",
    "nominalMm": [
      1226,
      876,
      1200
    ],
    "rotatedAabbPlanMm": [
      3200,
      4300,
      4076,
      5526
    ],
    "centerPlanMm": [
      3638,
      4913
    ],
    "rotationDeg": 90,
    "rawTriangles": 1108
  },
  {
    "id": "fx-mart-gondola1-3",
    "nominalMm": [
      1226,
      876,
      1200
    ],
    "rotatedAabbPlanMm": [
      3200,
      5600,
      4076,
      6826
    ],
    "centerPlanMm": [
      3638,
      6213
    ],
    "rotationDeg": 90,
    "rawTriangles": 1108
  },
  {
    "id": "fx-mart-gondola2-1",
    "nominalMm": [
      1226,
      876,
      1200
    ],
    "rotatedAabbPlanMm": [
      6350,
      3000,
      7226,
      4226
    ],
    "centerPlanMm": [
      6788,
      3613
    ],
    "rotationDeg": 90,
    "rawTriangles": 1108
  },
  {
    "id": "fx-mart-gondola2-2",
    "nominalMm": [
      1226,
      876,
      1200
    ],
    "rotatedAabbPlanMm": [
      6350,
      4300,
      7226,
      5526
    ],
    "centerPlanMm": [
      6788,
      4913
    ],
    "rotationDeg": 90,
    "rawTriangles": 1108
  },
  {
    "id": "fx-mart-gondola2-3",
    "nominalMm": [
      1226,
      876,
      1200
    ],
    "rotatedAabbPlanMm": [
      6350,
      5600,
      7226,
      6826
    ],
    "centerPlanMm": [
      6788,
      6213
    ],
    "rotationDeg": 90,
    "rawTriangles": 1108
  },
  {
    "id": "fx-mart-island",
    "nominalMm": [
      1170,
      870,
      830
    ],
    "rotatedAabbPlanMm": [
      8300,
      7350,
      9470,
      8220
    ],
    "centerPlanMm": [
      8885,
      7785
    ],
    "rotationDeg": 0,
    "rawTriangles": 2854
  },
  {
    "id": "fx-mart-pos",
    "nominalMm": [
      1700,
      450,
      1380
    ],
    "rotatedAabbPlanMm": [
      350,
      7400,
      2050,
      7850
    ],
    "centerPlanMm": [
      1200,
      7625
    ],
    "rotationDeg": 0,
    "rawTriangles": 4080
  },
  {
    "id": "fx-mart-receiving-rack",
    "nominalMm": [
      1500,
      600,
      1850
    ],
    "rotatedAabbPlanMm": [
      1650,
      250,
      3150,
      850
    ],
    "centerPlanMm": [
      2400,
      550
    ],
    "rotationDeg": 0,
    "rawTriangles": 5232
  },
  {
    "id": "fx-mart-stock",
    "nominalMm": [
      1200,
      450,
      2100
    ],
    "rotatedAabbPlanMm": [
      250,
      250,
      1450,
      700
    ],
    "centerPlanMm": [
      850,
      475
    ],
    "rotationDeg": 0,
    "rawTriangles": 3896
  },
  {
    "id": "fx-mart-wall-single1",
    "nominalMm": [
      926,
      478,
      1200
    ],
    "rotatedAabbPlanMm": [
      9820,
      3000,
      10298,
      3926
    ],
    "centerPlanMm": [
      10059,
      3463
    ],
    "rotationDeg": 90,
    "rawTriangles": 748
  },
  {
    "id": "fx-mart-wall-single2",
    "nominalMm": [
      926,
      478,
      1200
    ],
    "rotatedAabbPlanMm": [
      9820,
      4100,
      10298,
      5026
    ],
    "centerPlanMm": [
      10059,
      4563
    ],
    "rotationDeg": 90,
    "rawTriangles": 748
  }
];
const same=(a:any,b:any)=>JSON.stringify(a)===JSON.stringify(b);
const norm=(a:any):any=>Array.isArray(a)?a.map(norm):a&&typeof a==='object'?Object.fromEntries(Object.keys(a).sort().map(k=>[k,norm(a[k])])):a;
const exact=(a:any,b:any)=>same(norm(a),norm(b));
const close=(a:number,b:number,t=0.0001)=>Number.isFinite(a)&&Math.abs(a-b)<=t;
const selected=(rows:any[],fields:string[])=>rows.map(r=>Object.fromEntries(fields.map(k=>[k,r[k]??null]))).sort((a,b)=>String(a.id).localeCompare(String(b.id)));
function geometry(doc:any){return {project:{id:doc.project.id,frontage:doc.project.frontage,depth:doc.project.depth,ceilingHeight:doc.project.ceilingHeight,floorElevation:doc.project.floorElevation,storeType:doc.project.storeType,tenantContext:doc.project.tenantContext??null},levels:selected(doc.levels,['id','elevation','height']),fixtures:selected(doc.fixtures,['id','fixtureTypeId','assetPresetId','levelId','x','y','width','depth','height','rotation','placementMode']),types:selected(doc.fixtureTypes,['id','assetModelId','width','depth','height']),walls:selected(doc.walls,['id','levelId','start','end','thickness','height','baseOffset','materialId']),openings:selected(doc.openings,['id','hostWallId','kind','operation','offset','width','height','sillHeight','leafCount']),zones:selected(doc.zones,['id','levelId','kind','x','y','width','depth']),ceilings:doc.ceilings,obstacles:doc.obstacles,verticalConnections:doc.verticalConnections,materials:selected(doc.materials,['id','category','baseColor','roughness','metalness','opacity','textureScale'])};}
function shape(doc:any){const r=doc.project.footprint?.base?.regions;check(Array.isArray(r)&&r.length===1,'one region');check((r[0].holes??[]).length===0,'no holes');return {points:r[0].outer.points.map((p:any)=>[p.x,p.y]).sort((a:any,b:any)=>a[0]-b[0]||a[1]-b[1]),holes:r[0].holes.length};}
function noImages(raw:ArrayBuffer){const {j}=structural(Buffer.from(raw));check((j.images??[]).length===0&&(j.textures??[]).length===0,'registered source images/textures absent');return {images:0,textures:0};}

const CANONICAL_SHA='71c0b53f8dfe0a62960cdffbc367381b9b32fcc7e16e83951a697e21097ac068',PHASE0_RECEIPT_SHA='2e69175a341c9fb0ebb8ef2e1aa9ea61c69725b9634ecb8de700cfce1484181e';
const PHASE0_SUPERVISOR_SHA='fa9497486ece4144459a8ae96548b934d16c68f1f74de5643a0d20c323b1b7f3';
const ROOT='/tmp/offline-cg-source-localmart-ceil1-industry-1255';
const OPENINGS=['opening-mart-entry','opening-mart-glass-left','opening-mart-glass-right','opening-mart-receiving','opening-mart-stock'];
function verifySceneRows(rows:any[],phase0:any){
 check(rows.length===21&&new Set(rows.map(r=>r.id)).size===21,'whole scene exact imported roots count');
 for(const row of rows){const e=FIXTURE_EXPECTED.find(x=>x.id===row.id),f=phase0.importRows.find((x:any)=>x.id===row.id);check(e&&f&&row.asset===f.assetId&&row.sha===f.assetSha&&row.levelId==='level_ground'&&row.triangleCount===e!.rawTriangles,'scene asset/triangle identity');const expected=f.expectedWorldAabb;check(row.worldAabbM.min.every((v:number,i:number)=>close(v,expected.min[i]))&&row.worldAabbM.max.every((v:number,i:number)=>close(v,expected.max[i]))&&close(row.rotationY,-e!.rotationDeg*Math.PI/180,1e-9),'scene source AABB 0.1mm/rotation');}
 check(rows.reduce((n,r)=>n+r.triangleCount,0)===46066,'scene fixture triangle sum');
}
function verifyRaw(raw:Buffer,rows:any[],phase0:any,isB:boolean){
 const {j}=structural(raw),nodes=j.nodes??[];const roots=nodes.filter((n:any)=>n.name==='Floorplan_DetailedExportModel');check(roots.length===1&&roots[0].extras?.cgExport?.ceilingPolicy==='include-registered'&&roots[0].extras?.importedFixtureCount===21,'one source detailed root');
 const ids=isB?[CEIL_ID]:[];check(same(roots[0].extras.cgExport.includedCeilingIds,ids)&&same(roots[0].extras.cgExport.registeredCeilingIds,ids)&&!roots[0].extras.cgExport.tenantAuthoredReference,'exact ceiling registry policy, no tenant override');check(isB?exact(roots[0].extras.cgExport.passiveCeiling,{policy:'passive-registered-white',changedCeilingIds:[CEIL_ID],untouchedCeilingIds:[]}):roots[0].extras.cgExport.passiveCeiling===undefined,'explicit B-only registered-white passive source witness');
 const imported=nodes.filter((n:any)=>n.extras?.importedAssetVerifiedSha256!==undefined);check(imported.length===21&&new Set(imported.map((n:any)=>n.extras.selectableId)).size===21,'raw fixture root roster');
 const rawFixtures=imported.map((n:any)=>{const u=n.extras,r=rows.find(r=>r.id===u.selectableId);check(r&&u.importedAssetId===r.asset&&u.importedAssetVerifiedSha256===r.sha&&u.importedAssetVerifiedLod==='near'&&u.importedAssetUniformScaleMicrounits===1000000&&u.levelId==='level_ground'&&u.importedAssetRenderedTriangleCount===r.triangleCount,'raw fixture source metadata');check(Array.isArray(n.matrix)&&n.matrix.length===16&&n.matrix.every(Number.isFinite),'raw fixture matrix');const t=new THREE.Matrix4().compose(new THREE.Vector3(...r.position),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),r.rotationY),new THREE.Vector3(1,1,1));check(n.matrix.every((v:number,i:number)=>close(v,t.elements[i],1e-7)),'raw fixture transform exact tolerance');return {id:r.id,assetId:r.asset,sha:r.sha,matrix:n.matrix,triangles:r.triangleCount};}).sort((a:any,b:any)=>a.id.localeCompare(b.id));
 const openingGroups=nodes.filter((n:any)=>n.extras?.selectableType==='opening'&&n.mesh===undefined).map((n:any)=>({id:n.extras.selectableId,name:n.name??null,matrix:n.matrix??null,childCount:n.children?.length??0}));
 check(same(openingGroups.map((n:any)=>n.id).sort(),OPENINGS),'all five authored opening groups once (no duplicates)');
 const wallIds=[...new Set(nodes.filter((n:any)=>n.extras?.selectableType==='wall').map((n:any)=>n.extras.selectableId))].sort();
 const facadeRows=nodes.flatMap((n:any)=>{const u=n.extras??{};return [u,...(u.facadeAssemblyInstanceMetadata??[])].filter((v:any)=>v.facadeAssemblyElementId).map((v:any)=>({id:v.facadeAssemblyElementId,kind:v.facadeAssemblyElementKind??null,role:v.facadeAssemblyElementRole??null,edgeId:v.facadeEdgeId??null,sourceOpeningId:v.sourceOpeningId??null}));});
 const proxyNodes=nodes.filter((n:any)=>n.name?.startsWith('Fixture_')&&!n.name.startsWith('Fixture_ContactShadow')&&n.extras?.selectableType==='fixture'&&!n.extras?.importedAssetVerifiedSha256).map((n:any)=>n.name);
 check(proxyNodes.length===0,'no visible procedural fixture proxy');
 const ceilingRows=nodes.filter((n:any)=>n.extras?.selectableType==='ceiling');check(ceilingRows.length===(isB?1:0),'exact authored ceiling node count');if(isB){const n=ceilingRows[0];check(n.extras.selectableId===CEIL_ID&&Number.isInteger(n.mesh),'exact new source ceiling node');const p=j.meshes[n.mesh].primitives;check(p.length===1&&(p[0].mode??4)===4&&j.accessors[p[0].indices].count===36,'exact source ceiling 12 triangles');const m=j.materials[p[0].material];check(m.extras?.materialDefinitionId==='mat_ceiling_white'&&(m.emissiveFactor??[0,0,0]).every((x:number)=>x===0)&&m.emissiveTexture===undefined,'passive white no emission');}
 return {rawFixtures,openingGroups,wallIds,facadeRows,proxyNodes,ceilingRows:ceilingRows.map((n:any)=>({name:n.name,id:n.extras.selectableId,mesh:n.mesh})),sourceFacadeDerivation:phase0.plan,scope:'raw metadata; standalone proposal facade elements explicitly retained, source role not an appearance acceptance'};
}
test('LOCAL MART CEIL1 independent source raw A0 B A1 only',async()=>{
 const mp=env('FP_LOCALMART_RAW_MANIFEST'),mh=env('FP_LOCALMART_RAW_MANIFEST_SHA'),out=env('FP_LOCALMART_RAW_OUT');
 check(process.cwd()===ROOT&&realpathSync(ROOT)===ROOT,'exact private root');const mraw=readPinned(mp,mh,65536),m=JSON.parse(mraw.toString('utf8'));const isB=m.arm==='B',nativeSha=isB?CEIL_NATIVE_SHA:NATIVE_SHA,canonicalSha=isB?CEIL_CANONICAL_SHA:CANONICAL_SHA,nativeBytes=isB?40674:40326;check(mraw.equals(Buffer.from(JSON.stringify(m,null,2)+'\n')),'canonical manifest');
 check(m.schemaVersion===1&&m.scope==='localmart-ceil1-passive-independent-raw-only'&&m.sourceRoot===ROOT&&m.sourceInventory?.sha256===SOURCE_SHA&&m.nativeSha===nativeSha&&m.canonicalSha===canonicalSha&&m.prepSha===PREP_SHA&&m.phase0ReceiptSha===PHASE0_RECEIPT_SHA&&m.phase0SupervisorSha===PHASE0_SUPERVISOR_SHA,'manifest source/phase0');check((['A0','B','A1'].includes(m.arm))&&dirname(mp).startsWith(m.outputDir+'.work-')&&dirname(dirname(mp))==='/tmp'&&out===join(dirname(mp),'worker')&&!existsSync(out),'private output binding');
 const sp=JSON.parse(readFileSync(join(dirname(mp),'supervisor.json'),'utf8'));check(sp.terminal==='HOLD_WORKER_PENDING'&&sp.manifestSha===mh&&sp.rendererAdmission===false&&sp.packageAdmission===false&&sp.videoAdmission===false,'pending supervisor witness');
 const receipt:any={terminal:'HOLD',scope:'LOCAL MART independent CEIL1 raw source A0/B/A1, no actual renderer/design/stock/installation admission',arm:m.arm,manifestSha:mh,rendererAdmission:false,videoAdmission:false,packageAdmission:false};mkdirSync(out);const rec=()=>writeFileSync(join(out,'receipt.json'),JSON.stringify(receipt,null,2)+'\n');rec();let restore:undefined|(()=>void),scene:Awaited<ReturnType<typeof createDetailedExportScene>>|undefined;
 try{
  receipt.sourceInventory=verifySource(ROOT);check(receipt.sourceInventory.files===1255&&receipt.sourceInventory.sha256===SOURCE_SHA,'source exact');receipt.backend=verifyBackend(ROOT);readPinned(join(ROOT,'scripts/offline-cg/localmartCeil1PassiveDiscovery.worker.ts'),m.workerSha,65536);readPinned(join(ROOT,'scripts/offline-cg/vitest.localmart-ceil1-passive.config.ts'),m.configSha,65536);
  const phase0=JSON.parse(readPinned(m.phase0Receipt,PHASE0_RECEIPT_SHA,2*1024*1024).toString('utf8')),phase0Supervisor=JSON.parse(readPinned(m.phase0Supervisor,PHASE0_SUPERVISOR_SHA,65536).toString('utf8'));check(phase0.terminal==='LOCALMART_PHASE0_NATIVE_IMPORT_PASS_ONLY'&&phase0Supervisor.terminal==='LOCALMART_PHASE0_SUPERVISOR_PASS_ONLY'&&phase0Supervisor.workerReceiptSha===PHASE0_RECEIPT_SHA&&phase0.canonicalSha===CANONICAL_SHA&&phase0.importPass===21&&phase0.importHold===0&&phase0.fixtureTriangles===46066&&phase0.sourceInventory.files===1255&&phase0.sourceInventory.sha256===OLD_SOURCE_SHA,'exact phase0 actual');
  const hold=JSON.parse(readPinned('/tmp/offline-cg-result-localmart-ceil1-b-v2/worker/receipt.json','e0ce4202a9c515e596f7758f3c159b0e205f83df61a3a05bec20ddc4d44f7ab2',16*1024*1024).toString('utf8'));check(hold.terminal==='HOLD'&&hold.error==='Error: passive white no emission'&&hold.stage==='raw-written-before-audit'&&hold.nativeSha==='ae5564a9bbc851220c07d8283f5c2d4a3c373b31be3bf3296df51cfe1d61228b','original genuine emission HOLD retained');readPinned('/tmp/offline-cg-result-localmart-ceil1-b-v2/worker/offline-diagnostic.glb','8d7e2e1789d2fd2a9f4b352ba21bd4c09f1db88b25bd15248addc02d9ea15d46',32*1024*1024);receipt.originalEmissionHoldSha='e0ce4202a9c515e596f7758f3c159b0e205f83df61a3a05bec20ddc4d44f7ab2';const prep=JSON.parse(readPinned(m.prep,PREP_SHA,65536).toString('utf8'));check(prep.terminal==='LOCALMART_1255_CEIL1_ONE_SOURCE_DELTA_STATIC_ONLY'&&prep.sourceInventory.files===1255&&prep.sourceInventory.sha256===SOURCE_SHA&&prep.candidates.CEIL1.rawSha===CEIL_NATIVE_SHA&&prep.candidates.CEIL1.prospectiveOfflineCanonicalSha===CEIL_CANONICAL_SHA,'exact source inverse prior proof');receipt.prepSha=PREP_SHA;const raw=readPinned(m.native,nativeSha,2*1024*1024);check(raw.length===nativeBytes,'native bytes');receipt.nativeSha=sha(raw);receipt.rawRoster=checkNativeRoster(raw,{...ROSTER,projectId:isB?CEIL_NATIVE_ID:ROSTER.projectId,registeredCeilingIds:isB?[CEIL_ID]:[]});const doc=parseDocument(raw.toString('utf8'));check(doc&&doc.version===4,'official native parser');if(!doc)throw Error('native parser');const canonical=walkthroughSourceCanonicalV1(doc);check(canonical!==null&&sha(canonical!)===canonicalSha,'actual canonical pin');const origRaw=readPinned(m.originalNative,NATIVE_SHA,2*1024*1024),origDoc=parseDocument(origRaw.toString('utf8'));check(origDoc&&walkthroughSourceCanonicalV1(origDoc)===readPinned(m.phase0Canonical,CANONICAL_SHA,2*1024*1024).toString('utf8'),'exact historical original canonical on current source');if(!origDoc)throw Error('original parser');const inverse=JSON.parse(JSON.stringify(doc));inverse.ceilings=origDoc.ceilings;check(exact(inverse,origDoc),'all non-target parsed native fields exact; project ID/name/notes must not change');const replacement="\"ceilings\": [\n    {\n      \"depth\": 9.6,\n      \"elevation\": 2.64,\n      \"id\": \"ceiling-mart-fitout-reference-ceil1\",\n      \"levelId\": \"level_ground\",\n      \"locked\": false,\n      \"materialId\": \"mat_ceiling_white\",\n      \"name\": \"架空店舗内装天井 FL2640（設計仮定）\",\n      \"thickness\": 0.06,\n      \"width\": 10.8,\n      \"x\": 0,\n      \"y\": 0\n    }\n  ]";check(isB?raw.toString('utf8').split(replacement).length===2&&Buffer.from(raw.toString('utf8').replace(replacement,'"ceilings": []')).equals(origRaw):raw.equals(origRaw),'strict raw inverse only ceiling slice');if(!isB)check(Buffer.from(canonical!).equals(readPinned(m.phase0Canonical,CANONICAL_SHA,2*1024*1024)),'actual A canonical exact to phase0');receipt.canonicalSha=sha(canonical!);receipt.phase0ReceiptSha=PHASE0_RECEIPT_SHA;
  check(doc.project.id===(isB?CEIL_NATIVE_ID:'fiction-localmart')&&doc.project.tenantContext===undefined&&doc.fixtures.length===21&&doc.assets.length===10&&doc.walls.length===6&&doc.openings.length===5&&doc.zones.length===8&&doc.ceilings.length===(isB?1:0)&&doc.levels.length===1&&doc.levels[0].id==='level_ground'&&exact(geometry(inverse),phase0.parsedGeometry)&&exact(shape(doc),phase0.parsedFootprint),'source geometry exact');if(isB){const c=doc.ceilings[0];check(c.id===CEIL_ID&&c.x===0&&c.y===0&&c.width===10.8&&c.depth===9.6&&c.elevation===2.64&&c.thickness===.06&&c.levelId==='level_ground'&&c.materialId==='mat_ceiling_white'&&doc.viewSettings.layers.ceilings===false,'exact authored ceiling, ordinary layer unchanged');}receipt.nativeInverseExact=true;const before=JSON.stringify(doc),requests=fixtureImportRequestsForLod('detailed',doc.fixtures,doc.fixtureTypes,doc.assets);check(requests.length===21&&requests.every(r=>r.asset?.storageKey.startsWith('builtin:')),'all21 builtin requests');
  C=req('@napi-rs/canvas');restore=install();receipt.syntheticTextureWitness=await backendWitness();await encodeTail;check(encoderActive===0&&encoderRejected===0,'synthetic queue drain');encoderMaxActive=encoderEnqueued=encoderResolved=encoderRejected=encodedRgbaBudget=0;encodeTail=Promise.resolve();rec();
  const assets=new Map<string,any>();for(const request of requests){const a=request.asset!;if(assets.has(a.id))continue;const b=await getBuiltinAssetBlob(a.storageKey);check(b&&b.size===a.byteLength,'builtin exact size');const bytes=await b!.arrayBuffer(),v=await authenticateVerifiedNativeAsset(bytes);check(v&&v.sha256===sha(new Uint8Array(bytes))&&v.lod==='near'&&a.storageKey.endsWith(v.sha256.slice(0,12)),'builtin exact near');noImages(bytes);assets.set(a.id,{id:a.id,sha:v!.sha256,bytes,size:a.byteLength});}
  receipt.assetRoster=[...assets.values()].map(({bytes,...a})=>a).sort((a,b)=>a.id.localeCompare(b.id));check(same(receipt.assetRoster,ROSTER.assets)&&same(receipt.assetRoster,phase0.assetRoster),'asset roster exact');rec();
  tracePath=join(out,'trace.jsonl');receipt.stage='before-detailed-scene';rec();trace('localmart:scene:before');
  scene=await createDetailedExportScene({project:doc.project,levels:doc.levels,verticalConnections:doc.verticalConnections,activeLevelId:'level_ground',zones:doc.zones,fixtures:doc.fixtures,fixtureTypes:doc.fixtureTypes,obstacles:doc.obstacles,walls:doc.walls,openings:doc.openings,ceilings:doc.ceilings,materials:doc.materials,assets:doc.assets,viewSettings:doc.viewSettings,cgOptions:{ceilingPolicy:'include-registered',...(isB?{ceilingSurfacePolicy:'passive-registered-white' as const}:{})},maxAnisotropy:1,loadGltfScene:async a=>{const entry=assets.get(a.id);check(entry,'unadmitted asset');return parseImportedGltfBuffer(entry.bytes.slice(0));}});
  check(scene.importedCount===21&&!scene.failedImports&&!scene.cancelled&&scene.cgEvidence,'whole actual detailed source scene');receipt.fixtureRows=fixtureRows(scene.root,doc,assets);verifySceneRows(receipt.fixtureRows,phase0);receipt.cgEvidence=scene.cgEvidence;check(isB?exact(scene.cgEvidence!.passiveCeiling,{policy:'passive-registered-white',changedCeilingIds:[CEIL_ID],untouchedCeilingIds:[]}):scene.cgEvidence!.passiveCeiling===undefined,'exact pre-staging B passive source evidence');receipt.stage='before-staging';rec();trace('localmart:staging:before');
  const staging=createGlbExportStaging(scene.root,createLevelPresentationState(),{generator:'floorplan v3.0',units:'meters',projectName:doc.project.name,storeType:doc.project.storeType,exportQuality:'detailed',importedFixtureCount:scene.importedCount,cgExport:scene.cgEvidence});
  receipt.stage='after-staging-before-export';rec();trace('localmart:export:before');const result=await exportGlbFromStaging(staging);check(result.type==='model/gltf-binary'&&result.size<=MAX_GLB_BYTES,'GLB byte budget');const output=Buffer.from(await result.arrayBuffer());writeFileSync(join(out,'offline-diagnostic.glb'),output,{flag:'wx'});trace('localmart:output:written',{bytes:output.length,sha:sha(output)});
  receipt.stage='raw-written-before-audit';rec();receipt.output=await summary(output);receipt.rawRoles=verifyRaw(output,receipt.fixtureRows,phase0,isB);await encodeTail;receipt.serializedEncoder={...queueReceipt(),encodedRgbaBudget};rec();check(receipt.output.imageCount>0&&receipt.serializedEncoder.maxActive===1&&receipt.serializedEncoder.active===0&&receipt.serializedEncoder.rejected===0&&receipt.serializedEncoder.enqueued===receipt.serializedEncoder.resolved,'actual nonempty procedural images and serial gate');
  check(JSON.stringify(doc)===before&&sha(readFileSync(m.native))===nativeSha&&same(verifySource(ROOT),receipt.sourceInventory),'source unchanged');receipt.stage='raw-discovery-complete';receipt.terminal='LOCALMART_CEIL1_RAW_ARM_REFERENCE_ONLY_NOT_ADMITTED';rec();
 }catch(e){receipt.error=String(e);rec();throw e;}finally{scene?.dispose();restore?.();tracePath=null;}
},120000);
