/// <reference lib="webworker" />
import { buildPlanTopology2D, type PlanTopology2D } from './planTopology2D';
import {
  unpackPlanTopologyInput2D,
  type PackedPlanTopologyInput2D,
} from './planTopology2DTransfer';

export interface PlanTopologyWorkerBuildRequest2D {
  kind: 'build';
  id: number;
  payload: PackedPlanTopologyInput2D;
}

export interface PlanTopologyWorkerCancelRequest2D {
  kind: 'cancel';
  id: number;
}

export type PlanTopologyWorkerRequest2D =
  | PlanTopologyWorkerBuildRequest2D
  | PlanTopologyWorkerCancelRequest2D;

export interface PlanTopologyWorkerSuccessResponse2D {
  kind: 'result';
  id: number;
  topology: PlanTopology2D;
}

export interface PlanTopologyWorkerFailureResponse2D {
  kind: 'error';
  id: number;
  error: { name: string; message: string };
}

export type PlanTopologyWorkerResponse2D =
  | PlanTopologyWorkerSuccessResponse2D
  | PlanTopologyWorkerFailureResponse2D;

export function evaluatePlanTopologyWorkerRequest2D(
  request: PlanTopologyWorkerBuildRequest2D,
): PlanTopology2D {
  assertRequestId(request.id);
  const input = unpackPlanTopologyInput2D(request.payload);
  return buildPlanTopology2D(input.zones, input.options);
}

const isWorkerRuntime = typeof self !== 'undefined'
  && typeof self.postMessage === 'function'
  && typeof document === 'undefined';

if (isWorkerRuntime) {
  const cancelledIds = new Set<number>();
  const scheduledBuilds = new Map<number, ReturnType<typeof setTimeout>>();
  self.onmessage = (event: MessageEvent<PlanTopologyWorkerRequest2D>) => {
    const request = event.data;
    if (request.kind === 'cancel') {
      const timer = scheduledBuilds.get(request.id);
      if (timer !== undefined) {
        clearTimeout(timer);
        scheduledBuilds.delete(request.id);
      } else {
        cancelledIds.add(request.id);
      }
      return;
    }
    assertRequestId(request.id);
    if (cancelledIds.delete(request.id)) return;

    // Returning to the Worker event loop gives a queued cancel message a chance to remove work
    // before the synchronous geometry kernel begins. In-flight cancellation is guaranteed by
    // terminating the Worker from the main-thread executor.
    const timer = setTimeout(() => {
      scheduledBuilds.delete(request.id);
      if (cancelledIds.delete(request.id)) return;
      try {
        const topology = evaluatePlanTopologyWorkerRequest2D(request);
        if (!cancelledIds.delete(request.id)) {
          self.postMessage({ kind: 'result', id: request.id, topology } satisfies PlanTopologyWorkerSuccessResponse2D);
        }
      } catch (error) {
        if (!cancelledIds.delete(request.id)) {
          self.postMessage({
            kind: 'error',
            id: request.id,
            error: serializeError(error),
          } satisfies PlanTopologyWorkerFailureResponse2D);
        }
      }
    }, 0);
    scheduledBuilds.set(request.id, timer);
  };
}

function assertRequestId(id: number): void {
  if (!Number.isSafeInteger(id) || id < 1) throw new TypeError('Topology Worker request id must be a positive safe integer');
}

function serializeError(error: unknown): { name: string; message: string } {
  if (error instanceof Error) return { name: error.name, message: error.message };
  return { name: 'Error', message: String(error) };
}
