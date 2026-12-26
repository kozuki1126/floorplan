import OpeningWorker from './architecturalOpeningNative.worker?worker&inline';
import type {OpeningWorkerLike} from './architecturalOpeningNativeAction';
/** Imported only by explicit opt-in. Same established singlefile inline Worker
 * packaging as normal PDF worker; separate lifecycle, no normal cache effects. */
export const createOpeningWorker=():OpeningWorkerLike=>new OpeningWorker() as unknown as OpeningWorkerLike;
