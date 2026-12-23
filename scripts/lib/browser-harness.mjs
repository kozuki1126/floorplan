// Shared isolated-browser helpers for acceptance evidence scripts.
// Mirrors the owned-preview / fresh-profile conventions of run-quality-gate.mjs.
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { promises as fs } from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

export function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

async function pathExists(candidate) {
  try {
    await fs.access(candidate);
    return true;
  } catch {
    return false;
  }
}

export async function resolveBrowserPath(explicitPath = process.env.FLOORPLAN_PERF_BROWSER || '') {
  const candidates = [
    explicitPath,
    process.platform === 'win32' ? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe' : '',
    process.platform === 'win32' ? 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe' : '',
    process.platform === 'win32' ? 'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe' : '',
    process.platform === 'darwin' ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' : '',
    process.platform === 'linux' ? '/usr/bin/google-chrome' : '',
    process.platform === 'linux' ? '/usr/bin/chromium' : '',
  ].filter(Boolean);
  for (const candidate of candidates) if (await pathExists(candidate)) return path.resolve(candidate);
  throw new Error('Chrome/Chromium was not found. Pass FLOORPLAN_PERF_BROWSER.');
}

export async function productionBuildFingerprint() {
  const bytes = await fs.readFile(path.join(ROOT, 'dist', 'index.html'));
  return { sha256: sha256(bytes), bytes: bytes.length, file: 'dist/index.html' };
}

function reservePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.unref();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      const port = typeof address === 'object' && address ? address.port : 0;
      server.close((error) => error ? reject(error) : resolve(port));
    });
  });
}

async function waitForHttp(url, child, timeoutMs = 15_000) {
  const deadline = Date.now() + timeoutMs;
  let lastError;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw new Error(`Preview exited before readiness with ${child.exitCode}.`);
    try {
      const response = await fetch(url, { cache: 'no-store' });
      if (response.ok) return Buffer.from(await response.arrayBuffer());
      lastError = new Error(`Preview returned HTTP ${response.status}.`);
    } catch (error) {
      lastError = error;
    }
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  throw new Error(`Preview did not become ready: ${lastError?.message ?? 'timeout'}`);
}

export async function startPreview(build) {
  const port = await reservePort();
  const viteBin = path.join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js');
  const child = spawn(process.execPath, [viteBin, 'preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort'], {
    cwd: ROOT,
    env: process.env,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  child.stdout.resume();
  child.stderr.resume();
  const url = `http://127.0.0.1:${port}/`;
  const served = await waitForHttp(url, child);
  return { child, url, documentSha256: sha256(served), matchesBuild: sha256(served) === build.sha256 };
}

export class CdpClient {
  constructor(url) {
    this.url = url;
    this.nextId = 0;
    this.pending = new Map();
    this.listeners = new Map();
  }

  async connect() {
    this.socket = new WebSocket(this.url);
    await new Promise((resolve, reject) => {
      this.socket.addEventListener('open', resolve, { once: true });
      this.socket.addEventListener('error', reject, { once: true });
    });
    this.socket.addEventListener('message', (event) => {
      const message = JSON.parse(String(event.data));
      if (message.id) {
        const pending = this.pending.get(message.id);
        if (!pending) return;
        this.pending.delete(message.id);
        if (message.error) pending.reject(new Error(`${pending.method}: ${message.error.message}`));
        else pending.resolve(message.result ?? {});
        return;
      }
      for (const listener of this.listeners.get(message.method) ?? []) listener(message.params ?? {});
    });
    this.socket.addEventListener('close', () => {
      for (const pending of this.pending.values()) pending.reject(new Error(`CDP socket closed during ${pending.method}.`));
      this.pending.clear();
    });
    return this;
  }

  send(method, params = {}) {
    if (!this.socket || this.socket.readyState !== WebSocket.OPEN) return Promise.reject(new Error('CDP socket is not open.'));
    const id = ++this.nextId;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { method, resolve, reject });
      this.socket.send(JSON.stringify({ id, method, params }));
    });
  }

  on(method, listener) {
    const listeners = this.listeners.get(method) ?? [];
    listeners.push(listener);
    this.listeners.set(method, listeners);
  }

  close() {
    if (this.socket?.readyState === WebSocket.OPEN) this.socket.close();
  }
}

