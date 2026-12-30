import type {WalkthroughExportLeaseCoordinatorV4,WalkthroughExportLeaseV4,WalkthroughExportSnapshotV4} from './walkthroughExportLeaseV4';
import type {prepareWalkthroughPassiveHandoffV4} from './walkthroughPassiveHandoffV4';
import type {PrivateWalkthroughPackageWitnessV1,VerifiedPrivateWalkthroughQueueViewV1} from '../components/WalkthroughPrivateProgressSummaryV1';
import type {WalkthroughSourceLinkV1} from './walkthroughPlanV1';

/** Dormant private readout candidate. Trust is NOT supplied by queue JSON.
 * The app-owned, separately authenticated verifier channel is NOT implemented here.
 * It must bind a fresh external validation to the exact ephemeral witness identity;
 * missing channel returns null. Never persist/import any of these capabilities. */
type Output=Extract<Awaited<ReturnType<typeof prepareWalkthroughPassiveHandoffV4>>,{ok:true}>;
export type PackageWitnessV2=PrivateWalkthroughPackageWitnessV1&Readonly<{
 source:Readonly<WalkthroughSourceLinkV1>;generation:number;historyOwner:object;
 document:WalkthroughExportSnapshotV4['document'];activeLevelId:string;
}>;
export type TrustedQueueReceiptV1=Readonly<{
 witness:PackageWitnessV2;queueSha256:string;queueBytes:number;
 jobFingerprintSha256:string;frameManifestSha256:string;referenceBindingSha256:string;
 archiveSha256:string;sceneSha256:string;sidecarSha256:string;sourceSha256:string;
}>;
type ReadTrusted=(w:PackageWitnessV2)=>TrustedQueueReceiptV1|null;
type Input={readLive:()=>WalkthroughExportSnapshotV4|null;readTrustedReceipt:ReadTrusted};
const hash=(x:unknown):x is string=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const int=(x:unknown,min:number,max:number):x is number=>typeof x==='number'&&Number.isSafeInteger(x)&&x>=min&&x<=max;
const obj=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==='object'&&!Array.isArray(x);
const MAX_QUEUE_BYTES=16*1024*1024,MAX_SLOTS=3600;
const flags=['rendererAdmission','packageAdmission','videoAdmission','qualityAdmission','browserAdmission','publicAdmission','nativeMutation','frameDispatchAllowed','dispatchAllowed','resumeDispatchAllowed'] as const;
function sameSource(x:unknown,s:Readonly<WalkthroughSourceLinkV1>){
 return obj(x)&&Object.keys(x).length===4&&x.projectId===s.projectId&&x.sha256===s.sha256&&x.documentVersion===s.documentVersion&&x.profile===s.profile;
}
function live(w:PackageWitnessV2,s:WalkthroughExportSnapshotV4|null):boolean{
 return !!s&&s.eligibleExportScope&&!s.sidecarPending&&s.document===w.document&&s.checkedDocument===w.document&&s.acceptedRecord===w.acceptedRecord&&s.acceptedRecord.sourceState==='current'&&s.acceptedRecord.rendererAdmission===false&&sameSource(s.acceptedRecord.plan.source,w.source)&&s.historyOwner===w.historyOwner&&s.owner.projectId===w.projectId&&s.owner.replacementEpoch===w.ownerEpoch&&s.generation===w.generation&&s.activeLevelId===w.activeLevelId;
}
function trusted(w:PackageWitnessV2,t:TrustedQueueReceiptV1|null):t is TrustedQueueReceiptV1{
 return !!t&&Object.isFrozen(t)&&t.witness===w&&t.archiveSha256===w.archiveSha256&&t.sceneSha256===w.sceneSha256&&t.sidecarSha256===w.sidecarSha256&&t.sourceSha256===w.sourceSha256&&hash(t.queueSha256)&&hash(t.jobFingerprintSha256)&&hash(t.frameManifestSha256)&&hash(t.referenceBindingSha256)&&int(t.queueBytes,1,MAX_QUEUE_BYTES);
}
/** Defense-in-depth shape and row checks AFTER exact trusted byte digest match.
 * Never call with arbitrary untrusted "expected" digests as a verification API.
 * No cross-runtime reserialization: Python validated canonical raw bytes externally. */
