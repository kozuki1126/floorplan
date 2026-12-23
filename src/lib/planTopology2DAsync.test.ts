import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildPlanTopology2D, type PlanTopologyZoneInput2D } from './planTopology2D';
import {
  PlanTopology2DAsyncExecutor,
  PlanTopologyAbortError,
  PlanTopologyWorkerTimeoutError,
  choosePlanTopologyExecutionPolicy2D,
  type PlanTopologyWorkerLike2D,
} from './planTopology2DAsync';
import { evaluatePlanTopologyWorkerRequest2D } from './planTopology2D.worker';
import type {
  PlanTopologyWorkerBuildRequest2D,
  PlanTopologyWorkerRequest2D,
  PlanTopologyWorkerResponse2D,
} from './planTopology2D.worker';

function rectangle(id: string, x = 0, width = 2): PlanTopologyZoneInput2D {
  return { id, kind: 'storage', levelId: 'L1', x, y: 0, width, depth: 2 };
}

class ControlledWorker implements PlanTopologyWorkerLike2D {
  onmessage: ((event: MessageEvent<PlanTopologyWorkerResponse2D>) => void) | null = null;
  onerror: ((event: Event) => void) | null = null;
  onmessageerror: ((event: MessageEvent<unknown>) => void) | null = null;
  readonly messages: Array<{ message: PlanTopologyWorkerRequest2D; transfer: Transferable[] }> = [];
  terminated = false;
  onPost?: (message: PlanTopologyWorkerRequest2D) => void;

  postMessage(message: PlanTopologyWorkerRequest2D, transfer: Transferable[]): void {
    this.messages.push({ message, transfer });
    this.onPost?.(message);
  }

  terminate(): void {
    this.terminated = true;
  }

  emit(response: PlanTopologyWorkerResponse2D): void {
    this.onmessage?.({ data: response } as MessageEvent<PlanTopologyWorkerResponse2D>);
  }

  failInfrastructure(): void {
    this.onerror?.(new Event('error'));
  }

  buildRequest(): PlanTopologyWorkerBuildRequest2D {
    const request = this.messages.find(({ message }) => message.kind === 'build')?.message;
    if (!request || request.kind !== 'build') throw new Error('Worker has no build request');
    return request;
  }
}

afterEach(() => {
  vi.useRealTimers();
});

