import {jsPDF} from 'jspdf';
import type {FloorplanDocument} from '../types';
import {buildEquipmentDrawingSvg} from './fixtureDrawingSvg';
import {renderSvgToContext} from './svgCanvasRenderer';
import {prepareEquipmentTitleNativeSplit,EQUIPMENT_TITLE_NATIVE_PROFILE,type EquipmentTitleLabel} from './equipmentTitleNativeSplit';
import {isVerifiedEquipmentTitleFonts,missingEquipmentTitleGlyphs,type VerifiedEquipmentTitleFonts} from './equipmentTitleFontPack';
const RGB_BLACK=[0,0,0] as const;
// Pinned actual regular/bold hhea: unitsPerEm1000, ascender1160, descender -288.
const PRINT_ASCENT_EM=1.16, PRINT_DESCENT_EM=.288;
const family=(bold:boolean)=>'FloorplanEquipmentTitleJP-'+(bold?'Bold':'Regular');
const fileId=(svg:string)=>{
 const s=EQUIPMENT_TITLE_NATIVE_PROFILE+'\0'+svg,h=[0x811c9dc5,0x9e3779b9,0x85ebca6b,0xc2b2ae35];
 for(let i=0;i<s.length;i++)h.forEach((v,j)=>{h[j]=Math.imul(v^(s.charCodeAt(i)+j*0x101),0x01000193)>>>0;});
 return h.map(x=>x.toString(16).padStart(8,'0')).join('').toUpperCase();
};
export type EquipmentTitleNativeResult={ok:true;buffer:ArrayBuffer;profile:typeof EQUIPMENT_TITLE_NATIVE_PROFILE;addedNativeLabels:8;referenceShapes:number;sourceFileId:string;fileId:string;scale:number}|{ok:false;reason:string};
function installAndValidate(pdf:jsPDF,fonts:VerifiedEquipmentTitleFonts,labels:readonly EquipmentTitleLabel[]):void{
 for(const bold of [false,true]){const name=family(bold),filename=name+'.ttf';pdf.addFileToVFS(filename,bold?fonts.boldBase64:fonts.regularBase64);pdf.addFont(filename,name,'normal');
  if(!pdf.getFontList()[name]?.includes('normal'))throw Error('native Japanese font unavailable');
  pdf.setFont(name,'normal');const metadata=(pdf.getFont()as unknown as {metadata?:{characterToGlyph?:(cp:number)=>number;head?:{unitsPerEm:number};hhea?:{ascender:number;decender:number}}}).metadata;
  if(!metadata?.characterToGlyph)throw Error('font cmap unavailable');
  if(metadata.head?.unitsPerEm!==1000||metadata.hhea?.ascender!==1160||metadata.hhea?.decender!==-288)throw Error('pinned font print metrics mismatch');
  const ids=new Map<number,number>();
  for(const label of labels.filter(l=>l.bold===bold))for(const c of label.text){const cp=c.codePointAt(0)!,id=metadata.characterToGlyph(cp);if(!Number.isInteger(id)||id<=0||ids.has(id)&&ids.get(id)!==cp)throw Error('font glyph missing/aliased');ids.set(id,cp);}
 }
}
function assertNativeBounds(pdf:jsPDF,labels:readonly EquipmentTitleLabel[]){
 const boxes=labels.map(l=>{pdf.setFont(family(l.bold),'normal');pdf.setFontSize(l.nativePrintSizeMm*72/25.4);const advance=pdf.getTextWidth(l.text),left=l.align==='left'?l.x:l.x-advance,right=left+advance,top=l.y-l.nativePrintSizeMm*PRINT_ASCENT_EM,bottom=l.y+l.nativePrintSizeMm*PRINT_DESCENT_EM;
  if(![advance,left,right,top,bottom].every(Number.isFinite)||advance<=0||left<l.lane.left||right>l.lane.right||top<l.lane.top||bottom>l.lane.bottom)throw Error('native label outside conservative lane: '+l.role);
  return {left,right,top,bottom};});
 for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++){const a=boxes[i]!,b=boxes[j]!;if(Math.max(a.left,b.left)<Math.min(a.right,b.right)&&Math.max(a.top,b.top)<Math.min(a.bottom,b.bottom))throw Error('native label overlap');}
}
/** Independent preview only; no ordinary export or fixture mutation. Regenerate SVG
 * from exact selected source document, never accept untrusted arbitrary markup. */
