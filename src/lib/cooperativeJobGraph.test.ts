import { describe, expect, it } from 'vitest';
import { runCooperativeJobGraph, type CooperativeJob } from './cooperativeJobGraph';

function jobs(ids: readonly string[], log: string[]): IterableIterator<CooperativeJob> {
  return (function* sequence() {
    for (const id of ids) yield { id, run: () => { log.push(id); } };
  })();
}

describe('runCooperativeJobGraph', () => {
  it('preserves deterministic order and yields between every semantic job', () => {
    const queue = new Map<number, () => void>();
    const scheduled: number[] = [];
    let nextHandle = 0;
    let clock = 0;
    const log: string[] = [];
    const completed: number[] = [];
    runCooperativeJobGraph(jobs(['plan', 'floor', 'facade'], log), {
      schedule: (callback) => {
        nextHandle += 1;
        queue.set(nextHandle, callback);
        scheduled.push(nextHandle);
        return nextHandle;
      },
      cancel: (handle) => { queue.delete(handle); },
    }, {
      now: () => clock,
      onProgress: () => { clock += 2; },
      onComplete: (stats) => { completed.push(stats.completedJobCount); },
    });

    expect(log).toEqual([]);
    while (queue.size > 0) {
      const [handle, callback] = queue.entries().next().value as [number, () => void];
      queue.delete(handle);
      clock += 3;
      callback();
    }

    expect(log).toEqual(['plan', 'floor', 'facade']);
    expect(scheduled).toHaveLength(4); // three jobs plus the terminal iterator probe
    expect(completed).toEqual([3]);
  });

  it('cancels before queued work without retries', () => {
    const queue = new Map<number, () => void>();
    let nextHandle = 0;
    const log: string[] = [];
    const handle = runCooperativeJobGraph(jobs(['one', 'two'], log), {
      schedule: (callback) => {
        nextHandle += 1;
        queue.set(nextHandle, callback);
        return nextHandle;
      },
      cancel: (id) => { queue.delete(id); },
    });
    handle.cancel();
    queue.forEach((callback) => callback());
    expect(handle.cancelled).toBe(true);
    expect(log).toEqual([]);
  });

  it('reports the exact failing job and does not continue', () => {
    const queue: Array<() => void> = [];
    const failure = new Error('facade failed');
    const log: string[] = [];
    let observed: unknown;
    const source = (function* sequence(): IterableIterator<CooperativeJob> {
      yield { id: 'floor', run: () => { log.push('floor'); } };
      yield { id: 'facade', run: () => { throw failure; } };
      yield { id: 'fixtures', run: () => { log.push('fixtures'); } };
    })();
    runCooperativeJobGraph(source, {
      schedule: (callback) => { queue.push(callback); return queue.length; },
      cancel: () => undefined,
    }, { onError: (error) => { observed = error; } });
    while (queue.length > 0) queue.shift()?.();
    expect(observed).toBe(failure);
    expect(log).toEqual(['floor']);
  });
});
