import { spawn } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { promises as fs } from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import {
  evaluateQualityGate,
  isStrictGpuCompilerAdvisory,
  QUALITY_GATE_CONTRACT,
  ROUND12_REFERENCE_OBSERVATIONS,
} from './lib/quality-gate-contract.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_OUTPUT = path.join(ROOT, 'evidence', 'performance', 'round12-1-quality-gate.json');
const SUBPHASE_KEYS = Object.freeze([
  'fastBuildMs', 'fastRenderMs',
  'detailedBuildMs', 'detailedRenderMs',
  'coreBuildMs', 'coreRenderMs',
  'enhancedBuildMs', 'enhancedRenderMs',
  'enhancementPrewarmMs',
  'enhancementUploadMs', 'enhancementUploadCpuMs', 'enhancementUploadMaximumMs',
  'enhancementCompileMs', 'enhancementCompileDispatchCpuMs', 'enhancementCompileMaximumDispatchMs',
  'candidateLightingBuildMs', 'candidateEnvironmentBuildMs', 'candidateAtmosphereBuildMs',
  'candidateCompilationSceneBuildMs', 'candidateExactCompileWallMs', 'candidateMaterialNormalizationMs',
]);

function parseArguments(argv) {
  const options = {
    browserPath: process.env.FLOORPLAN_PERF_BROWSER || '',
    cohorts: QUALITY_GATE_CONTRACT.cohortCount,
    diagnostic: false,
    headful: false,
    outputPath: DEFAULT_OUTPUT,
    skipBuild: false,
    timeoutMs: QUALITY_GATE_CONTRACT.timeoutMs,
  };
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    const value = () => {
      const inline = argument.includes('=') ? argument.slice(argument.indexOf('=') + 1) : argv[++index];
      if (!inline) throw new Error(`Missing value for ${argument}`);
      return inline;
    };
    if (argument === '--diagnostic') options.diagnostic = true;
    else if (argument === '--headful') options.headful = true;
    else if (argument === '--skip-build') options.skipBuild = true;
    else if (argument === '--browser' || argument.startsWith('--browser=')) options.browserPath = value();
    else if (argument === '--cohorts' || argument.startsWith('--cohorts=')) options.cohorts = Number(value());
    else if (argument === '--out' || argument.startsWith('--out=')) options.outputPath = path.resolve(ROOT, value());
    else if (argument === '--timeout-ms' || argument.startsWith('--timeout-ms=')) options.timeoutMs = Number(value());
    else if (argument === '--help') options.help = true;
    else throw new Error(`Unknown argument: ${argument}`);
  }
  if (!Number.isInteger(options.cohorts) || options.cohorts < 1) throw new Error('--cohorts must be a positive integer.');
  if (!Number.isFinite(options.timeoutMs) || options.timeoutMs < 1_000) throw new Error('--timeout-ms must be at least 1000.');
  if ((options.cohorts !== QUALITY_GATE_CONTRACT.cohortCount || options.skipBuild) && !options.diagnostic) {
    throw new Error('Altered cohort counts and --skip-build are diagnostic-only; add --diagnostic.');
  }
  return options;
}

function usage() {
  return [
    'Usage: node scripts/run-quality-gate.mjs [options]',
    '',
    'Release gate (build + owned production preview + three isolated cohorts):',
    '  npm run perf:gate',
    '',
    'Fast harness smoke test; always marked gate-ineligible:',
    '  npm run perf:gate:diagnostic',
    '',
    'Options:',
    '  --browser <path>    Chrome/Chromium executable (or FLOORPLAN_PERF_BROWSER)',
    '  --out <path>       Measurement JSON path',
    '  --timeout-ms <ms>  Per-transition timeout (default 45000)',
    '  --headful          Run the isolated browser visibly',
    '  --diagnostic       Allow an intentionally gate-ineligible run',
    '  --cohorts <count>  Diagnostic cohort count',
    '  --skip-build       Diagnostic only; use the existing dist directory',
  ].join('\n');
}

async function pathExists(candidate) {
  try {
    await fs.access(candidate);
    return true;
  } catch {
    return false;
  }
}

async function resolveBrowserPath(explicitPath) {
  const candidates = [
    explicitPath,
    process.platform === 'win32' ? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe' : '',
    process.platform === 'win32' ? 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe' : '',
    process.platform === 'win32' ? 'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe' : '',
    process.platform === 'win32' ? 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe' : '',
    process.platform === 'darwin' ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' : '',
    process.platform === 'linux' ? '/usr/bin/google-chrome' : '',
    process.platform === 'linux' ? '/usr/bin/chromium' : '',
  ].filter(Boolean);
  for (const candidate of candidates) if (await pathExists(candidate)) return path.resolve(candidate);
  throw new Error('Chrome/Chromium was not found. Pass --browser or FLOORPLAN_PERF_BROWSER.');
}

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

