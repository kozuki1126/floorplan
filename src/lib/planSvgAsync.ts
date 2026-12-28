import PlanSvgWorker from './planSvg.worker?worker&inline';
import type { FloorplanDocument } from '../types';
import { buildPlanSvg, type PlanSvgOptions } from './planSvg';
import {assertSvgDxfPrecisionOnly} from './fixtureProjectionMetadataV2';
import type { PlanExportWorkerRequest, PlanExportWorkerResponse } from './planSvgWorkerProtocol';

export const PLAN_SVG_PERFORMANCE_EVENT = 'floorplan:plan-svg-performance';
export const DRAWING_PDF_PERFORMANCE_EVENT = 'floorplan:drawing-pdf-performance';

export interface PlanSvgPerformanceTelemetry {
  requestId: number;
  mode: 'worker' | 'synchronous-test-fallback' | 'worker-unavailable' | 'worker-failure';
  buildDurationMs: number;
  totalDurationMs: number;
  coordinationDurationMs: number;
  error?: string;
}

export interface DrawingPdfPerformanceTelemetry {
  requestId: number;
  mode: 'worker' | 'worker-unavailable' | 'worker-failure';
  buildDurationMs: number;
  rasterDurationMs: number;
  rasterPhasesMs?: { draw: number; rasterise: number; rgb: number; deflate: number };
  pdfDurationMs: number;
  /** Explicit exact-repeat cache diagnostic. Zero raster/PDF time means actual reuse only when state is hit. */
  repeatCache?: { state:'hit'|'miss'|'ineligible'; retainedBytes:number; preparationMs:number };
  totalDurationMs: number;
  coordinationDurationMs: number;
  error?: string;
}

interface PendingRequestBase {
  startedAt: number;
  timeoutId: ReturnType<typeof setTimeout>;
  reject: (error: Error) => void;
}

type PendingPlanExportRequest = (PendingRequestBase & { kind: 'svg'; resolve: (svg: string) => void })
  | (PendingRequestBase & { kind: 'a3-pdf'; resolve: (buffer: ArrayBuffer) => void })
  | (PendingRequestBase & { kind: 'warmup'; resolve: () => void });

export interface PlanSvgWorkerLike {
  onmessage: ((event: MessageEvent<PlanExportWorkerResponse>) => void) | null;
  onmessageerror: ((event: MessageEvent<unknown>) => void) | null;
  onerror: ((event: ErrorEvent) => void) | null;
  postMessage(message: PlanExportWorkerRequest): void;
  terminate(): void;
}

export type PlanExportTelemetryEventName = typeof PLAN_SVG_PERFORMANCE_EVENT | typeof DRAWING_PDF_PERFORMANCE_EVENT;
export type PlanExportTelemetry = PlanSvgPerformanceTelemetry | DrawingPdfPerformanceTelemetry;
export type PlanExportTelemetrySink = (eventName: PlanExportTelemetryEventName, telemetry: PlanExportTelemetry) => void;

export interface PlanSvgWorkerClientOptions {
  requestTimeoutMs?: number;
  telemetrySink?: PlanExportTelemetrySink;
}

/** Optional internal sidecar; no public event or Worker payload changes.
 * Only the initiating request's real timer closure can establish this proof.
 * terminateReturned denotes the Worker API call, not native memory release. */
export interface OwnA3TimeoutProof {
  readonly client: PlanSvgWorkerClient;
  readonly requestId: number;
  readonly requestKind: 'a3-pdf';
  readonly cause: Error;
  readonly timeoutMs: 15000;
  readonly terminateReturned: true;
  readonly collateralPending: false;
}
type OwnA3TimeoutObserver = (proof: OwnA3TimeoutProof) => void;
export interface DiscardedOwnA3TimeoutProof extends OwnA3TimeoutProof {
  readonly ownerInvocation: object;
  readonly sharedGeneration: number;
  readonly discarded: true;
}
export interface OwnA3TimeoutCapture {
  readonly ownerInvocation: object;
  readonly onDiscardedOwnTimeout: (proof: DiscardedOwnA3TimeoutProof) => void;
}

