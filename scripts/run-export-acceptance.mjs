// Blocker D: fresh-import the 34-zone fixture into the production build and export
// the SVG drawing and the A3 drawing PDF on their first click, in an isolated browser.
import { promises as fs } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import zlib from 'node:zlib';
import {
  ACCEPTANCE_INIT_SCRIPT,
  ROOT,
  evaluate,
  launchIsolatedBrowser,
  productionBuildFingerprint,
  resolveBrowserPath,
  screenshot,
  sha256,
  startPreview,
  stopOwnedProcess,
  waitForExpression,
  writeJson,
} from './lib/browser-harness.mjs';

const FIXTURE = path.join(ROOT, 'evidence', 'round14', 'fixtures', 'round14-34-zone.floorplan.json');
const FIXTURE_SHA256 = 'b796077186cca606d0d5968a6f182a9abbb0ca2370c0b877777193a28748d501';
const OUT_DIR = path.join(ROOT, 'evidence', 'round15', 'export');
const VIEWPORT = { width: 1680, height: 960 };
const THRESHOLDS = { busyPaintMs: 100, totalMs: 500, maximumLongTaskMs: 100 };
const EXPORTS = [
  { label: 'SVG図面', button: 'SVG図面', telemetry: 'floorplan:plan-svg-performance', kind: 'svg' },
  { label: 'A3設計図PDF', button: 'A3設計図PDF', telemetry: 'floorplan:drawing-pdf-performance', kind: 'pdf' },
];

async function clickElement(page, selectorExpression) {
  const box = await evaluate(page, `(() => {
    const element = ${selectorExpression};
    if (!element) return null;
    element.scrollIntoView({ block: 'center' });
    const rect = element.getBoundingClientRect();
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  })()`);
  if (!box) throw new Error(`Element not found: ${selectorExpression}`);
  for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) {
    await page.send('Input.dispatchMouseEvent', { type, x: box.x, y: box.y, button: 'left', clickCount: type === 'mouseMoved' ? 0 : 1 });
  }
}

const exportButton = (label) => `[...document.querySelectorAll('button.export-item')].find((button) => button.querySelector('.export-text')?.firstChild?.textContent?.trim() === ${JSON.stringify(label)})`;

function analyseSvg(text) {
  const attribute = (name) => text.match(new RegExp(`${name}="([^"]*)"`))?.[1] ?? null;
  return {
    widthHeight: text.match(/<svg[^>]*\swidth="([^"]+)"\s+height="([^"]+)"/)?.slice(1) ?? null,
    scheduleZoneCount: (text.match(/data-schedule-zone=/g) ?? []).length,
    uniqueZoneIds: new Set([...text.matchAll(/data-zone-id="([^"]+)"/g)].map((match) => match[1])).size,
    zoneCountCaption: text.match(/ゾーン(\d+)件/)?.[1] ?? null,
    outerDimensionsMm: [...new Set([...text.matchAll(/data-dimension-value-mm="(\d+)"/g)].map((match) => Number(match[1])))].sort((a, b) => b - a).slice(0, 4),
    scale: { mode: attribute('data-scale-mode'), label: attribute('data-scale-label'), denominator: attribute('data-scale-denominator') },
    lineage: {
      projectId: attribute('data-project-id'),
      levelId: attribute('data-level-id'),
      drawingProfile: attribute('data-drawing-profile'),
      drawingIdentity: attribute('data-drawing-identity'),
      documentRevision: attribute('data-document-revision'),
    },
  };
}

function pngChunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'latin1'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(zlib.crc32(body) >>> 0);
  return Buffer.concat([length, body, crc]);
}

