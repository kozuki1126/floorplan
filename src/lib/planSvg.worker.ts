/// <reference lib="webworker" />

import { buildPlanSvg, PLAN_SVG_FONT_FAMILY, PLAN_SVG_SIZE } from './planSvg';
import { buildA3DrawingPdfBuffer, rgbaToRgb } from './planPdfWorker';
import { grayscalePlanPreview } from './planGrayPreview';
import { splitOverallDimensionsForPdf } from './planPdfVectorDimensions';
import type { PlanExportWorkerRequest, PlanExportWorkerResponse } from './planSvgWorkerProtocol';
import { collectImageHrefs, parseSvg, renderSvgToContext } from './svgCanvasRenderer';

const workerScope = self as DedicatedWorkerGlobalScope;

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
      warmFontCaches();
      workerScope.postMessage({ id: request.id, kind: 'warmup', ok: true, durationMs: performance.now() - startedAt } satisfies PlanExportWorkerResponse);
    } catch (error) {
      workerScope.postMessage({ id: request.id, kind: 'warmup', ok: false, message: error instanceof Error ? error.message : String(error) } satisfies PlanExportWorkerResponse);
    }
    return;
  }
  const { id, document, options } = request;
  try {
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
    const parsedRoot=parseSvg(previewSvg);
    const split=request.vectorDimensionsPreview?splitOverallDimensionsForPdf(parsedRoot):null;
    if(request.vectorDimensionsPreview && !split)throw new Error('矩形外形の直線寸法のみベクター試作に対応します。通常のA3 PDFをご利用ください。');
    const root=split?.rasterRoot??parsedRoot;
    const images = await decodeRasterImages(collectImageHrefs(root));
    const canvas = new OffscreenCanvas(
      Math.round(PLAN_SVG_SIZE.width * 2.4),
      Math.round(PLAN_SVG_SIZE.height * 2.4),
    );
    // CPU-backed and opaque: the pixels are read back once for PDF embedding.
    const context = canvas.getContext('2d', { alpha: false, willReadFrequently: true });
    if (!context) throw new Error('Offscreen Canvas 2D context unavailable');
    renderSvgToContext(context, root, {
      width: canvas.width,
      height: canvas.height,
      background: request.grayZoningPreview ? '#fbfbfb' : '#fcfbf7',
      images,
      createCanvas: (width, height) => new OffscreenCanvas(width, height),
    });
    images.forEach((image) => image.close());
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
    const buffer = buildA3DrawingPdfBuffer({ width: canvas.width, height: canvas.height, flateRgb }, request.creationDate, request.metadata, split?.vectorLines??[],split?.vectorLabels??[],split?.vectorRects??[]);
    const pdfDurationMs = performance.now() - pdfStartedAt;
    const response: PlanExportWorkerResponse = {
      id,
      kind: 'a3-pdf',
      ok: true,
      buffer,
      buildDurationMs,
      rasterDurationMs,
      rasterPhasesMs,
      pdfDurationMs,
    };
    workerScope.postMessage(response, [buffer]);
  } catch (error) {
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
