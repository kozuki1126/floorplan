/** Detached pure capability/lifecycle proposal. No ordinary worker/UI imports.
 * Trusted future adapter must derive own timer evidence from the actual client,
 * not error strings, telemetry events or untrusted caller data.
 */
export const RECOVERY_TIMEOUT_MS=15_000 as const;
export const RECOVERY_CANONICAL_CAP=2*1024*1024;
export const RECOVERY_PNG_CAP=8*1024*1024;
export interface RecoverySnapshot {
 readonly owner:object; // exact immutable document/history ownership, not project ID
 readonly liveEpoch:number; // monotonic UI generation; returning same document never resets
 readonly canonicalText:string;
 readonly canonicalSha256:string; // performed and verified by future trusted capture adapter
 readonly ownShapeSha256:string; // canonical JSON alone loses undefined/-0 distinctions
 readonly optionsText:string;
 readonly lineageText:string; // exact creationDate + fileId/title/subject/keywords/creator
 readonly levelId:string;
 readonly sourceShapeVerified:true;
 readonly profile:'a3-jis-plan';
 readonly visibleOrPersistedUnderlay:false;
 readonly rectangularVerified:true;
 readonly explicitCurrentLevelVerified:true;
 readonly capabilitiesVerified:true; // worker, opaque sRGB PNG codec, crypto, context
 readonly payloadBudgetVerified:true; // singlefile/load budget and runtime cap proof
 readonly rasterWidth:3360;readonly rasterHeight:2376;
 readonly pageWidthMm:420;readonly pageHeightMm:297;
 readonly encodedPngCap:number;
}
export interface OrdinaryDispatch {
 readonly ownerInvocation:object;
 readonly client:object;
 readonly requestId:number;
 readonly requestKind:'a3-pdf';
 readonly ordinary:true; // not ZIP, preview, fit, grayscale, other caller
 readonly timeoutMs:15000;
}
export interface OwnTimeoutEvidence {
 readonly ownerInvocation:object;
 readonly client:object;
 readonly triggerRequestId:number;
 readonly triggerRequestKind:'a3-pdf';
 readonly cause:'own-timer'; // fail closed, never parsed from public error text
 readonly timeoutMs:15000;
 readonly terminated:true;
 readonly discarded:true;
 readonly collateralPending:false; // conservative first scope
 readonly replacementOrdinaryClient:false;
}
export interface RecoveryExecution {
 readonly token:object;readonly snapshot:Readonly<RecoverySnapshot>;readonly timeoutMs:15000;
}
type Phase='idle'|'normal-in-flight'|'offer'|'running'|'consumed';
const validObject=(v:unknown):v is object=>typeof v==='object'&&v!==null;
const sha=(v:unknown):boolean=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
const small=(v:unknown,max:number):v is string=>typeof v==='string'&&v.length>0&&v.length<=max&&new TextEncoder().encode(v).byteLength<=max;
function validSnapshot(s:RecoverySnapshot):boolean {
 return !!s&&validObject(s.owner)&&Number.isSafeInteger(s.liveEpoch)&&s.liveEpoch>=0
  &&small(s.canonicalText,RECOVERY_CANONICAL_CAP)&&sha(s.canonicalSha256)&&sha(s.ownShapeSha256)
  &&small(s.optionsText,4096)&&small(s.lineageText,16384)&&small(s.levelId,1024)
  &&s.sourceShapeVerified===true&&s.profile==='a3-jis-plan'&&s.visibleOrPersistedUnderlay===false
  &&s.rectangularVerified===true&&s.explicitCurrentLevelVerified===true&&s.capabilitiesVerified===true
  &&s.payloadBudgetVerified===true&&s.rasterWidth===3360&&s.rasterHeight===2376&&s.pageWidthMm===420&&s.pageHeightMm===297
  &&Number.isSafeInteger(s.encodedPngCap)&&s.encodedPngCap>0&&s.encodedPngCap<=RECOVERY_PNG_CAP;
}
function sameSnapshot(a:Readonly<RecoverySnapshot>,b:RecoverySnapshot):boolean {
 return validSnapshot(b)&&a.owner===b.owner&&a.liveEpoch===b.liveEpoch
  &&a.canonicalText===b.canonicalText&&a.canonicalSha256===b.canonicalSha256&&a.ownShapeSha256===b.ownShapeSha256
  &&a.optionsText===b.optionsText&&a.lineageText===b.lineageText&&a.levelId===b.levelId
  &&a.encodedPngCap===b.encodedPngCap;
}
function validDispatch(d:OrdinaryDispatch):boolean {
 return !!d&&validObject(d.ownerInvocation)&&validObject(d.client)&&Number.isSafeInteger(d.requestId)&&d.requestId>0
  &&d.requestKind==='a3-pdf'&&d.ordinary===true&&d.timeoutMs===RECOVERY_TIMEOUT_MS;
}
export class RecoveryTicketLifecycle {
 private phase:Phase='idle';
 private snapshot:Readonly<RecoverySnapshot>|null=null;
 private dispatch:Readonly<OrdinaryDispatch>|null=null;
 private execution:RecoveryExecution|null=null;
 private maxEpoch=-1;
 private invalidatedThrough=-1;
 private closed=false;
 private abortPending:(()=>void)|null=null;
 get state():Phase{return this.phase;}
 private clear(phase:Phase):void{
  const abort=this.abortPending;this.abortPending=null;
  this.snapshot=null;this.dispatch=null;this.execution=null;this.phase=phase;
  if(abort)try{abort();}catch{/* cancellation is terminal, never revive token */}
 }
 // Any new user export action must invoke this, including a disallowed ordinary
 // source or an unrelated format. An older ticket must never survive a new action.
 invalidateAction():void{this.invalidatedThrough=Math.max(this.invalidatedThrough,this.maxEpoch);this.clear('consumed');}
 // Adapter monotonically increments epoch even if undo returns same owner/hash.
 advanceEpoch(epoch:number):void {
  if(!Number.isSafeInteger(epoch)||epoch<0||epoch<this.maxEpoch){this.invalidateAction();return;}
  if(epoch>this.maxEpoch){this.invalidatedThrough=Math.max(this.invalidatedThrough,this.maxEpoch);this.maxEpoch=epoch;this.clear('consumed');}
 }
 close():void{this.closed=true;this.invalidateAction();}
 /** Adapter begins after dispatch established; no output/new worker/UI side effect.
  * New normal request selects a new epoch; old same-epoch action remains invalid.
  */
 begin(snapshot:RecoverySnapshot,dispatch:OrdinaryDispatch):boolean{
  if(this.closed||!validSnapshot(snapshot)||!validDispatch(dispatch)){this.invalidateAction();return false;}
  this.advanceEpoch(snapshot.liveEpoch);
  if(snapshot.liveEpoch!==this.maxEpoch||snapshot.liveEpoch<=this.invalidatedThrough||this.phase==='normal-in-flight'||this.phase==='offer'||this.phase==='running'){this.invalidateAction();return false;}
  this.snapshot=Object.freeze({...snapshot});this.dispatch=Object.freeze({...dispatch});this.phase='normal-in-flight';return true;
 }
 normalSuccess(ownerInvocation:object):void{
  if(this.dispatch?.ownerInvocation!==ownerInvocation)return;
  this.invalidateAction(); // no offer or recovery execution on successful normal export
 }
 normalFailure(evidence:OwnTimeoutEvidence,live:RecoverySnapshot):boolean{
  if(this.closed||this.phase!=='normal-in-flight'||!this.snapshot||!this.dispatch)return false;
  const d=this.dispatch;
  // Ignore unrelated invocation callbacks; cannot create an offer or consume
  // a different request. A matching invocation with false provenance fails closed.
  if(evidence?.ownerInvocation!==d.ownerInvocation)return false;
  if(evidence.client!==d.client||evidence.triggerRequestId!==d.requestId||evidence.triggerRequestKind!==d.requestKind
    ||evidence.cause!=='own-timer'||evidence.timeoutMs!==RECOVERY_TIMEOUT_MS
    ||evidence.terminated!==true||evidence.discarded!==true||evidence.collateralPending!==false||evidence.replacementOrdinaryClient!==false
    ||!sameSnapshot(this.snapshot,live)){this.invalidateAction();return false;}
  this.phase='offer';return true;
 }
 // Matching generic failure, worker error, clone error, non-timeout or unresolved
 // provenance consumes the normal attempt without offering any recovery.
 normalIneligibleFailure(ownerInvocation:object):void{if(this.dispatch?.ownerInvocation===ownerInvocation)this.invalidateAction();}
 offerVisible(live:RecoverySnapshot):boolean{
  if(this.closed||this.phase!=='offer'||!this.snapshot)return false;
  if(!sameSnapshot(this.snapshot,live)){this.invalidateAction();return false;}
  return true;
 }
 /** Claim synchronously on direct explicit user action before await/createWorker.
  * Abort closure must be idempotent and able to prevent later worker creation too.
  */
 claimExplicit(live:RecoverySnapshot,abort:()=>void):RecoveryExecution|null{
  if(typeof abort!=='function'||!this.offerVisible(live))return null;
  const issued=Object.freeze({token:Object.freeze({}),snapshot:this.snapshot!,timeoutMs:RECOVERY_TIMEOUT_MS});
  this.execution=issued;this.abortPending=abort;this.phase='running';return issued;
 }
 // The future controller calls before any asynchronous worker creation/response
 // and again immediately before save. No old/stale response can be committed.
 canContinue(token:object,live:RecoverySnapshot):boolean{
  if(this.closed||this.phase!=='running'||this.execution?.token!==token||!this.snapshot)return false;
  if(!sameSnapshot(this.snapshot,live)){this.invalidateAction();return false;}
  return true;
 }
 /** Exactly one terminal success authorization, not an actual PDF verifier.
  * Trusted adapter independently verifies raw output and one-use worker teardown.
  */
 completeSuccess(token:object,live:RecoverySnapshot,verifiedExactOutput:boolean,workerTerminated:boolean):boolean{
  if(!this.canContinue(token,live))return false;
  const ok=verifiedExactOutput===true&&workerTerminated===true;
  this.invalidateAction();return ok;
 }
 failRecovery(token:object):void{if(this.execution?.token===token)this.invalidateAction();}
}
