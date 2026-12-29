import {describe,it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {WalkthroughPrivateProgressSummaryV1,privateWalkthroughPlannedFramesV1,privateWalkthroughStatusReadoutV1,type PrivateWalkthroughPackageWitnessV1,type VerifiedPrivateWalkthroughQueueViewV1} from './WalkthroughPrivateProgressSummaryV1';
import {validateWalkthroughPlanV1,type WalkthroughPlanV1,type WalkthroughShotV1} from '../lib/walkthroughPlanV1';
import type {WalkthroughSidecarRecord} from '../lib/walkthroughSidecarSessionV1';
const hash=(c:string)=>c.repeat(64);
const source={projectId:'fictional-bakery-mugi-20261227',documentVersion:4 as const,profile:'native-v4-scene-no-view-time-sha256-v1' as const,sha256:hash('a')};
const shot:WalkthroughShotV1={id:'entry',title:'入口',levelId:'ground',domain:'interior',durationSeconds:2,transition:{kind:'start'},eyeHeightMm:1620,lens:{focalLengthMm:24,sensorWidthMm:36,nearClipMm:50},position:{interpolation:'linear',keys:[{timeSeconds:0,xMm:0,yMm:0},{timeSeconds:2,xMm:100,yMm:0}]},aim:{kind:'target',track:{interpolation:'linear',keys:[{timeSeconds:0,xMm:1000,yMm:1000,flMm:1400},{timeSeconds:2,xMm:1000,yMm:1000,flMm:1400}]}}};
const plan:WalkthroughPlanV1={app:'floorplan-walkthrough-plan',version:1,id:'planned',title:'参考',coordinateUnit:'mm',timeUnit:'seconds',axis:'plan-x-right-y-down-local-fl',source,aspect:{width:16,height:9},frameRate:24,shots:[shot,{...shot,id:'sales',transition:{kind:'hard-cut',reason:'editorial'}},{...shot,id:'return',transition:{kind:'hard-cut',reason:'editorial'}}]};
const valid=validateWalkthroughPlanV1(plan);if(!valid.ok)throw Error('test plan invalid');
const record:WalkthroughSidecarRecord={...valid,sourceState:'current',rendererAdmission:false};
const witness:PrivateWalkthroughPackageWitnessV1={ownerEpoch:2,acceptedRecord:record,projectId:source.projectId,sourceSha256:source.sha256,archiveSha256:hash('b'),sceneSha256:hash('c'),sidecarSha256:hash('d')};
const status:VerifiedPrivateWalkthroughQueueViewV1={witness,queueSha256:hash('e'),jobFingerprintSha256:hash('f'),referenceBindingSha256:hash('1'),projectId:source.projectId,sourceSha256:source.sha256,archiveSha256:witness.archiveSha256,sceneSha256:witness.sceneSha256,sidecarSha256:witness.sidecarSha256,declaredSlots:144,pendingUnrendered:143,stagedOriginalPreviewOnly:1,acceptedFrames:null,renderedFrames:null,stationaryHoldImageReuseCredit:0,frameDispatchAllowed:false,videoAdmission:false,cancelled:false};
const ready={enabled:true,ownerEpoch:2,record,witness,verifiedQueue:status};
describe('candidate private W5 read-only progress summary',()=>{
 it('exact plan-only 144 frames, OFF and stale hidden',()=>{
  expect(privateWalkthroughPlannedFramesV1(record)).toBe(144);
  expect(privateWalkthroughStatusReadoutV1({...ready,enabled:false})).toBeNull();
  expect(privateWalkthroughStatusReadoutV1({...ready,record:{...record,sourceState:'stale'}})).toBeNull();
 });
 it('unverified progress never displays pending zero or historical counts',()=>{
  expect(privateWalkthroughStatusReadoutV1({...ready,verifiedQueue:null})).toEqual({planned:144,pending:null,originalPreview:null,kind:'unverified-progress'});
  const html=renderToStaticMarkup(<WalkthroughPrivateProgressSummaryV1 {...ready} verifiedQueue={null}/>);
  expect(html).toContain('進捗未照合');expect(html).not.toContain('143');
 });
 it('verified current package reference displays original-only staged preview, no playable progress',()=>{
  expect(privateWalkthroughStatusReadoutV1(ready)).toEqual({planned:144,pending:143,originalPreview:1,kind:'matched-reference'});
  const html=renderToStaticMarkup(<WalkthroughPrivateProgressSummaryV1 {...ready}/>);
  expect(html).toContain('144');expect(html).toContain('143');expect(html).toContain('元画像プレビュー');expect(html).toContain('動画生成・レンダリング実行は未対応');
  expect(html).not.toMatch(/<button|<progress|role="progressbar"/);
 });
 it('reference and owner replacement invalidates status even with same project',()=>{
  expect(privateWalkthroughStatusReadoutV1({...ready,ownerEpoch:3})?.kind).toBe('unverified-progress');
  expect(privateWalkthroughStatusReadoutV1({...ready,record:{...record}})?.kind).toBe('unverified-progress');
  expect(privateWalkthroughStatusReadoutV1({...ready,witness:{...witness}})?.kind).toBe('unverified-progress');
 });
 it('rejects stale source, archive, scene or sidecar independently',()=>{
  for(const k of ['sourceSha256','archiveSha256','sceneSha256','sidecarSha256'] as const){
   expect(privateWalkthroughStatusReadoutV1({...ready,verifiedQueue:{...status,[k]:hash('2')}})?.kind).toBe('unverified-progress');
  }
 });
 it('rejects count mismatch or false rendering/dispatch credit, cancels remain reference only',()=>{
  for(const q of [{...status,pendingUnrendered:144},{...status,acceptedFrames:1},{...status,renderedFrames:1},{...status,stationaryHoldImageReuseCredit:1},{...status,frameDispatchAllowed:true}]){
   expect(privateWalkthroughStatusReadoutV1({...ready,verifiedQueue:q as unknown as VerifiedPrivateWalkthroughQueueViewV1})?.kind).toBe('unverified-progress');
  }
  expect(privateWalkthroughStatusReadoutV1({...ready,verifiedQueue:{...status,cancelled:true}})?.kind).toBe('cancelled-reference');
 });
});
