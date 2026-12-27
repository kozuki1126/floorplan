import {describe,it,expect,vi} from 'vitest';
import {makeDocument} from './storage';
import {createDefaultProject} from '../data/templates';
import {openingInputReady,type OpeningInput} from './architecturalOpeningNativeAction';
import {performOpeningMarkNativeAction,runOpeningMarkWorker,type OpeningMarkWorkerLike} from './architecturalOpeningMarkNativeAction';
import {OPENING_MARK_NATIVE_PROFILE,OPENING_MARK_NATIVE_TIMEOUT_MS,type OpeningMarkWorkerResult} from './architecturalOpeningMarkWorkerProtocol';
const make=()=>{const doc=makeDocument(createDefaultProject('retail'),[],[],[]);return {document:doc,activeLevelId:doc.levels[0]!.id,filenameStem:'test'};};
const success=(i:OpeningInput):OpeningMarkWorkerResult=>({ok:true,profile:OPENING_MARK_NATIVE_PROFILE,projectId:i.document.project.id,levelId:i.activeLevelId,revision:i.document.updatedAt,rowCount:3,markCount:3,scale:50,fileId:'A'.repeat(32),buffer:new TextEncoder().encode('%PDF-test').buffer});
function fake(reply?:OpeningMarkWorkerResult):OpeningMarkWorkerLike{
 const w:OpeningMarkWorkerLike={onmessage:null,onerror:null,onmessageerror:null,postMessage:vi.fn(()=>{if(reply)queueMicrotask(()=>w.onmessage?.({data:reply}as MessageEvent<OpeningMarkWorkerResult>));}),terminate:vi.fn()};return w;
}
const req=(i:OpeningInput)=>({kind:'opening-marks-native' as const,document:i.document,levelId:i.activeLevelId,fontRaw:new ArrayBuffer(4)});
describe('separate explicit opening mark PDF worker/action',()=>{
 it('exact source snapshot once, transfer raw pack, success save separate filename, no document mutation',async()=>{
  const i=make(),before=JSON.stringify(i.document),w=fake(success(i)),save=vi.fn(),ctl=new AbortController();
  expect(openingInputReady(i)).toBe(true);
  const r=await performOpeningMarkNativeAction({expected:i,getLive:()=>i,signal:ctl.signal,loadFont:async()=>new ArrayBuffer(4),makeWorker:async()=>w,save});
  expect(r).toEqual({ok:true,rows:3,marks:3,scale:50});expect(w.terminate).toHaveBeenCalledTimes(1);expect(w.postMessage).toHaveBeenCalledTimes(1);
  const [message,transfer]=vi.mocked(w.postMessage).mock.calls[0]!;expect(message.document).not.toBe(i.document);expect(message.document).toEqual(i.document);expect(transfer).toEqual([message.fontRaw]);
  expect(save).toHaveBeenCalledWith(expect.any(Blob),'test_A3_opening_marks_searchable_preview.pdf');expect(JSON.stringify(i.document)).toBe(before);
 });
 it('source changes during font read or worker creation fail closed before request',async()=>{
  const i=make(),save=vi.fn(),w=fake(success(i));let live:OpeningInput|null=i;
  const a=await performOpeningMarkNativeAction({expected:i,getLive:()=>live,signal:new AbortController().signal,loadFont:async()=>{live={...i,activeLevelId:'other'};return new ArrayBuffer(4)},makeWorker:async()=>w,save});
  expect(a).toEqual({ok:false,reason:'selection-changed'});expect(w.postMessage).not.toHaveBeenCalled();
  live=i;
  const b=await performOpeningMarkNativeAction({expected:i,getLive:()=>live,signal:new AbortController().signal,loadFont:async()=>new ArrayBuffer(4),makeWorker:async()=>{live=null;return w},save});
  expect(b).toEqual({ok:false,reason:'selection-changed'});expect(w.terminate).toHaveBeenCalledTimes(1);expect(save).not.toHaveBeenCalled();
 });
 it('abort in-flight terminates worker, no save and ignores late reply',async()=>{
  const i=make(),save=vi.fn(),w=fake(),ctl=new AbortController();
  const p=performOpeningMarkNativeAction({expected:i,getLive:()=>i,signal:ctl.signal,loadFont:async()=>new ArrayBuffer(4),makeWorker:async()=>w,save});
  await vi.waitFor(()=>expect(w.postMessage).toHaveBeenCalledTimes(1));
  ctl.abort();expect(await p).toEqual({ok:false,reason:'selection-changed'});expect(w.terminate).toHaveBeenCalledTimes(1);expect(w.onmessage).toBeNull();expect(save).not.toHaveBeenCalled();
 });
 it('worker timeout same fixed public 15s default and one termination, no sync fallback',async()=>{
  expect(OPENING_MARK_NATIVE_TIMEOUT_MS).toBe(15000);vi.useFakeTimers();
  try{const w=fake(),p=runOpeningMarkWorker(w,req(make()),new AbortController().signal);await vi.advanceTimersByTimeAsync(15000);expect(await p).toEqual({ok:false,reason:'worker-timeout'});expect(w.terminate).toHaveBeenCalledTimes(1);}finally{vi.useRealTimers()}
 });
 it('bad scope, malformed PDF, partial source failure never save',async()=>{
  const i=make(),save=vi.fn();
  const results=[{...success(i),levelId:'other'}, {...success(i),buffer:new Uint8Array([1,2,3]).buffer},{...success(i),profile:'architectural-A3-opening-schedule-native-v2-all-single-line'},{...success(i),markCount:2},{...success(i),rowCount:0},{...success(i),revision:'other'},{...success(i),projectId:'other'},{...success(i),fileId:'bad'},{...success(i),scale:200},{ok:false,reason:'wrapped or altered row HOLD'},{ok:false,reason:null}] as unknown as OpeningMarkWorkerResult[];
  for(const r of results){const w=fake(r),a=await performOpeningMarkNativeAction({expected:i,getLive:()=>i,signal:new AbortController().signal,loadFont:async()=>new ArrayBuffer(4),makeWorker:async()=>w,save});expect(a.ok).toBe(false);expect(w.terminate).toHaveBeenCalledTimes(1);}
  expect(save).not.toHaveBeenCalled();
 });
 it('same-reference edit without revision change is still stale exact snapshot',async()=>{
  const i=make(),save=vi.fn(),w=fake(success(i));
  const a=await performOpeningMarkNativeAction({expected:i,getLive:()=>i,signal:new AbortController().signal,loadFont:async()=>{i.document.project.name+='変更';return new ArrayBuffer(4)},makeWorker:async()=>w,save});
  expect(a).toEqual({ok:false,reason:'selection-changed'});expect(w.postMessage).not.toHaveBeenCalled();expect(save).not.toHaveBeenCalled();
 });

 it('font/worker request or save errors never silently fall back to AOP2',async()=>{
  const i=make(),save=vi.fn(),w=fake(success(i)),deps={expected:i,getLive:()=>i,signal:new AbortController().signal,loadFont:async()=>new ArrayBuffer(4),makeWorker:async()=>w,save};
  expect(await performOpeningMarkNativeAction({...deps,loadFont:async()=>{throw Error('font')}})).toEqual({ok:false,reason:'font-hold'});
  expect(await performOpeningMarkNativeAction({...deps,makeWorker:async()=>{throw Error('worker')}})).toEqual({ok:false,reason:'worker-unavailable'});
  expect(save).not.toHaveBeenCalled();
  vi.mocked(w.postMessage).mockImplementationOnce(()=>{throw Error('request')});
  expect(await performOpeningMarkNativeAction(deps)).toEqual({ok:false,reason:'worker-request'});
  expect(w.terminate).toHaveBeenCalledTimes(1);expect(save).not.toHaveBeenCalled();
  const good=fake(success(i));expect(await performOpeningMarkNativeAction({...deps,makeWorker:async()=>good,save:()=>{throw Error('save')}})).toEqual({ok:false,reason:'save-hold'});
  expect(good.terminate).toHaveBeenCalledTimes(1);
 });
 it('source changed after reply cannot write even when PDF is valid',async()=>{
  const i=make(),save=vi.fn(),w=fake(),ctl=new AbortController();let live:OpeningInput|null=i;
  const p=performOpeningMarkNativeAction({expected:i,getLive:()=>live,signal:ctl.signal,loadFont:async()=>new ArrayBuffer(4),makeWorker:async()=>w,save});
  await vi.waitFor(()=>expect(w.postMessage).toHaveBeenCalledTimes(1));
  live=null;w.onmessage?.({data:success(i)}as MessageEvent<OpeningMarkWorkerResult>);
  expect(await p).toEqual({ok:false,reason:'selection-changed'});expect(w.terminate).toHaveBeenCalledTimes(1);expect(save).not.toHaveBeenCalled();
 });
});
