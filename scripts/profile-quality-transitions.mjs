// Diagnostic: CPU-profiles the warm editing<->viewing quality switches and prints top self-time
// functions and Long Tasks. Build with `npx vite build --minify false` first for readable names.
// Usage: node scripts/profile-quality-transitions.mjs <output-directory> [--cold]
//   --cold profiles the first (cold) editing->viewing switch instead of the warm pair.
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { ACCEPTANCE_INIT_SCRIPT, evaluate, launchIsolatedBrowser, productionBuildFingerprint, resolveBrowserPath, startPreview, stopOwnedProcess, waitForExpression } from './lib/browser-harness.mjs';
const SP = process.argv[2];
const preview = await startPreview(await productionBuildFingerprint());
const session = await launchIsolatedBrowser({ browserPath: await resolveBrowserPath(), width: 1680, height: 960 });
const { page } = session;
const CANVAS = `document.querySelector('canvas[aria-label="店舗3Dプレビュー"]')`;
const ready = (intent) => waitForExpression(page, `(() => { const c = ${CANVAS}; return c && c.dataset.renderingIntent === '${intent}' && c.dataset.qualityBuildStage === 'rendered' && document.querySelector('.three-panel')?.dataset.qualityState === 'ready'; })()`, 60000, intent);
try {
  await page.send('Page.addScriptToEvaluateOnNewDocument', { source: ACCEPTANCE_INIT_SCRIPT });
  await page.send('Page.navigate', { url: preview.url });
  await waitForExpression(page, `Boolean(document.querySelector('button[data-group-value="three"]'))`, 30000, 'shell');
  await evaluate(page, `document.querySelector('button[data-group-value="three"]').click()`);
  await ready('editing');
  await new Promise(r => setTimeout(r, 1000));
  const cold = process.argv.includes('--cold');
  await page.send('Profiler.enable');
  await page.send('Profiler.setSamplingInterval', { interval: 200 });
  if (!cold) {
    await evaluate(page, `document.querySelector('button[data-group-value="viewing"]').click()`);
    await ready('viewing');
    await new Promise(r => setTimeout(r, 1500));
  }
  const transitions = cold ? [['presentation-cold', 'viewing']] : [['work-warm', 'editing'], ['presentation-warm', 'viewing']];
  for (const [label, intent] of transitions) {
    await evaluate(page, `window.__acceptance.longTasks.length = 0`);
    await page.send('Profiler.start');
    const t0 = await evaluate(page, `performance.now()`);
    await evaluate(page, `document.querySelector('button[data-group-value="${intent}"]').click()`);
    await ready(intent);
    await new Promise(r => setTimeout(r, 500));
    const { profile } = await page.send('Profiler.stop');
    const tasks = await evaluate(page, `window.__acceptance.longTasks`);
    await fs.writeFile(path.join(SP, `profile-${label}.cpuprofile`), JSON.stringify(profile));
    // self time per function
    const byId = new Map(profile.nodes.map((n) => [n.id, n]));
    const self = new Map();
    const dt = profile.timeDeltas; let t = profile.startTime;
    profile.samples.forEach((id, i) => { const n = byId.get(id); const key = `${n.callFrame.functionName || '(anon)'} :${n.callFrame.lineNumber}`; self.set(key, (self.get(key) ?? 0) + (dt[i] ?? 0) / 1000); });
    const top = [...self.entries()].filter(([k]) => !k.startsWith('(idle)') && !k.startsWith('(program)')).sort((a, b) => b[1] - a[1]).slice(0, 25);
    console.log(`== ${label} longTasks`, JSON.stringify(tasks.map((x) => [Math.round(x.startTime - t0), x.duration])));
    top.forEach(([k, v]) => console.log(`   ${v.toFixed(1)}ms  ${k}`));
  }
} finally { await session.close(); await stopOwnedProcess(preview.child); }
