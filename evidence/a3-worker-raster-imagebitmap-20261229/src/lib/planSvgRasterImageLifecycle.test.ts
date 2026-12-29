import { afterEach, describe, expect, it, vi } from 'vitest';
import type { DrawingPdfWorkerRequest } from './planSvgWorkerProtocol';

const M=vi.hoisted(()=>({
  draw:vi.fn(),hrefs:vi.fn(),parse:vi.fn(),pdf:vi.fn(),rgba:vi.fn(),
  rectangular:vi.fn(),nonrect:vi.fn(),bands:vi.fn(),clear:vi.fn(),
}));
vi.mock('./planSvg',()=>({
  buildPlanSvg:()=>'<svg/>',PLAN_SVG_FONT_FAMILY:'probe',PLAN_SVG_SIZE:{width:2,height:2},
  PLAN_SVG_PHYSICAL_SIZE:{widthMm:420,heightMm:297},PLAN_STANDARD_SCALE_DENOMINATORS:[50,100],
}));
vi.mock('./svgCanvasRenderer',()=>({collectImageHrefs:M.hrefs,parseSvg:M.parse,renderSvgToContext:M.draw}));
vi.mock('./planPdfWorker',()=>({buildA3DrawingPdfBuffer:M.pdf,rgbaToRgb:M.rgba,canEmbedDraftJpPlanFont:()=>false,canEmbedDraftJpTitlePlanFont:()=>false}));
vi.mock('./tenantPlanVectorPreviewStreetV1',()=>({prepareTenantVectorStreetLabel:()=>null}));
vi.mock('./planPdfVectorDimensions',()=>({splitOverallDimensionsForPdf:M.rectangular}));
vi.mock('./planPdfNonrectDimensions',()=>({splitNonrectOverallDimensionsForPdf:M.nonrect,nonrectVectorStrokeBands:M.bands,nonrectVectorBandsAreClear:M.clear}));
const HREF=['data:image/png;base64,AAAA','data:image/jpeg;base64,BBBB'];
const rasterRoot={tag:'raster'}, tailRoot={tag:'tail'};
const buffer=new Uint8Array([37,80,68,70,45,116,101,115,116]).buffer;
const request=(vector=false)=>({
  id:1,kind:'a3-pdf',document:{levels:[{id:'level-test'}],underlays:[]},
  options:{levelId:'level-test',drawingScaleMode:'jis'},
  creationDate:'2026-12-29T00:00:00Z',
  metadata:{fileId:'private',title:'test',subject:'test',keywords:'',creator:'test'},
  ...(vector?{vectorDimensionsPreview:true}:{}),
} as unknown as DrawingPdfWorkerRequest);
type Mode='normal'|'construct'|'context-null'|'context-throw'|'main-throw'|'nonrect-tail-throw'|'nonrect-main-throw'|'nonrect-normal'|'partial-decode'|'readback-throw';
async function fresh(mode:Mode){
  vi.resetModules();vi.resetAllMocks();
  const scope:{onmessage:((e:{data:DrawingPdfWorkerRequest})=>Promise<void>)|null;postMessage:ReturnType<typeof vi.fn>}={onmessage:null,postMessage:vi.fn()};
  const images=[{close:vi.fn()},{close:vi.fn()}];
  const decoded=mode==='partial-decode'?images.slice(0,1):images;
  const readback=vi.fn(()=>{
    // The original success boundary closes owners before canvas readback.
    decoded.forEach(image=>expect(image.close).toHaveBeenCalledTimes(1));
    if(mode==='readback-throw')throw new Error('readback failed');
    return {data:new Uint8ClampedArray(100)};
  });
  const context={getImageData:readback,clearRect:vi.fn()};
  class ProbeCanvas{
    constructor(readonly width:number,readonly height:number){
      if(mode==='construct')throw new Error('canvas allocation failed');
    }
    getContext(){
      if(mode==='context-throw')throw new Error('context creation failed');
      return mode==='context-null'?null:context;
    }
  }
  const fetch=vi.fn(async (href:string)=>({blob:async()=>new Blob([href])}));
  let index=0;
  const decode=vi.fn(async ()=>{
    const n=index++;
    if(mode==='partial-decode'&&n===1)throw new Error('second decode failed');
    return images[n];
  });
  vi.stubGlobal('self',scope);vi.stubGlobal('OffscreenCanvas',ProbeCanvas);
  vi.stubGlobal('fetch',fetch);vi.stubGlobal('createImageBitmap',decode);
  M.hrefs.mockReturnValue(HREF);M.parse.mockReturnValue(rasterRoot);
  M.rectangular.mockReturnValue(null);
  M.nonrect.mockReturnValue({rasterRoot,tailRoot,vectorLines:[],vectorLabels:[],vectorRects:[]});
  M.bands.mockReturnValue([]);M.clear.mockReturnValue(true);
  M.draw.mockImplementation((_ctx,root)=>{
    if((mode==='main-throw'||mode==='nonrect-main-throw')&&root===rasterRoot)throw new Error('main draw failed');
    if(mode==='nonrect-tail-throw'&&root===tailRoot)throw new Error('tail draw failed');
    decoded.forEach(image=>expect(image.close).not.toHaveBeenCalled());
  });
  M.rgba.mockReturnValue(new Uint8Array(75));
  M.pdf.mockReturnValue(buffer);
  await import('./planSvg.worker');
  const vector=mode.startsWith('nonrect-');
  return {scope,images,decoded,fetch,decode,context,readback,run:()=>scope.onmessage!({data:request(vector)})};
}
afterEach(()=>vi.unstubAllGlobals());
describe('A3 worker private decoded raster owner lifecycle; mocked canvas/PDF boundary',()=>{
  it.each([
    ['construct','canvas allocation failed'],
    ['context-null','Offscreen Canvas 2D context unavailable'],
    ['context-throw','context creation failed'],
    ['main-throw','main draw failed'],
    ['nonrect-main-throw','main draw failed'],
    ['nonrect-tail-throw','tail draw failed'],
    ['readback-throw','readback failed'],
  ] as const)('%s keeps original failure response and closes each decoded owner exactly once',async(mode,message)=>{
    const f=await fresh(mode);await f.run();
    expect(f.fetch).toHaveBeenCalledTimes(2);expect(f.decode).toHaveBeenCalledTimes(2);
    expect(f.scope.postMessage).toHaveBeenCalledExactlyOnceWith({id:1,kind:'a3-pdf',ok:false,message});
    expect(M.pdf).not.toHaveBeenCalled();
    expect(f.images[0].close).toHaveBeenCalledTimes(1);
    expect(f.images[1].close).toHaveBeenCalledTimes(1);
  });
  it.each(['normal','nonrect-normal','partial-decode'] as const)('%s preserves success transfer and close-before-readback without duplicate cleanup',async(mode)=>{
    const f=await fresh(mode);await f.run();
    expect(f.fetch).toHaveBeenCalledTimes(2);expect(f.decode).toHaveBeenCalledTimes(2);
    expect(f.scope.postMessage).toHaveBeenCalledTimes(1);
    const [result,transfer]=f.scope.postMessage.mock.calls[0];
    expect(result).toMatchObject({id:1,kind:'a3-pdf',ok:true,buffer});
    expect(transfer).toEqual([buffer]);
    expect(M.pdf).toHaveBeenCalledOnce();
    expect(M.pdf.mock.calls[0][0]).toMatchObject({width:5,height:5});
    expect(f.readback).toHaveBeenCalledOnce();
    expect(M.draw).toHaveBeenCalledTimes(mode==='nonrect-normal'?2:1);
    f.decoded.forEach(image=>expect(image.close).toHaveBeenCalledTimes(1));
    if(mode==='partial-decode')expect(f.images[1].close).not.toHaveBeenCalled();
  });
});
