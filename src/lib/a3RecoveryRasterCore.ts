/** Detached P1-R alternate raster candidate only, NOT an ordinary Worker change.
 * No callable app hook until trusted same-source snapshot/ticket adapter exists.
 */
import type {FloorplanDocument} from '../types';
import {buildPlanSvg,PLAN_SVG_SIZE,PLAN_SVG_PHYSICAL_SIZE,type PlanSvgOptions} from './planSvg';
import {admitRecoveryRasterSource} from './a3RecoveryEligibility';
import {parseSvg,collectImageHrefs,renderSvgToContext} from './svgCanvasRenderer';
import {buildA3DrawingPdfBuffer,type A3DrawingPdfMetadata} from './planPdfWorker';
import {deflate,warmFontCaches} from './a3RecoveryExactFragments';
import {decodeOpaquePng,PNG_CAP} from './a3RecoveryPngOpaque';
export interface RecoveryRasterInput {
  readonly document:FloorplanDocument;
  readonly options:PlanSvgOptions; // exact original direct ordinary A3 options, not normalized here
  readonly creationDate:string;
  readonly metadata:A3DrawingPdfMetadata; // exact original normal captured metadata
}
export interface RecoveryRasterResult {
 readonly pdf:ArrayBuffer;readonly sourceSvgSha256:string;readonly rgbSha256:string;readonly flateSha256:string;readonly pdfSha256:string;
 readonly width:3360;readonly height:2376;readonly physicalWidthMm:420;readonly physicalHeightMm:297;readonly scale:50|100;
 readonly pngBytes:number;readonly logicalPeakBytes:number;readonly pngChannels:3|4;readonly pngProfile:'implicit'|'srgb';
}
function require(condition:unknown,message:string):asserts condition{if(!condition)throw Error('recovery PNG HOLD: '+message);}
const sha=async (bytes:Uint8Array)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes as BufferSource)),x=>x.toString(16).padStart(2,'0')).join('');
async function pngReadback(canvas:OffscreenCanvas){
 // The sole alternate boundary: no full getImageData, createImageBitmap or
 // redraw. Native lossless encoder + independently validated PNG scanlines.
 const blob=await canvas.convertToBlob({type:'image/png'});
 require(blob.type==='image/png'&&blob.size>0&&blob.size<=PNG_CAP,'PNG size/type');
 const bytes=new Uint8Array(await blob.arrayBuffer());
 const decoded=await decodeOpaquePng(bytes,canvas.width,canvas.height);
 return {decoded,pngBytes:bytes.byteLength};
}
export async function buildRecoveryPngPdf(input:RecoveryRasterInput):Promise<RecoveryRasterResult>{
 admitRecoveryRasterSource(input);
 require(typeof OffscreenCanvas==='function'&&typeof CompressionStream==='function'&&typeof DecompressionStream==='function'&&typeof globalThis.crypto?.subtle?.digest==='function','platform unsupported');
 const svg=buildPlanSvg(input.document,input.options),root=parseSvg(svg),attrs=root.attributes;
 require(root.name==='svg'&&attrs.width==='420mm'&&attrs.height==='297mm'&&attrs.viewBox==='0 0 1400 990'
   &&attrs['data-drawing-profile']==='a3-jis-plan'&&attrs['data-scale-mode']==='jis'
   &&attrs['data-project-id']===input.document.project.id&&attrs['data-level-id']===input.options.levelId
   &&attrs['data-document-revision']===input.document.updatedAt&&attrs['data-footprint-failure-mode']===undefined
   &&collectImageHrefs(root).length===0,'ordinary source identity/profile/image HOLD');
 const scale=Number(attrs['data-scale-denominator']);require((scale===50||scale===100)&&attrs['data-scale-label']===`1:${scale}`,'scale outside first qualified scope');
 const width=Math.round(PLAN_SVG_SIZE.width*2.4),height=Math.round(PLAN_SVG_SIZE.height*2.4);
 require(width===3360&&height===2376&&PLAN_SVG_PHYSICAL_SIZE.widthMm===420&&PLAN_SVG_PHYSICAL_SIZE.heightMm===297,'physical raster size');
 // identical existing glyph warmup, but inside explicit recovery's 15s window,
 // never before failure or user click. Ordinary warm cache unchanged.
 warmFontCaches();
 const canvas=new OffscreenCanvas(width,height);let result:Awaited<ReturnType<typeof pngReadback>>;
 try{
  const context=canvas.getContext('2d',{alpha:false,willReadFrequently:true});require(context,'context unavailable');
  const observed=(context as OffscreenCanvasRenderingContext2D&{getContextAttributes?:()=>{alpha?:boolean;willReadFrequently?:boolean;colorSpace?:string}}).getContextAttributes?.();
  require(observed?.alpha===false&&observed?.willReadFrequently===true&&observed?.colorSpace==='srgb','opaque sRGB context unconfirmed');
  renderSvgToContext(context,root,{width,height,background:'#fcfbf7',images:new Map(),createCanvas:(w,h)=>new OffscreenCanvas(w,h)});
  result=await pngReadback(canvas);
 }finally{
  // Release this *independent* canvas only after readback. No promise of native
  // memory release; actual resource gate must be separately checked.
  canvas.width=0;canvas.height=0;
 }
 const {decoded,pngBytes}=result;
 require(decoded.rgb.byteLength===width*height*3,'RGB size');
 const flateRgb=await deflate(decoded.rgb);
 const pdf=buildA3DrawingPdfBuffer({width,height,flateRgb},input.creationDate,input.metadata); // unchanged writer/profile
 require(pdf.byteLength>5&&pdf.byteLength<=10*1024*1024&&String.fromCharCode(...new Uint8Array(pdf,0,5))==='%PDF-','PDF invalid/oversize');
 // All SHA work within independent one-use worker's future natural 15s guard.
 const [sourceSvgSha256,rgbSha256,flateSha256,pdfSha256]=await Promise.all([
  sha(new TextEncoder().encode(svg)),sha(decoded.rgb),sha(flateRgb),sha(new Uint8Array(pdf))
 ]);
 return {pdf,sourceSvgSha256,rgbSha256,flateSha256,pdfSha256,width:3360,height:2376,physicalWidthMm:420,physicalHeightMm:297,scale,pngBytes,logicalPeakBytes:decoded.logicalPeakBytes,pngChannels:decoded.channels,pngProfile:decoded.profile};
}
