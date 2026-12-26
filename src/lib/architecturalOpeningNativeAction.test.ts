import {describe,it,expect,vi} from 'vitest';
import {makeDocument} from './storage';
import {createDefaultProject} from '../data/templates';
import {performOpeningNativeAction,runOpeningWorker,openingInputReady,type OpeningInput,type OpeningWorkerLike} from './architecturalOpeningNativeAction';
import {OPENING_NATIVE_PROFILE,OPENING_NATIVE_TIMEOUT_MS,type OpeningWorkerResult} from './architecturalOpeningWorkerProtocol';
const make=()=>{const doc=makeDocument(createDefaultProject('retail'),[],[],[]);return {document:doc,activeLevelId:doc.levels[0]!.id,filenameStem:'test'};};
const success=(i:OpeningInput):OpeningWorkerResult=>({ok:true,profile:OPENING_NATIVE_PROFILE,projectId:i.document.project.id,levelId:i.activeLevelId,revision:i.document.updatedAt,rowCount:3,scale:50,fileId:'A'.repeat(32),buffer:new TextEncoder().encode('%PDF-test').buffer});
function fake(reply?:OpeningWorkerResult):OpeningWorkerLike{
 const w:OpeningWorkerLike={onmessage:null,onerror:null,onmessageerror:null,postMessage:vi.fn(()=>{if(reply)queueMicrotask(()=>w.onmessage?.({data:reply}as MessageEvent<OpeningWorkerResult>));}),terminate:vi.fn()};return w;
}
const req=(i:OpeningInput)=>({kind:'opening-native' as const,document:i.document,levelId:i.activeLevelId,fontRaw:new ArrayBuffer(4)});
describe('separate explicit opening PDF worker/action',()=>{
 it('exact source snapshot once, transfer raw pack, success save separate filename, no document mutation',async()=>{
  const i=make(),before=JSON.stringify(i.document),w=fake(success(i)),save=vi.fn(),ctl=new AbortController();
  expect(openingInputReady(i)).toBe(true);
  const r=await performOpeningNativeAction({expected:i,getLive:()=>i,signal:ctl.signal,loadFont:async()=>new ArrayBuffer(4),makeWorker:async()=>w,save});
  expect(r).toEqual({ok:true,rows:3,scale:50});expect(w.terminate).toHaveBeenCalledTimes(1);expect(w.postMessage).toHaveBeenCalledTimes(1);
  const [message,transfer]=vi.mocked(w.postMessage).mock.calls[0]!;expect(message.document).not.toBe(i.document);expect(message.document).toEqual(i.document);expect(transfer).toEqual([message.fontRaw]);
  expect(save).toHaveBeenCalledWith(expect.any(Blob),'test_A3_openings_searchable_preview.pdf');expect(JSON.stringify(i.document)).toBe(before);
 });
 it('source changes during font read or worker creation fail closed before request',async()=>{
  const i=make(),save=vi.fn(),w=fake(success(i));let live:OpeningInput|null=i;
  const a=await performOpeningNativeAction({expected:i,getLive:()=>live,signal:new AbortController().signal,loadFont:async()=>{live={...i,activeLevelId:'other'};return new ArrayBuffer(4)},makeWorker:async()=>w,save});
  expect(a).toEqual({ok:false,reason:'selection-changed'});expect(w.postMessage).not.toHaveBeenCalled();
  live=i;
  const b=await performOpeningNativeAction({expected:i,getLive:()=>live,signal:new AbortController().signal,loadFont:async()=>new ArrayBuffer(4),makeWorker:async()=>{live=null;return w},save});
  expect(b).toEqual({ok:false,reason:'selection-changed'});expect(w.terminate).toHaveBeenCalledTimes(1);expect(save).not.toHaveBeenCalled();
 });
 it('abort in-flight terminates worker, no save and ignores late reply',async()=>{
  const i=make(),save=vi.fn(),w=fake(),ctl=new AbortController();
  const p=performOpeningNativeAction({expected:i,getLive:()=>i,signal:ctl.signal,loadFont:async()=>new ArrayBuffer(4),makeWorker:async()=>w,save});
  await vi.waitFor(()=>expect(w.postMessage).toHaveBeenCalledTimes(1));
  ctl.abort();expect(await p).toEqual({ok:false,reason:'selection-changed'});expect(w.terminate).toHaveBeenCalledTimes(1);expect(w.onmessage).toBeNull();expect(save).not.toHaveBeenCalled();
 });
 it('worker timeout same fixed public 15s default and one termination, no sync fallback',async()=>{
  expect(OPENING_NATIVE_TIMEOUT_MS).toBe(15000);vi.useFakeTimers();
  try{const w=fake(),p=runOpeningWorker(w,req(make()),new AbortController().signal);await vi.advanceTimersByTimeAsync(15000);expect(await p).toEqual({ok:false,reason:'worker-timeout'});expect(w.terminate).toHaveBeenCalledTimes(1);}finally{vi.useRealTimers()}
 });
 it('bad scope, malformed PDF, partial source failure never save',async()=>{
  const i=make(),save=vi.fn();
  const results=[{...success(i),levelId:'other'}, {...success(i),buffer:new Uint8Array([1,2,3]).buffer},{ok:false,reason:'wrapped or altered row HOLD'}] as OpeningWorkerResult[];
  for(const r of results){const w=fake(r),a=await performOpeningNativeAction({expected:i,getLive:()=>i,signal:new AbortController().signal,loadFont:async()=>new ArrayBuffer(4),makeWorker:async()=>w,save});expect(a.ok).toBe(false);expect(w.terminate).toHaveBeenCalledTimes(1);}
  expect(save).not.toHaveBeenCalled();
 });
 it('same-reference edit without revision change is still stale exact snapshot',async()=>{
  const i=make(),save=vi.fn(),w=fake(success(i));
  const a=await performOpeningNativeAction({expected:i,getLive:()=>i,signal:new AbortController().signal,loadFont:async()=>{i.document.project.name+='変更';return new ArrayBuffer(4)},makeWorker:async()=>w,save});
  expect(a).toEqual({ok:false,reason:'selection-changed'});expect(w.postMessage).not.toHaveBeenCalled();expect(save).not.toHaveBeenCalled();
 });
});