function parseQueue(w:PackageWitnessV2,t:TrustedQueueReceiptV1,q:unknown):VerifiedPrivateWalkthroughQueueViewV1|null{
 if(!obj(q)||q.schema!=='floorplan-private-v4-reference-queue-preview-v1'||q.terminal!=='PASS_PRIVATE_REFERENCE_QUEUE_PREVIEW_ONLY'||typeof q.cancelled!=='boolean'||q.state!==(q.cancelled?'CANCELLED_PRESERVE':'PREVIEW_BLOCKED_NO_DISPATCH')||flags.some(k=>q[k]!==false)||q.audio!=='none'||q.video!=='none'||!hash(q.integritySha256)||!obj(q.identity)||!obj(q.counts)||!Array.isArray(q.rows)||!Array.isArray(q.benchmarkCandidateIndices)||!obj(q.futureExecution))return null;
 const id=q.identity,c=q.counts,ref=id.reference,exec=q.futureExecution;
 if(id.archiveSha256!==w.archiveSha256||id.sceneSha256!==w.sceneSha256||id.sidecarSha256!==w.sidecarSha256||!sameSource(id.source,w.source)||id.jobFingerprintSha256!==t.jobFingerprintSha256||id.frameManifestSha256!==t.frameManifestSha256||id.referenceBindingSha256!==t.referenceBindingSha256||!hash(id.poseSetSha256)||!hash(id.referenceReceiptSha256)||!obj(ref)||ref.kind!=='private-import-only-image-alias'||ref.sourceSha256!==w.sceneSha256||!hash(ref.sha256)||ref.sha256===w.sceneSha256||exec.command!==null||exec.authorizationIssued!==false||exec.resourceReservation!==false||exec.requiresFreshPreflightAndOneFrameWorkManifest!==true||exec.requiresIndependentSourceCameraCollisionQualityPermitAndResourceGuard!==true)return null;
 if(!int(c.declaredSlots,1,MAX_SLOTS)||q.rows.length!==c.declaredSlots||!int(c.pendingUnrendered,0,c.declaredSlots)||!int(c.stagedOriginalPreviewOnly,0,c.declaredSlots)||c.acceptedFrames!==null||c.renderedFrames!==null||c.stationaryHoldImageReuseCredit!==0)return null;
 const plan=w.acceptedRecord.plan,fps=plan.frameRate;
 if(!int(fps,1,60))return null;
 let index=0,staged=0,ms=0;
 const pending=new Set<number>();
 for(const shot of plan.shots){
  const ticks=Math.round(shot.durationSeconds*1000),n=ticks*fps/1000;
  if(!int(ticks,1,600000)||Math.abs(shot.durationSeconds*1000-ticks)>1e-6||!int(n,1,MAX_SLOTS))return null;
  ms+=ticks;
  for(let local=0;local<n;local++,index++){
   const r=q.rows[index],name=String(index).padStart(6,'0');
   if(!obj(r)||!obj(r.slot)||r.slot.index!==index||r.slot.shotId!==shot.id||r.slot.levelId!==shot.levelId||r.slot.localFrame!==local||r.slot.localTimeDenominator!==fps||r.slot.path!=='frames/frame-'+name+'.png'||r.slot.receiptPath!=='receipts/frame-'+name+'.json'||!hash(r.poseSha256)||!hash(r.frameIdentitySha256)||r.accepted!==false||r.dispatchAllowed!==false)return null;
   if(r.state==='PENDING_UNRENDERED'&&r.observation===null){pending.add(index);continue;}
   const o=r.observation;
   if(r.state!=='STAGED_ORIGINAL_PREVIEW_ONLY'||!obj(o)||o.observedOriginalSceneSha256!==w.sceneSha256||o.aliasRenderProved!==false||o.visualAdmission!==false||!hash(o.integritySha256)||!hash(o.configurationSha256)||!obj(o.png)||!obj(o.inputPins)||!hash(o.png.fileSha256)||o.png.fileSha256!==o.inputPins.png||o.png.width!==r.slot.width||o.png.height!==r.slot.height)return null;
   staged++;
  }
 }
 if(index!==c.declaredSlots||ms!==Math.round(w.acceptedRecord.durationSeconds*1000)||pending.size!==c.pendingUnrendered||staged!==c.stagedOriginalPreviewOnly||new Set(q.benchmarkCandidateIndices).size!==q.benchmarkCandidateIndices.length||q.benchmarkCandidateIndices.some(i=>!int(i,0,index-1)||!pending.has(i))||(q.cancelled&&q.benchmarkCandidateIndices.length!==0))return null;
 return Object.freeze({witness:w,queueSha256:t.queueSha256,jobFingerprintSha256:t.jobFingerprintSha256,referenceBindingSha256:t.referenceBindingSha256,projectId:w.projectId,sourceSha256:w.sourceSha256,archiveSha256:w.archiveSha256,sceneSha256:w.sceneSha256,sidecarSha256:w.sidecarSha256,declaredSlots:index,pendingUnrendered:pending.size,stagedOriginalPreviewOnly:staged,acceptedFrames:null,renderedFrames:null,stationaryHoldImageReuseCredit:0,frameDispatchAllowed:false,videoAdmission:false,cancelled:q.cancelled});
}
export function createPrivateWalkthroughQueueAdapterV1(input:Input){
 let witness:PackageWitnessV2|null=null,view:VerifiedPrivateWalkthroughQueueViewV1|null=null,approval:TrustedQueueReceiptV1|null=null,sequence=0;
 const invalidate=()=>{sequence++;witness=null;view=null;approval=null;};
 const current=()=>{try{if(witness&&!live(witness,input.readLive()))invalidate();}catch{invalidate();}return witness;};
 const issueAfterDownload=(coordinator:WalkthroughExportLeaseCoordinatorV4,l:WalkthroughExportLeaseV4,output:Output):PackageWitnessV2|null=>{
  invalidate();
  try{
   const s=input.readLive(),src=l.handoff.record.plan.source,m=output.manifest;
   if(!s||!coordinator.canDownload(l,s)||!output.ok||output.rendererAdmission!==false||output.videoAdmission!==false||!sameSource(m.source,src)||m.files.canonical.sha256!==src.sha256||!hash(output.archiveSha256)||!hash(m.files.scene.sha256)||!hash(m.files.sidecar.sha256)||m.rendererAdmission!==false||m.videoAdmission!==false||m.qualityAdmission!==false)return null;
   // Exact result of the app-owned live producer: MUST be called synchronously
   // after existing downloadBlob succeeds, before coordinator's finally/revoke.
   witness=Object.freeze({ownerEpoch:l.handoff.owner.replacementEpoch,acceptedRecord:l.handoff.record,projectId:src.projectId,sourceSha256:src.sha256,archiveSha256:output.archiveSha256,sceneSha256:m.files.scene.sha256,sidecarSha256:m.files.sidecar.sha256,source:Object.freeze({...src}),generation:l.handoff.generation,historyOwner:l.historyOwner,document:l.handoff.document,activeLevelId:l.activeLevelId});
   return current();
  }catch{invalidate();return null;}
 };
 const bindQueue=async(raw:Uint8Array):Promise<VerifiedPrivateWalkthroughQueueViewV1|null>=>{
  const request=++sequence;view=null;approval=null;
  const w=current();if(!w)return null;
  try{
   const t=input.readTrustedReceipt(w);
   if(!trusted(w,t)||!(raw instanceof Uint8Array)||raw.byteLength!==t.queueBytes)return null;
   const copy=new Uint8Array(raw); // no caller mutation during async digest
   const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',copy.buffer)),b=>b.toString(16).padStart(2,'0')).join('');
   if(request!==sequence||current()!==w||input.readTrustedReceipt(w)!==t||sha!==t.queueSha256)return null;
   const next=parseQueue(w,t,JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(copy)));
   if(!next||request!==sequence||current()!==w||input.readTrustedReceipt(w)!==t)return null;
   view=next;approval=t;return next;
  }catch{return null;}
 };
 const readView=()=>{const w=current();try{if(!w||!approval||input.readTrustedReceipt(w)!==approval){view=null;approval=null;}}catch{view=null;approval=null;}return view;};
 return {invalidate,issueAfterDownload,bindQueue,readView,readWitness:current};
}
