/** Standalone diagnostic writer only; no UI/worker/ordinary caller. It uses
 * the already verified AOP2 font + native schedule writer contract, while
 * requiring an independent mark isolation proof before adding native marks. */
import type { FloorplanDocument } from '../types';
import { parseSvg } from './svgCanvasRenderer';
import { prepareFonts,raster,rgbaToRgb,deflate } from './architecturalOpeningNativePdf';
import { sha,type VerifiedOpeningFont } from './architecturalOpeningFontPack';
import { inspectOpeningMarkDiagnostic,measureOpeningMarkLanes,assertOpeningMarkRasterIsolation,OPENING_MARK_DIAGNOSTIC_PROFILE } from './architecturalOpeningMarkDiagnostic';
const W=3360,H=2376,FONT_BOLD='FloorplanOpeningGeneralJPV2-Bold',FONT_REGULAR='FloorplanOpeningGeneralJPV2-Regular';
/** Same opaque raster and Flate RGB frame as AOP2. Existing writer and
 * worker are never modified or called through this diagnostic. */
function framedRgb(flate:Uint8Array){
 const framed=new Uint8Array(flate.length+13);framed.set([70,80,82,71,66]);const view=new DataView(framed.buffer);
 view.setUint32(5,W);view.setUint32(9,H);framed.set(flate,13);return framed;
}
/** The source is derived by exact AOP2 admission each invocation. Caller must
 * pass a verified existing companion pack; prepareFonts rechecks glyphs and
 * metadata. Actual independent PDF parser +300dpi pixel proof still required. */
export async function buildOpeningMarkDiagnosticPdf(doc:FloorplanDocument,levelId:string,fonts:VerifiedOpeningFont){
 const s=inspectOpeningMarkDiagnostic(doc,levelId);
 if(!s.ok)throw Error(s.reason);
 const {pdf,measured:rows}=prepareFonts(s.admitted,fonts);
 const marks=measureOpeningMarkLanes(s.marks,(mark,fontSizePt)=>{
  pdf.setFont(FONT_BOLD,'normal');pdf.setFontSize(fontSizePt);return pdf.getTextWidth(mark);
 });
 const {flate,changedPixels}=await (async()=>{
  // Three temporary RGBA planes; release each canvas backing store after
  // readback. This is deliberately diagnostic-only, not a cold-speed claim.
  const capture=(root:typeof s.rasterRoot,transparent=false)=>{
   const result=raster(root,transparent);
   const pixels=result.rgba;
   result.canvas.width=1;result.canvas.height=1;
   return pixels;
  };
  const control=capture(s.controlRasterRoot),candidate=capture(s.rasterRoot),late=capture(s.latePaintRoot,true);
  const changedPixels=assertOpeningMarkRasterIsolation(s.marks,control,candidate,late);
  return {flate:await deflate(rgbaToRgb(candidate)),changedPixels};
 })();
 const root=parseSvg(s.sourceSvg),id=(await sha(new TextEncoder().encode(OPENING_MARK_DIAGNOSTIC_PROFILE+'\0'+s.sourceSvg))).slice(0,32).toUpperCase();
 pdf.setFileId(id);pdf.setCreationDate(new Date(s.admitted.observation.revision));
 pdf.setProperties({title:'Architectural opening marks native diagnostic',subject:OPENING_MARK_DIAGNOSTIC_PROFILE+'; registered/derived as source; 1:'+root.attributes['data-scale-denominator']+'; marks and schedule native, other content raster; concept only, not certified',keywords:root.attributes['data-drawing-identity'],creator:'floorplan'});
 // prepareFonts installs exact FLATERGB processor before construction.
 pdf.addImage(framedRgb(flate),'FLATERGB',0,0,420,297,'a3-plan-raster');
 for(const row of rows){
  pdf.setFont(FONT_BOLD,'normal');pdf.setFontSize(4.2*72/25.4);pdf.setTextColor(41,71,63);pdf.text(row.mark,row.x,row.y,{baseline:'alphabetic'});
  pdf.setFont(FONT_REGULAR,'normal');pdf.setFontSize(4.2*72/25.4);pdf.setTextColor(76,92,85);pdf.text(row.tail,row.x+row.markWidth,row.y,{baseline:'alphabetic'});
 }
 for(const mark of marks){
  pdf.setFont(FONT_BOLD,'normal');pdf.setFontSize(mark.fontSizePt);pdf.setTextColor(...mark.color);pdf.text(mark.mark,mark.centerMm.x,mark.baselineMm,{align:'center',baseline:'alphabetic'});
 }
 return {buffer:pdf.output('arraybuffer'),profile:OPENING_MARK_DIAGNOSTIC_PROFILE,id,marks,rows,changedPixels,sourceSvg:s.sourceSvg};
}
