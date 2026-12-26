import {jsPDF} from 'jspdf';

import {renderSvgToContext,type SvgNode} from './svgCanvasRenderer';
import {parseSvg} from './svgCanvasRenderer';
import {inspectOpeningScheduleCandidate} from './openingScheduleObservation';
import type {FloorplanDocument} from '../types';
import {SUPPORTED} from './architecturalOpeningFontCoverage';
import {sha} from './architecturalOpeningFontPack';
export const PROFILE='architectural-A3-opening-schedule-native-v2-all-single-line';
export type Admitted=Extract<ReturnType<typeof inspectOpeningScheduleCandidate>,{ok:true}>;
import {assertFont,type VerifiedOpeningFont} from './architecturalOpeningFontPack';
const W=3360,H=2376,MM=.3;
const family=(b:boolean)=>'FloorplanOpeningGeneralJPV2-'+(b?'Bold':'Regular');
const assert=(v:unknown,m:string)=>{if(!v)throw Error(m)};
const rgb=([r,g,b]:number[])=>[r,g,b] as [number,number,number];
/** Diagnostic renderer uses the same worker OffscreenCanvas configuration. */
export function raster(root:SvgNode,transparent=false){
 const canvas=new OffscreenCanvas(W,H),ctx=canvas.getContext('2d',{alpha:transparent,willReadFrequently:true});
 if(!ctx)throw Error('offscreen unavailable');
 renderSvgToContext(ctx,root,{width:W,height:H,...(!transparent?{background:'#fcfbf7'}:{}),createCanvas:(w,h)=>new OffscreenCanvas(w,h)});
 return {canvas,rgba:ctx.getImageData(0,0,W,H).data};
}
export async function deflate(bytes:Uint8Array){const stream=new Blob([bytes as BlobPart]).stream().pipeThrough(new CompressionStream('deflate'));return new Uint8Array(await new Response(stream).arrayBuffer())}
const magic=[70,80,82,71,66];
function ensureOpeningFlateRgbProcessor(){
 const api=jsPDF.API as unknown as {processFLATERGB?:(data:Uint8Array,index:number,alias:string)=>unknown;__addimage__:{arrayBufferToBinaryString(v:Uint8Array):string}};
 api.processFLATERGB??=(d,index,alias)=>{const v=new DataView(d.buffer,d.byteOffset,d.byteLength);return {alias,index,data:api.__addimage__.arrayBufferToBinaryString(d.subarray(13)),filter:'FlateDecode',width:v.getUint32(5),height:v.getUint32(9),bitsPerComponent:8,colorSpace:'DeviceRGB'};};
}
function addRaster(pdf:jsPDF,flate:Uint8Array){
 const framed=new Uint8Array(flate.length+13);framed.set(magic);const view=new DataView(framed.buffer);view.setUint32(5,W);view.setUint32(9,H);framed.set(flate,13);
 pdf.addImage(framed,'FLATERGB',0,0,420,297,'a3-plan-raster');
}
export function admit(doc:FloorplanDocument,levelId:string):Admitted{
 const s=inspectOpeningScheduleCandidate(doc,levelId,SUPPORTED);if(!s.ok)throw Error(s.reason);return s;
}
/** All rows measured on installed actual fonts before any raster/paint.
 * Reuse same complete source and typed observation; no per-row fallback. */
