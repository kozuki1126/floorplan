import {describe,it,expect,vi,afterEach} from 'vitest';
import {runRecoveryWorker,type RecoveryWorkerLike} from './a3RecoveryWorkerAction';
import type {RecoveryWorkerRequest,RecoveryWorkerResponse} from './a3RecoveryWorkerProtocol';
class Fake implements RecoveryWorkerLike{
 onmessage:Worker['onmessage']=null;onerror:Worker['onerror']=null;onmessageerror:Worker['onmessageerror']=null;
 postMessage=vi.fn();terminate=vi.fn();
 respond(data:RecoveryWorkerResponse){const cb=this.onmessage as ((event:MessageEvent)=>void)|null;cb?.({data} as MessageEvent);}
}
const q={id:1,canonicalSha256:'a'.repeat(64),ownShapeSha256:'b'.repeat(64),optionsText:'opt',lineageText:'lineage',input:{}} as RecoveryWorkerRequest;
afterEach(()=>vi.useRealTimers());
describe('one explicit isolated recovery action',()=>{
 it('abort during dynamic creation ends, late worker is terminated without posting',async()=>{const ctl=new AbortController(),w=new Fake();let release:(x:Fake)=>void=()=>{};const p=runRecoveryWorker(q,ctl.signal,()=>new Promise(resolve=>{release=resolve}));ctl.abort();expect(await p).toEqual({ok:false,reason:'stale'});release(w);await Promise.resolve();expect(w.terminate).toHaveBeenCalledOnce();expect(w.postMessage).not.toHaveBeenCalled();});
 it('timer includes factory wait, 14999 no terminal then natural15000',async()=>{vi.useFakeTimers();const ctl=new AbortController(),w=new Fake();let release:(x:Fake)=>void=()=>{};const p=runRecoveryWorker(q,ctl.signal,()=>new Promise(resolve=>{release=resolve}));await vi.advanceTimersByTimeAsync(14999);expect(w.terminate).not.toHaveBeenCalled();await vi.advanceTimersByTimeAsync(1);expect(await p).toEqual({ok:false,reason:'timeout'});release(w);await Promise.resolve();expect(w.terminate).toHaveBeenCalledOnce();expect(w.postMessage).not.toHaveBeenCalled();});
 it('one post, wrong metadata result closed no PDF; stale/late response cannot repeat',async()=>{const ctl=new AbortController(),w=new Fake(),p=runRecoveryWorker(q,ctl.signal,async()=>w);await Promise.resolve();expect(w.postMessage).toHaveBeenCalledOnce();w.respond({id:1,ok:true,canonicalSha256:q.canonicalSha256,ownShapeSha256:q.ownShapeSha256,optionsText:q.optionsText,lineageText:'changed',result:{}} as RecoveryWorkerResponse);expect(await p).toEqual({ok:false,reason:'invalid-result'});expect(w.terminate).toHaveBeenCalledOnce();expect(w.onmessage).toBeNull();});
});
