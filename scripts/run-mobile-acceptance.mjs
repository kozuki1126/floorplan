// Blocker C: 390×844 DPR1 real-screen acceptance on the production build.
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

const OUT_DIR = path.join(ROOT, 'evidence', 'round15', 'mobile');
const VIEWPORT = { width: 390, height: 844, deviceScaleFactor: 1 };
const LIMITS = { minTextPx: 11, minTargetPx: 44, overlapPx: 2 };
const REQUIRED_PLAN_LABELS = [
  { key: 'entrance', pattern: /入口|エントランス/ },
  { key: 'ev', pattern: /\bEV\b/ },
  { key: 'st', pattern: /\bST\b/ },
  { key: 'facade', pattern: /FACADE/ },
  { key: 'road', pattern: /道路/ },
  { key: 'outerDimensions', pattern: /\d+(\.\d)?×\d+(\.\d)?m$/ },
];

// Runs in the page; returns every measured defect for the current screen.
const MEASURE = `(() => {
  const vw = innerWidth, vh = innerHeight;
  const LIMITS = ${JSON.stringify(LIMITS)};
  const visible = (element) => {
    for (let node = element; node && node.nodeType === 1; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return false;
    }
    const rect = element.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  };
  const onScreen = (rect) => rect.right > 0 && rect.bottom > 0 && rect.left < vw && rect.top < vh;
  const box = (rect) => [Math.round(rect.left), Math.round(rect.top), Math.round(rect.width), Math.round(rect.height)];
  const describe = (element) => (element.getAttribute('aria-label') || element.getAttribute('title') || element.textContent || element.tagName).trim().replace(/\\s+/g, ' ').slice(0, 40);

  const horizontalOverflowPx = Math.max(0, document.documentElement.scrollWidth - vw, document.body.scrollWidth - vw);

  const interactive = [...document.querySelectorAll('button, [role=tab], [role=button], [role=menuitem], a[href], input:not([type=hidden]), select, textarea, [role=checkbox], [role=switch]')]
    .filter((element) => !element.closest('svg') && visible(element) && onScreen(element.getBoundingClientRect()));
  // A checkbox/radio wrapped in a <label> is activated by the whole label.
  const hitRect = (element) => (element.matches('input[type=checkbox], input[type=radio]') && element.closest('label') ? element.closest('label') : element).getBoundingClientRect();
  const smallTargets = interactive.map((element) => ({ label: describe(element), box: box(hitRect(element)) }))
    .filter(({ box: [, , width, height] }) => width < LIMITS.minTargetPx || height < LIMITS.minTargetPx);
  const offscreenTargets = interactive.map((element) => ({ label: describe(element), box: box(element.getBoundingClientRect()) }))
    .filter(({ box: [left, top, width, height] }) => left < -1 || top < -1 || left + width > vw + 1 || top + height > vh + 1);

  // Short control labels (e.g. 編集) must stay on one line.
  const wrappedLabels = interactive.filter((element) => {
    const texts = [];
    const textWalker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    for (let node; (node = textWalker.nextNode());) if (node.textContent.trim()) texts.push(node);
    return texts.some((node) => {
      const text = node.textContent.trim();
      if (text.length > 8 || /\\s/.test(text)) return false;
      const range = document.createRange();
      range.selectNodeContents(node);
      return new Set([...range.getClientRects()].filter((rect) => rect.width > 0).map((rect) => Math.round(rect.top))).size > 1;
    });
  }).map((element) => ({ label: describe(element), box: box(element.getBoundingClientRect()) }));

  const smallHtmlText = [];
  const htmlTextOutside = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node; (node = walker.nextNode());) {
    const text = node.textContent.trim();
    const parent = node.parentElement;
    if (!text || !parent || parent.closest('svg, script, style, title, option') || !visible(parent)) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    const rect = range.getBoundingClientRect();
    if (rect.width === 0 || !onScreen(rect)) continue;
    const size = parseFloat(getComputedStyle(parent).fontSize);
    if (size < LIMITS.minTextPx) smallHtmlText.push({ text: text.slice(0, 30), fontPx: size, box: box(rect), selector: [parent, parent.parentElement].filter(Boolean).map((element) => element.tagName.toLowerCase() + (element.className && typeof element.className === 'string' ? '.' + element.className.trim().split(/\\s+/).join('.') : '')).join(' < ') });
    if (rect.left < -1 || rect.right > vw + 1) htmlTextOutside.push({ text: text.slice(0, 30), box: box(rect) });
  }

  const svg = document.querySelector('.editor2d-svg');
  const plan = { present: Boolean(svg && visible(svg)) };
  if (plan.present) {
    const svgRect = svg.getBoundingClientRect();
    const header = document.querySelector('.app-header')?.getBoundingClientRect();
    const footer = document.querySelector('.status-bar')?.getBoundingClientRect();
    const clipRect = {
      left: Math.max(0, svgRect.left), right: Math.min(vw, svgRect.right),
      top: Math.max(0, svgRect.top, header?.bottom ?? 0), bottom: Math.min(vh, svgRect.bottom, footer?.top ?? vh),
    };
    const labels = [...svg.querySelectorAll('text')].filter((text) => text.textContent.trim() && visible(text)).map((text) => {
      const rect = text.getBoundingClientRect();
      const matrix = text.getScreenCTM();
      const renderedPx = parseFloat(getComputedStyle(text).fontSize) * (matrix ? Math.hypot(matrix.a, matrix.b) : 1);
      return { element: text, text: text.textContent.trim().replace(/\\s+/g, ' '), rect, renderedPx };
    }).filter(({ rect }) => rect.width > 0 && rect.height > 0 && onScreen(rect));
    plan.labelCount = labels.length;
    plan.labels = labels.map(({ text, rect, renderedPx }) => ({ text: text.slice(0, 40), box: box(rect), renderedPx: +renderedPx.toFixed(1) }));
    plan.smallText = plan.labels.filter((label) => label.renderedPx < LIMITS.minTextPx - 0.05);
    plan.clipped = [];
    plan.occluded = [];
    for (const label of labels) {
      const { rect } = label;
      if (rect.left < clipRect.left - 0.5 || rect.right > clipRect.right + 0.5 || rect.top < clipRect.top - 0.5 || rect.bottom > clipRect.bottom + 0.5) {
        plan.clipped.push({ text: label.text.slice(0, 40), box: box(rect) });
        continue;
      }
      const inset = Math.min(2, rect.width / 4, rect.height / 4);
      const points = [[(rect.left + rect.right) / 2, (rect.top + rect.bottom) / 2], [rect.left + inset, rect.top + inset], [rect.right - inset, rect.top + inset], [rect.left + inset, rect.bottom - inset], [rect.right - inset, rect.bottom - inset]];
      const blocker = points.map(([x, y]) => document.elementFromPoint(x, y)).find((hit) => hit && !svg.contains(hit));
      if (blocker) plan.occluded.push({ text: label.text.slice(0, 40), box: box(rect), by: (blocker.className?.baseVal ?? blocker.className ?? blocker.tagName).toString().slice(0, 40) });
    }
    plan.overlaps = [];
    for (let i = 0; i < labels.length; i += 1) {
      for (let j = i + 1; j < labels.length; j += 1) {
        const a = labels[i].rect, b = labels[j].rect;
        const width = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const height = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        if (width > LIMITS.overlapPx && height > LIMITS.overlapPx) plan.overlaps.push({ a: labels[i].text.slice(0, 30), b: labels[j].text.slice(0, 30), width: Math.round(width), height: Math.round(height) });
      }
    }
    plan.lod = [...new Set([...svg.querySelectorAll('[data-annotation-lod]')].map((node) => node.dataset.annotationLod))];
    plan.zoomText = document.querySelector('.editor2d-status-mobile')?.textContent ?? null;
  }
  const active = document.activeElement;
  return {
    horizontalOverflowPx,
    interactiveCount: interactive.length,
    smallTargets,
    offscreenTargets,
    wrappedLabels,
    smallHtmlText,
    htmlTextOutside,
    plan,
    focus: active && active !== document.body ? describe(active) : null,
  };
})()`;

