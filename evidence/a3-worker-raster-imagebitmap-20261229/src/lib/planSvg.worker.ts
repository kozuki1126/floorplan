/// <reference lib="webworker" />

import { buildPlanSvg, PLAN_SVG_FONT_FAMILY, PLAN_SVG_SIZE, PLAN_SVG_PHYSICAL_SIZE } from './planSvg';
import {assertSvgDxfPrecisionOnly} from './fixtureProjectionMetadataV2';
import { buildA3DrawingPdfBuffer, rgbaToRgb, canEmbedDraftJpPlanFont, canEmbedDraftJpTitlePlanFont } from './planPdfWorker';
import { grayscalePlanPreview } from './planGrayPreview';
import { splitOverallDimensionsForPdf } from './planPdfVectorDimensions';
import {prepareTitleInkProbeV1,applyTitleInkProbeV1,TITLE_PROBE_CROP} from './planPdfTitleInkProbeV1';
import {prepareTenantVectorStreetLabel} from './tenantPlanVectorPreviewStreetV1';
import { splitNonrectOverallDimensionsForPdf,nonrectVectorStrokeBands,nonrectVectorBandsAreClear } from './planPdfNonrectDimensions';
import type { PlanExportWorkerRequest, PlanExportWorkerResponse } from './planSvgWorkerProtocol';
import { collectImageHrefs, parseSvg, renderSvgToContext } from './svgCanvasRenderer';
import { ExactA3RepeatCache,makeExactA3RepeatKey } from './exactA3RepeatCache';

const workerScope = self as DedicatedWorkerGlobalScope;
// Worker-local, one completed exact normal-A3 PDF. Does not persist beyond worker teardown.
const repeatCache=new ExactA3RepeatCache();
let warmupCompleted=false;
const fontSet=(workerScope as unknown as {fonts?:{status:string;addEventListener:(name:string,listener:()=>void)=>void}}).fonts;
let fontEpochObserved=false;
try{if(fontSet){for(const name of ['loading','loadingdone','loadingerror'])fontSet.addEventListener(name,()=>repeatCache.clear());fontEpochObserved=true;}}catch{/* no cache when font lifecycle cannot be observed */}


