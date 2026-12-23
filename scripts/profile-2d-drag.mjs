// Diagnostic: drags a 2D entity for 60 pointer moves, reports frame gaps / Long Tasks and the
// top CPU self-time functions. Build with `npx vite build --minify false` for readable names.
// Usage: node scripts/profile-2d-drag.mjs <output-directory> [plan|split|three] [zone|fixture|wall]
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { ACCEPTANCE_INIT_SCRIPT, evaluate, launchIsolatedBrowser, productionBuildFingerprint, resolveBrowserPath, startPreview, stopOwnedProcess, waitForExpression } from './lib/browser-harness.mjs';
const SP = process.argv[2];
const mode = process.argv[3] ?? 'plan';
const target = process.argv[4] ?? 'fixture';
const preview = await startPreview(await productionBuildFingerprint());
const session = await launchIsolatedBrowser({ browserPath: await resolveBrowserPath(), width: 1680, height: 960 });
const { page } = session;
try {
  await page.send('Page.addScriptToEvaluateOnNewDocument', { source: ACCEPTANCE_INIT_SCRIPT });
  await page.send('Page.navigate', { url: preview.url });
  await waitForExpression(page, `Boolean(document.querySelector('.editor2d-svg text'))`, 30000, 'plan');
  await evaluate(page, `document.querySelector('button[data-group-value="${mode}"]')?.click()`);
  await new Promise(r => setTimeout(r, 4000));
  const start = await evaluate(page, `(() => { const el = document.querySelector('[data-editor-entity="${target}"]'); const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, id: el.id }; })()`);
  await evaluate(page, `window.__acceptance.longTasks.length = 0; window.__frames = []; (function loop(t) { window.__frames.push(t); if (!window.__stopFrames) requestAnimationFrame(loop); })(performance.now()); window.__t0 = performance.now()`);
  await page.send('Profiler.enable');
  await page.send('Profiler.setSamplingInterval', { interval: 250 });
  await page.send('Profiler.start');
  await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: start.x, y: start.y });
  await page.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: start.x, y: start.y, button: 'left', clickCount: 1 });
  const moves = 60;
  const t = Date.now();
  for (let i = 1; i <= moves; i++) {
    await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: start.x + i * 2, y: start.y + i * 1.2, button: 'left', buttons: 1 });
    await new Promise(r => setTimeout(r, 16));
  }
  await page.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: start.x + moves * 2, y: start.y + moves * 1.2, button: 'left', clickCount: 1 });
  const wall = Date.now() - t;
  await new Promise(r => setTimeout(r, 1500));
  const { profile } = await page.send('Profiler.stop');
  const out = await evaluate(page, `(() => { window.__stopFrames = true; const f = window.__frames.filter((x) => x >= window.__t0); const pairs = f.slice(1).map((x, i) => [x - f[i], f[i] - window.__t0]); const gaps = pairs.map((p) => p[0]); gaps.sort((a, b) => b - a); pairs.sort((a, b) => b[0] - a[0]); return { frames: f.length, worstGaps: pairs.slice(0, 4).map((p) => p[0].toFixed(0) + 'ms@' + p[1].toFixed(0)), p50: +(gaps[Math.floor(gaps.length / 2)] ?? 0).toFixed(1), lt: window.__acceptance.longTasks.map((x) => [Math.round(x.startTime - window.__t0), x.duration]) }; })()`);
  console.log(`mode=${mode} target=${target} ${start.id} moves=${moves} wall=${wall}ms`, JSON.stringify(out));
  const byId = new Map(profile.nodes.map((n) => [n.id, n]));
  const self = new Map();
  profile.samples.forEach((id, i) => { const n = byId.get(id); const key = `${n.callFrame.functionName || '(anon)'}:${n.callFrame.lineNumber}`; self.set(key, (self.get(key) ?? 0) + (profile.timeDeltas[i] ?? 0) / 1000); });
  [...self.entries()].filter(([k]) => !/^\((idle|program)\)/.test(k)).sort((a, b) => b[1] - a[1]).slice(0, 22).forEach(([k, v]) => console.log(`   ${v.toFixed(1)}ms  ${k}`));
  await fs.writeFile(path.join(SP, `drag-${mode}-${target}.cpuprofile`), JSON.stringify(profile));
} finally { await session.close(); await stopOwnedProcess(preview.child); }