async function tap(page, expression) {
  const point = await evaluate(page, `(() => {
    const element = ${expression};
    if (!element) return null;
    element.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    const rect = element.getBoundingClientRect();
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, label: (element.getAttribute('aria-label') || element.textContent || '').trim().slice(0, 40) };
  })()`);
  if (!point) throw new Error(`Tap target not found: ${expression}`);
  await page.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: point.x, y: point.y }] });
  await page.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await new Promise((resolve) => setTimeout(resolve, 600));
  return point.label;
}

const byLabel = (label) => `[...document.querySelectorAll('button, [role=tab]')].find((element) => (element.getAttribute('aria-label') || '').startsWith(${JSON.stringify(label)}) || element.textContent.trim().startsWith(${JSON.stringify(label)}))`;

function evaluateScreen(name, metrics, { expectPlan, requiredLabels = [] }) {
  const failures = [];
  if (metrics.horizontalOverflowPx > 0) failures.push(`horizontal overflow ${metrics.horizontalOverflowPx}px`);
  if (metrics.smallTargets.length) failures.push(`${metrics.smallTargets.length} target(s) < 44px`);
  if (metrics.offscreenTargets.length) failures.push(`${metrics.offscreenTargets.length} target(s) outside viewport`);
  if (metrics.wrappedLabels.length) failures.push(`${metrics.wrappedLabels.length} short control label(s) wrapped`);
  if (metrics.smallHtmlText.length) failures.push(`${metrics.smallHtmlText.length} HTML text run(s) < 11px`);
  if (metrics.htmlTextOutside.length) failures.push(`${metrics.htmlTextOutside.length} HTML text run(s) outside viewport`);
  if (expectPlan) {
    if (!metrics.plan.present) failures.push('plan not visible');
    else {
      if (metrics.plan.smallText.length) failures.push(`${metrics.plan.smallText.length} plan label(s) < 11px`);
      if (metrics.plan.clipped.length) failures.push(`${metrics.plan.clipped.length} plan label(s) clipped`);
      if (metrics.plan.occluded.length) failures.push(`${metrics.plan.occluded.length} plan label(s) occluded`);
      if (metrics.plan.overlaps.length) failures.push(`${metrics.plan.overlaps.length} plan label overlap(s)`);
      for (const key of requiredLabels) {
        const rule = REQUIRED_PLAN_LABELS.find((entry) => entry.key === key);
        if (!metrics.plan.labels.some((label) => rule.pattern.test(label.text))) failures.push(`required label missing: ${key}`);
      }
    }
  }
  return { name, pass: failures.length === 0, failures };
}

