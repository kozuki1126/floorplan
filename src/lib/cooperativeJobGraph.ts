export type CooperativeJob = Readonly<{
  /** Stable semantic identifier used by telemetry and deterministic-build tests. */
  id: string;
  run: () => void;
}>;

export type CooperativeJobTiming = Readonly<{
  id: string;
  durationMs: number;
}>;

export type CooperativeJobGraphStats = Readonly<{
  completedJobCount: number;
  cpuMs: number;
  wallMs: number;
  maximumJobMs: number;
  maximumJobId: string;
  timings: readonly CooperativeJobTiming[];
}>;

export type CooperativeJobGraphScheduler = Readonly<{
  schedule: (callback: () => void) => number;
  cancel: (handle: number) => void;
}>;

export type CooperativeJobGraphOptions = Readonly<{
  now?: () => number;
  onProgress?: (stats: CooperativeJobGraphStats) => void;
  onComplete?: (stats: CooperativeJobGraphStats) => void;
  onError?: (error: unknown, stats: CooperativeJobGraphStats) => void;
}>;

export type CooperativeJobGraphHandle = Readonly<{
  cancel: () => void;
  readonly cancelled: boolean;
}>;

function buildStats(
  startedAt: number,
  completedJobCount: number,
  cpuMs: number,
  maximumJobMs: number,
  maximumJobId: string,
  timings: readonly CooperativeJobTiming[],
  now: () => number,
): CooperativeJobGraphStats {
  return Object.freeze({
    completedJobCount,
    cpuMs,
    wallMs: Math.max(0, now() - startedAt),
    maximumJobMs,
    maximumJobId,
    timings: Object.freeze([...timings]),
  });
}

/**
 * Executes exactly one deterministic scene-construction job per event-loop task. Jobs are never
 * reordered or retried: a cancellation stops before the next job and an exception terminates the
 * graph. Keeping semantic work items below the interaction budget makes the browser interruptible
 * without weakening the authored scene or substituting a lower-fidelity candidate.
 */
export function runCooperativeJobGraph(
  source: IterableIterator<CooperativeJob>,
  scheduler: CooperativeJobGraphScheduler,
  options: CooperativeJobGraphOptions = {},
): CooperativeJobGraphHandle {
  const now = options.now ?? (typeof performance === 'undefined' ? Date.now : performance.now.bind(performance));
  const startedAt = now();
  const timings: CooperativeJobTiming[] = [];
  let completedJobCount = 0;
  let cpuMs = 0;
  let maximumJobMs = 0;
  let maximumJobId = '';
  let scheduledHandle: number | undefined;
  let cancelled = false;
  let settled = false;

  const stats = () => buildStats(
    startedAt,
    completedJobCount,
    cpuMs,
    maximumJobMs,
    maximumJobId,
    timings,
    now,
  );

  const closeSource = () => {
    try {
      source.return?.();
    } catch {
      // Cancellation is best-effort. The scene owner performs authoritative resource disposal.
    }
  };

  const scheduleNext = () => {
    if (cancelled || settled) return;
    scheduledHandle = scheduler.schedule(runNext);
  };

  const runNext = () => {
    scheduledHandle = undefined;
    if (cancelled || settled) return;
    let next: IteratorResult<CooperativeJob>;
    try {
      next = source.next();
      if (next.done) {
        settled = true;
        options.onComplete?.(stats());
        return;
      }
      const jobStartedAt = now();
      next.value.run();
      const durationMs = Math.max(0, now() - jobStartedAt);
      completedJobCount += 1;
      cpuMs += durationMs;
      timings.push(Object.freeze({ id: next.value.id, durationMs }));
      if (durationMs > maximumJobMs) {
        maximumJobMs = durationMs;
        maximumJobId = next.value.id;
      }
      options.onProgress?.(stats());
    } catch (error) {
      settled = true;
      closeSource();
      options.onError?.(error, stats());
      return;
    }
    scheduleNext();
  };

  scheduleNext();
  return Object.freeze({
    cancel: () => {
      if (cancelled || settled) return;
      cancelled = true;
      if (scheduledHandle !== undefined) scheduler.cancel(scheduledHandle);
      scheduledHandle = undefined;
      closeSource();
    },
    get cancelled() {
      return cancelled;
    },
  });
}