// Rebuilds a viewable PNG from the embedded FlateDecode DeviceRGB/Gray image XObject.
function extractRasterPng(pdf) {
  const text = pdf.toString('latin1');
  const header = /<<([^>]*?\/Subtype\s*\/Image[^>]*?)>>\s*stream\r?\n/g;
  let best = null;
  for (let match; (match = header.exec(text));) {
    const dict = match[1];
    const width = Number(dict.match(/\/Width (\d+)/)?.[1]);
    const height = Number(dict.match(/\/Height (\d+)/)?.[1]);
    const length = Number(dict.match(/\/Length (\d+)/)?.[1]);
    const colors = dict.includes('/DeviceGray') ? 1 : 3;
    if (!width || !height || !length || !dict.includes('/FlateDecode')) continue;
    if (!best || width * height > best.width * best.height) {
      best = { width, height, colors, predictor: dict.includes('/Predictor 15'), data: pdf.subarray(match.index + match[0].length, match.index + match[0].length + length) };
    }
  }
  if (!best) return null;
  let idat = best.data;
  if (!best.predictor) {
    // Unpredicted samples: prefix each scanline with PNG filter type 0.
    const samples = zlib.inflateSync(best.data);
    const row = best.width * best.colors;
    if (samples.length !== row * best.height) throw new Error(`Raster sample length ${samples.length} != ${row * best.height}`);
    const filtered = Buffer.alloc((row + 1) * best.height);
    for (let y = 0; y < best.height; y += 1) samples.copy(filtered, y * (row + 1) + 1, y * row, (y + 1) * row);
    idat = zlib.deflateSync(filtered);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(best.width, 0);
  ihdr.writeUInt32BE(best.height, 4);
  ihdr[8] = 8;
  ihdr[9] = best.colors === 1 ? 0 : 2;
  const png = Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
  return { width: best.width, height: best.height, colors: best.colors, png };
}

function analysePdf(bytes) {
  const text = bytes.toString('latin1');
  const mediaBox = text.match(/\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/);
  const raster = extractRasterPng(bytes);
  return {
    header: text.slice(0, 8),
    pageCount: (text.match(/\/Type \/Page\b(?!s)/g) ?? []).length,
    mediaBoxPt: mediaBox ? [Number(mediaBox[1]), Number(mediaBox[2])] : null,
    mediaBoxMm: mediaBox ? [+(Number(mediaBox[1]) * 25.4 / 72).toFixed(1), +(Number(mediaBox[2]) * 25.4 / 72).toFixed(1)] : null,
    keywords: text.match(/\/Keywords \(([^)]*)\)/)?.[1] ?? null,
    subject: text.match(/\/Subject \(([^)]*)\)/)?.[1] ?? null,
    raster: raster ? { width: raster.width, height: raster.height, colors: raster.colors } : null,
    rasterPng: raster?.png ?? null,
  };
}

