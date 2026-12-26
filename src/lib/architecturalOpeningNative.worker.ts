import {admit,prepareFonts,raster,rgbaToRgb,deflate,nativePdfFromAdmitted} from './architecturalOpeningNativePdf';
import {verifyFont} from './architecturalOpeningFontPack';
import {OPENING_NATIVE_PROFILE,type OpeningWorkerRequest,type OpeningWorkerResult} from './architecturalOpeningWorkerProtocol';
import {parseSvg} from './svgCanvasRenderer';
const scope=self as unknown as {onmessage:((e:MessageEvent<OpeningWorkerRequest>)=>void)|null;postMessage:(data:OpeningWorkerResult,transfer?:Transferable[])=>void};
let used=false;
scope.onmessage=async(e)=>{
 if(used)return;used=true;
 try{
  const r=e.data;if(r.kind!=='opening-native'||!r.document||!r.levelId||!(r.fontRaw instanceof ArrayBuffer)||typeof OffscreenCanvas==='undefined'||typeof CompressionStream==='undefined')throw Error('worker unavailable');
  const fonts=await verifyFont(r.fontRaw),s=admit(r.document,r.levelId);
  // All actual font lanes must fit before raster. No synchronous UI raster path,
  // no access to normal worker, repeat cache or prewarm.
  prepareFonts(s,fonts);
  const pixels=raster(s.rasterRoot);
  let flate:Uint8Array;
  try{flate=await deflate(rgbaToRgb(pixels.rgba));}finally{pixels.canvas.width=0;}
  const pdf=await nativePdfFromAdmitted(s,fonts,flate);
  const scale=Number(parseSvg(s.svg).attributes['data-scale-denominator']);
  if(scale!==50&&scale!==100)throw Error('source scale HOLD');
  scope.postMessage({ok:true,profile:OPENING_NATIVE_PROFILE,projectId:s.observation.projectId,levelId:r.levelId,revision:s.observation.revision,rowCount:s.rows.length,scale,fileId:pdf.id,buffer:pdf.buffer},[pdf.buffer]);
 }catch(e){scope.postMessage({ok:false,reason:String(e)});}
};
export {};
