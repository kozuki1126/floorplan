import { it, expect, vi } from 'vitest';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, readdirSync, lstatSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseDocument } from '../../src/lib/storage';
import { buildPlanSvg } from '../../src/lib/planSvg';
import { collectImageHrefs, parseSvg } from '../../src/lib/svgCanvasRenderer';
import { dxfBlob, pdfArtifactLineage } from '../../src/lib/exporters';
import type { PlanExportWorkerRequest, PlanExportWorkerResponse } from '../../src/lib/planSvgWorkerProtocol';
const sha=(b:Uint8Array|string)=>createHash('sha256').update(b).digest('hex');
const sourcePin='fbc1456089b1e93a2f6d0e686b2786abb4cb2ca394bd461a0540d9433307845b';
const input='/tmp/mugi-bl039-link-v1.floorplan.json';
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAYAAADED76LAAAAJElEQVR42mO4pBHwHxmLLNiHghnooODXFo3/yFgjYAEKpoMCAOyqmmECTBbFAAAAAElFTkSuQmCC','base64');
const dataURL='data:image/png;base64,'+png.toString('base64');
const pinPNG='1cee8dbc707c91d53cc048c3d5cc0de166d9a1d059e0faa2efa7c067860c33a9';
const sourcePins={a0:'b531e4a12aeea557a385a63c714839af37e477801d087a544951c0eca0d3824c',b:'08bd8f958902991d05aa199acd2b6a159af6041df92fd82e0a895096a7d5c7b5',a1:'b531e4a12aeea557a385a63c714839af37e477801d087a544951c0eca0d3824c'} as const;
function inv(root:string){
 const rows:string[]=[];
 function walk(d:string){for(const n of readdirSync(join(root,d)).sort()){
   const p=d+'/'+n,f=join(root,p),st=lstatSync(f);expect(st.isSymbolicLink()).toBe(false);
   if(st.isDirectory())walk(p);
   else{expect(st.isFile()).toBe(true);const raw=readFileSync(f);rows.push(p+'\0'+raw.length+'\0'+sha(raw)+'\n');}
 }}
 walk('src');return [rows.length,sha(rows.sort().join(''))];
}
it('private actual worker A3 SVG/DXF/PDF parity with native CPU canvas and one deterministic synthetic underlay; not browser or memory',async()=>{
 const arm=process.env.FLOORPLAN_A3_WORKER_ARM as keyof typeof sourcePins;
 const out=process.env.FLOORPLAN_A3_WORKER_OUT!,root=resolve(process.cwd());
 expect(arm in sourcePins).toBe(true);expect(out).toMatch(/^\/tmp\/a3-worker-raster-parity-v2-(?:a0|b|a1)$/);
 expect(statSync(out).isDirectory()).toBe(true);expect(readdirSync(out)).toEqual([]);
 expect(inv(root)).toEqual([1317,sourcePins[arm]]);
 const require=createRequire(import.meta.url);
 expect(process.versions.node).toBe('24.24.0');
 expect(require('@napi-rs/canvas/package.json').version).toBe('0.1.100');
 expect(sha(readFileSync(require.resolve('@napi-rs/canvas-linux-x64-gnu')))).toBe('059a0873c1114a8a59195f6c4bc76eab9c4e928251003cd501b59bc8aaaf3fa0');
 const C=require('@napi-rs/canvas');
 const bytes=readFileSync(input);expect(sha(bytes)).toBe(sourcePin);expect(sha(png)).toBe(pinPNG);
 const original=parseDocument(bytes.toString('utf8'));if(!original)throw Error('exact MUGI native source rejected');
 expect(original.fixtures.length).toBe(30);expect(original.assets.length).toBe(16);expect(original.underlays.length).toBe(0);
 const before=JSON.stringify(original),levelId=original.levels[0]!.id;
 const assetId='private-a3-raster-parity-asset',underlayId='private-a3-raster-parity-underlay';
 expect(original.assets.some(a=>a.id===assetId)).toBe(false);
 const derived={...original,assets:[...original.assets,{id:assetId,name:'検証専用8px',mimeType:'image/png' as const,storageKey:'private-a3-raster-only-not-saved',byteLength:png.length,updatedAt:original.updatedAt}],underlays:[{id:underlayId,name:'検証用画像・未配置',levelId,assetModelId:assetId,x:1,y:1,scale:.15,rotation:0,opacity:.8,visible:true,locked:true}]};
 const derivedBefore=JSON.stringify(derived);const hrefs={ [assetId]:dataURL };
 const file=(name:string,b:string|Uint8Array)=>writeFileSync(join(out,name),b,{flag:'wx'});
 file('source-original.json',bytes);file('source-private-underlay.json',derivedBefore);file('private-underlay.png',png);
 const scope:{onmessage:((e:{data:PlanExportWorkerRequest})=>Promise<void>)|null;postMessage:ReturnType<typeof vi.fn>}={onmessage:null,postMessage:vi.fn()};
 let decodeCount=0,closeCount=0;
 const closed=new WeakSet<object>();
 // Native Skia image data and painter; close callback counts ONLY (not a browser ImageBitmap).
 vi.stubGlobal('self',scope);vi.stubGlobal('Path2D',C.Path2D);vi.stubGlobal('DOMMatrix',C.DOMMatrix);
 vi.stubGlobal('OffscreenCanvas',class {constructor(width:number,height:number){return C.createCanvas(width,height);}});
 vi.stubGlobal('createImageBitmap',async(blob:Blob)=>{
  const raw=Buffer.from(await blob.arrayBuffer());expect(sha(raw)).toBe(pinPNG);
  const image=await C.loadImage(raw);expect([image.width,image.height]).toEqual([8,8]);decodeCount++;
  Object.defineProperty(image,'close',{value:()=>{expect(closed.has(image)).toBe(false);closed.add(image);closeCount++;}});
  return image;
 });
 const fetchOriginal=globalThis.fetch;
 vi.stubGlobal('fetch',(href:unknown,...args:unknown[])=>{
  expect(href).toBe(dataURL);
  return Reflect.apply(fetchOriginal,globalThis,[href,...args]);
 });
 const report:Record<string,unknown>={};
 try{
  await import('../../src/lib/planSvg.worker');
  for(const [key,document,options] of [
   ['ordinary',original,{levelId,drawingScaleMode:'jis',respectLayerVisibility:false}],
   ['private-underlay',derived,{levelId,drawingScaleMode:'jis',respectLayerVisibility:false,underlayDataUrls:hrefs}],
  ] as const){
   const rawSvg=buildPlanSvg(document,options);const urls=collectImageHrefs(parseSvg(rawSvg));
   expect(urls).toEqual(key==='ordinary'?[]:[dataURL]);
   scope.postMessage.mockClear();
   await scope.onmessage!({data:{id:1,kind:'svg',document,options}});
   expect(scope.postMessage).toHaveBeenCalledTimes(1);
   expect(scope.postMessage.mock.calls[0][0]).toMatchObject({id:1,kind:'svg',ok:true,svg:rawSvg});
   file(key+'.svg',rawSvg);
   const dxf=new Uint8Array(await dxfBlob(document,{levelId}).arrayBuffer());file(key+'.dxf',dxf);
   const info=pdfArtifactLineage(document,'a3-jis-plan',levelId),date="D:20261229000000+00'00'";
   const metadata={fileId:info.fileId,title:info.title,subject:info.subject,keywords:info.keywords,creator:'floorplan v3.0'};
   scope.postMessage.mockClear();const countBefore=decodeCount,closeBefore=closeCount;
   await scope.onmessage!({data:{id:2,kind:'a3-pdf',document,options,creationDate:date,metadata}});
   expect(scope.postMessage).toHaveBeenCalledTimes(1);
   const [response,transfer]=scope.postMessage.mock.calls[0] as [PlanExportWorkerResponse,ArrayBuffer[]];
   if(!response.ok)throw Error('worker actual failure '+response.message);
   if(response.kind!=='a3-pdf')throw Error('wrong reply kind');
   expect(transfer).toEqual([response.buffer]);
   const pdf=new Uint8Array(response.buffer);expect(Buffer.from(pdf.subarray(0,5)).toString()).toBe('%PDF-');
   file(key+'.pdf',pdf);
   expect(decodeCount-countBefore).toBe(key==='ordinary'?0:1);expect(closeCount-closeBefore).toBe(key==='ordinary'?0:1);
   report[key]={svgSHA:sha(rawSvg),dxfSHA:sha(dxf),pdfSHA:sha(pdf),pdfBytes:pdf.byteLength,uniqueHrefs:urls.length,decodeDelta:decodeCount-countBefore,closeDelta:closeCount-closeBefore};
  }
  expect(JSON.stringify(original)).toBe(before);expect(JSON.stringify(derived)).toBe(derivedBefore);
  expect(sha(readFileSync(input))).toBe(sourcePin);expect(inv(root)).toEqual([1317,sourcePins[arm]]);
  file('receipt.json',JSON.stringify({terminal:'PASS_PRIVATE_NATIVE_CPU_WORKER_SUCCESS_PARITY_ARM_ONLY',arm,source:sourcePins[arm],sourceOriginalSHA:sourcePin,privateUnderlaySHA:pinPNG,derivedSHA:sha(derivedBefore),report,actualBrowser:false,nativeImageBitmapClose:false,normalProjectUnchanged:true},null,2)+'\n');
 }finally{vi.unstubAllGlobals();}
},120000);
