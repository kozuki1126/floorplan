import {describe,expect,it} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import type {WalkthroughExportSnapshotV4} from './walkthroughExportLeaseV4';
import type {PackageWitnessV2} from './privateWalkthroughQueueAdapterV1';
import type {VerifiedPrivateWalkthroughQueueViewV1} from '../components/WalkthroughPrivateProgressSummaryV1';
import type {WalkthroughSidecarRecord} from './walkthroughSidecarSessionV1';
import type {WalkthroughSourceLinkV1} from './walkthroughPlanV1';
import {privateWalkthroughJobEligibilityV1} from './privateWalkthroughJobEligibilityV1';
import {WalkthroughPrivateJobEligibilityReadoutV1} from '../components/WalkthroughPrivateJobEligibilityReadoutV1';

/** Synthetic receipt/adapter outputs only. Not a genuine native ZIP or
 * authenticated validator. In production the adapter owns these identities. */
const h=(c:string)=>c.repeat(64);
function setup(){
 const source={projectId:'sample',sha256:h('a'),documentVersion:1,profile:'test'} as unknown as WalkthroughSourceLinkV1;
 const record={sourceState:'current',rendererAdmission:false,durationSeconds:1,plan:{source,frameRate:4,shots:[{durationSeconds:1}]}} as unknown as WalkthroughSidecarRecord;
 const document={project:{id:'sample'},levels:[{id:'ground'}]} as WalkthroughExportSnapshotV4['document'];
 const base:WalkthroughExportSnapshotV4={document,historyOwner:{},owner:{projectId:'sample',replacementEpoch:1},checkedDocument:document,acceptedRecord:record,
 generation:2,activeLevelId:'ground',eligibleExportScope:true,sidecarPending:false,pendingThreeExports:0,producerOwner:null};
 let live:WalkthroughExportSnapshotV4|null=base;
 const w:PackageWitnessV2=Object.freeze({document,historyOwner:base.historyOwner,activeLevelId:base.activeLevelId,generation:base.generation,ownerEpoch:1,
 acceptedRecord:record,projectId:source.projectId,sourceSha256:source.sha256,source,archiveSha256:h('b'),sceneSha256:h('c'),sidecarSha256:h('d')});
 const q:VerifiedPrivateWalkthroughQueueViewV1=Object.freeze({witness:w,projectId:w.projectId,sourceSha256:w.sourceSha256,archiveSha256:w.archiveSha256,
 sceneSha256:w.sceneSha256,sidecarSha256:w.sidecarSha256,queueSha256:h('e'),jobFingerprintSha256:h('f'),referenceBindingSha256:h('1'),declaredSlots:4,
 pendingUnrendered:3,stagedOriginalPreviewOnly:1,acceptedFrames:null,renderedFrames:null,stationaryHoldImageReuseCredit:0,
 frameDispatchAllowed:false,videoAdmission:false,cancelled:false} as VerifiedPrivateWalkthroughQueueViewV1);
 let witness:PackageWitnessV2|null=w,queue:VerifiedPrivateWalkthroughQueueViewV1|null=q;
 const input={enabled:true,readLive:()=>live,adapter:{readWitness:()=>witness,readView:()=>queue}};
 const read=()=>privateWalkthroughJobEligibilityV1(input);
 const compare=()=>JSON.stringify({document,record});
 return {input,read,base,w,q,compare,setLive:(x:WalkthroughExportSnapshotV4|null)=>{live=x},setWitness:(x:PackageWitnessV2|null)=>{witness=x},setQueue:(x:VerifiedPrivateWalkthroughQueueViewV1|null)=>{queue=x}};
}
const noCredit={actualFinishedFrames:null,acceptedFrames:null,frameDispatchAllowed:false,resumeDispatchAllowed:false,videoAdmission:false};
describe('Private W5 job eligibility readout only, no dispatch',()=>{
 it('default OFF, out of scope and absent snapshots render nothing',()=>{
  const s=setup();expect(privateWalkthroughJobEligibilityV1({...s.input,enabled:false,readLive:()=>{throw Error('must not read')}})).toBeNull();
  s.setLive({...s.base,eligibleExportScope:false});expect(s.read()).toBeNull();
  s.setLive(null);expect(s.read()).toBeNull();
 });
 it('unchecked/stale plan, pending inspection and missing record do not publish counts',()=>{
  const s=setup();
  for(const delta of [{checkedDocument:null},{acceptedRecord:null},{sidecarPending:true},{generation:-1}]){
   s.setLive({...s.base,...delta});expect(s.read()).toEqual({state:'source-unconfirmed',planned:null,pendingReference:null,stagedOriginalPreview:null,...noCredit});
  }
 });
 it('separates input preparation, absent package, missing authenticated receipt and reference-only data',()=>{
  const s=setup();
  s.setLive({...s.base,pendingThreeExports:1,producerOwner:{}});expect(s.read()).toMatchObject({state:'package-preparing',planned:4,pendingReference:null,...noCredit});
  s.setLive(s.base);s.setWitness(null);expect(s.read()).toMatchObject({state:'package-required',planned:4,pendingReference:null,...noCredit});
  s.setWitness(s.w);s.setQueue(null);expect(s.read()).toMatchObject({state:'external-receipt-required',planned:4,pendingReference:null,...noCredit});
  s.setQueue(s.q);expect(s.read()).toEqual({state:'reference-only-blocked',planned:4,pendingReference:3,stagedOriginalPreview:1,...noCredit});
 });
 it('no completed count including all pending or all staged reference-only slots',()=>{
  const s=setup();
  for(const [pendingUnrendered,stagedOriginalPreviewOnly] of [[4,0],[0,4]]){
   s.setQueue({...s.q,pendingUnrendered,stagedOriginalPreviewOnly});expect(s.read()).toMatchObject({state:'reference-only-blocked',pendingReference:pendingUnrendered,stagedOriginalPreview:stagedOriginalPreviewOnly,...noCredit});
  }
 });
 it('malformed matching reference refuses claims of acceptance, rendering, dispatch and impossible counts',()=>{
  const s=setup();
  for(const bad of [{renderedFrames:1},{acceptedFrames:0},{frameDispatchAllowed:true},{videoAdmission:true},{pendingUnrendered:4},{archiveSha256:h('0')}]) {
   s.setQueue({...s.q,...bad} as VerifiedPrivateWalkthroughQueueViewV1);expect(s.read()).toMatchObject({state:'external-receipt-required',pendingReference:null,stagedOriginalPreview:null,...noCredit});
  }
 });
 it('cancel is not completion; reopened or newly issued witness with identical bytes needs new receipt',()=>{
  const s=setup();s.setQueue({...s.q,cancelled:true});expect(s.read()).toMatchObject({state:'reference-cancelled',pendingReference:3,stagedOriginalPreview:1,...noCredit});
  s.setLive({...s.base,owner:{...s.base.owner,replacementEpoch:2}});expect(s.read()).toMatchObject({state:'package-required',pendingReference:null,...noCredit});
  s.setLive(s.base);s.setWitness(Object.freeze({...s.w}));expect(s.read()).toMatchObject({state:'external-receipt-required',pendingReference:null,...noCredit});
 });
 it('committed epoch/history/document/level/generation changes reject old witness even if same source hash',()=>{
  const s=setup();
  const newDoc={...s.base.document};
  for(const delta of [{owner:{...s.base.owner,replacementEpoch:2}},{historyOwner:{}},{document:newDoc,checkedDocument:newDoc},{generation:3}]){
   s.setLive({...s.base,...delta});expect(s.read()).toMatchObject({state:'package-required',planned:4,pendingReference:null,...noCredit});
  }
 });
 it('snapshot movement or authority revocation mid-read suppresses stale values; thrown accessor fails closed',()=>{
  const s=setup();let reads=0;
  const changed={...s.base,owner:{...s.base.owner,replacementEpoch:2}};
  expect(privateWalkthroughJobEligibilityV1({...s.input,readLive:()=>++reads===1?s.base:changed})).toBeNull();
  let calls=0;expect(privateWalkthroughJobEligibilityV1({...s.input,adapter:{readWitness:()=>s.w,readView:()=>++calls===1?s.q:null}})).toMatchObject({state:'external-receipt-required',pendingReference:null,...noCredit});
  expect(privateWalkthroughJobEligibilityV1({...s.input,readLive:()=>{throw Error('disposed')}})).toBeNull();
 });
 it('readout leaves fixture/design/record serialization intact, no interactive/render authority',()=>{
  const s=setup(),before=s.compare(),element=WalkthroughPrivateJobEligibilityReadoutV1(s.input);
  const html=renderToStaticMarkup(element);expect(html).toContain('reference-only-blocked');expect(html).toContain('完成確認');expect(html).toContain('—');
  expect(html).not.toMatch(/<button|<input|role="progressbar"|<video|<a |%/);expect(s.compare()).toBe(before);
  expect(renderToStaticMarkup(WalkthroughPrivateJobEligibilityReadoutV1({...s.input,enabled:false}))).toBe('');
 });
});
