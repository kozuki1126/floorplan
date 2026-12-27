import {describe,expect,it} from 'vitest';
import {buildWalkthroughExistingShotEditV1,canAcceptExistingShotEditV1,prepareExistingShotEditV1,walkthroughInspectorDecimalV1,walkthroughInspectorKeysV1,walkthroughInspectorRawV1} from './walkthroughShotInspectorV1';
import {validateWalkthroughPlanV1,type WalkthroughPlanV1,type WalkthroughShotV1} from './walkthroughPlanV1';
import type {WalkthroughSidecarRecord} from './walkthroughSidecarSessionV1';
const a:WalkthroughShotV1={id:'outside',title:'外観',levelId:'l1',domain:'exterior',durationSeconds:5,transition:{kind:'start'},eyeHeightMm:1620,lens:{focalLengthMm:26,sensorWidthMm:36,nearClipMm:50},position:{interpolation:'linear',keys:[{timeSeconds:0,xMm:3950,yMm:18250},{timeSeconds:2.5,xMm:4200,yMm:16000},{timeSeconds:5,xMm:5050,yMm:13900}]},aim:{kind:'target',track:{interpolation:'linear',keys:[{timeSeconds:0,xMm:4500,yMm:11500,flMm:1450},{timeSeconds:5,xMm:5050,yMm:11500,flMm:1450}]}}};
const b:WalkthroughShotV1={...a,id:'inside',title:'内観',domain:'interior',transition:{kind:'hard-cut',reason:'closed-door-reference',openingId:'door-a'},aim:{kind:'yaw-pitch',yaw:{interpolation:'linear',keys:[{timeSeconds:0,degrees:0},{timeSeconds:2.5,degrees:-18},{timeSeconds:5,degrees:30}]},pitch:{interpolation:'linear',keys:[{timeSeconds:0,degrees:-5},{timeSeconds:5,degrees:-8}]}}};
const plan:WalkthroughPlanV1={app:'floorplan-walkthrough-plan',version:1,id:'plan-a',title:'参照カフェ',coordinateUnit:'mm',timeUnit:'seconds',axis:'plan-x-right-y-down-local-fl',source:{projectId:'a',documentVersion:4,profile:'native-v4-scene-no-view-time-sha256-v1',sha256:'a'.repeat(64)},aspect:{width:16,height:9},frameRate:24,shots:[a,b]};
const v=validateWalkthroughPlanV1(plan);if(!v.ok)throw Error('invalid fixture');
const record:WalkthroughSidecarRecord={...v,sourceState:'current',rendererAdmission:false};
describe('W4a existing shot raw input and fixed-time operation boundary',()=>{
 it('rejects blank, exponent, extra precision, commas, whitespace, sign alone; preserves exact signed decimals',()=>{
  for(const raw of ['', ' ', '1e2','NaN','Infinity','1600.01','1,000','+1','-','1.','0.00',' 1','1 '])expect(walkthroughInspectorDecimalV1(raw)).toBeNull();
  for(const [raw,value]of [['1600.1',1600.1],['-0.1',-.1],['0',0],['1620',1620]] as const)expect(walkthroughInspectorDecimalV1(raw)).toBe(value);
 });
 it('builds complete basics, rejects missing/extra fields and invalid lens without mutation',()=>{
  const raw=walkthroughInspectorRawV1(a,'basics',0)!;expect(Object.keys(raw)).toEqual(['title','eyeHeightMm','focalLengthMm','sensorWidthMm','nearClipMm']);
  const changed=buildWalkthroughExistingShotEditV1(a,'basics',0,{...raw,eyeHeightMm:'1600.1',focalLengthMm:'28'});
  const result=prepareExistingShotEditV1(record,changed);
  expect(result).toEqual({kind:'changed',plan:{...plan,shots:[{...a,eyeHeightMm:1600.1,lens:{...a.lens,focalLengthMm:28}},b]}});
  expect(buildWalkthroughExistingShotEditV1(a,'basics',0,{...raw,unexpected:'1'})).toBeNull();
  expect(buildWalkthroughExistingShotEditV1(a,'basics',0,{title:'短い'})).toBeNull();
  expect(prepareExistingShotEditV1(record,buildWalkthroughExistingShotEditV1(a,'basics',0,{...raw,focalLengthMm:'101'}))).toEqual({kind:'invalid'});
  expect(prepareExistingShotEditV1(record,buildWalkthroughExistingShotEditV1(a,'basics',0,raw))).toEqual({kind:'unchanged'});
  expect(record.plan).toEqual(plan);
 });
 it('only existing key value, fixed local time, mode-specific tracks and exact other fields',()=>{
  const raw=walkthroughInspectorRawV1(a,'position',2.5)!;
  const action=buildWalkthroughExistingShotEditV1(a,'position',2.5,{...raw,xMm:'4200.1'});
  expect(action).toEqual({kind:'replace-key',shotId:'outside',track:'position',previousTimeSeconds:2.5,key:{timeSeconds:2.5,xMm:4200.1,yMm:16000}});
  const result=prepareExistingShotEditV1(record,action);
  expect(result).toEqual({kind:'changed',plan:{...plan,shots:[{...a,position:{...a.position,keys:[a.position.keys[0],{...a.position.keys[1],xMm:4200.1},a.position.keys[2]]}},b]}});
  expect(walkthroughInspectorKeysV1(a,'yaw')).toEqual([]);expect(walkthroughInspectorRawV1(b,'target',0)).toBeNull();
  expect(walkthroughInspectorRawV1(b,'yaw',2.5)).toEqual({degrees:'-18'});expect(walkthroughInspectorRawV1(a,'target',0)).toEqual({xMm:'4500',yMm:'11500',flMm:'1450'});
  expect(buildWalkthroughExistingShotEditV1(a,'position',2.501,raw)).toBeNull();
  expect(prepareExistingShotEditV1(record,{...action,key:{timeSeconds:2.6,xMm:4200,yMm:16000}})).toEqual({kind:'invalid'});
  for(const denied of [{kind:'duration-keep-key-times',shotId:'outside',durationSeconds:5.5},{kind:'append-shot',shot:b},{kind:'remove-key',shotId:'outside',track:'position',previousTimeSeconds:2.5},{kind:'transition',shotId:'inside',transition:{kind:'hard-cut',reason:'editorial'}}])expect(prepareExistingShotEditV1(record,denied)).toEqual({kind:'invalid'});
 });
 it('source immutable, current never invalidated, stale never promoted by editing',()=>{
  expect(canAcceptExistingShotEditV1(record,record)).toBe(true);
  const stale:WalkthroughSidecarRecord={...record,sourceState:'stale',sourceIssue:'source-fingerprint-changed'};
  const missing:WalkthroughSidecarRecord={...record,sourceState:'stale',sourceIssue:'missing-level'};
  const unknown:WalkthroughSidecarRecord={...record,sourceState:'source-unconfirmed'};
  expect(canAcceptExistingShotEditV1(record,stale)).toBe(false);
  expect(canAcceptExistingShotEditV1(record,missing)).toBe(false);
  expect(canAcceptExistingShotEditV1(stale,stale)).toBe(true);
  expect(canAcceptExistingShotEditV1(stale,record)).toBe(false);
  expect(canAcceptExistingShotEditV1(unknown,unknown)).toBe(true);
  expect(canAcceptExistingShotEditV1(missing,record)).toBe(false);
  expect(canAcceptExistingShotEditV1(record,{...record,plan:{...plan,source:{...plan.source,sha256:'b'.repeat(64)}}})).toBe(false);
 });
});
