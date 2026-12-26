/// <reference lib="webworker" />
import {captureCanonicalDocument,recoverySha} from './a3RecoveryCanonicalSource';
import {buildRecoveryPngPdf} from './a3RecoveryRasterCore';
import type {RecoveryWorkerRequest,RecoveryWorkerResponse} from './a3RecoveryWorkerProtocol';
const scope=self as unknown as DedicatedWorkerGlobalScope;let used=false;
scope.onmessage=async(e:MessageEvent<RecoveryWorkerRequest>)=>{
 if(used)return;used=true;
 try{
  const q=e.data;
  const source=captureCanonicalDocument(q.input.document);
  if(q.id!==1||!source||await recoverySha(source.canonicalText)!==q.canonicalSha256||await recoverySha(source.ownShapeText)!==q.ownShapeSha256
    ||JSON.stringify(q.input.options)!==q.optionsText||JSON.stringify([q.input.creationDate,q.input.metadata])!==q.lineageText)throw Error('snapshot mismatch');
  const result=await buildRecoveryPngPdf(q.input);
  scope.postMessage({id:1,ok:true,result,canonicalSha256:q.canonicalSha256,ownShapeSha256:q.ownShapeSha256,optionsText:q.optionsText,lineageText:q.lineageText} satisfies RecoveryWorkerResponse,[result.pdf]);
 }catch(e){scope.postMessage({id:1,ok:false,reason:e instanceof Error?e.message:String(e)} satisfies RecoveryWorkerResponse);}
};
