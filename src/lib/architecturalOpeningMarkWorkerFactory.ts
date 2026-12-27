import OpeningMarkWorker from './architecturalOpeningMarkNative.worker?worker&inline';
import type {OpeningMarkWorkerLike} from './architecturalOpeningMarkNativeAction';
/** Explicit second action only. AOP2 and normal PDF workers are untouched. */
export const createOpeningMarkWorker=():OpeningMarkWorkerLike=>new OpeningMarkWorker() as unknown as OpeningMarkWorkerLike;