describe('PlanTopology2DAsyncExecutor', () => {
  it('selects synchronous work below the edge threshold without constructing a Worker', async () => {
    let factoryCalls = 0;
    const zones = [rectangle('small')];
    const executor = new PlanTopology2DAsyncExecutor({
      workerEdgeThreshold: 5,
      workerFactory: () => {
        factoryCalls += 1;
        return new ControlledWorker();
      },
    });

    expect(choosePlanTopologyExecutionPolicy2D(zones, {}, 5)).toEqual({
      estimatedEdgeCount: 4,
      workerEdgeThreshold: 5,
      recommendedMode: 'sync',
    });
    const result = await executor.computeLatest(zones);

    expect(result.executionMode).toBe('sync-threshold');
    expect(result.topology).toEqual(buildPlanTopology2D(zones));
    expect(factoryCalls).toBe(0);
    executor.dispose();
  });

  it('uses a transferable Worker request and returns bit-equivalent topology', async () => {
    const worker = new ControlledWorker();
    const zones = [rectangle('first'), rectangle('second', 2)];
    const executor = new PlanTopology2DAsyncExecutor({ workerEdgeThreshold: 0, workerFactory: () => worker });
    const pending = executor.computeLatest(zones);
    const request = worker.buildRequest();

    expect(request.id).toBe(1);
    expect(worker.messages[0].transfer).toHaveLength(4);
    worker.emit({ kind: 'result', id: request.id, topology: evaluatePlanTopologyWorkerRequest2D(request) });
    const result = await pending;

    expect(result.requestId).toBe(1);
    expect(result.executionMode).toBe('worker');
    expect(result.estimatedEdgeCount).toBe(8);
    expect(result.topology).toEqual(buildPlanTopology2D(zones));
    expect(result.mainThreadDurationMs).toBeGreaterThanOrEqual(0);
    expect(result.elapsedMs).toBeGreaterThanOrEqual(result.mainThreadDurationMs);
    executor.dispose();
  });

  it('physically cancels superseded work and ignores both stale and wrong-id responses', async () => {
    const workers: ControlledWorker[] = [];
    const executor = new PlanTopology2DAsyncExecutor({
      workerEdgeThreshold: 0,
      workerFactory: () => {
        const worker = new ControlledWorker();
        workers.push(worker);
        return worker;
      },
    });
    const first = executor.computeLatest([rectangle('first')]);
    const firstOutcome = first.catch((error: unknown) => error);
    const firstWorker = workers[0];
    const staleHandler = firstWorker.onmessage;
    const firstRequest = firstWorker.buildRequest();
    const secondZones = [rectangle('second', 10, 3)];
    const second = executor.computeLatest(secondZones);
    const secondWorker = workers[1];
    const secondRequest = secondWorker.buildRequest();

    expect(await firstOutcome).toBeInstanceOf(PlanTopologyAbortError);
    expect(firstWorker.terminated).toBe(true);
    expect(firstWorker.messages).toContainEqual(expect.objectContaining({
      message: { kind: 'cancel', id: firstRequest.id },
    }));
    staleHandler?.({
      data: { kind: 'result', id: firstRequest.id, topology: buildPlanTopology2D([rectangle('first')]) },
    } as MessageEvent<PlanTopologyWorkerResponse2D>);
    secondWorker.emit({ kind: 'result', id: 999, topology: buildPlanTopology2D(secondZones) });
    let secondSettled = false;
    void second.then(() => { secondSettled = true; });
    await Promise.resolve();
    expect(secondSettled).toBe(false);

    secondWorker.emit({
      kind: 'result',
      id: secondRequest.id,
      topology: evaluatePlanTopologyWorkerRequest2D(secondRequest),
    });
    const result = await second;
    expect(result.requestId).toBe(2);
    expect(result.topology).toEqual(buildPlanTopology2D(secondZones));
    executor.dispose();
  });

  it('terminates in-flight work when an AbortSignal fires', async () => {
    const worker = new ControlledWorker();
    const controller = new AbortController();
    const executor = new PlanTopology2DAsyncExecutor({ workerEdgeThreshold: 0, workerFactory: () => worker });
    const pending = executor.computeLatest([rectangle('abort')], {}, { signal: controller.signal });
    controller.abort();

    await expect(pending).rejects.toMatchObject({ name: 'AbortError' });
    expect(worker.terminated).toBe(true);
    executor.dispose();
  });

  it('falls back deterministically when Worker creation is unavailable', async () => {
    const zones = [rectangle('fallback')];
    const executor = new PlanTopology2DAsyncExecutor({ workerEdgeThreshold: 0, workerFactory: () => null });
    const result = await executor.computeLatest(zones);

    expect(result.executionMode).toBe('sync-fallback');
    expect(result.topology).toEqual(buildPlanTopology2D(zones));
    executor.dispose();
  });

  it('uses the retained dispatch snapshot if postMessage fails after caller data mutates', async () => {
    const zones = [rectangle('snapshot')];
    const expected = buildPlanTopology2D(zones);
    const worker = new ControlledWorker();
    worker.onPost = (message) => {
      if (message.kind !== 'build') return;
      zones[0].width = 99;
      throw new Error('DataCloneError');
    };
    const executor = new PlanTopology2DAsyncExecutor({ workerEdgeThreshold: 0, workerFactory: () => worker });
    const result = await executor.computeLatest(zones);

    expect(result.executionMode).toBe('sync-fallback');
    expect(result.topology).toEqual(expected);
    expect(worker.terminated).toBe(true);
    executor.dispose();
  });

  it('falls back from an asynchronous Worker failure using the immutable request snapshot', async () => {
    const zones = [rectangle('async-fallback')];
    const expected = buildPlanTopology2D(zones);
    const worker = new ControlledWorker();
    const executor = new PlanTopology2DAsyncExecutor({ workerEdgeThreshold: 0, workerFactory: () => worker });
    const pending = executor.computeLatest(zones);
    zones[0].width = 99;
    worker.failInfrastructure();
    const result = await pending;

    expect(result.executionMode).toBe('sync-fallback');
    expect(result.topology).toEqual(expected);
    expect(worker.terminated).toBe(true);
    executor.dispose();
  });

  it('times out a non-responsive Worker without running the heavy kernel on the main thread', async () => {
    vi.useFakeTimers();
    const worker = new ControlledWorker();
    const executor = new PlanTopology2DAsyncExecutor({
      workerEdgeThreshold: 0,
      workerTimeoutMs: 25,
      workerFactory: () => worker,
    });
    const pending = executor.computeLatest([rectangle('timeout')]);
    const outcome = pending.catch((error: unknown) => error);
    await vi.advanceTimersByTimeAsync(25);

    expect(await outcome).toBeInstanceOf(PlanTopologyWorkerTimeoutError);
    expect(worker.terminated).toBe(true);
    executor.dispose();
  });
});
