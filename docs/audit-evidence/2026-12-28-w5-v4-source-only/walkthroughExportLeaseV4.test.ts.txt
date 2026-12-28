import {describe,it,expect} from 'vitest';
import {createDefaultProject} from '../data/templates';
import {makeDocument} from './storage';
import {deriveWalkthroughSourceLinkV1,inspectWalkthroughPlanV1,type WalkthroughPlanV1} from './walkthroughPlanV1';
import {WalkthroughExportLeaseCoordinatorV4,type WalkthroughExportSnapshotV4} from './walkthroughExportLeaseV4';

async function snapshot():Promise<WalkthroughExportSnapshotV4>{
 const document=makeDocument({...createDefaultProject('cafe'),id:'lease-a'},[],[],[]);
 const source=await deriveWalkthroughSourceLinkV1(document);if(!source)throw Error('fixture source');
 const p:WalkthroughPlanV1={app:'floorplan-walkthrough-plan',version:1,id:'ep',title:'参考',coordinateUnit:'mm',timeUnit:'seconds',axis:'plan-x-right-y-down-local-fl',source,aspect:{width:16,height:9},frameRate:4,shots:[{
  id:'s',title:'視点',levelId:'level_ground',domain:'interior',durationSeconds:1,transition:{kind:'start'},eyeHeightMm:1620,lens:{focalLengthMm:24,sensorWidthMm:36,nearClipMm:50},position:{interpolation:'linear',keys:[{timeSeconds:0,xMm:2000,yMm:2000},{timeSeconds:1,xMm:2100,yMm:2000}]},aim:{kind:'target',track:{interpolation:'linear',keys:[{timeSeconds:0,xMm:3000,yMm:3000,flMm:1400},{timeSeconds:1,xMm:3100,yMm:3000,flMm:1400}]}}
 }]};
 const record=await inspectWalkthroughPlanV1(p,document);if(!record.ok||record.sourceState!=='current')throw Error('fixture record');
 return {document,historyOwner:{},owner:{projectId:'lease-a',replacementEpoch:1},checkedDocument:document,acceptedRecord:record,generation:1,activeLevelId:'level_ground',eligibleExportScope:true,sidecarPending:false,pendingThreeExports:0,producerOwner:null};
}
describe('separate synchronous W5 V4 export lease proposal',()=>{
 it('valid committed source, one synchronous lock, no download until actual producer completes',async()=>{
  const s=await snapshot(),c=new WalkthroughExportLeaseCoordinatorV4(),l=c.begin(s)!;expect(l).not.toBeNull();expect(c.begin(s)).toBeNull();expect(c.isBusy()).toBe(true);
  expect(c.currentHandoff(l,s)).toBe(l.handoff);expect(c.canDownload(l,s)).toBe(false);expect(c.startProducer(l,s)).toBe(true);expect(c.startProducer(l,s)).toBe(false);
  const own={...s,producerOwner:l.token,pendingThreeExports:1};expect(c.currentHandoff(l,own)).toBe(l.handoff);expect(c.canDownload(l,own)).toBe(false);expect(c.completeProducer(l,own)).toBe(false);
  const settled={...own,pendingThreeExports:0};expect(c.completeProducer(l,settled)).toBe(true);expect(c.canDownload(l,settled)).toBe(false);
  expect(c.canDownload(l,s)).toBe(true);expect(c.currentHandoff(l,s)).toBe(l.handoff);expect(c.finish(l,s)).toBe(true);expect(c.isBusy()).toBe(false);expect(c.canDownload(l,s)).toBe(false);
 });
 it('owner token, not any count, authorizes in-flight source; synchronous count may lag',async()=>{
  const s=await snapshot(),c=new WalkthroughExportLeaseCoordinatorV4(),l=c.begin(s)!;expect(c.startProducer(l,s)).toBe(true);
  expect(c.currentHandoff(l,{...s,pendingThreeExports:1})).toBeNull();
  expect(c.currentHandoff(l,{...s,pendingThreeExports:1,producerOwner:{}})).toBeNull();
  expect(c.currentHandoff(l,{...s,pendingThreeExports:2,producerOwner:l.token})).toBeNull();
  expect(c.currentHandoff(l,{...s,pendingThreeExports:0,producerOwner:l.token})).toBe(l.handoff);
 });
 it('rejects stale or unconfirmed exact accepted record, wrong owner, missing checked source and busy state',async()=>{
  const s=await snapshot(),c=new WalkthroughExportLeaseCoordinatorV4();for(const p of [{checkedDocument:null},{acceptedRecord:null},{eligibleExportScope:false},{sidecarPending:true},{generation:-1},{pendingThreeExports:1},{producerOwner:{}},{owner:{projectId:'other',replacementEpoch:1}},{activeLevelId:'missing'}])expect(c.begin({...s,...p})).toBeNull();
  expect(c.begin({...s,acceptedRecord:{...s.acceptedRecord!,sourceState:'stale'}})).toBeNull();expect(c.isBusy()).toBe(false);
 });
 it('changed source/checked snapshot/record/history/level or same-ID replacement invalidates lease even if content seems identical',async()=>{
  const s=await snapshot(),c=new WalkthroughExportLeaseCoordinatorV4(),l=c.begin(s)!;for(const p of [{document:{...s.document}},{checkedDocument:{...s.document}},{acceptedRecord:{...s.acceptedRecord!}},{historyOwner:{}},{generation:2},{owner:{...s.owner,replacementEpoch:2}},{activeLevelId:'other'},{eligibleExportScope:false},{sidecarPending:true}])expect(c.currentHandoff(l,{...s,...p})).toBeNull();
  expect(c.currentHandoff(l,s)).toBe(l.handoff);
 });
 it('cancellation never frees an actual in-flight producer or enables a second request',async()=>{
  const s=await snapshot(),c=new WalkthroughExportLeaseCoordinatorV4(),l=c.begin(s)!;c.startProducer(l,s);const own={...s,producerOwner:l.token,pendingThreeExports:1};
  expect(c.revoke(l)).toBe(true);expect(c.currentHandoff(l,own)).toBeNull();expect(c.finish(l,own)).toBe(false);expect(c.begin(s)).toBeNull();expect(c.completeProducer(l,{...own,pendingThreeExports:0})).toBe(false);expect(c.finish(l,s)).toBe(false);expect(c.settleRevokedProducer(l,{...own,pendingThreeExports:1})).toBe(false);expect(c.settleRevokedProducer(l,{...own,pendingThreeExports:0})).toBe(true);expect(c.canDownload(l,s)).toBe(false);expect(c.finish(l,s)).toBe(true);
  const newer=c.begin({...s,generation:2})!;expect(newer).not.toBeNull();expect(c.revoke(l)).toBe(false);expect(c.finish(l,s)).toBe(false);expect(c.isBusy()).toBe(true);
 });
 it('committed invalidation is irreversible even if an identical old snapshot is later observed',async()=>{
  const s=await snapshot(),c=new WalkthroughExportLeaseCoordinatorV4(),l=c.begin(s)!;
  expect(c.observeCommitted(l,s)).toBe(true);expect(c.observeCommitted(l,{...s,generation:2})).toBe(false);expect(c.currentHandoff(l,s)).toBeNull();expect(c.observeCommitted(l,s)).toBe(false);expect(c.begin(s)).toBeNull();expect(c.finish(l,s)).toBe(true);
 });
 it('stale source after producer result/ZIP await cannot save; source view remains untouched',async()=>{
  const s=await snapshot(),before=JSON.stringify(s.document),c=new WalkthroughExportLeaseCoordinatorV4(),l=c.begin(s)!;c.startProducer(l,s);c.completeProducer(l,{...s,producerOwner:l.token});
  expect(c.canDownload(l,s)).toBe(true);expect(c.canDownload(l,{...s,document:{...s.document},generation:2})).toBe(false);expect(c.canDownload(l,{...s,eligibleExportScope:false})).toBe(false);expect(c.canDownload(l,{...s,owner:{...s.owner,replacementEpoch:2}})).toBe(false);expect(JSON.stringify(s.document)).toBe(before);
 });
});
