import {describe,it,expect} from 'vitest';
import {createDefaultProject} from '../data/templates';
import {makeDocument} from './storage';
import {deriveWalkthroughSourceLinkV1,inspectWalkthroughPlanV1,type WalkthroughPlanV1} from './walkthroughPlanV1';
import {readWalkthroughAcceptedExportReferenceV4} from './useWalkthroughSidecarAppSession';
import {createWalkthroughPackageBridgeV4,canStartWalkthroughAwareThreeExportV4} from './useWalkthroughPackageExportV4';
import type {WalkthroughExportSnapshotV4} from './walkthroughExportLeaseV4';
async function ready(){
 const document=makeDocument({...createDefaultProject('cafe'),id:'bridge-a'},[],[],[]),source=await deriveWalkthroughSourceLinkV1(document);if(!source)throw Error('source');
 const p:WalkthroughPlanV1={app:'floorplan-walkthrough-plan',version:1,id:'p',title:'参考',coordinateUnit:'mm',timeUnit:'seconds',axis:'plan-x-right-y-down-local-fl',source,aspect:{width:16,height:9},frameRate:4,shots:[{id:'s',title:'視点',levelId:'level_ground',domain:'interior',durationSeconds:1,transition:{kind:'start'},eyeHeightMm:1620,lens:{focalLengthMm:24,sensorWidthMm:36,nearClipMm:50},position:{interpolation:'linear',keys:[{timeSeconds:0,xMm:2000,yMm:2000},{timeSeconds:1,xMm:2100,yMm:2000}]},aim:{kind:'target',track:{interpolation:'linear',keys:[{timeSeconds:0,xMm:3000,yMm:3000,flMm:1400},{timeSeconds:1,xMm:3100,yMm:3000,flMm:1400}]}}}]};
 const record=await inspectWalkthroughPlanV1(p,document);if(!record.ok||record.sourceState!=='current')throw Error('plan');
 const state={session:{owner:{projectId:document.project.id,replacementEpoch:1},record},checked:document,pending:false};
 const snap:WalkthroughExportSnapshotV4={document,historyOwner:{},owner:state.session.owner,checkedDocument:document,acceptedRecord:record,generation:1,activeLevelId:document.levels[0]!.id,eligibleExportScope:true,sidecarPending:false,pendingThreeExports:0,producerOwner:null};return {document,state,snap};
}
describe('separate package bridge and read-only accepted export reference',()=>{
 it('accepted exact view record may be read in export scope without calling view save or mutating source',async()=>{
  const {state,document}=await ready(),before=JSON.stringify(state);
  expect(readWalkthroughAcceptedExportReferenceV4(state,document,1,1)).toEqual({record:state.session.record,checkedDocument:document});
  expect(readWalkthroughAcceptedExportReferenceV4(state,document,1,2)).toBeNull();
  expect(readWalkthroughAcceptedExportReferenceV4(state,{...document},1,1)).toBeNull();
  expect(readWalkthroughAcceptedExportReferenceV4({...state,pending:true},document,1,1)).toBeNull();
  expect(readWalkthroughAcceptedExportReferenceV4({...state,session:{...state.session,record:null}},document,1,1)).toBeNull();
  expect(JSON.stringify(state)).toBe(before);
 });
 it('normal 3D requests admitted by default; only active package token accepted during package, normal resumes after exact settlement',async()=>{
  const {snap}=await ready(),b=createWalkthroughPackageBridgeV4(),other=createWalkthroughPackageBridgeV4();
  expect(canStartWalkthroughAwareThreeExportV4(b)).toBe(true);expect(canStartWalkthroughAwareThreeExportV4(b,{})).toBe(false);
  const l=b.coordinator.begin(snap)!;b.activeLease=l;expect(canStartWalkthroughAwareThreeExportV4(b)).toBe(false);expect(canStartWalkthroughAwareThreeExportV4(other)).toBe(true);
  expect(b.coordinator.startProducer(l,snap)).toBe(true);b.producerOwner=l.token;expect(canStartWalkthroughAwareThreeExportV4(b,l.token)).toBe(true);expect(canStartWalkthroughAwareThreeExportV4(b,{})).toBe(false);
  expect(b.coordinator.completeProducer(l,{...snap,producerOwner:l.token})).toBe(true);b.producerOwner=null;expect(canStartWalkthroughAwareThreeExportV4(b,l.token)).toBe(false);expect(b.coordinator.finish(l,snap)).toBe(true);b.activeLease=null;expect(canStartWalkthroughAwareThreeExportV4(b)).toBe(true);
 });
});
