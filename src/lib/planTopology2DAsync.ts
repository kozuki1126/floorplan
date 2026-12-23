import PlanTopologyWorker from './planTopology2D.worker?worker&inline';
import {
  buildPlanTopology2D,
  type BuildPlanTopologyOptions2D,
  type PlanTopology2D,
  type PlanTopologyZoneInput2D,
} from './planTopology2D';
import type {
  PlanTopologyWorkerRequest2D,
  PlanTopologyWorkerResponse2D,
} from './planTopology2D.worker';
import {
  clonePackedPlanTopologyInput2D,
  estimatePlanTopologyEdgeCount2D,
  serializePlanTopologyInput2D,
  transferablesForPlanTopologyPayload2D,
  unpackPlanTopologyInput2D,
  type PackedPlanTopologyInput2D,
} from './planTopology2DTransfer';

export const DEFAULT_PLAN_TOPOLOGY_WORKER_EDGE_THRESHOLD = 768;
export const DEFAULT_PLAN_TOPOLOGY_WORKER_TIMEOUT_MS = 30_000;

export type PlanTopologyExecutionMode2D = 'worker' | 'sync-threshold' | 'sync-fallback';

export interface PlanTopologyExecutionPolicy2D {
  estimatedEdgeCount: number;
  workerEdgeThreshold: number;
  recommendedMode: 'worker' | 'sync';
}

export interface PlanTopologyAsyncResult2D {
  requestId: number;
  topology: PlanTopology2D;
  executionMode: PlanTopologyExecutionMode2D;
  estimatedEdgeCount: number;
  /** Encoding, transfer dispatch, or synchronous fallback work spent on the caller thread. */
  mainThreadDurationMs: number;
  /** End-to-end time from request creation until the accepted result. */
  elapsedMs: number;
}

export interface PlanTopologyAsyncRequestOptions2D {
  signal?: AbortSignal;
}

export interface PlanTopologyWorkerLike2D {
  onmessage: ((event: MessageEvent<PlanTopologyWorkerResponse2D>) => void) | null;
  onerror: ((event: Event) => void) | null;
  onmessageerror: ((event: MessageEvent<unknown>) => void) | null;
  postMessage(message: PlanTopologyWorkerRequest2D, transfer: Transferable[]): void;
  terminate(): void;
}

export interface PlanTopologyAsyncExecutorOptions2D {
  workerEdgeThreshold?: number;
  workerTimeoutMs?: number;
  /** Test/SSR seam. Returning null selects the deterministic synchronous fallback. */
  workerFactory?: () => PlanTopologyWorkerLike2D | null;
  now?: () => number;
}

interface ActiveRequest2D {
  id: number;
  worker: PlanTopologyWorkerLike2D;
  retainedPayload: PackedPlanTopologyInput2D;
  estimatedEdgeCount: number;
  startedAt: number;
  mainThreadDurationMs: number;
  resolve: (value: PlanTopologyAsyncResult2D) => void;
  reject: (reason: unknown) => void;
  timeout: ReturnType<typeof setTimeout>;
  removeAbortListener?: () => void;
}

/**
 * Latest-only topology execution lane for interactive editing.
 *
 * A new request physically terminates an in-flight Worker, rejects its Promise with AbortError,
 * and starts on a fresh Worker. Responses are additionally gated by monotonically increasing
 * request IDs, so even a late event from a browser or test double can never overwrite newer
 * geometry. Call `dispose()` with the owning editor/document lifecycle.
 */
export class PlanTopology2DAsyncExecutor {
  private readonly workerEdgeThreshold: number;
  private readonly workerTimeoutMs: number;
  private readonly workerFactory: () => PlanTopologyWorkerLike2D | null;
  private readonly now: () => number;
  private worker: PlanTopologyWorkerLike2D | null = null;
  private active: ActiveRequest2D | null = null;
  private requestId = 0;
  private disposed = false;

  constructor(options: PlanTopologyAsyncExecutorOptions2D = {}) {
    this.workerEdgeThreshold = normalizeNonNegativeInteger(
      options.workerEdgeThreshold,
      DEFAULT_PLAN_TOPOLOGY_WORKER_EDGE_THRESHOLD,
    );
    this.workerTimeoutMs = normalizePositiveInteger(
      options.workerTimeoutMs,
      DEFAULT_PLAN_TOPOLOGY_WORKER_TIMEOUT_MS,
    );
    this.workerFactory = options.workerFactory ?? defaultWorkerFactory;
    this.now = options.now ?? monotonicNow;
  }