async function productionBuildFingerprint() {
  const indexPath = path.join(ROOT, 'dist', 'index.html');
  const bytes = await fs.readFile(indexPath);
  return Object.freeze({
    sha256: sha256(bytes),
    bytes: bytes.length,
    file: 'dist/index.html',
  });
}

function runProcess(command, args, label) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd: ROOT, env: process.env, stdio: ['ignore', 'pipe', 'pipe'] });
    child.stdout.on('data', (chunk) => process.stdout.write(`[${label}] ${chunk}`));
    child.stderr.on('data', (chunk) => process.stderr.write(`[${label}] ${chunk}`));
    child.once('error', reject);
    child.once('exit', (code, signal) => {
      if (code === 0) resolve();
      else reject(new Error(`${label} exited with ${code ?? signal}`));
    });
  });
}

async function buildProduction() {
  const npmCli = process.env.npm_execpath
    || path.join(path.dirname(process.execPath), 'node_modules', 'npm', 'bin', 'npm-cli.js');
  if (!(await pathExists(npmCli))) throw new Error(`npm CLI was not found at ${npmCli}.`);
  await runProcess(process.execPath, [npmCli, 'run', 'build'], 'build');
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

async function startPreview(build) {
  const port = await reservePort();
  const viteBin = path.join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js');
  const child = spawn(process.execPath, [viteBin, 'preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort'], {
    cwd: ROOT,
    env: process.env,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const logs = [];
  const capture = (stream, kind) => stream.on('data', (chunk) => {
    const line = chunk.toString();
    logs.push(`${kind}: ${line}`);
    if (logs.length > 30) logs.shift();
  });
  capture(child.stdout, 'stdout');
  capture(child.stderr, 'stderr');
  const url = `http://127.0.0.1:${port}/`;
  const served = await waitForHttp(url, child);
  return {
    child,
    url,
    metadata: {
      ownedProcess: true,
      processId: child.pid,
      origin: new URL(url).origin,
      documentSha256: sha256(served),
      matchesBuild: sha256(served) === build.sha256,
      recentLogs: logs,
    },
  };
}

class CdpClient {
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
      const [portLine] = (await fs.readFile(portFile, 'utf8')).trim().split(/\r?\n/);
      const port = Number(portLine);
      if (Number.isInteger(port) && port > 0) return port;
    } catch {
      // The file appears atomically after the isolated browser owns its profile.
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

async function evaluate(page, expression, awaitPromise = false) {
  const result = await page.send('Runtime.evaluate', {
    expression,
    awaitPromise,
    returnByValue: true,
    userGesture: true,
  });
  if (result.exceptionDetails) {
    throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text ?? 'Runtime.evaluate failed.');
  }
  return result.result?.value;
}

async function waitForExpression(page, expression, timeoutMs, description) {
  const deadline = Date.now() + timeoutMs;
  let lastValue;
  while (Date.now() < deadline) {
    lastValue = await evaluate(page, expression);
    if (lastValue) return lastValue;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  throw new Error(`Timed out waiting for ${description}; last value=${JSON.stringify(lastValue)}`);
}

async function performanceMetrics(page) {
  const response = await page.send('Performance.getMetrics');
  return Object.fromEntries((response.metrics ?? []).map(({ name, value }) => [name, value]));
}

function performanceDelta(before, after) {
  const result = {};
  for (const name of ['TaskDuration', 'ScriptDuration', 'LayoutDuration', 'RecalcStyleDuration', 'JSHeapUsedSize', 'Nodes', 'LayoutCount', 'RecalcStyleCount']) {
    if (typeof before[name] !== 'number' || typeof after[name] !== 'number') continue;
    const scale = name.endsWith('Duration') ? 1_000 : 1;
    result[name] = Number(((after[name] - before[name]) * scale).toFixed(name.endsWith('Duration') ? 1 : 0));
  }
  return result;
}

function consoleSlice(events, startIndex) {
  const scoped = events.slice(startIndex);
  return {
    warnings: scoped.filter((entry) => entry.level === 'warning'),
    errors: scoped.filter((entry) => entry.level === 'error'),
  };
}

function failedSample(cohort, scenario, error, consoleEvents = []) {
  return {
    cohort,
    scenario,
    attempt: 1,
    status: error?.message?.includes('Timed out') ? 'timeout' : 'failed',
    direction: QUALITY_GATE_CONTRACT.scenarios[scenario].direction,
    milestonesMs: { feedback: null, core: null, enhanced: null },
    observerMilestonesMs: { feedback: null, core: null, enhanced: null },
    transitionStartSkewMs: null,
    pipelineVariant: null,
    pipelineVariantProvenance: null,
    subphasesMs: {},
    phaseAccounting: null,
    longTasks: { observerSupported: false, count: 0, totalDurationMs: 0, maximumDurationMs: 0, entries: [] },
    telemetry: {},
    console: consoleSlice(consoleEvents, 0),
    error: String(error?.stack ?? error),
  };
}

async function measureTransition(page, consoleEvents, gpuCompilerAdvisories, cohort, scenario, timeoutMs) {
  const definition = QUALITY_GATE_CONTRACT.scenarios[scenario];
  const expectedStages = definition.allowedPipelineVariants.map(
    (variant) => QUALITY_GATE_CONTRACT.pipelineVariants[variant].expectedStage,
  );
  const targetMode = definition.expectedIntent === 'viewing' ? 'viewing' : 'editing';
  const consoleStart = consoleEvents.length;
  const advisoryStart = gpuCompilerAdvisories.length;
  const metricsBefore = await performanceMetrics(page);
  const hostStartedAt = performance.now();
  const probeStart = await evaluate(page, `(() => {
    const canvas = document.querySelector('canvas[aria-label="店舗3Dプレビュー"]');
    const button = document.querySelector('button[data-group-value="${targetMode}"]');
    if (!(canvas instanceof HTMLCanvasElement) || !(button instanceof HTMLButtonElement)) {
      return { ok: false, reason: 'canvas or mode button missing' };
    }
    const expectedDirection = ${JSON.stringify(definition.direction)};
    const attributeToMetric = {
      'data-quality-feedback-frame-ms': 'feedback',
      'data-quality-core-ready-ms': 'core',
      'data-quality-enhanced-ready-ms': 'enhanced',
    };
    const probe = {
      expectedDirection,
      clickAt: performance.now(),
      events: {},
      observerSupported: typeof MutationObserver === 'function',
    };
    const observer = new MutationObserver((records) => {
      if (canvas.dataset.qualityTransitionDirection !== expectedDirection) return;
      for (const record of records) {
        const metric = attributeToMetric[record.attributeName];
        const rawValue = metric ? canvas.getAttribute(record.attributeName) : null;
        if (rawValue === null) continue;
        const value = Number(rawValue);
        if (metric && Number.isFinite(value) && !probe.events[metric]) {
          probe.events[metric] = { value, observedAt: performance.now() };
        }
      }
    });
    observer.observe(canvas, { attributes: true, attributeFilter: Object.keys(attributeToMetric) });
    window.__floorplanQualityGateProbe = probe;
    window.__floorplanQualityGateObserver = observer;
    button.click();
    return { ok: true, clickAt: probe.clickAt };
  })()`);
  if (!probeStart?.ok) throw new Error(`Could not begin ${scenario}: ${probeStart?.reason ?? 'unknown'}`);

  let status = 'complete';
  let failure;
  try {
    await waitForExpression(page, `(() => {
      const canvas = document.querySelector('canvas[aria-label="店舗3Dプレビュー"]');
      const panel = document.querySelector('.three-panel');
      const probe = window.__floorplanQualityGateProbe;
      return Boolean(canvas
        && probe?.events?.feedback
        && probe?.events?.core
        && probe?.events?.enhanced
        && canvas.dataset.qualityTransitionDirection === ${JSON.stringify(definition.direction)}
        && canvas.dataset.renderingIntent === ${JSON.stringify(definition.expectedIntent)}
        && ${JSON.stringify(expectedStages)}.includes(canvas.dataset.qualityStage)
        && canvas.dataset.qualityBuildStage === 'rendered'
        && panel?.dataset.qualityState === 'ready');
    })()`, timeoutMs, `${scenario} enhanced-ready`);
    await evaluate(page, 'new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))', true);
  } catch (error) {
    status = error.message.includes('Timed out') ? 'timeout' : 'failed';
    failure = error;
  }

  const snapshot = await evaluate(page, `(() => {
    const canvas = document.querySelector('canvas[aria-label="店舗3Dプレビュー"]');
    const probe = window.__floorplanQualityGateProbe ?? { clickAt: NaN, events: {} };
    const numberAttribute = (name) => {
      const rawValue = canvas?.getAttribute(name);
      if (rawValue === null || rawValue === undefined) return null;
      const value = Number(rawValue);
      return Number.isFinite(value) ? value : null;
    };
    const dataNumber = (name) => {
      const value = Number(canvas?.dataset?.[name]);
      return Number.isFinite(value) ? value : null;
    };
    const observerElapsed = (metric) => {
      const value = probe.events?.[metric]?.observedAt - probe.clickAt;
      return Number.isFinite(value) ? Number(value.toFixed(1)) : null;
    };
    const startedAt = Number(canvas?.dataset?.qualityTransitionStartedAt);
    const completedAt = probe.events?.enhanced?.observedAt ?? performance.now();
    const longTasks = (window.__floorplanQualityGateLongTasks ?? [])
      .filter((entry) => entry.startTime + entry.duration >= probe.clickAt && entry.startTime <= completedAt);
    const subphaseKeys = ${JSON.stringify(SUBPHASE_KEYS)};
    return {
      clickAt: probe.clickAt,
      appStartedAt: Number.isFinite(startedAt) ? startedAt : null,
      milestonesMs: {
        feedback: numberAttribute('data-quality-feedback-frame-ms'),
        core: numberAttribute('data-quality-core-ready-ms'),
        enhanced: numberAttribute('data-quality-enhanced-ready-ms'),
      },
      observerMilestonesMs: {
        feedback: observerElapsed('feedback'),
        core: observerElapsed('core'),
        enhanced: observerElapsed('enhanced'),
      },
      subphasesMs: Object.fromEntries(subphaseKeys.map((key) => [key, dataNumber(key)]).filter(([, value]) => value !== null)),
      counters: {
        enhancementPrewarmTaskCount: dataNumber('enhancementPrewarmTaskCount'),
        enhancementUploadFrameCount: dataNumber('enhancementUploadFrameCount'),
        enhancementUploadMaximumPerFrame: dataNumber('enhancementUploadMaximumPerFrame'),
        enhancementUploadTextureCount: dataNumber('enhancementUploadTextureCount'),
        enhancementUploadTextureTotal: dataNumber('enhancementUploadTextureTotal'),
        enhancementCompileBatchCount: dataNumber('enhancementCompileBatchCount'),
        enhancementCompileRepresentativeCount: dataNumber('enhancementCompileRepresentativeCount'),
        sceneBuildCpuMs: dataNumber('sceneBuildCpuMs'),
        sceneBuildWallMs: dataNumber('sceneBuildWallMs'),
        sceneBuildMaximumJobMs: dataNumber('sceneBuildMaximumJobMs'),
        sceneBuildJobCount: dataNumber('sceneBuildJobCount'),
        sceneBuildInterleavedRenderCount: dataNumber('sceneBuildInterleavedRenderCount'),
        candidateResourceBuildMs: dataNumber('candidateResourceBuildMs'),
        candidateExactCompileDispatchMs: dataNumber('candidateExactCompileDispatchMs'),
        candidateProbeMs: dataNumber('candidateProbeMs'),
        candidateFirstLiveRenderMs: dataNumber('candidateFirstLiveRenderMs'),
        candidatePreparedProgramCount: dataNumber('candidatePreparedProgramCount'),
        candidateRenderedProgramCount: dataNumber('candidateRenderedProgramCount'),
        candidateProgramCountDelta: dataNumber('candidateProgramCountDelta'),
        drawCalls: dataNumber('drawCalls'),
        renderedTriangles: dataNumber('renderedTriangles'),
        renderedLines: dataNumber('renderedLines'),
        shaderProgramCount: dataNumber('shaderProgramCount'),
        visibleRenderables: dataNumber('visibleRenderables'),
        shadowMapSize: dataNumber('shadowMapSize'),
        pixelRatio: dataNumber('pixelRatio'),
      },
      telemetry: {
        transitionGeneration: canvas?.dataset?.qualityTransitionGeneration ?? null,
        transitionDirection: canvas?.dataset?.qualityTransitionDirection ?? null,
        transitionKey: canvas?.dataset?.qualityTransitionKey ?? null,
        requestedQualityKey: canvas?.dataset?.requestedQualityKey ?? null,
        renderedQualityKey: canvas?.dataset?.renderedQualityKey ?? null,
        renderingIntent: canvas?.dataset?.renderingIntent ?? null,
        renderLod: canvas?.dataset?.renderLod ?? null,
        qualityStage: canvas?.dataset?.qualityStage ?? null,
        qualityBuildStage: canvas?.dataset?.qualityBuildStage ?? null,
        qualityPipelineVariant: canvas?.dataset?.qualityPipelineVariant ?? null,
        sceneBuildInterleavedRenderPhase: canvas?.dataset?.sceneBuildInterleavedRenderPhase ?? null,
        candidateProgramValidation: canvas?.dataset?.candidateProgramValidation ?? null,
        candidateFirstLiveShadowEnabled: canvas?.dataset?.candidateFirstLiveShadowEnabled ?? null,
        candidateFirstLiveProgramProfile: canvas?.dataset?.candidateFirstLiveProgramProfile ?? null,
        enhancementCompileBatchWallProfile: canvas?.dataset?.enhancementCompileBatchWallProfile ?? null,
        candidateNewProgramProfile: canvas?.dataset?.candidateNewProgramProfile ?? null,
        candidateMaterialNormalizationProfile: canvas?.dataset?.candidateMaterialNormalizationProfile ?? null,
        candidateShadowCasterBudgetProfile: canvas?.dataset?.candidateShadowCasterBudgetProfile ?? null,
      },
      longTasks: {
        observerSupported: Boolean(window.__floorplanQualityGateLongTaskSupported),
        count: longTasks.length,
        totalDurationMs: Number(longTasks.reduce((sum, entry) => sum + entry.duration, 0).toFixed(1)),
        maximumDurationMs: Number(Math.max(0, ...longTasks.map((entry) => entry.duration)).toFixed(1)),
        entries: longTasks,
      },
    };
  })()`);
  const metricsAfter = await performanceMetrics(page);
  const hostElapsedMs = Number((performance.now() - hostStartedAt).toFixed(1));
  await evaluate(page, `(() => {
    window.__floorplanQualityGateObserver?.disconnect();
    delete window.__floorplanQualityGateObserver;
    return true;
  })()`);
  const inferredPipelineVariant = snapshot.telemetry.qualityPipelineVariant
    ?? (snapshot.subphasesMs.detailedBuildMs !== undefined
      ? 'single-full-candidate-v1'
      : snapshot.subphasesMs.coreBuildMs !== undefined
        ? 'progressive-double-candidate-v1'
        : snapshot.subphasesMs.fastBuildMs !== undefined
          ? 'fast-scene-v1'
          : null);
  const pipelineVariantProvenance = snapshot.telemetry.qualityPipelineVariant
    ? 'app-dataset'
    : inferredPipelineVariant ? 'inferred-legacy' : null;
  const pipelineDefinition = inferredPipelineVariant
    ? QUALITY_GATE_CONTRACT.pipelineVariants[inferredPipelineVariant]
    : null;
  const phaseKeys = pipelineDefinition ? [...pipelineDefinition.requiredSubphases] : [];
  const phaseValues = phaseKeys.map((key) => snapshot.subphasesMs[key]);
  const phaseSum = pipelineDefinition && phaseKeys.length > 0
    && phaseValues.every((value) => typeof value === 'number' && Number.isFinite(value))
    ? Number(phaseValues.reduce((sum, value) => sum + value, 0).toFixed(1))
    : null;
  const headlineEnhancedMs = snapshot.milestonesMs.enhanced;
  const phaseAccounting = pipelineDefinition && phaseSum !== null && typeof headlineEnhancedMs === 'number'
    ? {
      policy: pipelineDefinition.accounting,
      pipelineVariant: inferredPipelineVariant,
      phaseKeys,
      summedMs: phaseSum,
      headlineEnhancedMs,
      unattributedMs: Number((headlineEnhancedMs - phaseSum).toFixed(1)),
    }
    : null;
  return {
    cohort,
    scenario,
    attempt: 1,
    status,
    direction: definition.direction,
    milestonesMs: snapshot.milestonesMs,
    observerMilestonesMs: snapshot.observerMilestonesMs,
    transitionStartSkewMs: snapshot.appStartedAt === null
      ? null
      : Number((snapshot.appStartedAt - snapshot.clickAt).toFixed(1)),
    pipelineVariant: inferredPipelineVariant,
    pipelineVariantProvenance,
    subphasesMs: snapshot.subphasesMs,
    phaseAccounting,
    counters: snapshot.counters,
    telemetry: snapshot.telemetry,
    longTasks: snapshot.longTasks,
    browserProcessMetricsDelta: performanceDelta(metricsBefore, metricsAfter),
    hostCommandElapsedMs: hostElapsedMs,
    console: consoleSlice(consoleEvents, consoleStart),
    gpuCompilerAdvisories: gpuCompilerAdvisories.slice(advisoryStart),
    ...(failure ? { error: String(failure.stack ?? failure) } : {}),
  };
}

function formatRemoteArgument(argument) {
  if (typeof argument.value !== 'undefined') return String(argument.value);
  return argument.description ?? argument.type ?? '<remote>';
}

async function runCohort({ browserPath, build, cohort, headful, outputDirectory, timeoutMs, url }) {
  const profileId = randomUUID();
  const profilePath = await fs.mkdtemp(path.join(os.tmpdir(), 'floorplan-quality-gate-'));
  const initiallyEmpty = (await fs.readdir(profilePath)).length === 0;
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
    '--enable-precise-memory-info',
    `--window-size=${QUALITY_GATE_CONTRACT.viewport.width},${QUALITY_GATE_CONTRACT.viewport.height}`,
    ...(headful ? [] : ['--headless=new']),
    'about:blank',
  ];
  const chrome = spawn(browserPath, chromeArgs, { stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true });
  const chromeErrors = [];
  chrome.stderr.on('data', (chunk) => {
    chromeErrors.push(chunk.toString());
    if (chromeErrors.length > 30) chromeErrors.shift();
  });
  const result = {
    cohort,
    buildSha256: build.sha256,
    isolation: {
      freshProfile: initiallyEmpty,
      newBrowserProcess: Boolean(chrome.pid),
      cacheDisabled: false,
      storageCleared: false,
      serviceWorkersCleared: false,
      gpuShaderDiskCacheDisabled: chromeArgs.includes('--disable-gpu-shader-disk-cache'),
      browserProcessId: chrome.pid ?? null,
      profileId,
      profileDeletedAfterRun: false,
    },
    browser: {},
    bootstrap: {},
    bootstrapConsole: { warnings: [], errors: [] },
    samples: [],
  };
  let page;
  let browser;
  const consoleEvents = [];
  const gpuCompilerAdvisories = [];
  try {
    const port = await waitForDevTools(profilePath, chrome);
    const versionEndpoint = await jsonEndpoint(port, '/json/version');
    const targets = await jsonEndpoint(port, '/json/list');
    const pageTarget = targets.find((target) => target.type === 'page');
    if (!pageTarget?.webSocketDebuggerUrl) throw new Error('No page target was exposed by the isolated browser.');
    page = await new CdpClient(pageTarget.webSocketDebuggerUrl).connect();
    browser = await new CdpClient(versionEndpoint.webSocketDebuggerUrl).connect();
    page.on('Log.entryAdded', ({ entry }) => {
      if (entry?.level === 'warning' || entry?.level === 'error') {
        consoleEvents.push({ source: 'Log.entryAdded', level: entry.level, text: entry.text, timestamp: entry.timestamp });
      }
    });
    page.on('Runtime.exceptionThrown', ({ exceptionDetails }) => {
      consoleEvents.push({
        source: 'Runtime.exceptionThrown',
        level: 'error',
        text: exceptionDetails?.exception?.description ?? exceptionDetails?.text ?? 'Uncaught exception',
        timestamp: exceptionDetails?.timestamp,
      });
    });
    page.on('Runtime.consoleAPICalled', ({ type, args, timestamp }) => {
      const level = type === 'warning' || type === 'warn' ? 'warning' : type === 'error' || type === 'assert' ? 'error' : null;
      if (level) {
        const entry = { source: 'Runtime.consoleAPICalled', level, text: (args ?? []).map(formatRemoteArgument).join(' '), timestamp };
        if (isStrictGpuCompilerAdvisory(entry)) gpuCompilerAdvisories.push(entry);
        else consoleEvents.push(entry);
      }
    });
    await Promise.all([
      page.send('Page.enable'),
      page.send('Runtime.enable'),
      page.send('Log.enable'),
      page.send('Network.enable'),
      page.send('Performance.enable'),
      page.send('ServiceWorker.enable'),
    ]);
    await page.send('Emulation.setDeviceMetricsOverride', {
      width: QUALITY_GATE_CONTRACT.viewport.width,
      height: QUALITY_GATE_CONTRACT.viewport.height,
      deviceScaleFactor: QUALITY_GATE_CONTRACT.viewport.deviceScaleFactor,
      mobile: false,
    });
    await page.send('Network.setCacheDisabled', { cacheDisabled: true });
    result.isolation.cacheDisabled = true;
    await page.send('Network.clearBrowserCache');
    await page.send('Storage.clearDataForOrigin', { origin: new URL(url).origin, storageTypes: 'all' });
    result.isolation.storageCleared = true;
    await page.send('ServiceWorker.stopAllWorkers');
    result.isolation.serviceWorkersCleared = true;
    await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `(() => {
      try { localStorage.clear(); } catch {}
      try { sessionStorage.clear(); sessionStorage.setItem('floorplan.interaction-mode', 'editing'); } catch {}
      window.__floorplanQualityGateLongTasks = [];
      window.__floorplanQualityGateLongTaskSupported = typeof PerformanceObserver === 'function'
        && PerformanceObserver.supportedEntryTypes?.includes('longtask');
      if (window.__floorplanQualityGateLongTaskSupported) {
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            window.__floorplanQualityGateLongTasks.push({
              startTime: Number(entry.startTime.toFixed(1)),
              duration: Number(entry.duration.toFixed(1)),
            });
          }
        }).observe({ type: 'longtask', buffered: true });
      }
    })();` });

    const browserVersion = await browser.send('Browser.getVersion');
    let gpuInfo = null;
    try {
      const systemInfo = await browser.send('SystemInfo.getInfo');
      gpuInfo = {
        devices: systemInfo.gpu?.devices,
        driverBugWorkarounds: systemInfo.gpu?.driverBugWorkarounds,
        featureStatus: systemInfo.gpu?.featureStatus,
      };
    } catch (error) {
      gpuInfo = { unavailable: String(error.message) };
    }
    result.browser = {
      executable: path.basename(browserPath),
      product: browserVersion.product,
      revision: browserVersion.revision,
      protocolVersion: browserVersion.protocolVersion,
      userAgent: browserVersion.userAgent,
      jsVersion: browserVersion.jsVersion,
      gpu: gpuInfo,
      coldFlags: chromeArgs.filter((flag) => !flag.startsWith('--user-data-dir=')),
    };

    await page.send('Page.navigate', { url: `${url}?quality-gate-run=${encodeURIComponent(profileId)}` });
    await waitForExpression(page, `Boolean(document.querySelector('button[data-group-value="three"]'))`, timeoutMs, 'app shell');
    await evaluate(page, `(() => {
      const button = document.querySelector('button[data-group-value="three"]');
      if (!(button instanceof HTMLButtonElement)) return false;
      button.click();
      return true;
    })()`);
    await waitForExpression(page, `(() => {
      const canvas = document.querySelector('canvas[aria-label="店舗3Dプレビュー"]');
      const panel = document.querySelector('.three-panel');
      return Boolean(canvas
        && canvas.dataset.renderingIntent === 'editing'
        && canvas.dataset.qualityStage === 'fast'
        && canvas.dataset.qualityBuildStage === 'rendered'
        && panel?.dataset.qualityState === 'ready');
    })()`, timeoutMs, 'editing-fast baseline');
    await evaluate(page, 'new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))', true);
    result.bootstrap = await evaluate(page, `(() => {
      const canvas = document.querySelector('canvas[aria-label="店舗3Dプレビュー"]');
      const gl = canvas?.getContext('webgl2') ?? canvas?.getContext('webgl');
      const debug = gl?.getExtension('WEBGL_debug_renderer_info');
      return {
        href: location.href,
        projectName: document.querySelector('.project-name')?.textContent?.trim() ?? null,
        timeOrigin: performance.timeOrigin,
        navigationToBaselineMs: Number(performance.now().toFixed(1)),
        viewport: { width: innerWidth, height: innerHeight, devicePixelRatio },
        navigator: {
          hardwareConcurrency: navigator.hardwareConcurrency,
          deviceMemory: navigator.deviceMemory ?? null,
          platform: navigator.platform,
          userAgent: navigator.userAgent,
        },
        webgl: gl ? {
          version: gl.getParameter(gl.VERSION),
          shadingLanguageVersion: gl.getParameter(gl.SHADING_LANGUAGE_VERSION),
          vendor: debug ? gl.getParameter(debug.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR),
          renderer: debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
        } : null,
        initialStorage: {
          localStorageKeys: Object.keys(localStorage).sort(),
          sessionStorageKeys: Object.keys(sessionStorage).sort(),
          interactionMode: sessionStorage.getItem('floorplan.interaction-mode'),
        },
        canvas: canvas ? { ...canvas.dataset } : null,
      };
    })()`);
    result.bootstrapConsole = consoleSlice(consoleEvents, 0);
    result.bootstrapGpuCompilerAdvisories = gpuCompilerAdvisories.slice();

    for (let index = 0; index < QUALITY_GATE_CONTRACT.scenarioOrder.length; index += 1) {
      const scenario = QUALITY_GATE_CONTRACT.scenarioOrder[index];
      try {
        const sample = await measureTransition(page, consoleEvents, gpuCompilerAdvisories, cohort, scenario, timeoutMs);
        result.samples.push(sample);
        if (sample.status !== 'complete') throw new Error(sample.error ?? `${scenario} did not complete.`);
      } catch (error) {
        if (result.samples.length === index) result.samples.push(failedSample(cohort, scenario, error, consoleEvents));
        for (const remaining of QUALITY_GATE_CONTRACT.scenarioOrder.slice(index + 1)) {
          result.samples.push(failedSample(cohort, remaining, new Error(`Not run because ${scenario} failed; retries are forbidden.`), consoleEvents));
        }
        const screenshot = await page.send('Page.captureScreenshot', { format: 'png', fromSurface: true }).catch(() => null);
        if (screenshot?.data) {
          const screenshotPath = path.join(outputDirectory, `quality-gate-failure-cohort-${cohort}.png`);
          await fs.writeFile(screenshotPath, Buffer.from(screenshot.data, 'base64'));
          result.failureScreenshot = path.relative(ROOT, screenshotPath).replaceAll(path.sep, '/');
        }
        break;
      }
    }
  } catch (error) {
    result.error = String(error.stack ?? error);
    for (const scenario of QUALITY_GATE_CONTRACT.scenarioOrder.slice(result.samples.length)) {
      result.samples.push(failedSample(cohort, scenario, error, consoleEvents));
    }
  } finally {
    result.gpuCompilerAdvisories = gpuCompilerAdvisories;
    result.gpuCompilerAdvisoryCount = gpuCompilerAdvisories.length;
    page?.close();
    browser?.close();
    if (chrome.exitCode === null) chrome.kill();
    await new Promise((resolve) => {
      if (chrome.exitCode !== null) return resolve();
      const timer = setTimeout(resolve, 3_000);
      chrome.once('exit', () => { clearTimeout(timer); resolve(); });
    });
    try {
      await fs.rm(profilePath, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
      result.isolation.profileDeletedAfterRun = true;
    } catch (error) {
      result.profileCleanupError = String(error.message);
    }
    if (chromeErrors.length > 0) result.browser.recentStderr = chromeErrors;
  }
  return result;
}

async function stopOwnedProcess(child) {
  if (!child || child.exitCode !== null) return;
  child.kill();
  await new Promise((resolve) => {
    const timer = setTimeout(resolve, 3_000);
    child.once('exit', () => { clearTimeout(timer); resolve(); });
  });
}

async function writeJsonAtomic(outputPath, value) {
  await fs.mkdir(path.dirname(outputPath), { recursive: true });
  const temporaryPath = `${outputPath}.${process.pid}.tmp`;
  await fs.writeFile(temporaryPath, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
  await fs.rename(temporaryPath, outputPath);
}

async function main() {
  const options = parseArguments(process.argv.slice(2));
  if (options.help) {
    console.log(usage());
    return;
  }
  const browserPath = await resolveBrowserPath(options.browserPath);
  if (!options.skipBuild) await buildProduction();
  const build = await productionBuildFingerprint();
  const outputDirectory = path.dirname(options.outputPath);
  await fs.mkdir(outputDirectory, { recursive: true });
  let preview;
  const startedAt = new Date().toISOString();
  try {
    preview = await startPreview(build);
    const run = {
      schemaVersion: 1,
      kind: 'floorplan-quality-transition-gate-measurement',
      generatedAt: startedAt,
      runId: randomUUID(),
      gateEligible: !options.diagnostic
        && !options.skipBuild
        && options.cohorts === QUALITY_GATE_CONTRACT.cohortCount,
      contract: {
        id: QUALITY_GATE_CONTRACT.id,
        version: QUALITY_GATE_CONTRACT.version,
        cohortCount: options.cohorts,
        requiredCohortCount: QUALITY_GATE_CONTRACT.cohortCount,
        scenarioOrder: QUALITY_GATE_CONTRACT.scenarioOrder,
        thresholdsMs: QUALITY_GATE_CONTRACT.thresholdsMs,
        aggregation: 'maximum-of-all-required-samples',
        attemptPolicy: 'exactly-once-no-retry-no-discard',
        coldDefinition: 'new-browser-process + empty-unique-profile + disabled-HTTP-cache + cleared-origin-storage/service-workers + disabled-browser-GPU-shader-disk-cache',
        warmDefinition: 'exactly-one reverse/forward transition in the same cohort immediately after its cold transition; no page reload and no second warm-up cycle',
      },
      build,
      server: preview.metadata,
      host: {
        platform: process.platform,
        release: os.release(),
        arch: os.arch(),
        cpuModel: os.cpus()[0]?.model ?? null,
        logicalCpuCount: os.cpus().length,
        totalMemoryBytes: os.totalmem(),
        node: process.version,
      },
      referenceObservations: ROUND12_REFERENCE_OBSERVATIONS,
      cohorts: [],
    };
    for (let cohort = 1; cohort <= options.cohorts; cohort += 1) {
      console.log(`[perf] cohort ${cohort}/${options.cohorts}: fresh browser process/profile`);
      run.cohorts.push(await runCohort({
        browserPath,
        build,
        cohort,
        headful: options.headful,
        outputDirectory,
        timeoutMs: options.timeoutMs,
        url: preview.url,
      }));
    }
    run.completedAt = new Date().toISOString();
    run.gate = evaluateQualityGate(run);
    await writeJsonAtomic(options.outputPath, run);
    console.log(`[perf] measurement: ${path.relative(ROOT, options.outputPath)}`);
    for (const scenario of QUALITY_GATE_CONTRACT.scenarioOrder) {
      const result = run.gate.scenarios[scenario];
      if (!result) continue;
      const measured = (metric) => typeof result.worst[metric]?.value === 'number' ? result.worst[metric].value.toFixed(1) : 'missing';
      console.log(`[perf] ${scenario}: worst feedback=${measured('feedback')} core=${measured('core')} enhanced=${measured('enhanced')} longtask=${measured('maximumLongTask')} ms => ${result.pass ? 'PASS' : 'FAIL'}`);
    }
    console.log(`[perf] gate: ${run.gate.pass ? 'PASS' : run.gate.invalid ? 'INVALID' : 'FAIL'} (${run.gate.violations.length} violation(s))`);
    for (const item of run.gate.violations) console.log(`[perf] ${item.kind}/${item.code}: ${item.message}`);
    if (!options.diagnostic && !run.gate.pass) process.exitCode = 1;
  } finally {
    await stopOwnedProcess(preview?.child);
  }
}

main().catch(async (error) => {
  console.error(error.stack ?? error);
  process.exitCode = 1;
});
