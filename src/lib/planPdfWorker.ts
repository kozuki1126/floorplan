import { DRAFT_JP_TITLE_FONT_BASE64 } from './floorplanDraftJpTitleFont';
import { DRAFT_JP_FONT_BASE64 } from './floorplanDraftJpFont';
import { jsPDF } from 'jspdf';
import { PLAN_SVG_PHYSICAL_SIZE } from './planSvg';
import type { PdfDimensionLine, PdfScaleLabel, PdfScaleRect } from './planPdfVectorDimensions';

export interface A3DrawingPdfMetadata {
  fileId: string;
  title: string;
  subject: string;
  keywords: string;
  creator: string;
}

/** 8-bit DeviceRGB pixels, already zlib-compressed (PDF FlateDecode, no predictor). */
export interface FlateRgbRaster {
  width: number;
  height: number;
  flateRgb: Uint8Array;
}

const FLATE_RGB_FORMAT = 'FLATERGB';
const FLATE_RGB_MAGIC = [0x46, 0x50, 0x52, 0x47, 0x42]; // "FPRGB": matches no jsPDF image signature.

interface JsPdfImageProcessorApi {
  processFLATERGB?: (data: Uint8Array, index: number, alias: string) => unknown;
  __addimage__: { arrayBufferToBinaryString(buffer: Uint8Array): string };
}

/**
 * jsPDF 4 fully decodes and re-deflates PNG input in JavaScript (~8 s for an
 * A3 2.4x sheet). The export Worker deflates raw RGB natively instead, and this
 * processor only wraps those bytes as an image XObject.
 */
function ensureFlateRgbProcessor(): void {
  const api = jsPDF.API as unknown as JsPdfImageProcessorApi;
  if (api.processFLATERGB) return;
  api.processFLATERGB = (data, index, alias) => {
    const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
    const width = view.getUint32(FLATE_RGB_MAGIC.length);
    const height = view.getUint32(FLATE_RGB_MAGIC.length + 4);
    return {
      alias,
      index,
      data: api.__addimage__.arrayBufferToBinaryString(data.subarray(FLATE_RGB_MAGIC.length + 8)),
      filter: 'FlateDecode',
      width,
      height,
      bitsPerComponent: 8,
      colorSpace: 'DeviceRGB',
    };
  };
}

function framedRaster(raster: FlateRgbRaster): Uint8Array {
  const header = FLATE_RGB_MAGIC.length + 8;
  const framed = new Uint8Array(header + raster.flateRgb.byteLength);
  framed.set(FLATE_RGB_MAGIC);
  const view = new DataView(framed.buffer);
  view.setUint32(FLATE_RGB_MAGIC.length, raster.width);
  view.setUint32(FLATE_RGB_MAGIC.length + 4, raster.height);
  framed.set(raster.flateRgb, header);
  return framed;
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

/**
 * Deterministic final A3 assembly shared by the production Worker and a
 * browser-independent contract test. Rasterisation remains in the Worker;
 * this pure byte boundary proves that lineage metadata and identical raster
 * input produce identical PDF bytes.
 */
function installDraftJp(pdf:jsPDF):boolean {
  try{pdf.addFileToVFS('FloorplanDraftJP.ttf',DRAFT_JP_FONT_BASE64);pdf.addFont('FloorplanDraftJP.ttf','FloorplanDraftJP','normal');return Boolean(pdf.getFontList()['FloorplanDraftJP']?.includes('normal'));}catch{return false;}
}
let draftJpAvailable:boolean|undefined;
export function canEmbedDraftJpPlanFont():boolean {
  if(draftJpAvailable===undefined)draftJpAvailable=installDraftJp(new jsPDF());
  return draftJpAvailable;
}
function installDraftJpTitle(pdf:jsPDF):boolean {
  try{pdf.addFileToVFS('FloorplanDraftJPTitle.ttf',DRAFT_JP_TITLE_FONT_BASE64);pdf.addFont('FloorplanDraftJPTitle.ttf','FloorplanDraftJPTitle','normal');return Boolean(pdf.getFontList()['FloorplanDraftJPTitle']?.includes('normal'));}catch{return false;}
}
let draftJpTitleAvailable:boolean|undefined;
export function canEmbedDraftJpTitlePlanFont():boolean {
  if(draftJpTitleAvailable===undefined)draftJpTitleAvailable=installDraftJpTitle(new jsPDF());
  return draftJpTitleAvailable;
}
export function buildA3DrawingPdfBuffer(
  raster: FlateRgbRaster,
  creationDate: string,
  metadata: A3DrawingPdfMetadata,
  vectorLines: readonly PdfDimensionLine[] = [],
  vectorLabels: readonly PdfScaleLabel[] = [],
  vectorRects: readonly PdfScaleRect[] = [],
): ArrayBuffer {
  ensureFlateRgbProcessor();
  const pdf = new jsPDF({ unit: 'mm', format: 'a3', orientation: 'landscape', compress: true });
  pdf.setFileId(metadata.fileId);
  pdf.setProperties({
    title: metadata.title,
    subject: metadata.subject,
    keywords: metadata.keywords,
    creator: metadata.creator,
  });
  pdf.setCreationDate(creationDate);
  pdf.addImage(
    framedRaster(raster),
    FLATE_RGB_FORMAT,
    0,
    0,
    PLAN_SVG_PHYSICAL_SIZE.widthMm,
    PLAN_SVG_PHYSICAL_SIZE.heightMm,
    'a3-plan-raster',
  );
  for(const line of vectorLines){
    pdf.setDrawColor(...line.rgb);
    pdf.setLineWidth(line.widthMm);
    pdf.line(line.x1Mm,line.y1Mm,line.x2Mm,line.y2Mm);
  }
  for(const r of vectorRects){
    if(r.fillRgb)pdf.setFillColor(...r.fillRgb);
    pdf.setDrawColor(...r.strokeRgb);
    pdf.setLineWidth(r.strokeWidthMm);
    pdf.rect(r.xMm,r.yMm,r.widthMm,r.heightMm,r.fillRgb?'FD':'S');
  }
  if(vectorLabels.some(l=>l.font==='draft-jp')&&!installDraftJp(pdf))throw new Error('日本語フォント埋込に失敗しました。通常PDFをご利用ください。');
  if(vectorLabels.some(l=>l.font==='draft-jp-title')&&!installDraftJpTitle(pdf))throw new Error('表題欄フォント埋込に失敗しました。通常PDFをご利用ください。');
  for(const label of vectorLabels){
    pdf.setFont(label.font==='draft-jp'?'FloorplanDraftJP':label.font==='draft-jp-title'?'FloorplanDraftJPTitle':'helvetica','normal');
    pdf.setFontSize(label.fontSizePt);
    pdf.setTextColor(...label.rgb);
    if(label.angle===90){const advance=pdf.getTextWidth(label.text);pdf.text(label.text,label.xMm,label.yMm+advance/2,{align:'left',angle:90,baseline:'alphabetic'});}
    else pdf.text(label.text,label.xMm,label.yMm,{align:label.align??'center',baseline:'alphabetic'});
  }
  return pdf.output('arraybuffer');
}
