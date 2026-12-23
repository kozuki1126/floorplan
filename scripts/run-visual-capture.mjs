// Blocker A: fresh 1680×960 DPR1 captures of the Presentation (viewing / detailed) 3D scene.
import { promises as fs } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import {
  ACCEPTANCE_INIT_SCRIPT,
  ROOT,
  evaluate,
  launchIsolatedBrowser,
  productionBuildFingerprint,
  resolveBrowserPath,
  screenshot,
  startPreview,
  stopOwnedProcess,
  waitForExpression,
  writeJson,
} from './lib/browser-harness.mjs';

const OUT_DIR = path.join(ROOT, 'evidence', 'round15', 'visual');
const VIEWPORT = { width: 1680, height: 960 };
const CANVAS = `document.querySelector('canvas[aria-label="店舗3Dプレビュー"]')`;
const READY = `(() => {
  const canvas = ${CANVAS};
  const panel = document.querySelector('.three-panel');
  return Boolean(canvas && canvas.dataset.renderingIntent === 'viewing'
    && canvas.dataset.qualityBuildStage === 'rendered'
    && panel?.dataset.qualityState === 'ready') && { ...canvas.dataset };
})()`;
const VIEWS = [
  { name: 'oblique-iso', steps: ['アイソメ表示', '全階を通常表示'] },
  { name: 'front-facade', steps: ['正面表示', '全階を通常表示'] },
  { name: 'cutaway-active-level', steps: ['アイソメ表示', 'アクティブ階のみ表示'] },
  { name: 'top-shadow-check', steps: ['上面表示', '全階を通常表示'] },
];

async function click(page, label) {
  const ok = await evaluate(page, `(() => { const b = document.querySelector('[aria-label="${label}"]'); if (!b) return false; b.click(); return true; })()`);
  if (!ok) throw new Error(`Control not found: ${label}`);
}

async function settle(page) {
  await waitForExpression(page, READY, 60_000, 'presentation ready');
  // Let progressive shadow/environment passes and on-demand frames finish.
  await new Promise((resolve) => setTimeout(resolve, 2_500));
  await evaluate(page, 'new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))', true);
  return evaluate(page, READY);
}

async function main() {
  const build = await productionBuildFingerprint();
  const preview = await startPreview(build);
  const result = { kind: 'floorplan-round15-visual-capture', generatedAt: new Date().toISOString(), build, server: { matchesBuild: preview.matchesBuild }, viewport: { ...VIEWPORT, deviceScaleFactor: 1 }, views: [] };
  await fs.rm(OUT_DIR, { recursive: true, force: true });
  let session;
  try {
    session = await launchIsolatedBrowser({ browserPath: await resolveBrowserPath(), ...VIEWPORT, headful: process.argv.includes('--headful') });
    const { page } = session;
    result.browser = session.browser;
    await page.send('Storage.clearDataForOrigin', { origin: new URL(preview.url).origin, storageTypes: 'all' });
    await page.send('Page.addScriptToEvaluateOnNewDocument', { source: ACCEPTANCE_INIT_SCRIPT });
    await page.send('Page.navigate', { url: preview.url });
    await waitForExpression(page, `Boolean(document.querySelector('button[data-group-value="three"]'))`, 30_000, 'app shell');
    await evaluate(page, `document.querySelector('button[data-group-value="three"]').click()`);
    await waitForExpression(page, `Boolean(${CANVAS})`, 30_000, '3D canvas');
    await evaluate(page, `document.querySelector('button[data-group-value="viewing"]').click()`);
    await settle(page);
    // Presentation template (site context, staging) from the right panel's view tab.
    await evaluate(page, `document.querySelector('#right-tab-view').click()`);
    await waitForExpression(page, `[...document.querySelectorAll('button[aria-pressed]')].some((b) => b.textContent.trim() === 'プレゼン')`, 10_000, 'template buttons');
    await evaluate(page, `[...document.querySelectorAll('button[aria-pressed]')].find((b) => b.textContent.trim() === 'プレゼン').click()`);
    await waitForExpression(page, `${CANVAS}.dataset.requestedQualityKey?.endsWith(':presentation')`, 30_000, 'presentation template');
    for (const label of ['条件パネルを閉じる', '編集パネルを閉じる']) {
      await evaluate(page, `document.querySelector('[aria-label="${label}"]')?.click()`);
    }
    result.initial = await settle(page);
    if (!result.initial.renderedQualityKey?.endsWith(':presentation')) throw new Error(`Presentation template not rendered: ${result.initial.renderedQualityKey}`);
    for (const view of VIEWS) {
      for (const label of view.steps) await click(page, label);
      const dataset = await settle(page);
      const clip = await evaluate(page, `(() => { const r = ${CANVAS}.getBoundingClientRect(); return { x: r.left, y: r.top, width: r.width, height: r.height }; })()`);
      const full = await screenshot(page, path.join(OUT_DIR, `${view.name}-screen.png`));
      const canvas = await screenshot(page, path.join(OUT_DIR, `${view.name}-canvas.png`), clip);
      result.views.push({ name: view.name, steps: view.steps, dataset, canvasRect: clip, screenshots: { full, canvas } });
      console.log(`[visual] ${view.name}: stage=${dataset.qualityStage} shadows=${dataset.shadowsEnabled ?? dataset.shadowMode ?? '?'} canvas=${Math.round(clip.width)}x${Math.round(clip.height)}`);
    }
    result.console = session.consoleEvents;
  } finally {
    await session?.close();
    await stopOwnedProcess(preview.child);
  }
  await writeJson(path.join(OUT_DIR, 'visual-capture.json'), result);
  console.log(`[visual] ${result.views.length} views, console issues=${result.console?.length ?? 'n/a'} -> evidence/round15/visual/`);
}

main().catch((error) => {
  console.error(error.stack ?? error);
  process.exitCode = 1;
});