/** Optional eligibility is never allowed to replace an ordinary export outcome.
 * Unknown/accessor/malformed capture data disables the observer only. */
function ordinaryTimeoutOptionsEligible(options: PlanSvgOptions, vector: boolean, gray: boolean): boolean {
  try {
    return !vector && !gray && options.drawingScaleMode === 'jis' && typeof options.levelId === 'string' && options.levelId.trim() !== '';
  } catch { return false; }
}
function resolveOwnTimeoutCapture(document: FloorplanDocument, options: PlanSvgOptions, vector: boolean, gray: boolean, capture?: OwnA3TimeoutCapture): OwnA3TimeoutCapture | undefined {
  if (!capture) return undefined;
  try {
    if (!ordinaryTimeoutOptionsEligible(options, vector, gray) || !Array.isArray(document.levels)
      || document.levels.filter(level => level.id === options.levelId).length !== 1) return undefined;
    const ownerInvocation = capture.ownerInvocation, onDiscardedOwnTimeout = capture.onDiscardedOwnTimeout;
    if (!ownerInvocation || typeof ownerInvocation !== 'object' || typeof onDiscardedOwnTimeout !== 'function') return undefined;
    return { ownerInvocation, onDiscardedOwnTimeout };
  } catch { return undefined; }
}

function monotonicNow(): number {
  return typeof performance !== 'undefined' ? performance.now() : Date.now();
}

function publishTelemetry(eventName: PlanExportTelemetryEventName, telemetry: PlanExportTelemetry): void {
  if (typeof window === 'undefined' || typeof window.dispatchEvent !== 'function' || typeof CustomEvent !== 'function') return;
  window.dispatchEvent(new CustomEvent<PlanExportTelemetry>(eventName, { detail: telemetry }));
}

/**
 * One long-lived worker amortises module startup while keeping every dense SVG build
 * off the interaction thread. Responses are correlated so ZIP/PDF parallel callers
 * retain the existing deterministic API contract.
 */
export class PlanSvgWorkerClient {
  private nextRequestId = 1;
  private readonly pending = new Map<number, PendingPlanExportRequest>();
  private readonly requestTimeoutMs: number;
  private readonly telemetrySink: PlanExportTelemetrySink;
  private terminalError: Error | null = null;
  private warmup: Promise<void> | null = null;

  constructor(private readonly worker: PlanSvgWorkerLike, options: PlanSvgWorkerClientOptions = {}) {
    this.requestTimeoutMs = Math.max(1, options.requestTimeoutMs ?? 15_000);
    this.telemetrySink = options.telemetrySink ?? publishTelemetry;
    worker.onmessage = (event) => this.receive(event.data);
    worker.onmessageerror = () => this.abort(new Error('SVG worker response could not be cloned'));
    worker.onerror = (event) => this.abort(new Error(event.message || 'SVG worker failed'));
  }

  build(document: FloorplanDocument, options: PlanSvgOptions): Promise<string> {
    if (this.terminalError) return Promise.reject(this.terminalError);
    const id = this.nextRequestId;
    this.nextRequestId += 1;
    return new Promise<string>((resolve, reject) => {
      const timeoutId = this.startTimeout(id);
      this.pending.set(id, { kind: 'svg', startedAt: monotonicNow(), timeoutId, resolve, reject });
      try {
        this.worker.postMessage({ id, kind: 'svg', document, options });
      } catch (error) {
        this.pending.delete(id);
        clearTimeout(timeoutId);
        reject(error instanceof Error ? error : new Error(String(error)));
      }
    });
  }

