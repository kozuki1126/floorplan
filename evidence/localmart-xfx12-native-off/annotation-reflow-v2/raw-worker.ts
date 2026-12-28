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
import {xfxLightNominal,directCeilingReferenceHostElevation,fixturePlacementBaseElevation} from '../../src/lib/fixturePlacement';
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

const ROOT='/tmp/offline-cg-source-localmart-xfx12-industry-1255',SOURCE_SHA='f128aef2c3f0b6df2e03bab15e7899454b630177875e9ac5304a76b509d0d1eb';
const BASE='/tmp/localmart-ceil1-industry-1255.floorplan.json',NATIVE='/tmp/localmart-xfx12-industry-1255.floorplan.json';
const BASE_SHA='65ac124202139d34ff6a516cdc28ddf3b2662f7e0be87c667bfb72d0a923cc6a',NATIVE_SHA='29fd6955f3e94f915dd76383e03dd050028fd39de8c7d4cbf42217c5e850b4e7',CANON_SHA='4171a157c4703e3cff8413a77e83a20b3adaa348d76cce6731785f19c5c05629';
const BASE_RAW_SHA='f6bf8cddde747d8de7af071253bf454c702316c63cf562915e715fd5e7d97dbf',BASE_RECEIPT_SHA='266d46b6ccdaa2be3d9c978fda94efab0fce87d67520b9d973e498427f60de4e';
const ASSET_SHA='319c2fe0d1ebf6a4c6948d4c68686574d453a00af76851fa527bd85914b2919e',ASSET_ID='builtin-panasonic-xfx450denle9-0.1.1-near-319c2fe0d1eb',CEIL='ceiling-mart-fitout-reference-ceil1';
const refs=[{"id":"fixture-fictional-localmart-xfx-stock","role":"stock","centerMm":[1650,1100],"rotationDeg":0,"rectMm":[1025,985,2275,1215],"hostId":"ceiling-mart-fitout-reference-ceil1","hostFLmm":2640,"fixtureFLmm":[2590,2640],"analyticCGOnly":{"centerMmFL":[1650,1100,2589],"sizeMm":[1210,76],"rotationDeg":0,"illustrativeEnergyW":36,"linearRGB":[1,1,1]}},{"id":"fixture-fictional-localmart-xfx-chilled-west","role":"chilled-west","centerMm":[5200,1450],"rotationDeg":0,"rectMm":[4575,1335,5825,1565],"hostId":"ceiling-mart-fitout-reference-ceil1","hostFLmm":2640,"fixtureFLmm":[2590,2640],"analyticCGOnly":{"centerMmFL":[5200,1450,2589],"sizeMm":[1210,76],"rotationDeg":0,"illustrativeEnergyW":36,"linearRGB":[1,1,1]}},{"id":"fixture-fictional-localmart-xfx-chilled-east","role":"chilled-east","centerMm":[8900,1450],"rotationDeg":0,"rectMm":[8275,1335,9525,1565],"hostId":"ceiling-mart-fitout-reference-ceil1","hostFLmm":2640,"fixtureFLmm":[2590,2640],"analyticCGOnly":{"centerMmFL":[8900,1450,2589],"sizeMm":[1210,76],"rotationDeg":0,"illustrativeEnergyW":36,"linearRGB":[1,1,1]}},{"id":"fixture-fictional-localmart-xfx-staff-north","role":"staff-north","centerMm":[1650,3650],"rotationDeg":90,"rectMm":[1535,3025,1765,4275],"hostId":"ceiling-mart-fitout-reference-ceil1","hostFLmm":2640,"fixtureFLmm":[2590,2640],"analyticCGOnly":{"centerMmFL":[1650,3650,2589],"sizeMm":[1210,76],"rotationDeg":90,"illustrativeEnergyW":36,"linearRGB":[1,1,1]}},{"id":"fixture-fictional-localmart-xfx-central-north","role":"central-north","centerMm":[5200,3650],"rotationDeg":90,"rectMm":[5085,3025,5315,4275],"hostId":"ceiling-mart-fitout-reference-ceil1","hostFLmm":2640,"fixtureFLmm":[2590,2640],"analyticCGOnly":{"centerMmFL":[5200,3650,2589],"sizeMm":[1210,76],"rotationDeg":90,"illustrativeEnergyW":36,"linearRGB":[1,1,1]}},{"id":"fixture-fictional-localmart-xfx-east-north","role":"east-north","centerMm":[8900,3650],"rotationDeg":90,"rectMm":[8785,3025,9015,4275],"hostId":"ceiling-mart-fitout-reference-ceil1","hostFLmm":2640,"fixtureFLmm":[2590,2640],"analyticCGOnly":{"centerMmFL":[8900,3650,2589],"sizeMm":[1210,76],"rotationDeg":90,"illustrativeEnergyW":36,"linearRGB":[1,1,1]}},{"id":"fixture-fictional-localmart-xfx-staff-south","role":"staff-south","centerMm":[1650,5950],"rotationDeg":90,"rectMm":[1535,5325,1765,6575],"hostId":"ceiling-mart-fitout-reference-ceil1","hostFLmm":2640,"fixtureFLmm":[2590,2640],"analyticCGOnly":{"centerMmFL":[1650,5950,2589],"sizeMm":[1210,76],"rotationDeg":90,"illustrativeEnergyW":36,"linearRGB":[1,1,1]}},{"id":"fixture-fictional-localmart-xfx-central-south","role":"central-south","centerMm":[5200,5950],"rotationDeg":90,"rectMm":[5085,5325,5315,6575],"hostId":"ceiling-mart-fitout-reference-ceil1","hostFLmm":2640,"fixtureFLmm":[2590,2640],"analyticCGOnly":{"centerMmFL":[5200,5950,2589],"sizeMm":[1210,76],"rotationDeg":90,"illustrativeEnergyW":36,"linearRGB":[1,1,1]}},{"id":"fixture-fictional-localmart-xfx-east-south","role":"east-south","centerMm":[8900,5950],"rotationDeg":90,"rectMm":[8785,5325,9015,6575],"hostId":"ceiling-mart-fitout-reference-ceil1","hostFLmm":2640,"fixtureFLmm":[2590,2640],"analyticCGOnly":{"centerMmFL":[8900,5950,2589],"sizeMm":[1210,76],"rotationDeg":90,"illustrativeEnergyW":36,"linearRGB":[1,1,1]}},{"id":"fixture-fictional-localmart-xfx-checkout","role":"checkout","centerMm":[1650,8150],"rotationDeg":0,"rectMm":[1025,8035,2275,8265],"hostId":"ceiling-mart-fitout-reference-ceil1","hostFLmm":2640,"fixtureFLmm":[2590,2640],"analyticCGOnly":{"centerMmFL":[1650,8150,2589],"sizeMm":[1210,76],"rotationDeg":0,"illustrativeEnergyW":36,"linearRGB":[1,1,1]}},{"id":"fixture-fictional-localmart-xfx-entry","role":"entry","centerMm":[5200,8150],"rotationDeg":0,"rectMm":[4575,8035,5825,8265],"hostId":"ceiling-mart-fitout-reference-ceil1","hostFLmm":2640,"fixtureFLmm":[2590,2640],"analyticCGOnly":{"centerMmFL":[5200,8150,2589],"sizeMm":[1210,76],"rotationDeg":0,"illustrativeEnergyW":36,"linearRGB":[1,1,1]}},{"id":"fixture-fictional-localmart-xfx-frozen","role":"frozen","centerMm":[8900,8150],"rotationDeg":0,"rectMm":[8275,8035,9525,8265],"hostId":"ceiling-mart-fitout-reference-ceil1","hostFLmm":2640,"fixtureFLmm":[2590,2640],"analyticCGOnly":{"centerMmFL":[8900,8150,2589],"sizeMm":[1210,76],"rotationDeg":0,"illustrativeEnergyW":36,"linearRGB":[1,1,1]}}];
const same=(a:any,b:any)=>JSON.stringify(a)===JSON.stringify(b);
const close=(a:number,b:number)=>Number.isFinite(a)&&Math.abs(a-b)<=.0001;
test('LOCAL MART current1255 XFX12 native OFF raw only',async()=>{
 const out=env('FP_LOCALMART_XFX_RAW_OUT'),cadPath=env('FP_LOCALMART_XFX_CAD_RECEIPT'),cadSha=env('FP_LOCALMART_XFX_CAD_RECEIPT_SHA'),annotationPath=env('FP_LOCALMART_XFX_ANNOTATION_DIAGNOSTIC');
 check(/^\/tmp\/localmart-xfx12-raw-[a-z0-9-]+$/.test(out)&&!existsSync(out)&&process.cwd()===ROOT&&realpathSync(ROOT)===ROOT,'fresh isolated exact source');
 const receipt:any={terminal:'HOLD',scope:'native OFF registered XFX12 raw only; no hidden emitters, no renderer, no photometric/installation admission',rendererAdmission:false,videoAdmission:false,packageAdmission:false,designAdmission:false};mkdirSync(out);const rec=()=>writeFileSync(join(out,'receipt.json'),JSON.stringify(receipt,null,2)+'\n');rec();let restore:undefined|(()=>void),scene:Awaited<ReturnType<typeof createDetailedExportScene>>|undefined;
 try{
  receipt.sourceInventory=verifySource(ROOT);check(receipt.sourceInventory.files===1255&&receipt.sourceInventory.sha256===SOURCE_SHA,'current exact source');receipt.backend=verifyBackend(ROOT);
  const baseRaw=readPinned(BASE,BASE_SHA,2*1024*1024),native=readPinned(NATIVE,NATIVE_SHA,2*1024*1024),doc=parseDocument(native.toString('utf8')),base=parseDocument(baseRaw.toString('utf8'));check(doc&&base&&doc.version===4,'authored v4 parser');
  if(!doc||!base)throw Error('native parser');
  check(doc.fixtures.length===33&&base.fixtures.length===21&&doc.assets.length===11&&doc.fixtureTypes.length===base.fixtureTypes.length+1&&doc.ceilings.length===1&&doc.ceilings[0].id===CEIL,'exact +12 native lights / +1 asset and type, retained CEIL1');
  const inverse={...doc,fixtures:doc.fixtures.slice(0,21),fixtureTypes:doc.fixtureTypes.slice(0,base.fixtureTypes.length),assets:doc.assets.slice(0,10)};
  check(same(inverse,base)&&walkthroughSourceCanonicalV1(inverse)===walkthroughSourceCanonicalV1(base),'exact parsed inverse only three append-only lists');
  const canonical=walkthroughSourceCanonicalV1(doc);check(canonical&&sha(canonical)===CANON_SHA,'actual canonical native pin');receipt.nativeSha=sha(native);receipt.canonicalSha=sha(canonical!);writeFileSync(join(out,'canonical-source.json'),canonical!,{flag:'wx'});
  const cad=JSON.parse(readPinned(cadPath,cadSha,2*1024*1024).toString('utf8'));check(cad.terminal==='LOCALMART_1255_XFX12_NATIVE_OFF_CAD_HOST_PASS_ONLY'&&cad.arms.find((x:any)=>x.arm==='B')?.nativeSha===NATIVE_SHA&&cad.arms.find((x:any)=>x.arm==='B')?.canonicalSha===CANON_SHA&&cad.hostRows.length===12&&cad.hostRows.every((x:any)=>x.assetSHA===ASSET_SHA&&x.topMm===2640&&x.bottomMm===2590&&x.negativeMissingPartialDuplicateWrongLevelWrongDimension),'actual native CAD/host prior gate');receipt.cadReceiptSha=cadSha;
  // Separate source-linked raw diagnostic ONLY: original whole-CAD comparator HOLD remains permanent.
  // The explicit diagnostic proves exact unrelated physical entities and a documented four-zone annotation reflow,
  // not raster legibility or an adopted CAD candidate. Do not accept prior CAD HOLD as a PASS.
  const annotationSha='f72f7b91724b509a1302be55623d0a27d9eac82754c6371aa66b51a9a4f6e1c9',ann=JSON.parse(readPinned(annotationPath,annotationSha,2*1024*1024).toString('utf8'));
  check(ann.terminal==='XFX12_DXF_ZONE_LABEL_REFLOW_DIAGNOSTIC_ONLY'&&ann.originalStrictGate==='HOLD_RETAINED'&&ann.sourceCandidateNativeSha===NATIVE_SHA&&ann.allOtherDXFEntitiesExactAfterExplicitChangedTextSeparation&&ann.all16ZoneMetadataCommentsExact&&ann.allZoneLabelContentExact&&ann.deferredZone8ScheduleExact&&ann.SVGSourceIdentity33And12CoverMarks&&same(ann.changedZoneTextGroups,[1,2,3,5]),'separate exact annotation diagnostic; old strict HOLD retained');
  check(ann.zoneLabels.length===7&&ann.zoneLabels.every((z:any)=>z.insideSourceZoneA&&z.insideSourceZoneB&&z.heightMmB>=180&&z.BOverlapNewLightProjections.length===0&&z.BOverlapAllSourceBlockers.length===0),'all seven native plan labels host/clearance/legibility geometry source checks, raster unverified');
  check(ann.zoneLabels.filter((z:any)=>z.changed).every((z:any)=>z.AOverlapNewLightProjections.length>0),'each actual reflow has original source projection collision');
  for(const a of cad.arms)check(ann.actualDrawings[a.arm]===a.outputs['plan.dxf'].sha256,'diagnostic ties actual CAD each arm');
  receipt.annotationRefLowDiagnostic={sha:annotationSha,originalStrictCadHoldRetained:true,physicalSourceEntitiesExact:true,changedZoneLabelGroups:[1,2,3,5],allLabelContentExact:true,visualRasterLegibilityUnverified:true,scope:'independent OFF raw only, no new CAD whole output admission'};
  const prior=JSON.parse(readPinned('/tmp/offline-cg-result-localmart-ceil1-1255-b/worker/receipt.json',BASE_RECEIPT_SHA,16*1024*1024).toString('utf8'));readPinned('/tmp/offline-cg-result-localmart-ceil1-1255-b/worker/offline-diagnostic.glb',BASE_RAW_SHA,32*1024*1024);
  check(prior.terminal==='LOCALMART_CEIL1_RAW_ARM_REFERENCE_ONLY_NOT_ADMITTED'&&prior.nativeSha===BASE_SHA&&prior.sourceInventory.sha256===SOURCE_SHA&&prior.fixtureRows.length===21,'prior actual CEIL1 frozen');
  const passive={policy:'passive-registered-white',changedCeilingIds:[CEIL],untouchedCeilingIds:[]};check(same(prior.cgEvidence.passiveCeiling,passive),'prior passive ceiling source evidence');
  const fi=doc.fixtures.slice(21);for(const [i,f]of fi.entries()){check(f.id===refs[i].id&&xfxLightNominal(f)&&directCeilingReferenceHostElevation(f,2.7,doc.ceilings)===2.64&&close(fixturePlacementBaseElevation(f,doc.fixtures,2.7,doc.ceilings),2.59)&&f.unitCostYen===undefined,'source nominal host FL and no invented price '+f.id);}
  const t=doc.fixtureTypes[doc.fixtureTypes.length-1];check(t.assetModelId===ASSET_ID&&t.unitCostYen===undefined,'source lighting unit price unknown');
  const before=JSON.stringify(doc),requests=fixtureImportRequestsForLod('detailed',doc.fixtures,doc.fixtureTypes,doc.assets);check(requests.length===33&&requests.every(r=>r.asset?.storageKey.startsWith('builtin:')),'all33 source builtin requests');
  C=req('@napi-rs/canvas');restore=install();receipt.syntheticTextureWitness=await backendWitness();await encodeTail;check(encoderActive===0&&encoderRejected===0,'synthetic queue drain');encoderMaxActive=encoderEnqueued=encoderResolved=encoderRejected=encodedRgbaBudget=0;encodeTail=Promise.resolve();rec();
  const assets=new Map<string,any>();for(const request of requests){const a=request.asset!;if(assets.has(a.id))continue;const b=await getBuiltinAssetBlob(a.storageKey);check(b&&b.size===a.byteLength,'builtin exact size');const bytes=await b!.arrayBuffer(),v=await authenticateVerifiedNativeAsset(bytes);check(v&&v.sha256===sha(new Uint8Array(bytes))&&v.lod==='near'&&a.storageKey.endsWith(v.sha256.slice(0,12)),'builtin exact near');const gl=structural(Buffer.from(bytes)).j;check((gl.images??[]).length===0&&(gl.textures??[]).length===0,'source assets texture free');assets.set(a.id,{id:a.id,sha:v!.sha256,bytes,size:a.byteLength});}
  receipt.assetRoster=[...assets.values()].map(({bytes,...a})=>a).sort((a,b)=>a.id.localeCompare(b.id));check(receipt.assetRoster.length===11&&same(receipt.assetRoster.filter((x:any)=>x.id!==ASSET_ID),prior.assetRoster)&&receipt.assetRoster.find((x:any)=>x.id===ASSET_ID)?.sha===ASSET_SHA,'old10 assets exact, one verified new OFF light asset');rec();
  tracePath=join(out,'trace.jsonl');receipt.stage='before-detailed-scene';rec();trace('localmart:xfx:scene:before');
  scene=await createDetailedExportScene({project:doc.project,levels:doc.levels,verticalConnections:doc.verticalConnections,activeLevelId:'level_ground',zones:doc.zones,fixtures:doc.fixtures,fixtureTypes:doc.fixtureTypes,obstacles:doc.obstacles,walls:doc.walls,openings:doc.openings,ceilings:doc.ceilings,materials:doc.materials,assets:doc.assets,viewSettings:doc.viewSettings,cgOptions:{ceilingPolicy:'include-registered',ceilingSurfacePolicy:'passive-registered-white'},maxAnisotropy:1,loadGltfScene:async a=>{const entry=assets.get(a.id);check(entry,'unadmitted asset');return parseImportedGltfBuffer(entry.bytes.slice(0));}});
  check(scene.importedCount===33&&!scene.failedImports&&!scene.cancelled&&scene.cgEvidence&&same(scene.cgEvidence.passiveCeiling,passive),'whole actual detailed source scene with passive ceiling');
  receipt.fixtureRows=fixtureRows(scene.root,doc,assets);const old=receipt.fixtureRows.filter((x:any)=>!x.id.startsWith('fixture-fictional-localmart-xfx-')),newRows=receipt.fixtureRows.filter((x:any)=>x.id.startsWith('fixture-fictional-localmart-xfx-'));
  check(same(old,prior.fixtureRows)&&newRows.length===12,'all original21 pre-GLB geometry exact,12 new');
  for(const q of newRows){const ref=refs.find(x=>x.id===q.id);check(ref&&q.asset===ASSET_ID&&q.sha===ASSET_SHA&&q.triangleCount===1392,'source authenticated 1392-triangle OFF light '+q.id);const [x,y,X,Y]=ref!.rectMm;const expected=[x/1000-5.4,2.59,y/1000-4.8,X/1000-5.4,2.64,Y/1000-4.8];check([...q.worldAabbM.min,...q.worldAabbM.max].every((v:number,i:number)=>close(v,expected[i])),'source exact world FL/AABB 0.1mm '+q.id);}
  receipt.cgEvidence=scene.cgEvidence;check(receipt.fixtureRows.reduce((n:number,q:any)=>n+q.triangleCount,0)===62770,'exact source fixture triangle total');receipt.stage='before-staging';rec();
  const staging=createGlbExportStaging(scene.root,createLevelPresentationState(),{generator:'floorplan v3.0',units:'meters',projectName:doc.project.name,storeType:doc.project.storeType,exportQuality:'detailed',importedFixtureCount:scene.importedCount,cgExport:scene.cgEvidence});
  const result=await exportGlbFromStaging(staging);check(result.type==='model/gltf-binary'&&result.size<=MAX_GLB_BYTES,'GLB byte budget');const output=Buffer.from(await result.arrayBuffer());writeFileSync(join(out,'offline-diagnostic.glb'),output,{flag:'wx'});receipt.stage='raw-written-before-audit';rec();receipt.output=await summary(output);
  const j=structural(output).j,nodes=j.nodes??[],rawRoots=nodes.filter((n:any)=>n.extras?.importedAssetVerifiedSha256!==undefined),lights=rawRoots.filter((n:any)=>n.extras?.importedAssetVerifiedPresetId==='panasonic-xfx450denle9');
  check(rawRoots.length===33&&lights.length===12&&new Set(lights.map((n:any)=>n.extras.selectableId)).size===12,'raw exact33/12 source root IDs');const lampNodes=new Set<number>();const visit=(i:number)=>{check(!lampNodes.has(i),'no shared light node');lampNodes.add(i);const n=nodes[i];check(!n.extensions?.KHR_lights_punctual,'native OFF no punctual light');if(n.mesh!==undefined)for(const p of j.meshes[n.mesh].primitives){const m=j.materials[p.material];check((m.emissiveFactor??[0,0,0]).every((x:number)=>x===0)&&m.emissiveTexture===undefined&&!m.extensions?.KHR_materials_emissive_strength,'native OFF raw no emissive material');}for(const ch of n.children??[])visit(ch);};for(const n of lights){check(n.extras.importedAssetVerifiedSha256===ASSET_SHA&&n.extras.importedAssetRenderedTriangleCount===1392&&n.extras.importedAssetUniformScaleMicrounits===1000000,'raw exact source geometry');visit(nodes.indexOf(n));}
  check(!j.extensions?.KHR_lights_punctual&&nodes.filter((n:any)=>n.name?.startsWith('Fixture_')&&!n.name.startsWith('Fixture_ContactShadow')&&n.extras?.selectableType==='fixture'&&!n.extras?.importedAssetVerifiedSha256).length===0,'native no hidden lights/procedural fixture proxy');receipt.rawRoles={sourceFixtureCount:33,sourceXfxCount:12,sourceXfxOff:true,sourceXfxIds:lights.map((n:any)=>n.extras.selectableId),sourceCeilingCount:1,originalSourceUnchangedAwaitIndependentGraphComparator:true};
  await encodeTail;receipt.serializedEncoder={...queueReceipt(),encodedRgbaBudget};check(receipt.output.imageCount>0&&receipt.serializedEncoder.maxActive===1&&receipt.serializedEncoder.active===0&&receipt.serializedEncoder.rejected===0&&receipt.serializedEncoder.enqueued===receipt.serializedEncoder.resolved,'unchanged serialized procedural image gate');
  check(JSON.stringify(doc)===before&&sha(readFileSync(NATIVE))===NATIVE_SHA&&same(verifySource(ROOT),receipt.sourceInventory),'source unchanged');receipt.stage='raw-discovery-complete';receipt.terminal='LOCALMART_1255_XFX12_NATIVE_OFF_RAW_ANNOTATION_REFLOW_DIAGNOSTIC_ONLY';rec();
 }catch(e){receipt.error=String(e);rec();throw e;}finally{scene?.dispose();restore?.();tracePath=null;}
},120000);