async function main() {
  const build = await productionBuildFingerprint();
  const fixtureBytes = await fs.readFile(FIXTURE);
  if (sha256(fixtureBytes) !== FIXTURE_SHA256) throw new Error('34-zone fixture hash mismatch.');
  const browserPath = await resolveBrowserPath();
  const preview = await startPreview(build);
  let session;
  const result = {
    kind: 'floorplan-round15-export-acceptance',
    generatedAt: new Date().toISOString(),
    build,
    server: { documentSha256: preview.documentSha256, matchesBuild: preview.matchesBuild },
    fixture: { file: path.relative(ROOT, FIXTURE).replaceAll('\\', '/'), sha256: FIXTURE_SHA256 },
    viewport: { ...VIEWPORT, deviceScaleFactor: 1 },
    thresholds: THRESHOLDS,
    exports: [],
  };
  try {
    session = await launchIsolatedBrowser({ browserPath, ...VIEWPORT });
    const { page } = session;
    result.browser = session.browser;
    await page.send('Storage.clearDataForOrigin', { origin: new URL(preview.url).origin, storageTypes: 'all' });
    await page.send('Page.addScriptToEvaluateOnNewDocument', { source: ACCEPTANCE_INIT_SCRIPT });
    await page.send('Page.navigate', { url: preview.url });
    await waitForExpression(page, `Boolean(document.querySelector('#right-tab-export'))`, 30_000, 'app shell');
    result.longTaskSupported = await evaluate(page, 'window.__acceptance.longTaskSupported');

    await clickElement(page, `document.querySelector('#right-tab-export')`);
    await waitForExpression(page, `Boolean(document.querySelector('.export-panel input[type=file]'))`, 10_000, 'export panel');
    const { root } = await page.send('DOM.getDocument', { depth: 1 });
    const { nodeId } = await page.send('DOM.querySelector', { nodeId: root.nodeId, selector: '.export-panel input[type=file]' });
    await page.send('DOM.setFileInputFiles', { nodeId, files: [FIXTURE] });
    await waitForExpression(page, `[...document.querySelectorAll('button')].some((button) => button.textContent.trim() === '読み込んで置き換える')`, 10_000, 'import confirmation');
    await clickElement(page, `[...document.querySelectorAll('button')].find((button) => button.textContent.trim() === '読み込んで置き換える')`);
    result.importMessage = await waitForExpression(page, `document.querySelector('.export-message.success')?.textContent ?? ''`, 10_000, 'import success');
    // Let the imported 34-zone document settle (validation worker, first paint) before measuring.
    await new Promise((resolve) => setTimeout(resolve, 3_000));
    result.importScreenshot = await screenshot(page, path.join(OUT_DIR, '00-imported-34-zone.png'));

    for (const item of EXPORTS) {
      const mark = await evaluate(page, `(() => { const s = window.__acceptance; s.mark = performance.now(); s.longTasksBefore = s.longTasks.length; s.eventsBefore = s.events.length; s.downloadsBefore = s.downloads.length; return s.mark; })()`);
      await clickElement(page, exportButton(item.button));
      await waitForExpression(page, `window.__acceptance.events.slice(window.__acceptance.eventsBefore).some((event) => event.name === 'floorplan:export-performance' && event.detail.label === ${JSON.stringify(item.label)} && event.detail.phase !== 'busy-painted')`, 30_000, `${item.label} completion`);
      await new Promise((resolve) => setTimeout(resolve, 300));
      const observed = await evaluate(page, `(async () => {
        const s = window.__acceptance;
        const download = s.downloads.slice(s.downloadsBefore)[0];
        const bytes = download ? new Uint8Array(await download.blob.arrayBuffer()) : null;
        let binary = '';
        if (bytes) for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
        return {
          mark: s.mark,
          events: s.events.slice(s.eventsBefore),
          longTasks: s.longTasks.slice(s.longTasksBefore).filter((task) => task.startTime + task.duration >= s.mark),
          download: download ? { filename: download.filename, type: download.blob.type, size: download.blob.size, base64: btoa(binary) } : null,
        };
      })()`, true);
      const exportEvents = observed.events.filter((event) => event.name === 'floorplan:export-performance' && event.detail.label === item.label);
      const busy = exportEvents.find((event) => event.detail.phase === 'busy-painted');
      const final = exportEvents.find((event) => event.detail.phase !== 'busy-painted');
      const worker = observed.events.find((event) => event.name === item.telemetry)?.detail ?? null;
      const maximumLongTaskMs = Math.max(0, ...observed.longTasks.map((task) => task.duration));
      const entry = {
        label: item.label,
        firstClick: true,
        phase: final?.detail.phase ?? 'missing',
        busyPaintMs: busy?.detail.elapsedMs ?? null,
        totalMs: final?.detail.elapsedMs ?? null,
        worker,
        longTasks: observed.longTasks,
        maximumLongTaskMs,
      };
      if (observed.download) {
        const bytes = Buffer.from(observed.download.base64, 'base64');
        const extension = item.kind === 'svg' ? 'svg' : 'pdf';
        const file = path.join(OUT_DIR, `round15-34-zone-first-click.${extension}`);
        await fs.mkdir(OUT_DIR, { recursive: true });
        await fs.writeFile(file, bytes);
        entry.artifact = { filename: observed.download.filename, file: path.relative(ROOT, file).replaceAll('\\', '/'), type: observed.download.type, bytes: bytes.length, sha256: sha256(bytes) };
        if (item.kind === 'svg') entry.analysis = analyseSvg(bytes.toString('utf8'));
        else {
          const { rasterPng, ...analysis } = analysePdf(bytes);
          entry.analysis = analysis;
          if (rasterPng) {
            const rasterFile = path.join(OUT_DIR, 'round15-34-zone-first-click.pdf-raster.png');
            await fs.writeFile(rasterFile, rasterPng);
            entry.analysis.rasterFile = path.relative(ROOT, rasterFile).replaceAll('\\', '/');
          }
        }
      }
      entry.pass = entry.phase === 'complete'
        && worker?.mode === 'worker'
        && entry.busyPaintMs !== null && entry.busyPaintMs <= THRESHOLDS.busyPaintMs
        && entry.totalMs !== null && entry.totalMs <= THRESHOLDS.totalMs
        && result.longTaskSupported === true
        && maximumLongTaskMs <= THRESHOLDS.maximumLongTaskMs
        && Boolean(entry.artifact);
      result.exports.push(entry);
      console.log(`[export] ${item.label}: phase=${entry.phase} mode=${worker?.mode} busy=${entry.busyPaintMs?.toFixed(1)} total=${entry.totalMs?.toFixed(1)} maxLongTask=${maximumLongTaskMs} => ${entry.pass ? 'PASS' : 'FAIL'}`);
    }
    result.console = session.consoleEvents;
    result.pass = result.exports.length === EXPORTS.length && result.exports.every((entry) => entry.pass) && preview.matchesBuild;
  } finally {
    await session?.close();
    await stopOwnedProcess(preview.child);
  }
  await writeJson(path.join(OUT_DIR, 'export-acceptance.json'), result);
  console.log(`[export] acceptance: ${result.pass ? 'PASS' : 'FAIL'} -> evidence/round15/export/export-acceptance.json`);
  if (!result.pass) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error.stack ?? error);
  process.exitCode = 1;
});
