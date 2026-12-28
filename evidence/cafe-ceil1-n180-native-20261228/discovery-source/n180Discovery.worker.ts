/**
 * Private diagnostic test runner only. Never add to application runtime.
 * Real Node/Skia Canvas2D, official source scene/import/staging/export.
 * Run in isolated exact-source copy, no browser/WebGL and no production admission.
 */
import {test,expect} from 'vitest';
import {beginN180Discovery,assertN180Native,assertExactFixtureRows} from './n180DiscoveryContract.mjs';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {mkdirSync,readFileSync,writeFileSync,appendFileSync} from 'node:fs';
import {join} from 'node:path';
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
test('Fictional CEIL1 N180 independent A0/B/A1 raw orientation discovery only',async()=>{
 const {mode,out,admission,admissionId,oldReceipt,expectedA0RawSHA,discovery:DISCOVERY}=beginN180Discovery(process.cwd(),process.env);
 C=req('@napi-rs/canvas');
 const native=DISCOVERY.nativePath;
 const receipt:any={admissionId,terminal:'HOLD',scope:'offline real Skia CG diagnostic only; no browser/WebGL/package/video/job equivalence',rendererAdmission:false,videoAdmission:false,packageAdmission:false,backend:{version:req('@napi-rs/canvas/package.json').version,node:process.versions.node,three:THREE.REVISION,nativeSha:sha(readFileSync(req.resolve('@napi-rs/canvas-linux-x64-gnu')))},sourcePins:{}};
 mkdirSync(out);
 const rec=()=>writeFileSync(join(out,'receipt.json'),JSON.stringify(receipt,null,2)+'\n');
 let restore:undefined|(()=>void),scene:Awaited<ReturnType<typeof createDetailedExportScene>>|undefined;
 try{
  check(receipt.backend.version==='0.1.100'&&receipt.backend.nativeSha===NATIVE_BINARY_SHA&&receipt.backend.node==='24.24.0'&&receipt.backend.three==='185','backend exact');
  const sourcePins=JSON.parse(env('FP_OFFLINE_SOURCE_PINS'));for(const [p,h] of Object.entries(sourcePins)){const actual=sha(readFileSync(p));receipt.sourcePins[p]=actual;check(actual===h,'source pin '+p);}
  const raw=readFileSync(native);check(raw.length<=2*1024*1024,'native bytes budget');receipt.nativeSha=sha(raw);check(receipt.nativeSha===DISCOVERY.nativeSha,'native byte identity');
  const doc=parseDocument(raw.toString('utf8'));check(doc&&doc.version===4,'native parse');if(!doc)throw Error('parse failed');
  const canonical=walkthroughSourceCanonicalV1(doc);check(canonical!==null,'canonical');receipt.canonicalSha=sha(canonical!);check(receipt.canonicalSha===DISCOVERY.canonicalSha,'canonical exact');
  check(doc.project.id===admission.projectId&&doc.version===admission.version&&doc.fixtures.length===admission.fixtures.length&&doc.assets.length===admission.assets.length&&JSON.stringify(doc.ceilings.map(x=>x.id).sort())===JSON.stringify([...admission.registeredCeilingIds].sort()),'admitted source identity/roster');
  assertN180Native(doc,DISCOVERY); const before=JSON.stringify(doc),requests=fixtureImportRequestsForLod('detailed',doc.fixtures,doc.fixtureTypes,doc.assets);
  check(requests.length===doc.fixtures.length&&requests.every(r=>r.asset?.storageKey.startsWith('builtin:')),'strict all fixtures builtin requests');
  restore=install();receipt.syntheticTextureWitness=await backendWitness();rec();
  await encodeTail;check(encoderActive===0&&encoderRejected===0,'synthetic queue drain');
  encoderMaxActive=encoderEnqueued=encoderResolved=encoderRejected=encodedRgbaBudget=0;encodeTail=Promise.resolve();
  const assets=new Map<string,any>();
  for(const request of requests){const a=request.asset!;if(assets.has(a.id))continue;const b=await getBuiltinAssetBlob(a.storageKey);check(b&&b.size===a.byteLength,'builtin exact size');const bytes=await b!.arrayBuffer(),verified=await authenticateVerifiedNativeAsset(bytes);check(verified&&verified.sha256===sha(new Uint8Array(bytes))&&verified.lod==='near'&&a.storageKey.endsWith(verified.sha256.slice(0,12)),'builtin exact manifest');assets.set(a.id,{id:a.id,sha:verified!.sha256,bytes,size:a.byteLength});}
  receipt.assetRoster=[...assets.values()].map(({bytes,...a})=>a);
  const sortedAssets=[...receipt.assetRoster].sort((a:any,b:any)=>a.id.localeCompare(b.id));
  check(JSON.stringify(sortedAssets)===JSON.stringify(admission.assets),'exact admitted asset roster');check(sortedAssets.reduce((n:number,a:any)=>n+a.size,0)<=8*1024*1024&&sortedAssets.every((a:any)=>a.size<=1024*1024),'actual asset byte budget');rec();
  const policy=env('FP_OFFLINE_CEILING');check(policy==='include-registered'||policy==='omit-cutaway','explicit CG policy');
  const passiveMode=true;
  const ceilingId=DISCOVERY.ceilingId;
  const expectedPassive={policy:'passive-registered-white',changedCeilingIds:[ceilingId],untouchedCeilingIds:[]};
  const active=env('FP_OFFLINE_LEVEL');check(doc.levels.some(l=>l.id===active),'active level exact');
  scene=await createDetailedExportScene({project:doc.project,levels:doc.levels,verticalConnections:doc.verticalConnections,activeLevelId:active,zones:doc.zones,fixtures:doc.fixtures,fixtureTypes:doc.fixtureTypes,obstacles:doc.obstacles,walls:doc.walls,openings:doc.openings,ceilings:doc.ceilings,materials:doc.materials,assets:doc.assets,viewSettings:doc.viewSettings,cgOptions:{ceilingPolicy:policy as 'include-registered'|'omit-cutaway',...(passiveMode?{ceilingSurfacePolicy:'passive-registered-white' as const}:{})},maxAnisotropy:1,loadGltfScene:async a=>{const entry=assets.get(a.id);check(entry,'unadmitted asset');return parseImportedGltfBuffer(entry.bytes.slice(0));}});
  check(scene.importedCount===doc.fixtures.length&&!scene.failedImports&&!scene.cancelled&&scene.cgEvidence,'exact detailed CG scene');
  receipt.fixtureRows=fixtureRows(scene.root,doc,assets);receipt.cgEvidence=scene.cgEvidence;
  const xfxRoots=scene.root.children.filter(n=>n.visible&&n.name.startsWith('Imported_')&&DISCOVERY.fixtureIds.includes(n.userData.selectableId));
  check(xfxRoots.length===3&&xfxRoots.every(n=>n.userData.importedAssetDirectCeilingHostVerified===true&&n.userData.importedAssetDirectCeilingTopElevationMm===2740&&n.userData.importedAssetPlacementBaseElevationMm===2690&&n.userData.importedAssetLightState==='off'),'exact OFF source-owned host metadata');
  receipt.xfxHostWitness=xfxRoots.map(n=>({id:n.userData.selectableId,hostVerified:n.userData.importedAssetDirectCeilingHostVerified,baseMm:n.userData.importedAssetPlacementBaseElevationMm,topMm:n.userData.importedAssetDirectCeilingTopElevationMm,state:n.userData.importedAssetLightState})).sort((a,b)=>a.id.localeCompare(b.id));
  assertExactFixtureRows(receipt.fixtureRows,oldReceipt.fixtureRows,mode);
  check(JSON.stringify(scene.cgEvidence?.registeredCeilingIds)===JSON.stringify([ceilingId])&&JSON.stringify(scene.cgEvidence?.includedCeilingIds)===JSON.stringify([ceilingId]),'one exact authored ceiling witness');
  const exactFixtureRows=receipt.fixtureRows.map((f:any)=>({id:f.id,assetId:f.asset,assetSha:f.sha,levelId:f.levelId}));
  check(JSON.stringify(exactFixtureRows)===JSON.stringify(admission.fixtures),'exact admitted fixture roster');rec();
  if(passiveMode)check(JSON.stringify(scene.cgEvidence?.passiveCeiling)===JSON.stringify(expectedPassive)&&JSON.stringify(scene.cgEvidence?.includedCeilingIds)===JSON.stringify([ceilingId]),'exact passive ceiling witness');
  tracePath=join(out,'trace.jsonl');receipt.stage='before-staging';rec();trace('staging:before',{fixtures:scene.importedCount});
  const staging=createGlbExportStaging(scene.root,createLevelPresentationState(),{generator:'floorplan v3.0',units:'meters',projectName:doc.project.name,storeType:doc.project.storeType,exportQuality:'detailed',importedFixtureCount:scene.importedCount,cgExport:scene.cgEvidence});
  receipt.stage='after-staging-before-export';rec();trace('staging:after',{materials:staging.materials.size});trace('export:before');
  const result=await exportGlbFromStaging(staging);trace('export:after',{bytes:result.size,mime:result.type});receipt.stage='after-export-before-audit';rec();check(result.type==='model/gltf-binary','binary output');
  check(result.size<=MAX_GLB_BYTES,'actual GLB byte budget');const output=Buffer.from(await result.arrayBuffer());writeFileSync(join(out,'offline-diagnostic.glb'),output,{flag:'wx'});
  trace('output:written',{bytes:output.length,sha:sha(output)});receipt.output=await summary(output);if(mode!=='b-passive')check(receipt.output.fileSha===expectedA0RawSHA,'strict old A0/A1 raw byte exact');trace('output:audit-complete',{images:receipt.output.imageCount});check(receipt.output.imageCount>0,'actual nonempty authored/procedural texture roster');
  await encodeTail;receipt.serializedEncoder={...queueReceipt(),encodedRgbaBudget};check(receipt.serializedEncoder.maxActive===1&&receipt.serializedEncoder.active===0&&receipt.serializedEncoder.enqueued===receipt.serializedEncoder.resolved&&receipt.serializedEncoder.enqueued>0&&receipt.serializedEncoder.rejected===0,'serial native encoder drain');rec();
  check(receipt.serializedEncoder.enqueued===receipt.output.imageCount&&receipt.serializedEncoder.resolved===receipt.output.imageCount,'exact actual image count equals serial queue');
  // Discovery does NOT approve an unknown raw SHA. Separate independent comparison is mandatory.
  receipt.discovery={mode,priorA0OrHistoricalReceiptSha:DISCOVERY.oldReceiptSha,rawExpectation:null,sourceOnlyNoAdmission:true};
  check(JSON.stringify(doc)===before&&sha(readFileSync(native))===receipt.nativeSha,'native no writes');
  receipt.terminal='CEIL1_N180_RAW_DISCOVERY_ONLY_NOT_ADMITTED';receipt.stage='terminal';trace('terminal');rec();
 }catch(error){receipt.error=String(error);rec();throw error;}finally{trace('finally:before-dispose');scene?.dispose();trace('finally:after-dispose');restore?.();tracePath=null;}
},120000);