  buildDrawingPdf(
    document: FloorplanDocument,
    options: PlanSvgOptions,
    creationDate: string,
    metadata: {
      fileId: string;
      title: string;
      subject: string;
      keywords: string;
      creator: string;
    },
    vectorDimensionsPreview = false,
    grayZoningPreview = false,
    onOwnTimeout?: OwnA3TimeoutObserver,
  ): Promise<ArrayBuffer> {
    try{assertSvgDxfPrecisionOnly(options);}catch(error){return Promise.reject(error);}
    if (this.terminalError) return Promise.reject(this.terminalError);
    const id = this.nextRequestId;
    this.nextRequestId += 1;
    return new Promise<ArrayBuffer>((resolve, reject) => {
      const observer = onOwnTimeout && ordinaryTimeoutOptionsEligible(options, vectorDimensionsPreview, grayZoningPreview)
        ? onOwnTimeout : undefined;
      const timeoutId = observer ? this.startTimeout(id, observer) : this.startTimeout(id);
      this.pending.set(id, { kind: 'a3-pdf', startedAt: monotonicNow(), timeoutId, resolve, reject });
      try {
        this.worker.postMessage({ id, kind: 'a3-pdf', document, options, creationDate, metadata, ...(vectorDimensionsPreview?{vectorDimensionsPreview:true}:{}), ...(grayZoningPreview?{grayZoningPreview:true}:{}) });
      } catch (error) {
        this.pending.delete(id);
        clearTimeout(timeoutId);
        reject(error instanceof Error ? error : new Error(String(error)));
      }
    });
  }

  /** Idle-time font/glyph cache warm-up; a failure only rejects this request. */
  prewarm(): Promise<void> {
    if (this.terminalError) return Promise.reject(this.terminalError);
    if (this.warmup) return this.warmup;
    const id = this.nextRequestId;
    this.nextRequestId += 1;
    this.warmup = new Promise<void>((resolve, reject) => {
      const timeoutId = this.startTimeout(id);
      this.pending.set(id, { kind: 'warmup', startedAt: monotonicNow(), timeoutId, resolve, reject });
      try {
        this.worker.postMessage({ id, kind: 'warmup' });
      } catch (error) {
        this.pending.delete(id);
        clearTimeout(timeoutId);
        reject(error instanceof Error ? error : new Error(String(error)));
      }
    });
    return this.warmup;
  }

  dispose(): void {
    this.abort(new Error('SVG worker disposed'));
  }

  private receive(response: PlanExportWorkerResponse): void {
    const pending = this.pending.get(response.id);
    if (!pending) return;
    this.pending.delete(response.id);
    clearTimeout(pending.timeoutId);
    if (!response.ok) {
      pending.reject(new Error(response.message));
      return;
    }
    const totalDurationMs = monotonicNow() - pending.startedAt;
    if (pending.kind === 'svg' && response.kind === 'svg') {
      this.telemetrySink(PLAN_SVG_PERFORMANCE_EVENT, {
        requestId: response.id,
        mode: 'worker',
        buildDurationMs: response.buildDurationMs,
        totalDurationMs,
        coordinationDurationMs: Math.max(0, totalDurationMs - response.buildDurationMs),
      } satisfies PlanSvgPerformanceTelemetry);
      pending.resolve(response.svg);
      return;
    }
    if (pending.kind === 'warmup' && response.kind === 'warmup') {
      pending.resolve();
      return;
    }
    if (pending.kind === 'a3-pdf' && response.kind === 'a3-pdf') {
      const workerDurationMs = response.buildDurationMs + response.rasterDurationMs + response.pdfDurationMs;
      this.telemetrySink(DRAWING_PDF_PERFORMANCE_EVENT, {
        requestId: response.id,
        mode: 'worker',
        buildDurationMs: response.buildDurationMs,
        rasterDurationMs: response.rasterDurationMs,
        ...(response.rasterPhasesMs ? { rasterPhasesMs: response.rasterPhasesMs } : {}),
        ...(response.repeatCache ? { repeatCache: response.repeatCache } : {}),
        pdfDurationMs: response.pdfDurationMs,
        totalDurationMs,
        coordinationDurationMs: Math.max(0, totalDurationMs - workerDurationMs),
      } satisfies DrawingPdfPerformanceTelemetry);
      pending.resolve(response.buffer);
      return;
    }
    pending.reject(new Error(`SVG worker response kind mismatch: expected ${pending.kind}, received ${response.kind}`));
  }