export async function buildEquipmentTitleNativePdf(doc:FloorplanDocument,fixtureId:string,fonts:VerifiedEquipmentTitleFonts):Promise<EquipmentTitleNativeResult>{
 try{
  const svg=buildEquipmentDrawingSvg(doc,fixtureId),split=prepareEquipmentTitleNativeSplit(svg),meta=split.meta;
  const missing=missingEquipmentTitleGlyphs(split.labels.map(l=>l.text));if(missing.length)return {ok:false,reason:'font-glyph-hold:'+missing.map(c=>'U+'+c.codePointAt(0)!.toString(16)).join(',')};
  if(!isVerifiedEquipmentTitleFonts(fonts))return {ok:false,reason:'font-integrity-hold'};
  if(typeof document==='undefined')return {ok:false,reason:'browser-required'};
  const pdf=new jsPDF({unit:'mm',format:[420,297],orientation:'landscape',compress:true,precision:10,putOnlyUsedFonts:true});
  if(Math.abs(pdf.internal.pageSize.getWidth()-420)>1e-6||Math.abs(pdf.internal.pageSize.getHeight()-297)>1e-6)throw Error('physical A3');
  const id=fileId(svg);if(id===meta.fileId)throw Error('profile identity collision');
  pdf.setFileId(id);const created=new Date(meta.revision);pdf.setCreationDate(Number.isFinite(created.getTime())?created:new Date('2000-01-01T00:00:00.000Z'));
  pdf.setProperties({title:`Equipment title text preview - ${meta.fixtureId}`,subject:`${EQUIPMENT_TITLE_NATIVE_PROFILE}; source=${meta.drawingProfile}; fixture=${meta.fixtureId}; level=${meta.levelId}; scale=1:${meta.scaleDenominator}; not certified; existing W/D/H and 8 title/identity/caption/warnings native; other Japanese text raster; three view captions fixed native 3.5mm, original source 4mm`,keywords:meta.stableIdentity,creator:'floorplan'});
  installAndValidate(pdf,fonts,split.labels);assertNativeBounds(pdf,split.labels);
  // Same existing equipment raster settings. Only the eight selected source
  // text nodes are absent. Old writer and all ordinary outputs untouched.
  const canvas=document.createElement('canvas');canvas.width=4200;canvas.height=2970;
  const ctx=canvas.getContext('2d',{alpha:false});if(!ctx)throw Error('PDF drawing canvas unavailable');
  try{
   renderSvgToContext(ctx,split.rasterRoot,{width:canvas.width,height:canvas.height,background:'#fff',textRasterWorkingScale:canvas.width/420});
   pdf.addImage(canvas.toDataURL('image/jpeg',.98),'JPEG',0,0,420,297);
   // Preserve exact existing path and W/D/H paint order/numerical mapping.
   for(const s of split.original.shapes){
    if(s.stroke)pdf.setDrawColor(...s.stroke);if(s.fill)pdf.setFillColor(...s.fill);pdf.setLineWidth(s.strokeWidth);pdf.setLineDashPattern(s.dash,s.dashPhase??0);
    if(s.kind==='line')pdf.line(s.x,s.y,s.w,s.h);
    else if(s.rx>0)pdf.roundedRect(s.x,s.y,s.w,s.h,s.rx,s.rx,s.fill?'FD':'S');
    else pdf.rect(s.x,s.y,s.w,s.h,s.fill?'FD':'S');
   }
   pdf.setLineDashPattern([],0);pdf.setFont('helvetica','normal');pdf.setTextColor(34,34,34);
   for(const l of split.original.labels){pdf.setFontSize(l.fontSizeMm*72/25.4);if(l.vertical)pdf.text(l.text,l.x,l.y+pdf.getTextWidth(l.text)/2,{align:'left',angle:90,baseline:'alphabetic'});else pdf.text(l.text,l.x,l.y,{align:'center',baseline:'alphabetic'});}
   pdf.setTextColor(...RGB_BLACK);
   for(const l of split.labels){pdf.setFont(family(l.bold),'normal');pdf.setFontSize(l.nativePrintSizeMm*72/25.4);pdf.text(l.text,l.x,l.y,{align:l.align,baseline:'alphabetic'});}
   return {ok:true,buffer:pdf.output('arraybuffer'),profile:EQUIPMENT_TITLE_NATIVE_PROFILE,addedNativeLabels:8,referenceShapes:split.original.shapes.length,sourceFileId:meta.fileId,fileId:id,scale:meta.scaleDenominator};
  }finally{canvas.width=0;canvas.height=0;}
 }catch(e){return {ok:false,reason:String(e)};}
}