/** Native zlib (PDF FlateDecode) compression; far faster than a JS deflate of 24 MB RGB. */
async function deflate(bytes: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([bytes as BlobPart]).stream().pipeThrough(new CompressionStream('deflate'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

// Kana, kanji, Latin, digits and drafting symbols that appear on every sheet.
const WARMUP_SAMPLE = '区画 厨房 客席 ゾーン表 スタッフルーム ディスプレイ 平面図 尺度 1:100 3.1㎡ 1.8×1.8m（続き）· ABCmm';

/**
 * A fresh Worker spends ~70 ms resolving the CJK font fallback on its first
 * measureText and more on first glyph rasterisation. Doing that at idle keeps
 * the first A3 export inside its latency budget without touching the main thread.
 */
function warmFontCaches(): void {
  const canvas = new OffscreenCanvas(64, 32);
  const context = canvas.getContext('2d', { alpha: false, willReadFrequently: true });
  if (!context) return;
  for (const weight of ['', 'bold ']) {
    for (const size of [11, 14]) {
      context.font = `${weight}${size}px ${PLAN_SVG_FONT_FAMILY}`;
      context.measureText(WARMUP_SAMPLE);
      context.fillText(WARMUP_SAMPLE, 0, 24);
      context.strokeText(WARMUP_SAMPLE, 0, 24);
    }
  }
  context.getImageData(0, 0, 1, 1);
}

/** Underlays are embedded as raster data URLs, which Workers can decode. */
async function decodeRasterImages(hrefs: string[]): Promise<Map<string, ImageBitmap>> {
  const images = new Map<string, ImageBitmap>();
  await Promise.all(hrefs.filter((href) => href.startsWith('data:image/') && !href.startsWith('data:image/svg')).map(async (href) => {
    try {
      images.set(href, await createImageBitmap(await (await fetch(href)).blob()));
    } catch {
      // An undecodable underlay is omitted, as the SVG renderer would show nothing.
    }
  }));
  return images;
}

workerScope.onmessage = async (event: MessageEvent<PlanExportWorkerRequest>) => {
  const request = event.data;
  const startedAt = performance.now();
  if (request.kind === 'warmup') {
    try {
      repeatCache.clear();
      warmFontCaches();
      warmupCompleted=true;
      workerScope.postMessage({ id: request.id, kind: 'warmup', ok: true, durationMs: performance.now() - startedAt } satisfies PlanExportWorkerResponse);
    } catch (error) {
      workerScope.postMessage({ id: request.id, kind: 'warmup', ok: false, message: error instanceof Error ? error.message : String(error) } satisfies PlanExportWorkerResponse);
    }
    return;
  }
  const { id, document, options } = request;
  let cacheTicket:ReturnType<ExactA3RepeatCache['begin']>|undefined;
  try {
    if(request.kind!=='svg')assertSvgDxfPrecisionOnly(options);
    const svg = buildPlanSvg(document, options);
    const buildDurationMs = performance.now() - startedAt;
    if (request.kind === 'svg') {
      const response: PlanExportWorkerResponse = { id, kind: 'svg', ok: true, svg, buildDurationMs };
      workerScope.postMessage(response);
      return;
    }

    if (typeof OffscreenCanvas === 'undefined' || typeof createImageBitmap !== 'function' || typeof CompressionStream !== 'function') {
      throw new Error('このブラウザではA3 PDFのオフスレッド描画を利用できません');
    }
    const rasterStartedAt = performance.now();
    // Chromium cannot decode image/svg+xml via createImageBitmap, so the Worker
    // interprets its own generated drawing directly (see svgCanvasRenderer).
    if(request.vectorDimensionsPreview && request.grayZoningPreview) throw new Error('異なるPDF試作プロファイルを同時に指定できません。');
    if(request.grayZoningPreview && options.drawingScaleMode!=='jis') throw new Error('灰色図面PDF試作はA3標準尺度のみ対応します。');
    const previewSvg=request.grayZoningPreview
      ? grayscalePlanPreview(svg)
      : request.vectorDimensionsPreview
        ? svg.replace('>初期検討用図面（施工・申請用途不可）</text>', '>寸法線ベクター試作（正本・施工・申請不可）</text>') : svg;
    const parsed=parseSvg(previewSvg);
    const tenantStreet=request.vectorDimensionsPreview?prepareTenantVectorStreetLabel(parsed,document,options.levelId??document.levels[0]?.id??''):null;
    const parsedRoot=tenantStreet?.root??parsed;
    const titleFontReady=request.vectorDimensionsPreview&&canEmbedDraftJpTitlePlanFont();
    let rectangular=request.vectorDimensionsPreview?splitOverallDimensionsForPdf(parsedRoot,canEmbedDraftJpPlanFont(),titleFontReady,tenantStreet?.state==='tenant-corridor-entry'):null;
    // Optional additional title only; retain the original rectangular split
    // with raster title on any mismatch, unknown paint or unavailable probe.
    if(rectangular&&titleFontReady){
      try{
        const probe=prepareTitleInkProbeV1(rectangular,titleFontReady);
        if(probe){
          const crop=new OffscreenCanvas(TITLE_PROBE_CROP.pixelWidth,TITLE_PROBE_CROP.pixelHeight);
          const ctx=crop.getContext('2d',{alpha:true,willReadFrequently:true});
          if(ctx){
            renderSvgToContext(ctx,probe.probeRoot,{width:crop.width,height:crop.height,createCanvas:(width,height)=>new OffscreenCanvas(width,height)});
            rectangular=applyTitleInkProbeV1(probe,ctx.getImageData(0,0,crop.width,crop.height).data);
          }
        }
      }catch{/* original exact rectangular raster-title fallback */}
    }
    const nonrect=request.vectorDimensionsPreview&&!rectangular?splitNonrectOverallDimensionsForPdf(parsedRoot,document,options.levelId??document.levels[0]?.id??''):null;
    const split=rectangular??nonrect;
    if(request.vectorDimensionsPreview && !split)throw new Error('外形の直線寸法を検証できません。通常のA3 PDFをご利用ください。');
    const root=split?.rasterRoot??parsedRoot;
    const hrefs=collectImageHrefs(root);
    const width=Math.round(PLAN_SVG_SIZE.width * 2.4),height=Math.round(PLAN_SVG_SIZE.height * 2.4);
    const background=request.grayZoningPreview?'#fbfbfb':'#fcfbf7';
    let key:ReturnType<typeof makeExactA3RepeatKey>=null;
    // Existing vector/oblique/grayscale paths always bypass completed normal-PDF reuse.
    try{if(!request.vectorDimensionsPreview&&!request.grayZoningPreview&&!nonrect)key=makeExactA3RepeatKey({request,svg:previewSvg,imageCount:hrefs.length,width,height,
      physicalWidthMm:PLAN_SVG_PHYSICAL_SIZE.widthMm,physicalHeightMm:PLAN_SVG_PHYSICAL_SIZE.heightMm,scale:2.4,background,fontFamily:PLAN_SVG_FONT_FAMILY,
      fontReady:fontEpochObserved&&warmupCompleted&&fontSet?.status==='loaded'});}catch{ /* unsupported key; keep normal render */ }
    cacheTicket=repeatCache.begin(key,performance.now());
    const cachePreparationMs=performance.now()-rasterStartedAt;
    if(cacheTicket.hit){
      const buffer=cacheTicket.hit;
      const repeat=repeatCache.finish(cacheTicket,null,performance.now());
      const response:PlanExportWorkerResponse={id,kind:'a3-pdf',ok:true,buffer,buildDurationMs,rasterDurationMs:0,pdfDurationMs:0,
        repeatCache:{...repeat,preparationMs:cachePreparationMs}};
      workerScope.postMessage(response,[buffer]);
      return;
    }
    const images = await decodeRasterImages(hrefs);
    const { canvas, context } = (() => {
      try {
        const canvas = new OffscreenCanvas(width,height);
        // CPU-backed and opaque: the pixels are read back once for PDF embedding.
        const context = canvas.getContext('2d', { alpha: nonrect!==null, willReadFrequently: true });
        if (!context) throw new Error('Offscreen Canvas 2D context unavailable');
        if(nonrect){
          // Reuse the SAME canvas; no second full-sheet image allocation or replay.
          // Verify later ink against conservative stroke-band masks before painting
          // the opaque sheet. If touched, do not alter painter order.
          const bands=nonrectVectorStrokeBands(nonrect.vectorLines,canvas.width,canvas.height);
          if(!bands)throw Error('非矩形外形の寸法線領域を確認できません。通常のA3 PDFをご利用ください。');
          renderSvgToContext(context,nonrect.tailRoot,{width:canvas.width,height:canvas.height,images,createCanvas:(width,height)=>new OffscreenCanvas(width,height)});
          if(!nonrectVectorBandsAreClear(bands,b=>context.getImageData(b.x,b.y,b.width,b.height).data))throw Error('非矩形外形寸法と後続描画が重なります。通常のA3 PDFをご利用ください。');
          context.clearRect(0,0,canvas.width,canvas.height);
        }
        renderSvgToContext(context, root, {
          width: canvas.width,
          height: canvas.height,
          background,
          images,
          createCanvas: (width, height) => new OffscreenCanvas(width, height),
        });
        return { canvas, context };
      } finally {
        // Each decoded raster is owned by this request, including drawing failures.
        // On success preserve the existing close-before-readback boundary.
        images.forEach((image) => image.close());
      }
    })();
    const drawnAt = performance.now();
    // getImageData flushes the recorded drawing: this is the actual rasterisation.
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
    const rasterisedAt = performance.now();
    const rgb = rgbaToRgb(pixels);
    const convertedAt = performance.now();
    const flateRgb = await deflate(rgb);
    const rasterDurationMs = performance.now() - rasterStartedAt;
    const rasterPhasesMs = {
      draw: drawnAt - rasterStartedAt,
      rasterise: rasterisedAt - drawnAt,
      rgb: convertedAt - rasterisedAt,
      deflate: performance.now() - convertedAt,
    };

    const pdfStartedAt = performance.now();
    const metadata=nonrect?{...request.metadata,subject:'Derived A3 concept drawing; six checked nonrectangular external bounding dimension strokes native; labels, scale bar and all other content raster; not certified'}:request.metadata;
    const buffer = buildA3DrawingPdfBuffer({ width: canvas.width, height: canvas.height, flateRgb }, request.creationDate, metadata, split?.vectorLines??[],split?.vectorLabels??[],split?.vectorRects??[]);
    const pdfDurationMs = performance.now() - pdfStartedAt;
    const repeat=repeatCache.finish(cacheTicket,buffer,performance.now());
    const response: PlanExportWorkerResponse = {
      id,
      kind: 'a3-pdf',
      ok: true,
      buffer,
      buildDurationMs,
      rasterDurationMs,
      rasterPhasesMs,
      pdfDurationMs,
      repeatCache:{...repeat,preparationMs:cachePreparationMs},
    };
    workerScope.postMessage(response, [buffer]);
  } catch (error) {
    repeatCache.fail(cacheTicket);
    const response: PlanExportWorkerResponse = {
      id,
      kind: request.kind,
      ok: false,
      message: error instanceof Error ? error.message : String(error),
    };
    workerScope.postMessage(response);
  }
};

export {};