  private startTimeout(id: number, onOwnTimeout?: OwnA3TimeoutObserver): ReturnType<typeof setTimeout> {
    return setTimeout(() => {
      const pending = this.pending.get(id);
      if (!pending) return;
      const eligible = onOwnTimeout && pending.kind === 'a3-pdf' && this.pending.size === 1 && this.requestTimeoutMs === 15000 && !this.terminalError;
      const cause = new Error(`SVG worker request ${id} exceeded ${this.requestTimeoutMs}ms`);
      this.abort(cause);
      // After original terminate/failAll return; public promise/error untouched.
      // An observer failure must never replace the existing rejection.
      if (eligible) {
        try { onOwnTimeout(Object.freeze({ client: this, requestId: id, requestKind: 'a3-pdf', cause, timeoutMs: 15000, terminateReturned: true, collateralPending: false })); }
        catch { /* optional sidecar only */ }
      }
    }, this.requestTimeoutMs);
  }

  private abort(error: Error): void {
    if (!this.terminalError) {
      this.terminalError = error;
      this.worker.terminate();
    }
    this.failAll(this.terminalError);
  }

  private failAll(error: Error): void {
    const requests = [...this.pending.values()];
    this.pending.clear();
    requests.forEach(({ reject, timeoutId }) => {
      clearTimeout(timeoutId);
      reject(error);
    });
  }
}

let sharedClient: PlanSvgWorkerClient | null = null;
let sharedGeneration = 0;
let issuedRecoveryProofs: WeakSet<DiscardedOwnA3TimeoutProof> | undefined;

function planSvgWorkerClient(): PlanSvgWorkerClient {
  if (!sharedClient) {
    sharedClient = new PlanSvgWorkerClient(new PlanSvgWorker({ name: 'floorplan-plan-svg' }));
    sharedGeneration += 1;
  }
  return sharedClient;
}

/** Read-only lifecycle guard for future explicit claim. A replacement client,
 * even if subsequently discarded, permanently invalidates old proof. */
export function isDiscardedOwnA3TimeoutCurrent(proof: DiscardedOwnA3TimeoutProof): boolean {
  return !!issuedRecoveryProofs?.has(proof) && proof.sharedGeneration === sharedGeneration && sharedClient === null;
}

function discardSharedClient(client: PlanSvgWorkerClient): void {
  if (sharedClient !== client) return;
  sharedClient = null;
  client.dispose();
}

/**
 * Starts the shared export Worker and warms its font caches while the user is
 * choosing an export. Best effort: failures are left to the real export request.
 */
export function prewarmPlanExportWorker(): void {
  if (typeof window === 'undefined' || typeof Worker === 'undefined') return;
  try {
    planSvgWorkerClient().prewarm().catch(() => undefined);
  } catch {
    // Worker construction failures surface on the next export with telemetry.
  }
}

/** Browser calls require a worker; only SSR/test environments use the exact fallback. */
export async function buildPlanSvgAsync(document: FloorplanDocument, options: PlanSvgOptions = {}): Promise<string> {
  if (typeof window !== 'undefined') {
    if (typeof Worker === 'undefined') {
      const error = 'このブラウザではSVG書き出しWorkerを利用できません';
      publishTelemetry(PLAN_SVG_PERFORMANCE_EVENT, {
        requestId: -1,
        mode: 'worker-unavailable',
        buildDurationMs: 0,
        totalDurationMs: 0,
        coordinationDurationMs: 0,
        error,
      } satisfies PlanSvgPerformanceTelemetry);
      throw new Error(error);
    }
    const startedAt = monotonicNow();
    let client: PlanSvgWorkerClient | null = null;
    try {
      client = planSvgWorkerClient();
      return await client.build(document, options);
    } catch (cause) {
      if (client) discardSharedClient(client);
      const error = cause instanceof Error ? cause.message : String(cause);
      publishTelemetry(PLAN_SVG_PERFORMANCE_EVENT, {
        requestId: -1,
        mode: 'worker-failure',
        buildDurationMs: 0,
        totalDurationMs: monotonicNow() - startedAt,
        coordinationDurationMs: monotonicNow() - startedAt,
        error,
      } satisfies PlanSvgPerformanceTelemetry);
      throw cause;
    }
  }
  const startedAt = monotonicNow();
  const svg = buildPlanSvg(document, options);
  const totalDurationMs = monotonicNow() - startedAt;
  publishTelemetry(PLAN_SVG_PERFORMANCE_EVENT, {
    requestId: 0,
    mode: 'synchronous-test-fallback',
    buildDurationMs: totalDurationMs,
    totalDurationMs,
    coordinationDurationMs: 0,
  } satisfies PlanSvgPerformanceTelemetry);
  return svg;
}

