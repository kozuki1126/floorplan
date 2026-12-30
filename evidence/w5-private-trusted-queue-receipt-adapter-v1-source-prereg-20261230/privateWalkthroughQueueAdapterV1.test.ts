import {describe,expect,it} from 'vitest';
import {createDefaultProject} from '../data/templates';
import {makeDocument} from './storage';
import {deriveWalkthroughSourceLinkV1,inspectWalkthroughPlanV1,type WalkthroughPlanV1} from './walkthroughPlanV1';
import {WalkthroughExportLeaseCoordinatorV4,type WalkthroughExportSnapshotV4} from './walkthroughExportLeaseV4';
import {createPrivateWalkthroughQueueAdapterV1,type TrustedQueueReceiptV1} from './privateWalkthroughQueueAdapterV1';

const h=(c:string)=>c.repeat(64);
async function digest(b:Uint8Array){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new Uint8Array(b).buffer)),x=>x.toString(16).padStart(2,'0')).join('');}
const enc=(x:unknown)=>new TextEncoder().encode(JSON.stringify(x));
/** Synthetic transport/producer stubs only. No real queue/ZIP attestation. */
async function setup(){
 const document=makeDocument({...createDefaultProject('cafe'),id:'adapter-test'},[],[],[]),source=await deriveWalkthroughSourceLinkV1(document);
 if(!source)throw Error('source');
 const plan:WalkthroughPlanV1={app:'floorplan-walkthrough-plan',version:1,id:'adapter',title:'参考',coordinateUnit:'mm',timeUnit:'seconds',axis:'plan-x-right-y-down-local-fl',source,aspect:{width:16,height:9},frameRate:4,shots:[{id:'shot',title:'視点',levelId:'level_ground',domain:'interior',durationSeconds:1,transition:{kind:'start'},eyeHeightMm:1620,lens:{focalLengthMm:24,sensorWidthMm:36,nearClipMm:50},position:{interpolation:'linear',keys:[{timeSeconds:0,xMm:2000,yMm:2000},{timeSeconds:1,xMm:2100,yMm:2000}]},aim:{kind:'target',track:{interpolation:'linear',keys:[{timeSeconds:0,xMm:3000,yMm:3000,flMm:1400},{timeSeconds:1,xMm:3100,yMm:3000,flMm:1400}]}}}]};
 const record=await inspectWalkthroughPlanV1(plan,document);if(!record.ok||record.sourceState!=='current')throw Error('record');
 const base:WalkthroughExportSnapshotV4={document,historyOwner:{},owner:{projectId:document.project.id,replacementEpoch:1},checkedDocument:document,acceptedRecord:record,generation:1,activeLevelId:document.levels[0]!.id,eligibleExportScope:true,sidecarPending:false,pendingThreeExports:0,producerOwner:null};
 let snap:WalkthroughExportSnapshotV4|null=base,approval:TrustedQueueReceiptV1|null=null;
 const adapter=createPrivateWalkthroughQueueAdapterV1({readLive:()=>snap,readTrustedReceipt:()=>approval});
 const coordinator=new WalkthroughExportLeaseCoordinatorV4();
 const output={ok:true,rendererAdmission:false,videoAdmission:false,archiveSha256:h('a'),manifest:{source,rendererAdmission:false,videoAdmission:false,qualityAdmission:false,files:{canonical:{sha256:source.sha256},scene:{sha256:h('b')},sidecar:{sha256:h('c')}}}} as unknown as Parameters<typeof adapter.issueAfterDownload>[2];
 const issue=()=>{
  const l=coordinator.begin(base)!;expect(coordinator.startProducer(l,base)).toBe(true);
  expect(coordinator.completeProducer(l,{...base,producerOwner:l.token})).toBe(true);
  const w=adapter.issueAfterDownload(coordinator,l,output);
  coordinator.revoke(l);expect(coordinator.finish(l,base)).toBe(true);
  if(!w)throw Error('witness');
  return w;
 };
 const w=issue();
 const row=(i:number)=>({slot:{index:i,shotId:'shot',levelId:'level_ground',localFrame:i,localTimeDenominator:4,width:1280,height:720,path:'frames/frame-00000'+i+'.png',receiptPath:'receipts/frame-00000'+i+'.json'},poseSha256:h('d'),frameIdentitySha256:h('e'),accepted:false,dispatchAllowed:false,state:i===1?'STAGED_ORIGINAL_PREVIEW_ONLY':'PENDING_UNRENDERED',observation:i===1?{observedOriginalSceneSha256:h('b'),aliasRenderProved:false,visualAdmission:false,integritySha256:h('1'),configurationSha256:h('2'),png:{fileSha256:h('3'),width:1280,height:720},inputPins:{png:h('3')}}:null});
 const queue={schema:'floorplan-private-v4-reference-queue-preview-v1',terminal:'PASS_PRIVATE_REFERENCE_QUEUE_PREVIEW_ONLY',state:'PREVIEW_BLOCKED_NO_DISPATCH',cancelled:false,identity:{source,archiveSha256:h('a'),sceneSha256:h('b'),sidecarSha256:h('c'),jobFingerprintSha256:h('4'),frameManifestSha256:h('5'),referenceBindingSha256:h('6'),referenceReceiptSha256:h('7'),poseSetSha256:h('8'),reference:{kind:'private-import-only-image-alias',sourceSha256:h('b'),sha256:h('9')}},counts:{declaredSlots:4,pendingUnrendered:3,stagedOriginalPreviewOnly:1,acceptedFrames:null,renderedFrames:null,stationaryHoldImageReuseCredit:0},rows:[0,1,2,3].map(row),benchmarkCandidateIndices:[0,3],futureExecution:{command:null,authorizationIssued:false,resourceReservation:false,requiresFreshPreflightAndOneFrameWorkManifest:true,requiresIndependentSourceCameraCollisionQualityPermitAndResourceGuard:true},integritySha256:h('0'),rendererAdmission:false,packageAdmission:false,videoAdmission:false,qualityAdmission:false,browserAdmission:false,publicAdmission:false,nativeMutation:false,frameDispatchAllowed:false,dispatchAllowed:false,resumeDispatchAllowed:false,audio:'none',video:'none'};
 const authorize=async(raw:Uint8Array,witness=w)=>{
  approval=Object.freeze({witness,queueBytes:raw.byteLength,queueSha256:await digest(raw),sourceSha256:source.sha256,archiveSha256:h('a'),sceneSha256:h('b'),sidecarSha256:h('c'),jobFingerprintSha256:h('4'),frameManifestSha256:h('5'),referenceBindingSha256:h('6')});
 };
 return {adapter,w,queue,authorize,base,issue,setLive:(s:WalkthroughExportSnapshotV4|null)=>{snap=s;},revokeTrust:()=>{approval=null;}};
}
describe('private witness-bound reference counts only',()=>{
 it('arbitrary imported queue has no authority, then exact independently pinned bytes show only diagnostic counts',async()=>{
  const s=await setup(),raw=enc(s.queue);
  expect(await s.adapter.bindQueue(raw)).toBeNull();expect(s.adapter.readView()).toBeNull();
  await s.authorize(raw);
  const v=await s.adapter.bindQueue(raw);
  expect(v).toMatchObject({witness:s.w,declaredSlots:4,pendingUnrendered:3,stagedOriginalPreviewOnly:1,acceptedFrames:null,renderedFrames:null,frameDispatchAllowed:false,videoAdmission:false});
  expect(s.adapter.readView()).toBe(v);
  s.revokeTrust();expect(s.adapter.readView()).toBeNull();
 });
 it('rejects edited raw or recomputed self hash, even with equal byte length',async()=>{
  const s=await setup(),raw=enc(s.queue);await s.authorize(raw);
  const edited=enc({...s.queue,integritySha256:h('a')});
  expect(edited.byteLength).toBe(raw.byteLength);expect(await s.adapter.bindQueue(edited)).toBeNull();
 });
 it('even a pinned diagnostic must have exact source/row counts/flags and no rendered credit',async()=>{
  for(const q of [
   (q:Awaited<ReturnType<typeof setup>>['queue'])=>({...q,videoAdmission:true}),
   (q:Awaited<ReturnType<typeof setup>>['queue'])=>({...q,identity:{...q.identity,archiveSha256:h('f')}}),
   (q:Awaited<ReturnType<typeof setup>>['queue'])=>({...q,counts:{...q.counts,renderedFrames:1}}),
   (q:Awaited<ReturnType<typeof setup>>['queue'])=>({...q,rows:[q.rows[0],q.rows[0],q.rows[2],q.rows[3]]}),
   (q:Awaited<ReturnType<typeof setup>>['queue'])=>({...q,counts:{...q.counts,stationaryHoldImageReuseCredit:4}})
  ]){const s=await setup(),raw=enc(q(s.queue));await s.authorize(raw);expect(await s.adapter.bindQueue(raw)).toBeNull();}
 });
 it('old witness cannot bless even identical second export; trusted cancellation preserves diagnostic count only',async()=>{
  const s=await setup(),raw=enc(s.queue);await s.authorize(raw);expect(await s.adapter.bindQueue(raw)).not.toBeNull();
  const next=s.issue();expect(next).not.toBe(s.w);expect(await s.adapter.bindQueue(raw)).toBeNull();
  const cancelled=enc({...s.queue,state:'CANCELLED_PRESERVE',cancelled:true,benchmarkCandidateIndices:[]});
  await s.authorize(cancelled,next);expect(await s.adapter.bindQueue(cancelled)).toMatchObject({cancelled:true,stagedOriginalPreviewOnly:1,acceptedFrames:null});
 });
 it('all committed context changes invalidate and returning to old snapshot cannot resurrect',async()=>{
  for(const change of [(b:WalkthroughExportSnapshotV4)=>({...b,historyOwner:{}}),(b:WalkthroughExportSnapshotV4)=>({...b,owner:{...b.owner,replacementEpoch:2}}),(b:WalkthroughExportSnapshotV4)=>({...b,generation:2}),(b:WalkthroughExportSnapshotV4)=>({...b,acceptedRecord:{...b.acceptedRecord!}}),(b:WalkthroughExportSnapshotV4)=>({...b,document:{...b.document}}),(b:WalkthroughExportSnapshotV4)=>({...b,eligibleExportScope:false})]){
   const s=await setup(),raw=enc(s.queue);await s.authorize(raw);expect(await s.adapter.bindQueue(raw)).not.toBeNull();
   s.setLive(change(s.base));expect(s.adapter.readView()).toBeNull();s.setLive(s.base);expect(await s.adapter.bindQueue(raw)).toBeNull();
  }
 });
 it('async digest stale owner or superseded verification cannot publish',async()=>{
  const s=await setup(),raw=enc(s.queue);await s.authorize(raw);
  const p=s.adapter.bindQueue(raw);s.setLive({...s.base,generation:2});expect(await p).toBeNull();
  const n=await setup(),r=enc(n.queue);await n.authorize(r);const first=n.adapter.bindQueue(r),second=n.adapter.bindQueue(new Uint8Array([1]));expect(await second).toBeNull();expect(await first).toBeNull();expect(n.adapter.readView()).toBeNull();
 });
});
