import {describe,expect,it,vi} from 'vitest';
import {createDefaultProject} from '../data/templates';
import {makeDocument} from './storage';
import {deriveWalkthroughSourceLinkV1,type WalkthroughPlanV1,type WalkthroughSourceLinkV1} from './walkthroughPlanV1';
import {WALKTHROUGH_SIDECAR_MAX_BYTES,acceptWalkthroughSidecarRecord,canUseWalkthroughSidecarScope,clearWalkthroughSidecarRecord,emptyWalkthroughSidecarSession,prepareWalkthroughSidecarDownload,prepareWalkthroughSidecarImport,reconcileWalkthroughSidecarSession,refreshWalkthroughSidecarRecord,type WalkthroughSidecarScope} from './walkthroughSidecarSessionV1';

const scope:WalkthroughSidecarScope={viewMode:'three',committedTemplate:'presentation',rightTab:'view',panelAvailable:true,topologyPending:false,appDialogOpen:false,tenantConceptActive:false,pendingThreeExports:0};
const doc=()=>makeDocument({...createDefaultProject('cafe'),id:'project-a'},[],[],[]);
const owner={projectId:'project-a',replacementEpoch:1};
const sidecar=(source:WalkthroughSourceLinkV1):WalkthroughPlanV1=>({
 app:'floorplan-walkthrough-plan',version:1,id:'plan-a',title:'参考動画',coordinateUnit:'mm',timeUnit:'seconds',axis:'plan-x-right-y-down-local-fl',source:{...source},aspect:{width:16,height:9},frameRate:24,
 shots:[{id:'shot-a',title:'外観',levelId:'level_ground',domain:'exterior',durationSeconds:2,transition:{kind:'start'},eyeHeightMm:1620,lens:{focalLengthMm:26,sensorWidthMm:36,nearClipMm:50},
  position:{interpolation:'linear',keys:[{timeSeconds:0,xMm:100,yMm:15000},{timeSeconds:2,xMm:200,yMm:14000}]},
  aim:{kind:'target',track:{interpolation:'linear',keys:[{timeSeconds:0,xMm:100,yMm:10000,flMm:1450},{timeSeconds:2,xMm:200,yMm:10000,flMm:1450}]}}}]
});
const source=async(d=doc())=>{const link=await deriveWalkthroughSourceLinkV1(d);if(!link)throw Error('fixture source unavailable');return {d,plan:sidecar(link)}};
const fakeFile=(raw:string)=>{const bytes=new TextEncoder().encode(raw);return {size:bytes.byteLength,arrayBuffer:vi.fn(async()=>bytes.slice().buffer)}};
describe('sidecar scope and memory owner',()=>{
 it('admits committed 3D presentation/walkthrough only, with no pending modal/GLB or inaccessible drawer',()=>{
  expect(canUseWalkthroughSidecarScope(scope)).toBe(true);expect(canUseWalkthroughSidecarScope({...scope,committedTemplate:'walkthrough'})).toBe(true);
  for(const patch of [{viewMode:'plan'},{viewMode:'split'},{committedTemplate:'work'},{committedTemplate:'coordination'},{rightTab:'other'},{panelAvailable:false},{topologyPending:true},{appDialogOpen:true},{tenantConceptActive:true},{pendingThreeExports:1}] as const)expect(canUseWalkthroughSidecarScope({...scope,...patch})).toBe(false);
 });
 it('explicit replacement even same project id clears memory; late record and late clear do not alter newer session',async()=>{
  const {d,plan}=await source();const ready=await refreshWalkthroughSidecarRecord(plan,d,()=>true);if(!ready.ok)throw Error('fixture invalid');
  const empty=emptyWalkthroughSidecarSession(owner),loaded=acceptWalkthroughSidecarRecord(empty,owner,ready.record,()=>true);
  expect(loaded.record).toBe(ready.record);expect(reconcileWalkthroughSidecarSession(loaded,{...owner})).toBe(loaded);
  const replacement={...owner,replacementEpoch:2},current=reconcileWalkthroughSidecarSession(loaded,replacement);expect(current.record).toBeNull();
  expect(acceptWalkthroughSidecarRecord(current,owner,ready.record,()=>true)).toBe(current);
  expect(clearWalkthroughSidecarRecord(current,owner,()=>true)).toBe(current);
  expect(acceptWalkthroughSidecarRecord(loaded,owner,ready.record,()=>false)).toBe(loaded);
  expect(clearWalkthroughSidecarRecord(loaded,owner,()=>true).record).toBeNull();
  expect(reconcileWalkthroughSidecarSession(loaded,{projectId:'foreign',replacementEpoch:1}).record).toBeNull();
 });
});
describe('local strict file import and separate save',()=>{
 it('valid same-project sidecar loads read-only record, exact semantic JSON save, native document unchanged',async()=>{
  const {d,plan}=await source();const before=JSON.stringify(d);const r=await prepareWalkthroughSidecarImport(fakeFile(JSON.stringify(plan)),d,()=>true);
  expect(r).toMatchObject({ok:true,record:{sourceState:'current',rendererAdmission:false,collision:'not-assessed'}});if(!r.ok)throw Error('invalid');
  const out=prepareWalkthroughSidecarDownload(r.record.plan,owner,()=>true);expect(out).toMatchObject({ok:true,file:{filename:'walkthrough_plan-a.floorplan-walkthrough.json'}});if(!out.ok)throw Error('invalid');
  expect(JSON.parse(out.file.json)).toEqual(plan);expect(JSON.stringify(d)).toBe(before);
 });
 it('pre-read size caps and malformed/invalid bytes fail closed without structure fabrication',async()=>{
  const d=doc(),oversized={size:WALKTHROUGH_SIDECAR_MAX_BYTES+1,arrayBuffer:vi.fn(async()=>new ArrayBuffer(1))};
  expect(await prepareWalkthroughSidecarImport(oversized,d,()=>true)).toEqual({ok:false,issue:'file-size'});expect(oversized.arrayBuffer).not.toHaveBeenCalled();
  expect(await prepareWalkthroughSidecarImport(fakeFile('{'),d,()=>true)).toEqual({ok:false,issue:'invalid-json'});
  const malformed=new Uint8Array([0xc3,0x28]);expect(await prepareWalkthroughSidecarImport({size:2,arrayBuffer:async()=>malformed.slice().buffer},d,()=>true)).toEqual({ok:false,issue:'invalid-json'});
  expect(await prepareWalkthroughSidecarImport(fakeFile(JSON.stringify(d)),d,()=>true)).toEqual({ok:false,issue:'invalid-plan'});
 });
 it('foreign project never exposes its plan or title; current project with changed source remains stale and immutable link is savable',async()=>{
  const {d,plan}=await source(),foreign={...plan,source:{...plan.source,projectId:'foreign'},title:'private-other-title'};
  expect(await prepareWalkthroughSidecarImport(fakeFile(JSON.stringify(foreign)),d,()=>true)).toEqual({ok:false,issue:'foreign-project'});
  const next={...d,project:{...d.project,depth:d.project.depth+1}};
  const r=await prepareWalkthroughSidecarImport(fakeFile(JSON.stringify(plan)),next,()=>true);expect(r).toMatchObject({ok:true,record:{sourceState:'stale',sourceIssue:'source-fingerprint-changed',rendererAdmission:false}});if(!r.ok)throw Error('invalid');
  const save=prepareWalkthroughSidecarDownload(r.record.plan,owner,()=>true);if(!save.ok)throw Error('invalid');expect(JSON.parse(save.file.json).source).toEqual(plan.source);
  expect(await refreshWalkthroughSidecarRecord(r.record.plan,d,()=>true)).toMatchObject({ok:true,record:{sourceState:'current'}});
 });
 it('expired asynchronous file read, refresh or save lease cannot publish data',async()=>{
  const {d,plan}=await source();const bytes=new TextEncoder().encode(JSON.stringify(plan));let alive=true;
  const file={size:bytes.byteLength,arrayBuffer:async()=>{alive=false;return bytes.slice().buffer}};
  expect(await prepareWalkthroughSidecarImport(file,d,()=>alive)).toEqual({ok:false,issue:'stale-session'});
  let calls=0;expect(await refreshWalkthroughSidecarRecord(plan,d,()=>++calls===1)).toEqual({ok:false,issue:'stale-session'});
  expect(prepareWalkthroughSidecarDownload(plan,owner,()=>false)).toEqual({ok:false,issue:'stale-session'});
 });
});
