/** Staged software fast-native transaction; no mutation until every preparation and
 * the current committed-scene guard succeeds. Commit and rollback are synchronous
 * so a partial scene cannot be painted by a scheduled browser callback. */
export async function stageAtomicNativePreview<Request, Root>(
  requests: readonly Request[],
  prepare: (request: Request) => Promise<Root | undefined>,
  valid: () => boolean,
  commit: (roots: readonly Root[]) => void,
  rollback: (roots: readonly Root[]) => void,
): Promise<PromiseSettledResult<void>[]> {
  const roots: Root[] = [];
  try {
    if (!valid()) throw new Error('Native batch stale before preparation');
    for (const request of requests) {
      const item = await prepare(request);
      if (item !== undefined) roots.push(item);
      if (item === undefined || !valid()) throw new Error('Native batch stale during preparation');
    }
    if (!valid()) throw new Error('Native batch stale before commit');
    commit(roots);
    return requests.map(() => ({ status: 'fulfilled', value: undefined }));
  } catch (reason) {
    try { rollback(roots); }
    catch (rollbackError) { reason = new AggregateError([reason, rollbackError], 'Native batch rollback failed'); }
    return requests.map(() => ({ status: 'rejected', reason }));
  }
}

/** Assert authenticated single-material mesh evidence separately from expected GL draws.
 * Double-sided transparent materials may issue two draws per single renderObject callback. */
export function verifyNativeBatchEvidence(
  expected: ReadonlyMap<string, number>,
  observed: ReadonlyMap<string, number>,
  observedDraws: ReadonlyMap<string, number>,
  expectedNativeDraws: number,
  actualSceneCalls: number,
  preGlError: number,
  postGlError: number,
  contextLost: boolean,
): boolean {
  return !contextLost && preGlError === 0 && postGlError === 0
    && expected.size > 0 && observed.size === expected.size && observedDraws.size === expected.size
    && [...expected].every(([id, drawCount]) => Number.isInteger(drawCount) && drawCount > 0 && observed.get(id) === 1 && observedDraws.get(id) === drawCount)
    && [...expected.values()].reduce((a,b)=>a+b,0) === expectedNativeDraws
    && Number.isInteger(actualSceneCalls) && actualSceneCalls >= expectedNativeDraws;
}

export type NativeBatchCost={id:string;draws:number;triangles:number;bytes:number};
export function validateNativeBatchPlan(rows:readonly NativeBatchCost[],expectedIds:readonly string[],budget:{models:number;draws:number;triangles:number;bytes:number}):boolean{
  return rows.length===expectedIds.length&&rows.length>0&&rows.length<=budget.models
    &&new Set(rows.map(x=>x.id)).size===rows.length&&rows.every((row,i)=>row.id===expectedIds[i]&&row.id.length>0&&[row.draws,row.triangles,row.bytes].every(v=>Number.isInteger(v)&&v>0))
    &&(['draws','triangles','bytes'] as const).every(k=>rows.reduce((n,row)=>n+row[k],0)<=budget[k]);
}
