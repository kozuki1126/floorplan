import type {FloorplanDocument} from '../types';
import {OPENING_NATIVE_PROFILE,OPENING_NATIVE_TIMEOUT_MS,type OpeningWorkerRequest,type OpeningWorkerResult} from './architecturalOpeningWorkerProtocol';
export type OpeningInput={document:FloorplanDocument;activeLevelId:string;filenameStem:string};
export type OpeningActionResult={ok:true;rows:number;scale:50|100}|{ok:false;reason:string};
export interface OpeningWorkerLike{
 onmessage:((e:MessageEvent<OpeningWorkerResult>)=>void)|null;onerror:((e:ErrorEvent)=>void)|null;onmessageerror:((e:MessageEvent<unknown>)=>void)|null;
 postMessage:(message:OpeningWorkerRequest,transfer:Transferable[])=>void;terminate:()=>void;
}
/** One worker per explicit request, exactly one terminal reply; no sync fallback. */
export function runOpeningWorker(worker:OpeningWorkerLike,request:OpeningWorkerRequest,signal:AbortSignal,timeoutMs=OPENING_NATIVE_TIMEOUT_MS):Promise<OpeningWorkerResult>{
 return new Promise(resolve=>{
  let done=false;
  const finish=(r:OpeningWorkerResult)=>{if(done)return;done=true;clearTimeout(timer);signal.removeEventListener('abort',cancel);worker.onmessage=null;worker.onerror=null;worker.onmessageerror=null;worker.terminate();resolve(r);};
  const cancel=()=>finish({ok:false,reason:'selection-changed'});const timer=setTimeout(()=>finish({ok:false,reason:'worker-timeout'}),timeoutMs);
  worker.onmessage=e=>finish(e.data&&typeof e.data==='object'&&typeof e.data.ok==='boolean'?e.data:{ok:false,reason:'worker-response'});worker.onerror=()=>finish({ok:false,reason:'worker-error'});worker.onmessageerror=()=>finish({ok:false,reason:'worker-response'});
  signal.addEventListener('abort',cancel,{once:true});
  if(signal.aborted){cancel();return}
  try{worker.postMessage(request,[request.fontRaw]);}catch{finish({ok:false,reason:'worker-request'});}
 });
}
export function openingInputReady(i:OpeningInput){return !!i.activeLevelId&&i.document.levels.filter(l=>l.id===i.activeLevelId).length===1&&!!i.filenameStem;}
/** Fresh exact scope checked after each await. No ordinary export mutation. */
export async function performOpeningNativeAction(deps:{expected:OpeningInput;getLive:()=>OpeningInput|null;signal:AbortSignal;loadFont:()=>Promise<ArrayBuffer>;makeWorker:()=>Promise<OpeningWorkerLike>;save:(blob:Blob,filename:string)=>void}):Promise<OpeningActionResult>{
 const i=deps.expected,signal=deps.signal;
 if(!openingInputReady(i)||signal.aborted)return {ok:false,reason:'selection-changed'};
 let snapshot:string;
 try{snapshot=JSON.stringify(i.document);}catch{return {ok:false,reason:'source-invalid'}}
 const same=()=>{try{const v=deps.getLive();return !signal.aborted&&!!v&&v.activeLevelId===i.activeLevelId&&v.filenameStem===i.filenameStem&&v.document.project.id===i.document.project.id&&v.document.updatedAt===i.document.updatedAt&&JSON.stringify(v.document)===snapshot;}catch{return false}};
 if(!same())return {ok:false,reason:'selection-changed'};
 let fontRaw:ArrayBuffer;
 try{fontRaw=await deps.loadFont();}catch{return {ok:false,reason:signal.aborted?'selection-changed':'font-hold'}}
 if(!same())return {ok:false,reason:'selection-changed'};
 let worker:OpeningWorkerLike;
 try{worker=await deps.makeWorker();}catch{return {ok:false,reason:'worker-unavailable'}}
 if(!same()){worker.terminate();return {ok:false,reason:'selection-changed'}}
 const result=await runOpeningWorker(worker,{kind:'opening-native',document:JSON.parse(snapshot) as FloorplanDocument,levelId:i.activeLevelId,fontRaw},signal);
 if(!same())return {ok:false,reason:'selection-changed'};
 if(!result.ok)return result;
 const b=result.buffer,head=b instanceof ArrayBuffer?new Uint8Array(b,0,Math.min(5,b.byteLength)):null;
 if(result.profile!==OPENING_NATIVE_PROFILE||result.projectId!==i.document.project.id||result.levelId!==i.activeLevelId||result.revision!==i.document.updatedAt||!Number.isInteger(result.rowCount)||result.rowCount<1||result.rowCount>12||(result.scale!==50&&result.scale!==100)||!(/^[0-9A-F]{32}$/.test(result.fileId))||!(b instanceof ArrayBuffer)||b.byteLength>10*1024*1024||!head||String.fromCharCode(...head)!=='%PDF-')return {ok:false,reason:'worker-response'};
 try{deps.save(new Blob([b],{type:'application/pdf'}),i.filenameStem+'_A3_openings_searchable_preview.pdf');}catch{return {ok:false,reason:'save-hold'}}
 return {ok:true,rows:result.rowCount,scale:result.scale};
}
