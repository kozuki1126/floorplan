import type {FloorplanDocument} from '../types';
import type {SidecarOwner,WalkthroughSidecarRecord} from './walkthroughSidecarSessionV1';

/** Proposal only: committed export scope and a synchronous producer token,
 * kept separate from existing view-tab editing lease. The app must publish
 * this from actual committed state/ref, never construct from a stale render. */
export type WalkthroughExportSnapshotV4=Readonly<{
 document:FloorplanDocument; historyOwner:object; owner:SidecarOwner;
 checkedDocument:FloorplanDocument|null; acceptedRecord:WalkthroughSidecarRecord|null;
 generation:number; activeLevelId:string; eligibleExportScope:boolean; sidecarPending:boolean;
 pendingThreeExports:number; producerOwner:object|null;
}>;
export type WalkthroughExportHandoffLeaseV4=Readonly<{
 document:FloorplanDocument;owner:SidecarOwner;record:WalkthroughSidecarRecord;generation:number;eligible:boolean;
}>;
export type WalkthroughExportLeaseV4=Readonly<{
 token:object;handoff:WalkthroughExportHandoffLeaseV4;historyOwner:object;activeLevelId:string;
}>;
type Phase='preparing'|'producer'|'ready';
type Active={lease:WalkthroughExportLeaseV4;phase:Phase;revoked:boolean};
const validCount=(n:number)=>Number.isSafeInteger(n)&&n>=0;
const safe=(s:WalkthroughExportSnapshotV4)=>s.eligibleExportScope&&!s.sidecarPending&&s.checkedDocument===s.document&&
 s.acceptedRecord!==null&&s.acceptedRecord.sourceState==='current'&&s.owner.projectId===s.document.project.id&&
 s.acceptedRecord.plan.source.projectId===s.owner.projectId&&Number.isSafeInteger(s.owner.replacementEpoch)&&
 Number.isSafeInteger(s.generation)&&s.generation>=0&&validCount(s.pendingThreeExports)&&
 s.document.levels.some(l=>l.id===s.activeLevelId);
const idle=(s:WalkthroughExportSnapshotV4)=>s.pendingThreeExports===0&&s.producerOwner===null;

/** Pure source-only coordinator. Lock is acquired before paint/any await.
 * Revoking an in-flight lease never releases lock early. Integration must
 * set synchronous producerOwner=lease.token before starting request, keep
 * it until pendingThreeExports=0, and clear after completeProducer. */
export class WalkthroughExportLeaseCoordinatorV4 {
 private current:Active|null=null;
 begin(s:WalkthroughExportSnapshotV4):WalkthroughExportLeaseV4|null{
  if(this.current||!safe(s)||!idle(s)||!s.acceptedRecord)return null;
  const handoff:WalkthroughExportHandoffLeaseV4=Object.freeze({
   document:s.document,owner:Object.freeze({...s.owner}),record:s.acceptedRecord,generation:s.generation,eligible:true});
  const lease:WalkthroughExportLeaseV4=Object.freeze({token:Object.freeze({}),handoff,historyOwner:s.historyOwner,activeLevelId:s.activeLevelId});
  this.current={lease,phase:'preparing',revoked:false};return lease;
 }
 private same(l:WalkthroughExportLeaseV4,s:WalkthroughExportSnapshotV4):boolean{
  return safe(s)&&s.document===l.handoff.document&&s.checkedDocument===l.handoff.document&&s.acceptedRecord===l.handoff.record&&
   s.owner.projectId===l.handoff.owner.projectId&&s.owner.replacementEpoch===l.handoff.owner.replacementEpoch&&
   s.generation===l.handoff.generation&&s.historyOwner===l.historyOwner&&s.activeLevelId===l.activeLevelId;
 }
 private owns(l:WalkthroughExportLeaseV4):Active|null{return this.current?.lease===l?this.current:null;}
 /** Owner token is required, not simply allowing arbitrary pending count 1.
  * React pending count may lag synchronous producer ownership (0 or 1). */
 private producerPending(l:WalkthroughExportLeaseV4,s:WalkthroughExportSnapshotV4):boolean{
  return s.producerOwner===l.token&&(s.pendingThreeExports===0||s.pendingThreeExports===1);
 }
 activePhase(l:WalkthroughExportLeaseV4,s:WalkthroughExportSnapshotV4):Phase|null{
  const x=this.owns(l);if(!x||x.revoked||!this.same(l,s))return null;
  const valid=x.phase==='producer'?this.producerPending(l,s):idle(s);
  return valid?x.phase:null;
 }
 /** Called synchronously before invoking the sole shared producer. */
 startProducer(l:WalkthroughExportLeaseV4,s:WalkthroughExportSnapshotV4):boolean{
  const x=this.owns(l);if(!x||this.activePhase(l,s)!=='preparing')return false;
  x.phase='producer';return true;
 }
 /** Complete only after actual pending count returned to zero and same
  * synchronous producer owner is still present. Then app clears owner
  * synchronously; no intermediate await permitted before clearing. */
 completeProducer(l:WalkthroughExportLeaseV4,s:WalkthroughExportSnapshotV4):boolean{
  const x=this.owns(l);if(!x||this.activePhase(l,s)!=='producer'||s.pendingThreeExports!==0)return false;
  x.phase='ready';return true;
 }
 currentHandoff(l:WalkthroughExportLeaseV4,s:WalkthroughExportSnapshotV4):WalkthroughExportHandoffLeaseV4|null{
  return this.activePhase(l,s)?l.handoff:null;
 }
 canDownload(l:WalkthroughExportLeaseV4,s:WalkthroughExportSnapshotV4):boolean{
  return this.activePhase(l,s)==='ready';
 }
 /** Observe a real committed scope change; hypothetical readback checks do
  * not themselves revoke, so the app must call this on committed changes. */
 observeCommitted(l:WalkthroughExportLeaseV4,s:WalkthroughExportSnapshotV4):boolean{
  const x=this.owns(l);if(!x)return false;if(this.activePhase(l,s))return true;x.revoked=true;return false;
 }
 /** After actual producer promise ends and pending count has settled,
  * a canceled/stale producer can clear ownership. No download authority. */
 settleRevokedProducer(l:WalkthroughExportLeaseV4,s:WalkthroughExportSnapshotV4):boolean{
  const x=this.owns(l);if(!x||x.phase!=='producer'||(!x.revoked&&this.same(l,s))||s.producerOwner!==l.token||s.pendingThreeExports!==0)return false;
  x.revoked=true;x.phase='ready';return true;
 }
 /** Called on actual committed context invalidation (or user cancellation).
  * Never free the lock while previous producer can still run. */
 revoke(l:WalkthroughExportLeaseV4):boolean{
  const x=this.owns(l);if(!x)return false;x.revoked=true;return true;
 }
 /** Producer cleanup must own l and clear synchronous producerOwner and
  * pending count first. Even a revoked lease can be released after settle. */
 finish(l:WalkthroughExportLeaseV4,s:WalkthroughExportSnapshotV4):boolean{
  const x=this.owns(l);if(!x||x.phase==='producer'||!idle(s))return false;this.current=null;return true;
 }
 isBusy():boolean{return this.current!==null;}
}
