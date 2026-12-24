import { describe, expect, it, vi } from 'vitest';
import { stageAtomicNativePreview, validateNativeBatchPlan, verifyNativeBatchEvidence } from './atomicNativePreview';
describe('atomic native import',()=>{
  it('prepares serially, commits exactly once and only when all roots exist',async()=>{
    const log:string[]=[];
    const results=await stageAtomicNativePreview([1,2,3],async n=>{log.push('prepare'+n);return n},()=>true,roots=>log.push('commit'+roots.join(',')),()=>log.push('rollback'));
    expect(log).toEqual(['prepare1','prepare2','prepare3','commit1,2,3']);expect(results.every(x=>x.status==='fulfilled')).toBe(true);
  });
  it.each(['decode','cancel','commit'] as const)('rejects all and rolls back staged roots on %s',async mode=>{
    let valid=true;const commit=vi.fn(()=>{if(mode==='commit')throw Error('gl error')}),rollback=vi.fn();
    const r=await stageAtomicNativePreview([1,2,3],async n=>{if(n===2&&mode==='decode')throw Error('decode');if(n===2&&mode==='cancel')valid=false;return n},()=>valid,commit,rollback);
    expect(r.every(x=>x.status==='rejected')).toBe(true);
    expect(rollback).toHaveBeenCalledWith(mode==='decode'?[1]:mode==='cancel'?[1,2]:[1,2,3]);
    expect(commit).toHaveBeenCalledTimes(mode==='commit'?1:0);
  });
  it('rejects missing root, stale-before-prepare, and rollback exceptions',async()=>{
    const commit=vi.fn(),rollback=vi.fn(()=>{throw Error('rollback')});
    expect((await stageAtomicNativePreview([1],async()=>undefined,()=>true,commit,rollback))[0].status).toBe('rejected');
    expect((await stageAtomicNativePreview([1],async()=>1,()=>false,commit,rollback))[0].status).toBe('rejected');
    expect(commit).not.toHaveBeenCalled();
  });
  it('distinguishes 37 mesh callbacks from 39 expected GL draws',()=>{
    const e=new Map<string,number>(Array.from({length:37},(_,i):[string,number]=>['mesh'+i,i<2?2:1])),o=new Map<string,number>(Array.from(e.keys(),(k):[string,number]=>[k,1]));
    expect(verifyNativeBatchEvidence(e,o,e,39,152,0,0,false)).toBe(true);
    expect(verifyNativeBatchEvidence(e,o,e,37,152,0,0,false)).toBe(false);
    expect(verifyNativeBatchEvidence(e,o,e,39,38,0,0,false)).toBe(false);
    expect(verifyNativeBatchEvidence(e,o,e,39,152,1,0,false)).toBe(false);
    expect(verifyNativeBatchEvidence(e,o,e,39,152,0,1282,false)).toBe(false);
    expect(verifyNativeBatchEvidence(e,o,e,39,152,0,0,true)).toBe(false);
    const wrongDraws=new Map(e);wrongDraws.set('mesh0',1);expect(verifyNativeBatchEvidence(e,o,wrongDraws,39,152,0,0,false)).toBe(false);
    o.set('mesh0',2);expect(verifyNativeBatchEvidence(e,o,e,39,152,0,0,false)).toBe(false);
    o.delete('mesh1');expect(verifyNativeBatchEvidence(e,o,e,39,152,0,0,false)).toBe(false);
  });
});

it('rejects any duplicate, order/ownership mismatch or invalid individual cost and enforces total unchanged limits',()=>{
 const budget={models:12,draws:100,triangles:5000,bytes:384*1024};
 const rows=[{id:'a',draws:2,triangles:2000,bytes:200000},{id:'b',draws:3,triangles:3000,bytes:193216}];
 expect(validateNativeBatchPlan(rows,['a','b'],budget)).toBe(true);
 expect(validateNativeBatchPlan(rows,['b','a'],budget)).toBe(false);
 expect(validateNativeBatchPlan([rows[0],rows[0]],['a','a'],budget)).toBe(false);
 expect(validateNativeBatchPlan([rows[0],{...rows[1],bytes:193217}],['a','b'],budget)).toBe(false);
 expect(validateNativeBatchPlan([rows[0],{...rows[1],triangles:3001}],['a','b'],budget)).toBe(false);
 expect(validateNativeBatchPlan([rows[0],{...rows[1],draws:99}],['a','b'],budget)).toBe(false);
 expect(validateNativeBatchPlan([rows[0],{...rows[1],triangles:-1}],['a','b'],budget)).toBe(false);
});