async function waitForDevTools(profilePath, chrome, timeoutMs = 15_000) {
  const portFile = path.join(profilePath, 'DevToolsActivePort');
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (chrome.exitCode !== null) throw new Error(`Browser exited before DevTools readiness with ${chrome.exitCode}.`);
    try {
      const port = Number((await fs.readFile(portFile, 'utf8')).trim().split(/\r?\n/)[0]);
      if (Number.isInteger(port) && port > 0) return port;
    } catch {
      // The file appears once the isolated browser owns its profile.
    }
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
  throw new Error('Timed out waiting for DevToolsActivePort.');
}

async function jsonEndpoint(port, pathname) {
  const response = await fetch(`http://127.0.0.1:${port}${pathname}`, { cache: 'no-store' });
  if (!response.ok) throw new Error(`DevTools endpoint ${pathname} returned ${response.status}.`);
  return response.json();
}

/**
 * Launches a new browser process on an empty unique profile, with HTTP cache,
 * origin storage and GPU shader disk cache isolated, and returns a page client.
 */
export async function launchIsolatedBrowser({ browserPath, width, height, deviceScaleFactor = 1, mobile = false, headful = false }) {
  const profilePath = await fs.mkdtemp(path.join(os.tmpdir(), 'floorplan-acceptance-'));
  const chromeArgs = [
    `--user-data-dir=${profilePath}`,
    '--remote-debugging-port=0',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-background-networking',
    '--disable-background-timer-throttling',
    '--disable-backgrounding-occluded-windows',
    '--disable-renderer-backgrounding',
    '--disable-component-update',
    '--disable-default-apps',
    '--disable-extensions',
    '--disable-features=BackForwardCache,Translate',
    '--disable-gpu-shader-disk-cache',
    `--window-size=${width},${height}`,
    ...(headful ? [] : ['--headless=new']),
    'about:blank',
  ];
  const chrome = spawn(browserPath, chromeArgs, { stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true });
  chrome.stderr.resume();
  const port = await waitForDevTools(profilePath, chrome);
  const version = await jsonEndpoint(port, '/json/version');
  const pageTarget = (await jsonEndpoint(port, '/json/list')).find((target) => target.type === 'page');
  if (!pageTarget?.webSocketDebuggerUrl) throw new Error('No page target was exposed by the isolated browser.');
  const page = await new CdpClient(pageTarget.webSocketDebuggerUrl).connect();
  const consoleEvents = [];
  page.on('Runtime.exceptionThrown', ({ exceptionDetails }) => consoleEvents.push({
    level: 'error',
    text: exceptionDetails?.exception?.description ?? exceptionDetails?.text ?? 'Uncaught exception',
  }));
  page.on('Runtime.consoleAPICalled', ({ type, args }) => {
    if (type !== 'error' && type !== 'warning' && type !== 'assert') return;
    consoleEvents.push({ level: type === 'warning' ? 'warning' : 'error', text: (args ?? []).map((arg) => String(arg.value ?? arg.description ?? arg.type)).join(' ') });
  });
  page.on('Log.entryAdded', ({ entry }) => {
    if (entry?.level === 'error' || entry?.level === 'warning') consoleEvents.push({ level: entry.level, text: entry.text });
  });
  await Promise.all([page.send('Page.enable'), page.send('Runtime.enable'), page.send('Log.enable'), page.send('Network.enable'), page.send('DOM.enable')]);
  await page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor, mobile });
  if (mobile) await page.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await page.send('Network.setCacheDisabled', { cacheDisabled: true });
  await page.send('Network.clearBrowserCache');
  return {
    page,
    consoleEvents,
    browser: { product: version.Browser, userAgent: version['User-Agent'], flags: chromeArgs.filter((flag) => !flag.startsWith('--user-data-dir=')) },
    async close() {
      page.close();
      if (chrome.exitCode === null) {
        chrome.kill();
        await new Promise((resolve) => {
          const timer = setTimeout(resolve, 3_000);
          chrome.once('exit', () => { clearTimeout(timer); resolve(); });
        });
      }
      await fs.rm(profilePath, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }).catch(() => {});
    },
  };
}