  computeLatest(
    zones: readonly PlanTopologyZoneInput2D[],
    options: BuildPlanTopologyOptions2D = {},
    requestOptions: PlanTopologyAsyncRequestOptions2D = {},
  ): Promise<PlanTopologyAsyncResult2D> {
    if (this.disposed) return Promise.reject(new Error('Topology executor has been disposed'));
    if (requestOptions.signal?.aborted) return Promise.reject(new PlanTopologyAbortError('aborted'));
    this.cancelActive('superseded');

    const id = this.nextRequestId();
    const startedAt = this.now();
    const policy = choosePlanTopologyExecutionPolicy2D(zones, options, this.workerEdgeThreshold);
    if (policy.recommendedMode === 'sync') {
      return this.computeSynchronously(id, startedAt, policy.estimatedEdgeCount, zones, options, 'sync-threshold');
    }

    const worker = this.getOrCreateWorker();
    if (!worker) {
      return this.computeSynchronously(id, startedAt, policy.estimatedEdgeCount, zones, options, 'sync-fallback');
    }

    let retainedPayload: PackedPlanTopologyInput2D;
    let transferredPayload: PackedPlanTopologyInput2D;
    try {
      retainedPayload = serializePlanTopologyInput2D(zones, options).payload;
      transferredPayload = clonePackedPlanTopologyInput2D(retainedPayload);
    } catch (error) {
      return Promise.reject(error);
    }

    return new Promise<PlanTopologyAsyncResult2D>((resolve, reject) => {
      const timeout = setTimeout(() => {
        if (this.active?.id !== id) return;
        const active = this.active;
        this.active = null;
        this.cleanupActive(active);
        this.terminateWorker(active.worker);
        active.reject(new PlanTopologyWorkerTimeoutError(this.workerTimeoutMs));
      }, this.workerTimeoutMs);
      const active: ActiveRequest2D = {
        id,
        worker,
        retainedPayload,
        estimatedEdgeCount: policy.estimatedEdgeCount,
        startedAt,
        mainThreadDurationMs: this.now() - startedAt,
        resolve,
        reject,
        timeout,
      };
      this.active = active;
      this.attachWorkerHandlers(worker);
      if (requestOptions.signal) {
        const abort = () => this.cancelActive('aborted');
        requestOptions.signal.addEventListener('abort', abort, { once: true });
        active.removeAbortListener = () => requestOptions.signal?.removeEventListener('abort', abort);
        if (requestOptions.signal.aborted) {
          abort();
          return;
        }
      }
      try {
        worker.postMessage(
          { kind: 'build', id, payload: transferredPayload },
          transferablesForPlanTopologyPayload2D(transferredPayload),
        );
        if (this.active?.id === id) this.active.mainThreadDurationMs = this.now() - startedAt;
      } catch {
        if (this.active?.id !== id) return;
        this.runSynchronousFallback(this.active);
      }
    });
  }

  cancelActive(reason = 'cancelled'): boolean {
    const active = this.active;
    if (!active) return false;
    this.active = null;
    this.cleanupActive(active);
    try {
      active.worker.postMessage({ kind: 'cancel', id: active.id }, []);
    } catch {
      // Worker termination below is the authoritative cancellation mechanism.
    }
    this.terminateWorker(active.worker);
    active.reject(new PlanTopologyAbortError(reason));
    return true;
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.cancelActive('disposed');
    if (this.worker) this.terminateWorker(this.worker);
  }

  private computeSynchronously(
    id: number,
    startedAt: number,
    estimatedEdgeCount: number,
    zones: readonly PlanTopologyZoneInput2D[],
    options: BuildPlanTopologyOptions2D,
    executionMode: Extract<PlanTopologyExecutionMode2D, 'sync-threshold' | 'sync-fallback'>,
  ): Promise<PlanTopologyAsyncResult2D> {
    try {
      const topology = buildPlanTopology2D(zones, options);
      const elapsedMs = this.now() - startedAt;
      return Promise.resolve({
        requestId: id,
        topology,
        executionMode,
        estimatedEdgeCount,
        mainThreadDurationMs: elapsedMs,
        elapsedMs,
      });
    } catch (error) {
      return Promise.reject(error);
    }
  }

  private runSynchronousFallback(active: ActiveRequest2D): void {
    if (this.active?.id !== active.id) return;
    this.terminateWorker(active.worker);
    const fallbackStartedAt = this.now();
    try {
      const input = unpackPlanTopologyInput2D(active.retainedPayload);
      const topology = buildPlanTopology2D(input.zones, input.options);
      active.mainThreadDurationMs += this.now() - fallbackStartedAt;
      this.finish(active, topology, 'sync-fallback');
    } catch (error) {
      this.fail(active, error);
    }
  }

