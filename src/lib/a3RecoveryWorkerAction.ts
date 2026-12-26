import type {RecoveryWorkerRequest,RecoveryWorkerResponse} from './a3RecoveryWorkerProtocol';
import {RECOVERY_TIMEOUT_MS} from './a3RecoveryTicket';
export type RecoveryWorkerLike=Pick<Worker,'postMessage'|'terminate'|'onmessage'|'onerror'|'onmessageerror'>;
export type RecoveryActionResult={ok:true;buffer:ArrayBuffer;workerTerminated:true}|{ok:false;reason:string};
const digest=async(b:ArrayBuffer)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),v=>v.toString(16).padStart(2,'0')).join('');
/** Starts timer at explicit claim BEFORE dynamic import/worker creation. */
export function runRecoveryWorker(q:RecoveryWorkerRequest,signal:AbortSignal,create:()=>Promise<RecoveryWorkerLike>):Promise<RecoveryActionResult>{
 return new Promise(resolve=>{
  let done=false,received=false,worker:RecoveryWorkerLike|null=null;
  const finish=(r:RecoveryActionResult)=>{
   if(done)return;done=true;clearTimeout(timer);signal.removeEventListener('abort',cancel);
   if(worker){worker.onmessage=null;worker.onerror=null;worker.onmessageerror=null;try{worker.terminate()}catch{resolve({ok:false,reason:'worker-terminate'});return;}}
   resolve(r);
  };
  const cancel=()=>finish({ok:false,reason:'stale'});
  const timer=setTimeout(()=>finish({ok:false,reason:'timeout'}),RECOVERY_TIMEOUT_MS);
  signal.addEventListener('abort',cancel,{once:true});
  if(signal.aborted){cancel();return;}
  void(async()=>{
   try{
    const made=await create();if(done||signal.aborted){made.terminate();cancel();return;}worker=made;
    worker.onerror=()=>finish({ok:false,reason:'worker-error'});worker.onmessageerror=()=>finish({ok:false,reason:'worker-clone'});
    worker.onmessage=async(e:MessageEvent<RecoveryWorkerResponse>)=>{
     if(done||received)return;received=true;
     try{
      const p=e.data;if(!p||p.id!==1||p.ok!==true){finish({ok:false,reason:typeof p?.ok==='boolean'&&!p.ok?p.reason:'worker-response'});return;}
      const result=p.result,b=result.pdf;
      if(p.canonicalSha256!==q.canonicalSha256||p.ownShapeSha256!==q.ownShapeSha256||p.optionsText!==q.optionsText||p.lineageText!==q.lineageText
       ||result.width!==3360||result.height!==2376||result.physicalWidthMm!==420||result.physicalHeightMm!==297||(result.scale!==50&&result.scale!==100)
       ||!(b instanceof ArrayBuffer)||b.byteLength<5||b.byteLength>10*1024*1024||String.fromCharCode(...new Uint8Array(b,0,5))!=='%PDF-'
       ||!(/^[a-f0-9]{64}$/.test(result.sourceSvgSha256))||!(/^[a-f0-9]{64}$/.test(result.rgbSha256))||!(/^[a-f0-9]{64}$/.test(result.flateSha256))
       ||await digest(b)!==result.pdfSha256){finish({ok:false,reason:'invalid-result'});return;}
      if(!signal.aborted)finish({ok:true,buffer:b,workerTerminated:true});else cancel();
     }catch{finish({ok:false,reason:'worker-response'});}
    };
    worker.postMessage(q);
   }catch{finish({ok:false,reason:'worker-unavailable'});}
  })();
 });
}