async function main() {
  const build = await productionBuildFingerprint();
  const preview = await startPreview(build);
  const result = { kind: 'floorplan-round15-mobile-acceptance', generatedAt: new Date().toISOString(), build, server: { matchesBuild: preview.matchesBuild }, viewport: VIEWPORT, limits: LIMITS, screens: [] };
  let session;
  await fs.rm(OUT_DIR, { recursive: true, force: true });
  try {
    session = await launchIsolatedBrowser({ browserPath: await resolveBrowserPath(), width: VIEWPORT.width, height: VIEWPORT.height, mobile: true });
    const { page } = session;
    result.browser = session.browser;
    await page.send('Storage.clearDataForOrigin', { origin: new URL(preview.url).origin, storageTypes: 'all' });
    await page.send('Page.addScriptToEvaluateOnNewDocument', { source: ACCEPTANCE_INIT_SCRIPT });
    // Negative control only: prove a check fails when a known defect is re-injected.
    if (process.env.FLOORPLAN_MOBILE_INJECT_CSS) {
      result.injectedCss = process.env.FLOORPLAN_MOBILE_INJECT_CSS;
      await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `document.addEventListener('DOMContentLoaded', () => { const style = document.createElement('style'); style.textContent = ${JSON.stringify(process.env.FLOORPLAN_MOBILE_INJECT_CSS)}; document.head.append(style); });` });
    }
    await page.send('Page.navigate', { url: preview.url });
    await waitForExpression(page, `Boolean(document.querySelector('.editor2d-svg text'))`, 30_000, '2D plan');
    await new Promise((resolve) => setTimeout(resolve, 2_500));

    const capture = async (name, options, action = null) => {
      const metrics = await evaluate(page, MEASURE);
      const shot = await screenshot(page, path.join(OUT_DIR, `${String(result.screens.length + 1).padStart(2, '0')}-${name}.png`));
      const verdict = evaluateScreen(name, metrics, options);
      if (action) {
        verdict.action = action;
        if (options.expectFocus && !metrics.focus) verdict.failures.push(`focus lost after "${action}"`);
        verdict.pass = verdict.failures.length === 0;
      }
      result.screens.push({ ...verdict, screenshot: shot, metrics });
      console.log(`[mobile] ${name}: ${verdict.pass ? 'PASS' : `FAIL — ${verdict.failures.join('; ')}`}`);
    };

    const planLabels = ['entrance', 'ev', 'st', 'facade', 'road', 'outerDimensions'];
    await capture('full-building-1f', { expectPlan: true, requiredLabels: planLabels });
    const zoomIn = await tap(page, byLabel('図面を拡大'));
    await capture('1f-zoom-in', { expectPlan: true, requiredLabels: ['entrance', 'ev', 'st'], expectFocus: true }, zoomIn);
    await tap(page, byLabel('図面全体を表示'));

    const openRight = await tap(page, byLabel('編集パネルを開く'));
    await capture('right-drawer-edit', { expectPlan: false, expectFocus: true }, openRight);
    const viewTab = await tap(page, `document.querySelector('#right-tab-view')`);
    await capture('right-drawer-view', { expectPlan: false, expectFocus: true }, viewTab);
    const upper = await tap(page, `[...document.querySelectorAll('[aria-label="編集する階"] [role=tab]')][1]`);
    await capture('right-drawer-level-2f', { expectPlan: false, expectFocus: true }, upper);
    const checkTab = await tap(page, `document.querySelector('#right-tab-check')`);
    await capture('right-drawer-validation', { expectPlan: false, expectFocus: true }, checkTab);
    // Validation route: an issue's locate action must keep focus on a live control.
    const locate = await tap(page, `document.querySelector('.issue-locate')`);
    await capture('validation-issue-locate', { expectPlan: false, expectFocus: true }, locate);
    // The inert header is covered by the modal scrim; tapping where its toggle sits closes the drawer.
    const toggle = await evaluate(page, `(() => { const r = document.querySelector('.app-header [aria-label^="編集パネル"]').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
    await page.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [toggle] });
    await page.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await new Promise((resolve) => setTimeout(resolve, 600));
    const closed = await evaluate(page, `({ drawerClosed: !document.querySelector('#right-tabpanel'), focus: document.activeElement?.getAttribute('aria-label') ?? null })`);
    result.drawerDismissal = closed;
    const dismissalOk = closed.drawerClosed && closed.focus === '編集パネルを開く';
    console.log(`[mobile] drawer dismissal via header area: ${dismissalOk ? 'PASS' : 'FAIL'} ${JSON.stringify(closed)}`);
    await tap(page, byLabel('図面全体を表示'));
    await capture('full-building-2f', { expectPlan: true, requiredLabels: ['ev', 'st', 'outerDimensions'], expectFocus: true }, '図面全体を表示');
    await capture('footer-status', { expectPlan: true });
    result.drawerDismissalPass = dismissalOk;

    result.console = session.consoleEvents;
    result.pass = preview.matchesBuild && result.drawerDismissalPass && result.screens.every((screen) => screen.pass);
  } finally {
    await session?.close();
    await stopOwnedProcess(preview.child);
  }
  await writeJson(path.join(OUT_DIR, 'mobile-acceptance.json'), result);
  console.log(`[mobile] acceptance: ${result.pass ? 'PASS' : 'FAIL'} -> evidence/round15/mobile/mobile-acceptance.json`);
  if (!result.pass) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error.stack ?? error);
  process.exitCode = 1;
});
