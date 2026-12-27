import type {FloorplanDocument} from '../types';
import {openingInputReady,type OpeningInput} from './architecturalOpeningNativeAction';
import {OPENING_MARK_NATIVE_PROFILE,OPENING_MARK_NATIVE_TIMEOUT_MS,type OpeningMarkWorkerRequest,type OpeningMarkWorkerResult} from './architecturalOpeningMarkWorkerProtocol';
export type OpeningMarkActionResult={ok:true;rows:number;marks:number;scale:50|100}|{ok:false;reason:string};
export interface OpeningMarkWorkerLike{
 onmessage:((e:MessageEvent<OpeningMarkWorkerResult>)=>void)|null;onerror:((e:ErrorEvent)=>void)|null;onmessageerror:((e:MessageEvent<unknown>)=>void)|null;
 postMessage:(message:OpeningMarkWorkerRequest,transfer:Transferable[])=>void;terminate:()=>void;
}
/** One worker per explicit request, exactly one terminal reply; no sync fallback. */
export function runOpeningMarkWorker(worker:OpeningMarkWorkerLike,request:OpeningMarkWorkerRequest,signal:AbortSignal,timeoutMs=OPENING_MARK_NATIVE_TIMEOUT_MS):Promise<OpeningMarkWorkerResult>{
 return new Promise(resolve=>{
  let done=false;
  const finish=(r:OpeningMarkWorkerResult)=>{if(done)return;done=true;clearTimeout(timer);signal.removeEventListener('abort',cancel);worker.onmessage=null;worker.onerror=null;worker.onmessageerror=null;worker.terminate();resolve(r);};
  const cancel=()=>finish({ok:false,reason:'selection-changed'});const timer=setTimeout(()=>finish({ok:false,reason:'worker-timeout'}),timeoutMs);
  worker.onmessage=e=>finish(e.data&&typeof e.data==='object'&&(e.data.ok===true||e.data.ok===false&&typeof e.data.reason==='string'&&e.data.reason.length>0)?e.data:{ok:false,reason:'worker-response'});worker.onerror=()=>finish({ok:false,reason:'worker-error'});worker.onmessageerror=()=>finish({ok:false,reason:'worker-response'});
  signal.addEventListener('abort',cancel,{once:true});
  if(signal.aborted){cancel();return}
  try{worker.postMessage(request,[request.fontRaw]);}catch{finish({ok:false,reason:'worker-request'});}
 });
}
/** Fresh exact scope checked after each await. No ordinary export mutation. */
export async function performOpeningMarkNativeAction(deps:{expected:OpeningInput;getLive:()=>OpeningInput|null;signal:AbortSignal;loadFont:()=>Promise<ArrayBuffer>;makeWorker:()=>Promise<OpeningMarkWorkerLike>;save:(blob:Blob,filename:string)=>void}):Promise<OpeningMarkActionResult>{
 const i=deps.expected,signal=deps.signal;
 if(!openingInputReady(i)||signal.aborted)return {ok:false,reason:'selection-changed'};
 let snapshot:string;
 try{snapshot=JSON.stringify(i.document);}catch{return {ok:false,reason:'source-invalid'}}
 const same=()=>{try{const v=deps.getLive();return !signal.aborted&&!!v&&v.activeLevelId===i.activeLevelId&&v.filenameStem===i.filenameStem&&v.document.project.id===i.document.project.id&&v.document.updatedAt===i.document.updatedAt&&JSON.stringify(v.document)===snapshot;}catch{return false}};
 if(!same())return {ok:false,reason:'selection-changed'};
 let fontRaw:ArrayBuffer;
 try{fontRaw=await deps.loadFont();}catch{return {ok:false,reason:signal.aborted?'selection-changed':'font-hold'}}
 if(!same())return {ok:false,reason:'selection-changed'};
 let worker:OpeningMarkWorkerLike;
 try{worker=await deps.makeWorker();}catch{return {ok:false,reason:'worker-unavailable'}}
 if(!same()){worker.terminate();return {ok:false,reason:'selection-changed'}}
 const result=await runOpeningMarkWorker(worker,{kind:'opening-marks-native',document:JSON.parse(snapshot) as FloorplanDocument,levelId:i.activeLevelId,fontRaw},signal);
 if(!same())return {ok:false,reason:'selection-changed'};
 if(!result.ok)return result;
 const b=result.buffer,head=b instanceof ArrayBuffer?new Uint8Array(b,0,Math.min(5,b.byteLength)):null;
 if(result.profile!==OPENING_MARK_NATIVE_PROFILE||result.projectId!==i.document.project.id||result.levelId!==i.activeLevelId||result.revision!==i.document.updatedAt||!Number.isInteger(result.rowCount)||result.rowCount<1||result.rowCount>12||!Number.isInteger(result.markCount)||result.markCount!==result.rowCount||(result.scale!==50&&result.scale!==100)||typeof result.fileId!=='string'||!(/^[0-9A-F]{32}$/.test(result.fileId))||!(b instanceof ArrayBuffer)||b.byteLength>10*1024*1024||!head||String.fromCharCode(...head)!=='%PDF-')return {ok:false,reason:'worker-response'};
 if(!same())return {ok:false,reason:'selection-changed'};
 try{deps.save(new Blob([b],{type:'application/pdf'}),i.filenameStem+'_A3_opening_marks_searchable_preview.pdf');}catch{return {ok:false,reason:'save-hold'}}
 return {ok:true,rows:result.rowCount,marks:result.markCount,scale:result.scale};
}