export async function evaluate(page, expression, awaitPromise = false) {
  const result = await page.send('Runtime.evaluate', { expression, awaitPromise, returnByValue: true, userGesture: true });
  if (result.exceptionDetails) {
    throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text ?? 'Runtime.evaluate failed.');
  }
  return result.result?.value;
}

export async function waitForExpression(page, expression, timeoutMs, description) {
  const deadline = Date.now() + timeoutMs;
  let lastValue;
  while (Date.now() < deadline) {
    lastValue = await evaluate(page, expression);
    if (lastValue) return lastValue;
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
  throw new Error(`Timed out waiting for ${description}; last value=${JSON.stringify(lastValue)}`);
}

export async function screenshot(page, outputPath, clip) {
  const { data } = await page.send('Page.captureScreenshot', { format: 'png', fromSurface: true, captureBeyondViewport: false, ...(clip ? { clip: { ...clip, scale: 1 } } : {}) });
  const bytes = Buffer.from(data, 'base64');
  await fs.mkdir(path.dirname(outputPath), { recursive: true });
  await fs.writeFile(outputPath, bytes);
  return { file: path.relative(ROOT, outputPath).replaceAll('\\', '/'), bytes: bytes.length, sha256: sha256(bytes) };
}

export async function stopOwnedProcess(child) {
  if (!child || child.exitCode !== null) return;
  child.kill();
  await new Promise((resolve) => {
    const timer = setTimeout(resolve, 3_000);
    child.once('exit', () => { clearTimeout(timer); resolve(); });
  });
}

export async function writeJson(outputPath, value) {
  await fs.mkdir(path.dirname(outputPath), { recursive: true });
  await fs.writeFile(outputPath, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
}

/** Installed before any app script: Long Task observer + download capture without leaving the page. */
export const ACCEPTANCE_INIT_SCRIPT = `(() => {
  try { localStorage.clear(); } catch {}
  try { sessionStorage.clear(); sessionStorage.setItem('floorplan.interaction-mode', 'editing'); } catch {}
  const state = window.__acceptance = { longTasks: [], events: [], downloads: [], blobs: new Map(), longTaskSupported: false };
  state.longTaskSupported = typeof PerformanceObserver === 'function' && PerformanceObserver.supportedEntryTypes?.includes('longtask');
  if (state.longTaskSupported) {
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) state.longTasks.push({ startTime: +entry.startTime.toFixed(1), duration: +entry.duration.toFixed(1) });
    }).observe({ type: 'longtask', buffered: true });
  }
  for (const name of ['floorplan:export-performance', 'floorplan:plan-svg-performance', 'floorplan:drawing-pdf-performance']) {
    window.addEventListener(name, (event) => state.events.push({ name, at: +performance.now().toFixed(1), detail: event.detail }));
  }
  const createObjectURL = URL.createObjectURL.bind(URL);
  URL.createObjectURL = (blob) => { const url = createObjectURL(blob); state.blobs.set(url, blob); return url; };
  const click = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    if (this.download && this.href.startsWith('blob:') && state.blobs.has(this.href)) {
      state.downloads.push({ filename: this.download, at: +performance.now().toFixed(1), blob: state.blobs.get(this.href) });
      return;
    }
    return click.call(this);
  };
})();`;
