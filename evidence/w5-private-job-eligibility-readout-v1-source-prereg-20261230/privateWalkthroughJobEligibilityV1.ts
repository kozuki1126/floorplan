import type {WalkthroughExportSnapshotV4} from './walkthroughExportLeaseV4';
import type {createPrivateWalkthroughQueueAdapterV1,PackageWitnessV2} from './privateWalkthroughQueueAdapterV1';
import {privateWalkthroughPlannedFramesV1,privateWalkthroughStatusReadoutV1} from '../components/WalkthroughPrivateProgressSummaryV1';

/** Readout only. Depends on the separately verified adapter candidate: raw
 * file input, localStorage, query params, self hashes and arbitrary receipts
 * are not inputs. Renderer dispatch, resume and acceptance are absent.
 * Not integrated into baseline1504. */
type Adapter=Pick<ReturnType<typeof createPrivateWalkthroughQueueAdapterV1>,'readWitness'|'readView'>;
export type JobEligibilityInputV1=Readonly<{
 enabled:boolean;
 readLive:()=>WalkthroughExportSnapshotV4|null;
 adapter:Adapter;
}>;
type State='source-unconfirmed'|'package-preparing'|'package-required'|'external-receipt-required'|'reference-only-blocked'|'reference-cancelled';
type Readout=Readonly<{
 state:State;planned:number|null;pendingReference:number|null;stagedOriginalPreview:number|null;
 /** Unknown, not zero: reference schema has no completed/accepted credit. */
 actualFinishedFrames:null;acceptedFrames:null;
 frameDispatchAllowed:false;resumeDispatchAllowed:false;videoAdmission:false;
}>;
const natural=(n:unknown):n is number=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=0;
function current(s:WalkthroughExportSnapshotV4):boolean{
 return !s.sidecarPending&&s.checkedDocument===s.document&&!!s.acceptedRecord&&s.acceptedRecord.sourceState==='current'&&
 s.acceptedRecord.rendererAdmission===false&&s.owner.projectId===s.document.project.id&&s.acceptedRecord.plan.source.projectId===s.owner.projectId&&
 natural(s.owner.replacementEpoch)&&natural(s.generation)&&natural(s.pendingThreeExports)&&s.document.levels.some(l=>l.id===s.activeLevelId);
}
/** readLive may create a new descriptor per read, so compare committed
 * identity/epoch/level/producer fields, not descriptor identity. */
function same(a:WalkthroughExportSnapshotV4,b:WalkthroughExportSnapshotV4|null):boolean{
 return !!b&&a.document===b.document&&a.checkedDocument===b.checkedDocument&&a.acceptedRecord===b.acceptedRecord&&a.historyOwner===b.historyOwner&&
 a.owner.projectId===b.owner.projectId&&a.owner.replacementEpoch===b.owner.replacementEpoch&&a.generation===b.generation&&a.activeLevelId===b.activeLevelId&&
 a.eligibleExportScope===b.eligibleExportScope&&a.sidecarPending===b.sidecarPending&&a.pendingThreeExports===b.pendingThreeExports&&a.producerOwner===b.producerOwner;
}
const hash=(v:unknown):v is string=>typeof v==='string'&&/^[0-9a-f]{64}$/.test(v);
function witnessMatches(s:WalkthroughExportSnapshotV4,w:PackageWitnessV2|null):w is PackageWitnessV2{
 if(!w||!s.acceptedRecord)return false;
 const source=s.acceptedRecord.plan.source;
 return w.document===s.document&&w.historyOwner===s.historyOwner&&w.acceptedRecord===s.acceptedRecord&&w.activeLevelId===s.activeLevelId&&
 w.generation===s.generation&&w.ownerEpoch===s.owner.replacementEpoch&&w.projectId===source.projectId&&w.sourceSha256===source.sha256&&
 w.source.projectId===source.projectId&&w.source.sha256===source.sha256&&w.source.documentVersion===source.documentVersion&&w.source.profile===source.profile&&
 hash(w.archiveSha256)&&hash(w.sceneSha256)&&hash(w.sidecarSha256);
}
function view(state:State,planned:number|null,pendingReference:number|null=null,stagedOriginalPreview:number|null=null):Readout{
 return Object.freeze({state,planned,pendingReference,stagedOriginalPreview,actualFinishedFrames:null,acceptedFrames:null,
  frameDispatchAllowed:false,resumeDispatchAllowed:false,videoAdmission:false});
}
/** Fresh read every render; do not cache counts in React state, persist them,
 * or use any state here as permission for opening/launching a renderer.
 * A reopened project/new export must mint a new witness in the adapter;
 * previously cancelled or same bytes never confer resume authority. */
export function privateWalkthroughJobEligibilityV1(input:JobEligibilityInputV1):Readout|null{
 if(!input.enabled)return null;
 try{
  const s=input.readLive();
  if(!s?.eligibleExportScope)return null;
  if(!current(s))return view('source-unconfirmed',null);
  const planned=privateWalkthroughPlannedFramesV1(s.acceptedRecord);
  if(planned===null)return view('source-unconfirmed',null);
  if(s.producerOwner!==null||s.pendingThreeExports!==0)return view('package-preparing',planned);
  const w=input.adapter.readWitness(),q=input.adapter.readView();
  // A stale adapter or revoked receipt must not retain prior counts. Verify
  // identities again and read the committed snapshot LAST.
  const w2=input.adapter.readWitness(),q2=input.adapter.readView(),w3=input.adapter.readWitness();
  if(!same(s,input.readLive()))return null;
  if(!witnessMatches(s,w)||w2!==w||w3!==w)return view('package-required',planned);
  if(!q||q2!==q)return view('external-receipt-required',planned);
  const p=privateWalkthroughStatusReadoutV1({enabled:true,ownerEpoch:s.owner.replacementEpoch,record:s.acceptedRecord,witness:w,verifiedQueue:q});
  if(!p||p.kind==='unverified-progress'||p.planned!==planned)return view('external-receipt-required',planned);
  return view(p.kind==='cancelled-reference'?'reference-cancelled':'reference-only-blocked',planned,p.pending,p.originalPreview);
 }catch{return null;}
}