export async function buildDrawingPdfAsync(
  document: FloorplanDocument,
  options: PlanSvgOptions,
  creationDate: string,
  metadata: {
    fileId: string;
    title: string;
    subject: string;
    keywords: string;
    creator: string;
  },
  vectorDimensionsPreview = false,
    grayZoningPreview = false,
    captureOwnTimeout?: OwnA3TimeoutCapture,
): Promise<Blob> {
  assertSvgDxfPrecisionOnly(options);
  const startedAt = monotonicNow();
  if (typeof window === 'undefined' || typeof Worker === 'undefined') {
    const error = 'この環境ではA3 PDF書き出しWorkerを利用できません';
    publishTelemetry(DRAWING_PDF_PERFORMANCE_EVENT, {
      requestId: -1,
      mode: 'worker-unavailable',
      buildDurationMs: 0,
      rasterDurationMs: 0,
      pdfDurationMs: 0,
      totalDurationMs: monotonicNow() - startedAt,
      coordinationDurationMs: monotonicNow() - startedAt,
      error,
    } satisfies DrawingPdfPerformanceTelemetry);
    throw new Error(error);
  }
  try {
    const client = planSvgWorkerClient();
    const generation = sharedGeneration;
    // Existing callers never supply the observer; no snapshot capture or new
    // worker is performed here. Source/epoch eligibility is future work.
    const capture = captureOwnTimeout
      ? resolveOwnTimeoutCapture(document, options, vectorDimensionsPreview, grayZoningPreview, captureOwnTimeout)
      : undefined;
    const own: { proof?: OwnA3TimeoutProof } | undefined = capture ? {} : undefined;
    try {
      const buffer = capture
        ? await client.buildDrawingPdf(document, options, creationDate, metadata, vectorDimensionsPreview, grayZoningPreview, proof => { if (own) own.proof = proof; })
        : await client.buildDrawingPdf(document, options, creationDate, metadata, vectorDimensionsPreview, grayZoningPreview);
      return new Blob([buffer], { type: 'application/pdf' });
    } catch (cause) {
      const sameClient = capture && own?.proof && own.proof.client === client && own.proof.cause === cause
        && sharedClient === client && sharedGeneration === generation;
      discardSharedClient(client);
      if (sameClient && capture && own?.proof && sharedClient === null && sharedGeneration === generation) {
        try {
          const proof: DiscardedOwnA3TimeoutProof = Object.freeze({ ...own.proof, ownerInvocation: capture.ownerInvocation, sharedGeneration: generation, discarded: true });
          (issuedRecoveryProofs ??= new WeakSet()).add(proof);
          capture.onDiscardedOwnTimeout(proof);
        } catch { /* preserve exact existing failure and public telemetry */ }
      }
      throw cause;
    }
  } catch (cause) {
    const error = cause instanceof Error ? cause.message : String(cause);
    const totalDurationMs = monotonicNow() - startedAt;
    publishTelemetry(DRAWING_PDF_PERFORMANCE_EVENT, {
      requestId: -1,
      mode: 'worker-failure',
      buildDurationMs: 0,
      rasterDurationMs: 0,
      pdfDurationMs: 0,
      totalDurationMs,
      coordinationDurationMs: totalDurationMs,
      error,
    } satisfies DrawingPdfPerformanceTelemetry);
    throw cause;
  }
}
