import { PLAN_SVG_FONT_FAMILY } from './planSvg';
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


export {deflate,warmFontCaches};
