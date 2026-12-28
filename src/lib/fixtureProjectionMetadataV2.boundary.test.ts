import {describe,it,expect,vi} from 'vitest';
import {createDefaultProject} from '../data/templates';
import {makeDocument} from './storage';
import {assertSvgDxfPrecisionOnly} from './fixtureProjectionMetadataV2';
import {pngBlob,drawingPdfBlob,drawingPdfVectorPreviewBlob,drawingPdfGrayPreviewBlob,pdfBlob,zipBlob,svgBlob,dxfBlob,type ZipBlobOptions} from './exporters';
import {PlanSvgWorkerClient,buildDrawingPdfAsync,type PlanSvgWorkerLike} from './planSvgAsync';
import type {PlanSvgOptions} from './planSvg';
import type {Fixture} from '../types';
const message='精密座標メタデータV2はSVG/DXF専用です（PDF/PNG/ZIP出力保留）';
const v2={fixtureProjectionMetadata:'source-aabb-decimal-v2' as const};
const validation={score:100,issues:[]};
const metadata={fileId:'a'.repeat(32),title:'A3',subject:'source',keywords:'source',creator:'floorplan v3.0'};
const make=()=>{const d=makeDocument(createDefaultProject('retail'),[],[],[]);const f:Fixture={id:'precision-boundary-f',name:'参考',kind:'counter',levelId:d.levels[0]!.id,color:'#888',locked:false,placementMode:'floor',x:1.0001,y:1.0002,width:.6,depth:.5,height:.8,rotation:0};d.fixtures=[f];return d;};
describe('precision V2 explicit SVG/DXF only export boundary',()=>{
 it('absent and undefined old options unchanged, any explicit metadata profile outside SVG/DXF rejected',()=>{
  for(const o of [undefined,null,{}, {levelId:'level_ground'},{fixtureProjectionMetadata:undefined}])expect(()=>assertSvgDxfPrecisionOnly(o)).not.toThrow();
  for(const v of ['source-aabb-decimal-v2','unknown',null,false,''])expect(()=>assertSvgDxfPrecisionOnly({fixtureProjectionMetadata:v})).toThrow(message);
 });
 it('public PDF, PNG and ZIP reject before rendering or alternate callbacks',async()=>{
  const d=make(),before=JSON.stringify(d);
  const bad={fixtureProjectionMetadata:'unknown' as never};
  for(const o of [v2,bad] as PlanSvgOptions[]){
   await expect(pngBlob(d,1.4,o)).rejects.toThrow(message);
   await expect(drawingPdfBlob(d,o)).rejects.toThrow(message);
   await expect(drawingPdfVectorPreviewBlob(d,o)).rejects.toThrow(message);
   await expect(drawingPdfGrayPreviewBlob(d,o)).rejects.toThrow(message);
   await expect(pdfBlob(d,validation,null,o)).rejects.toThrow(message);
   const renderPng=vi.fn(),renderDrawingPdf=vi.fn(),renderPdf=vi.fn(),loadAssetBlob=vi.fn();
   const zipOptions={...o,renderPng,renderDrawingPdf,renderPdf,loadAssetBlob} as unknown as ZipBlobOptions;
   await expect(zipBlob(d,validation,null,null,zipOptions)).rejects.toThrow(message);
   for(const fn of [renderPng,renderDrawingPdf,renderPdf,loadAssetBlob])expect(fn).not.toHaveBeenCalled();
  }
  expect(JSON.stringify(d)).toBe(before);
 });
 it('direct A3 asynchronous client and worker client reject before postMessage/telemetry raster',async()=>{
  const d=make();
  await expect(buildDrawingPdfAsync(d,v2,'D:20261226000000+00\'00\'',metadata)).rejects.toThrow(message);
  const postMessage=vi.fn(),terminate=vi.fn(),telemetrySink=vi.fn();
  const worker:PlanSvgWorkerLike={onmessage:null,onmessageerror:null,onerror:null,postMessage,terminate};
  const c=new PlanSvgWorkerClient(worker,{telemetrySink});
  try{
   await expect(c.buildDrawingPdf(d,v2,'D:20261226000000+00\'00\'',metadata)).rejects.toThrow(message);
   expect(postMessage).not.toHaveBeenCalled();expect(telemetrySink).not.toHaveBeenCalled();
  }finally{c.dispose();}
 });
 it('actual SVG and DXF still accept the explicit profile, ordinary legacy artifacts unchanged within arm',async()=>{
  const d=make(),before=JSON.stringify(d);
  const a=await(await svgBlob(d)).text(),b=await(await svgBlob(d,v2)).text();
  expect(b).toContain('data-source-aabb-x-min-mm="1000.1"');expect(b.replace(/ data-source-aabb-[a-z-]+="[^"]*"/g,'')).toBe(a);
  expect(await(await svgBlob(d)).text()).toBe(a);
  const x=await dxfBlob(d).text(),y=await dxfBlob(d,v2).text();
  expect(y).toContain('SOURCE_AABB_X_MIN_MM=1000.1');expect(y.replace(/1000\r\nSOURCE_AABB_[A-Z_]+=[^\r\n]*\r\n/g,'')).toBe(x);expect(await dxfBlob(d).text()).toBe(x);
  expect(JSON.stringify(d)).toBe(before);
 });
});