export function prepareFonts(s:Admitted,fonts:VerifiedOpeningFont){
 const rows=s.rows;assertFont(fonts,rows.map(r=>r.sourceText));
 // jsPDF copies API methods at construction; the dedicated cold worker
 // has never run the ordinary PDF writer. Register before new jsPDF.
 ensureOpeningFlateRgbProcessor();
 const pdf=new jsPDF({unit:'mm',format:'a3',orientation:'landscape',compress:true,putOnlyUsedFonts:true,precision:10});
 const install=(bold:boolean,texts:readonly string[])=>{const name=family(bold),filename=name+'.ttf';pdf.addFileToVFS(filename,bold?fonts.boldBase64:fonts.regularBase64);pdf.addFont(filename,name,'normal');pdf.setFont(name,'normal');
 const m=(pdf.getFont() as unknown as {metadata?:{characterToGlyph:(cp:number)=>number;head:{unitsPerEm:number};hhea:{ascender:number;decender:number}}}).metadata;
 if(!m||m.head.unitsPerEm!==1000||m.hhea.ascender!==1160||m.hhea.decender!==-288)throw Error('printed metrics identity');
 const ids=new Map<number,number>();for(const text of texts)for(const c of text){const cp=c.codePointAt(0)!,id=m.characterToGlyph(cp);assert(Number.isInteger(id)&&id>0&&(!ids.has(id)||ids.get(id)===cp),'glyph missing/aliased');ids.set(id,cp);}
 pdf.setFontSize(4.2*72/25.4);};
 install(true,rows.map(r=>r.mark));install(false,rows.map(r=>r.sourceText.slice(r.mark.length)));
 const measured=rows.map(r=>{
  pdf.setFont(family(true),'normal');const markWidth=pdf.getTextWidth(r.mark);
  pdf.setFont(family(false),'normal');const tail=r.sourceText.slice(r.mark.length),tailWidth=pdf.getTextWidth(tail);
  const box={left:r.x*MM,right:r.x*MM+markWidth+tailWidth,top:r.y*MM-4.2*1.16,bottom:r.y*MM+4.2*.288};
  assert(Object.values(box).every(Number.isFinite)&&markWidth>0&&tailWidth>0&&box.left>=r.x*MM&&box.right<=r.safeRight*MM&&box.top>=(s.observation.headerY+14*.288)*MM&&box.bottom<s.observation.separatorY*MM,'native lane HOLD');
  return {mark:r.mark,tail,sourceText:r.sourceText,x:r.x*MM,y:r.y*MM,markWidth,tailWidth,box};
 });
 for(let i=1;i<measured.length;i++)assert(measured[i-1]!.box.bottom<measured[i]!.box.top,'native row overlap HOLD');
 return {pdf,measured};
}
export async function nativePdfFromAdmitted(s:Admitted,fonts:VerifiedOpeningFont,flate:Uint8Array){
 const {pdf,measured}=prepareFonts(s,fonts);
 const a=parseSvg(s.svg).attributes;
 const id=(await sha(new TextEncoder().encode(PROFILE+'\0'+s.svg))).slice(0,32).toUpperCase();
 pdf.setFileId(id);pdf.setCreationDate(new Date(s.observation.revision));
 pdf.setProperties({title:'Architectural opening schedule native preview',subject:PROFILE+'; registered/derived as source; 1:'+a['data-scale-denominator']+'; other content raster; concept only, not certified',keywords:a['data-drawing-identity'],creator:'floorplan'});
 addRaster(pdf,flate);
 for(const r of measured){
  pdf.setFont(family(true),'normal');pdf.setTextColor(...rgb([41,71,63]));pdf.text(r.mark,r.x,r.y,{baseline:'alphabetic'});
  pdf.setFont(family(false),'normal');pdf.setTextColor(...rgb([76,92,85]));pdf.text(r.tail,r.x+r.markWidth,r.y,{baseline:'alphabetic'});
 }
 return {buffer:pdf.output('arraybuffer'),measured,id,sourceRows:s.rows};
}
const LITTLE_ENDIAN = new Uint8Array(new Uint32Array([1]).buffer)[0] === 1;

/** Drops alpha from opaque RGBA pixels (32-bit reads on little-endian hosts). */
export function rgbaToRgb(rgba: Uint8ClampedArray | Uint8Array): Uint8Array {
  const rgb = new Uint8Array((rgba.length / 4) * 3);
  if (LITTLE_ENDIAN && rgba.byteOffset % 4 === 0) {
    const pixels = new Uint32Array(rgba.buffer, rgba.byteOffset, rgba.length / 4);
    for (let source = 0, target = 0; source < pixels.length; source += 1, target += 3) {
      const pixel = pixels[source]!;
      rgb[target] = pixel & 0xff;
      rgb[target + 1] = (pixel >>> 8) & 0xff;
      rgb[target + 2] = (pixel >>> 16) & 0xff;
    }
    return rgb;
  }
  for (let source = 0, target = 0; source < rgba.length; source += 4, target += 3) {
    rgb[target] = rgba[source]!;
    rgb[target + 1] = rgba[source + 1]!;
    rgb[target + 2] = rgba[source + 2]!;
  }
  return rgb;
}


