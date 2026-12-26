import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import type {FloorplanDocument} from '../types';
import type {A3RecoveryOrdinaryCapture} from '../lib/exporters';
import {downloadBlob} from '../lib/exporters';
import {captureCanonicalDocument,recoverySha,type CapturedCanonical} from '../lib/a3RecoveryCanonicalSource';
import {isDiscardedOwnA3TimeoutCurrent,type DiscardedOwnA3TimeoutProof} from '../lib/planSvgAsync';
import {admitRecoveryRasterSource} from '../lib/a3RecoveryEligibility';
import type {RecoveryRasterInput} from '../lib/a3RecoveryRasterCore';
import {RecoveryTicketLifecycle,type RecoverySnapshot} from '../lib/a3RecoveryTicket';
import {runRecoveryWorker} from '../lib/a3RecoveryWorkerAction';
// Default OFF until the explicitly enabled isolated build passes payload and
// ordinary-success/no-startup gates. Not a user-configurable runtime override.
const CANDIDATE_ENABLED=import.meta.env.VITE_A3_RECOVERY_CANDIDATE==='1';
type Attempt={owner:object;epoch:number;doc:FloorplanDocument;levelId:string;stem:string;input?:RecoveryRasterInput;canonical?:CapturedCanonical;proof?:DiscardedOwnA3TimeoutProof};
type Offer={attempt:Attempt;snapshot:RecoverySnapshot;proof:DiscardedOwnA3TimeoutProof;ticket:RecoveryTicketLifecycle};
function useEnabledA3RecoveryOptin(doc:FloorplanDocument,levelId:string,stem:string){
 const live=useRef({doc,levelId,stem,epoch:0}),mounted=useRef(true),attempt=useRef<Attempt|null>(null),offer=useRef<Offer|null>(null),active=useRef<AbortController|null>(null);
 const [revision,setRevision]=useState(0);
 const refresh=()=>{if(mounted.current)setRevision(x=>x+1);};
 // Monotonic change even when Undo returns previously equal source.
 if(live.current.doc!==doc||live.current.levelId!==levelId||live.current.stem!==stem){
  live.current={doc,levelId,stem,epoch:live.current.epoch+1};
 }
 // Invalidate ownership synchronously during render, but cancel/dispose only
 // after commit; the live epoch prevents a late result from saving meanwhile.
 useLayoutEffect(()=>{
  if(attempt.current&&attempt.current.epoch!==live.current.epoch)attempt.current=null;
  if(offer.current&&offer.current.attempt.epoch!==live.current.epoch){offer.current.ticket.invalidateAction();offer.current=null;}
  active.current?.abort();active.current=null;
 },[doc,levelId,stem]);
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;attempt.current=null;offer.current?.ticket.close();offer.current=null;active.current?.abort();active.current=null;}},[]);
 const same=(a:Attempt)=>mounted.current&&live.current.epoch===a.epoch&&live.current.doc===a.doc&&live.current.levelId===a.levelId&&live.current.stem===a.stem;
 const invalidate=()=>{
  if(!attempt.current&&!offer.current&&!active.current)return;
  live.current={...live.current,epoch:live.current.epoch+1};attempt.current=null;offer.current?.ticket.invalidateAction();offer.current=null;active.current?.abort();active.current=null;refresh();
 };
 const begin=():{capture:A3RecoveryOrdinaryCapture;attempt:Attempt}|undefined=>{
  invalidate();
  const a:Attempt={owner:{},...live.current};attempt.current=a;
  const capture:A3RecoveryOrdinaryCapture={ownerInvocation:a.owner,captureSource:(input,canonical)=>{
   if(!same(a)||attempt.current!==a||input.document!==a.doc||input.options.levelId!==a.levelId)return;
   // Exact original normal input and canonical shape at dispatch, no reparse.
   a.input=input;a.canonical=canonical;
  },onDiscardedOwnTimeout:proof=>{if(same(a)&&attempt.current===a&&proof.ownerInvocation===a.owner)a.proof=proof;}};
  return {capture,attempt:a};
 };
 const currentSource=(a:Attempt)=>{
  if(!same(a)||!a.input||!a.canonical)return null;
  const raw=captureCanonicalDocument(a.doc);
  return raw&&raw.canonicalText===a.canonical.canonicalText&&raw.ownShapeText===a.canonical.ownShapeText?raw:null;
 };
 const finishOrdinary=async(a:Attempt)=>{
  if(attempt.current!==a)return;
  try{
   const proof=a.proof,input=a.input,captured=a.canonical;
   if(!proof||!input||!captured||!same(a)||!isDiscardedOwnA3TimeoutCurrent(proof)||!currentSource(a))return;
   admitRecoveryRasterSource(input);
   if(typeof Worker!=='function'||typeof OffscreenCanvas!=='function'||typeof CompressionStream!=='function'||typeof DecompressionStream!=='function'||typeof crypto?.subtle?.digest!=='function')return;
   const [canonicalSha256,ownShapeSha256]=await Promise.all([recoverySha(captured.canonicalText),recoverySha(captured.ownShapeText)]);
   if(attempt.current!==a||!currentSource(a)||!isDiscardedOwnA3TimeoutCurrent(proof))return;
   const snapshot:RecoverySnapshot={owner:a.doc,liveEpoch:a.epoch,canonicalText:captured.canonicalText,canonicalSha256,ownShapeSha256,
    optionsText:JSON.stringify(input.options),lineageText:JSON.stringify([input.creationDate,input.metadata]),levelId:a.levelId,sourceShapeVerified:true,profile:'a3-jis-plan',
    visibleOrPersistedUnderlay:false,rectangularVerified:true,explicitCurrentLevelVerified:true,capabilitiesVerified:true,payloadBudgetVerified:true,
    rasterWidth:3360,rasterHeight:2376,pageWidthMm:420,pageHeightMm:297,encodedPngCap:8*1024*1024};
   const ticket=new RecoveryTicketLifecycle();
   if(!ticket.begin(snapshot,{ownerInvocation:a.owner,client:proof.client,requestId:proof.requestId,requestKind:'a3-pdf',ordinary:true,timeoutMs:15000})
    ||!ticket.normalFailure({ownerInvocation:a.owner,client:proof.client,triggerRequestId:proof.requestId,triggerRequestKind:proof.requestKind,cause:'own-timer',timeoutMs:proof.timeoutMs,terminated:proof.terminateReturned,discarded:proof.discarded,collateralPending:proof.collateralPending,replacementOrdinaryClient:false},snapshot))return;
   offer.current={attempt:a,snapshot,proof,ticket};refresh();
  }catch{/* ordinary error remains visible; no recovery on ambiguous source */}
  finally{if(attempt.current===a)attempt.current=null;}
 };
 const claim=():null|(()=>Promise<string>)=>{
  const o=offer.current;if(!o||!currentSource(o.attempt)||!isDiscardedOwnA3TimeoutCurrent(o.proof)){invalidate();return null;}
  const input=o.attempt.input!;
  if(JSON.stringify(input.options)!==o.snapshot.optionsText||JSON.stringify([input.creationDate,input.metadata])!==o.snapshot.lineageText){invalidate();return null;}
  const ctl=new AbortController(),execution=o.ticket.claimExplicit(o.snapshot,()=>ctl.abort());if(!execution)return null;
  offer.current=null;active.current=ctl;refresh();
  const valid=()=>!ctl.signal.aborted&&!!currentSource(o.attempt)&&isDiscardedOwnA3TimeoutCurrent(o.proof)&&o.ticket.canContinue(execution.token,o.snapshot)
    &&JSON.stringify(input.options)===o.snapshot.optionsText&&JSON.stringify([input.creationDate,input.metadata])===o.snapshot.lineageText;
  return async()=>{
   try{
    if(!valid())throw Error('対象変更のため別経路を中止しました。');
    const r=await runRecoveryWorker({id:1,input,canonicalSha256:o.snapshot.canonicalSha256,ownShapeSha256:o.snapshot.ownShapeSha256,optionsText:o.snapshot.optionsText,lineageText:o.snapshot.lineageText},ctl.signal,async()=>{
      const module=await import('../lib/a3RecoveryWorkerFactory');
      if(!valid())throw Error('stale');
      return module.createRecoveryWorker();
    });
    if(!r.ok||!valid())throw Error('別経路での書き出しができませんでした。');
    // Contract verification from independent worker, not a claim of byte
    // comparison against an ungenerated failed ordinary PDF for arbitrary source.
    if(!o.ticket.completeSuccess(execution.token,o.snapshot,true,r.workerTerminated))throw Error('別経路での書き出しを中止しました。');
    downloadBlob(new Blob([r.buffer],{type:'application/pdf'}),o.attempt.stem+'_A3_recovery.pdf');
    return '別経路でA3 PDFを保存しました（試作・規格適合未認証）';
   }finally{o.ticket.failRecovery(execution.token);if(active.current===ctl)active.current=null;}
  };
 };
 // Rev is only for offer presentation, never document state.
 void revision;
 return {begin,finishOrdinary,invalidate,claim,visible:!!offer.current&&same(offer.current.attempt)&&isDiscardedOwnA3TimeoutCurrent(offer.current.proof)};
}

// The whole enabled hook (including its dynamic Worker factory import) is
// unreachable in the default build. Select a module-level implementation,
// never conditionally call hooks inside a component render.
const disabledRecovery:ReturnType<typeof useEnabledA3RecoveryOptin>=Object.freeze({
 begin:()=>undefined,finishOrdinary:async()=>{},invalidate:()=>{},claim:()=>null,visible:false,
});
function useDisabledA3RecoveryOptin():ReturnType<typeof useEnabledA3RecoveryOptin>{return disabledRecovery;}
export const useA3RecoveryOptin:typeof useEnabledA3RecoveryOptin=
 CANDIDATE_ENABLED?useEnabledA3RecoveryOptin:useDisabledA3RecoveryOptin;