  private finish(active: ActiveRequest2D, topology: PlanTopology2D, executionMode: PlanTopologyExecutionMode2D): void {
    if (this.active?.id !== active.id) return;
    this.active = null;
    this.cleanupActive(active);
    active.resolve({
      requestId: active.id,
      topology,
      executionMode,
      estimatedEdgeCount: active.estimatedEdgeCount,
      mainThreadDurationMs: active.mainThreadDurationMs,
      elapsedMs: this.now() - active.startedAt,
    });
  }

  private fail(active: ActiveRequest2D, error: unknown): void {
    if (this.active?.id !== active.id) return;
    this.active = null;
    this.cleanupActive(active);
    active.reject(error);
  }

  private attachWorkerHandlers(worker: PlanTopologyWorkerLike2D): void {
    worker.onmessage = (event) => {
      if (worker !== this.worker) return;
      const active = this.active;
      if (!active || active.worker !== worker || event.data.id !== active.id) return;
      if (event.data.kind === 'result') {
        this.finish(active, event.data.topology, 'worker');
        return;
      }
      if (event.data.kind === 'error') {
        this.fail(active, new PlanTopologyWorkerRemoteError(event.data.error.name, event.data.error.message));
      }
    };
    const infrastructureFailure = (event: Event) => {
      event.preventDefault();
      if (worker !== this.worker) return;
      const active = this.active;
      if (active?.worker === worker) this.runSynchronousFallback(active);
    };
    worker.onerror = infrastructureFailure;
    worker.onmessageerror = infrastructureFailure;
  }

  private cleanupActive(active: ActiveRequest2D): void {
    clearTimeout(active.timeout);
    active.removeAbortListener?.();
  }

  private getOrCreateWorker(): PlanTopologyWorkerLike2D | null {
    if (this.worker) return this.worker;
    try {
      this.worker = this.workerFactory();
      return this.worker;
    } catch {
      this.worker = null;
      return null;
    }
  }

  private terminateWorker(worker: PlanTopologyWorkerLike2D): void {
    if (this.worker === worker) this.worker = null;
    worker.onmessage = null;
    worker.onerror = null;
    worker.onmessageerror = null;
    try {
      worker.terminate();
    } catch {
      // The lane is already detached locally; a broken host Worker must not strand callers.
    }
  }

  private nextRequestId(): number {
    this.requestId = this.requestId >= Number.MAX_SAFE_INTEGER ? 1 : this.requestId + 1;
    return this.requestId;
  }
}

export class PlanTopologyAbortError extends Error {
  override name = 'AbortError';

  constructor(reason: string) {
    super(`Topology computation ${reason}`);
  }
}

export class PlanTopologyWorkerTimeoutError extends Error {
  override name = 'TimeoutError';

  constructor(timeoutMs: number) {
    super(`Topology Worker did not respond within ${timeoutMs}ms`);
  }
}

export class PlanTopologyWorkerRemoteError extends Error {
  override name: string;

  constructor(name: string, message: string) {
    super(message);
    this.name = name || 'Error';
  }
}

export function choosePlanTopologyExecutionPolicy2D(
  zones: readonly PlanTopologyZoneInput2D[],
  options: BuildPlanTopologyOptions2D = {},
  workerEdgeThreshold = DEFAULT_PLAN_TOPOLOGY_WORKER_EDGE_THRESHOLD,
): PlanTopologyExecutionPolicy2D {
  const threshold = normalizeNonNegativeInteger(
    workerEdgeThreshold,
    DEFAULT_PLAN_TOPOLOGY_WORKER_EDGE_THRESHOLD,
  );
  const estimatedEdgeCount = estimatePlanTopologyEdgeCount2D(zones, options);
  return {
    estimatedEdgeCount,
    workerEdgeThreshold: threshold,
    recommendedMode: estimatedEdgeCount >= threshold ? 'worker' : 'sync',
  };
}

function defaultWorkerFactory(): PlanTopologyWorkerLike2D | null {
  return new PlanTopologyWorker() as unknown as PlanTopologyWorkerLike2D;
}

function monotonicNow(): number {
  return typeof performance === 'undefined' ? Date.now() : performance.now();
}

function normalizeNonNegativeInteger(value: number | undefined, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
    ? Math.floor(value)
    : fallback;
}

function normalizePositiveInteger(value: number | undefined, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 1
    ? Math.floor(value)
    : fallback;
}
