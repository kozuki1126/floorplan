import {describe,it,expect} from 'vitest';
import {atomicRosterExperimentMode,nativeRosterTimingReceipt,type NativeRosterTimingInput} from './atomicRosterExperiment';
describe('isolated compile AND query gate',()=>{
 it.each([undefined,null,false,0,1,'0','true'])('default or nonexact build flag %j is OFF',flag=>expect(atomicRosterExperimentMode(flag,'?exactAtomicRosterPilot=atomic')).toBe('off'));
 it.each(['','?exactAtomicRosterPilot=1','?exactAtomicRosterPilot=on','?exactAtomicRosterPilot=Atomic','?exactAtomicRosterPilot=atomic&exactAtomicRosterPilot=direct','?exactAtomicRosterPilot=atomic&exactAtomicRosterPilot=atomic','?other=atomic'])('rejects ambiguous/default URL %s',search=>expect(atomicRosterExperimentMode('1',search)).toBe('off'));
 it('exact explicit control and candidate differ only in requested mode',()=>{
  expect(atomicRosterExperimentMode('1','?exactAtomicRosterPilot=direct')).toBe('direct');
  expect(atomicRosterExperimentMode('1','?exactAtomicRosterPilot=atomic')).toBe('atomic');
 });
});
describe('only actual complete lifecycle can report measured time',()=>{
 const a:NativeRosterTimingInput={mode:'atomic',requested:['a','b','c'],published:['a','b','c'],current:true,fulfilled:true,startedAt:10,finishedAt:15};
 it('reports two monotonic endpoints and exact elapsed, independent of app gate',()=>{
  expect(nativeRosterTimingReceipt(a)).toMatchObject({state:'complete',startedAtMs:10,finishedAtMs:15,elapsedMs:5,requestedCount:3,publishedCount:3});
  expect(nativeRosterTimingReceipt({...a,mode:'direct'})).toMatchObject({state:'complete',mode:'direct',elapsedMs:5});
 });
 it.each([{current:false},{fulfilled:false},{published:['a','b']},{published:['a','c','b']},{requested:['a','a','c'],published:['a','a','c']},{startedAt:null},{finishedAt:null},{startedAt:NaN},{finishedAt:Infinity},{startedAt:16},{startedAt:-1},{requested:Array.from({length:12},(_,i)=>String(i)),published:Array.from({length:12},(_,i)=>String(i))}])('fails without fabricated elapsed or success timestamps %j',patch=>{
  const r=nativeRosterTimingReceipt({...a,...patch});
  expect(r.state).toBe('failed');expect(r).not.toHaveProperty('elapsedMs');expect(r).not.toHaveProperty('finishedAtMs');
 });
});
