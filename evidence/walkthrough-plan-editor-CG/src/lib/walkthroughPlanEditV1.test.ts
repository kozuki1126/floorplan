import {describe,expect,it} from 'vitest';
import {applyWalkthroughPlanEditV1,type WalkthroughPlanEditV1} from './walkthroughPlanEditV1';
import type {WalkthroughPlanV1,WalkthroughShotV1} from './walkthroughPlanV1';
const clone=<T>(x:T):T=>JSON.parse(JSON.stringify(x));
const shot=(id='outside'):WalkthroughShotV1=>({id,title:'外観',levelId:'level_ground',domain:'exterior',durationSeconds:5,transition:{kind:'start'},eyeHeightMm:1620,lens:{focalLengthMm:26,sensorWidthMm:36,nearClipMm:50},position:{interpolation:'smoothstep',keys:[{timeSeconds:0,xMm:3950,yMm:18250},{timeSeconds:5,xMm:5050,yMm:13900}]},aim:{kind:'target',track:{interpolation:'linear',keys:[{timeSeconds:0,xMm:4500,yMm:11500,flMm:1450},{timeSeconds:5,xMm:5050,yMm:11500,flMm:1450}]}}});
const inside=():WalkthroughShotV1=>({...shot('inside'),title:'内観',domain:'interior',durationSeconds:8,transition:{kind:'hard-cut',reason:'closed-door-reference',openingId:'door-e01'},position:{interpolation:'smoothstep',keys:[{timeSeconds:0,xMm:5000,yMm:10950},{timeSeconds:8,xMm:5000,yMm:5000}]},aim:{kind:'yaw-pitch',yaw:{interpolation:'smoothstep',keys:[{timeSeconds:0,degrees:0},{timeSeconds:2.64,degrees:-18},{timeSeconds:5.36,degrees:18},{timeSeconds:8,degrees:24}]},pitch:{interpolation:'smoothstep',keys:[{timeSeconds:0,degrees:-3},{timeSeconds:4.4,degrees:-5},{timeSeconds:8,degrees:-8}]}}});
const recipe=():WalkthroughPlanV1=>({app:'floorplan-walkthrough-plan',version:1,id:'plan-a',title:'朝灯珈琲・映像計画',coordinateUnit:'mm',timeUnit:'seconds',axis:'plan-x-right-y-down-local-fl',source:{projectId:'cafe-a',documentVersion:4,profile:'native-v4-scene-no-view-time-sha256-v1',sha256:'a'.repeat(64)},aspect:{width:16,height:9},frameRate:24,shots:[shot(),inside()]});
function apply(base:WalkthroughPlanV1,op:WalkthroughPlanEditV1){
 const before=clone(base),beforeOp=clone(op),r=applyWalkthroughPlanEditV1(base,op);expect(base).toEqual(before);expect(op).toEqual(beforeOp);
 if(!r.ok)throw Error(JSON.stringify(r));
 expect(r.plan.source).toEqual(base.source);expect(r.scope).toBe('editorial-plan-only');expect(r.collision).toBe('not-assessed');expect(r.render).toBe('not-assessed');
 return r.plan;
}
describe('W3 atomic editorial operations, no source rebind',()=>{
 it('appends explicit complete shot as hard cut; original two and source remain exact',()=>{
  const base=recipe(),third={...shot('third'),transition:{kind:'hard-cut',reason:'editorial'} as const};
  const next=apply(base,{kind:'append-shot',shot:third});expect(next.shots).toEqual([...base.shots,third]);expect(next.shots[2]).not.toBe(third);
 });
 it('rejects first/start, duplicate ID, level hard cut mismatch, source injection and unknown action',()=>{
  const b=recipe();
  for(const a of [{kind:'append-shot',shot:shot('third')},{kind:'append-shot',shot:inside()},{kind:'append-shot',shot:{...shot('third'),levelId:'upper',transition:{kind:'hard-cut',reason:'editorial'}}}])expect(applyWalkthroughPlanEditV1(b,a)).toMatchObject({ok:false,issue:'validation-failed'});
  expect(applyWalkthroughPlanEditV1(b,{kind:'append-shot',shot:inside(),source:{...b.source,sha256:'b'.repeat(64)}})).toEqual({ok:false,issue:'invalid-action'});
  expect(applyWalkthroughPlanEditV1(b,{kind:'toString'})).toEqual({ok:false,issue:'invalid-action'});
 });
 it('sets only selected complete title/eye/lens, rejects bad numeric/range values and extras',()=>{
  const b=recipe(),lens={focalLengthMm:28,sensorWidthMm:36,nearClipMm:50};
  const n=apply(b,{kind:'shot-basics',shotId:'inside',title:'店内へ',eyeHeightMm:1600.1,lens});expect(n.shots[0]).toEqual(b.shots[0]);expect(n.shots[1]).toEqual({...b.shots[1],title:'店内へ',eyeHeightMm:1600.1,lens});
  for(const wrong of [{eyeHeightMm:NaN},{eyeHeightMm:1600.01},{lens:{...lens,focalLengthMm:101}},{lens:{...lens,foo:1}}])expect(applyWalkthroughPlanEditV1(b,{kind:'shot-basics',shotId:'inside',title:'店内へ',eyeHeightMm:1600,lens,...wrong})).toMatchObject({ok:false,issue:'validation-failed'});
 });
 it('duration moves only terminal times in all target tracks, retaining millisecond/frame boundary',()=>{
  const b=recipe();const n=apply(b,{kind:'duration-keep-key-times',shotId:'outside',durationSeconds:5.5}),s=n.shots[0];
  expect(s.durationSeconds).toBe(5.5);expect(s.position.keys[1]).toEqual({...b.shots[0].position.keys[1],timeSeconds:5.5});
  expect(s.aim.kind).toBe('target');if(s.aim.kind==='target')expect(s.aim.track.keys[1].timeSeconds).toBe(5.5);
  expect(n.shots[1]).toEqual(b.shots[1]);expect(applyWalkthroughPlanEditV1(b,{kind:'duration-keep-key-times',shotId:'outside',durationSeconds:5.001})).toMatchObject({ok:false,issue:'validation-failed'});
 });
 it('yaw/pitch duration moves independent terminal times, no proportional rescaling or over-shortening',()=>{
  const b=recipe();const n=apply(b,{kind:'duration-keep-key-times',shotId:'inside',durationSeconds:9}),s=n.shots[1];
  expect(s.aim.kind).toBe('yaw-pitch');if(s.aim.kind==='yaw-pitch'){expect(s.aim.yaw.keys.map(k=>k.timeSeconds)).toEqual([0,2.64,5.36,9]);expect(s.aim.pitch.keys.map(k=>k.timeSeconds)).toEqual([0,4.4,9]);}
  expect(applyWalkthroughPlanEditV1(b,{kind:'duration-keep-key-times',shotId:'inside',durationSeconds:5})).toEqual({ok:false,issue:'endpoint-protected'});
 });
 it('explicit transition edit preserves tracks and valid level-change semantics; first start protected by validator',()=>{
  const b=recipe(),n=apply(b,{kind:'transition',shotId:'inside',transition:{kind:'hard-cut',reason:'editorial'}});
  expect(n.shots[1]).toEqual({...b.shots[1],transition:{kind:'hard-cut',reason:'editorial'}});
  expect(applyWalkthroughPlanEditV1(b,{kind:'transition',shotId:'outside',transition:{kind:'hard-cut',reason:'editorial'}})).toMatchObject({ok:false,issue:'validation-failed',validationIssue:'invalid-transition'});
  expect(applyWalkthroughPlanEditV1(b,{kind:'transition',shotId:'inside',transition:{kind:'hard-cut',reason:'level-change'}})).toMatchObject({ok:false,issue:'validation-failed'});
 });
 it('inserts/replaces/removes explicit interior position key in sorted time, leaves independent aim exact',()=>{
  const b=recipe(),a=apply(b,{kind:'insert-key',shotId:'outside',track:'position',key:{timeSeconds:2.5,xMm:4200.1,yMm:16000}}),c=apply(a,{kind:'replace-key',shotId:'outside',track:'position',previousTimeSeconds:2.5,key:{timeSeconds:2,xMm:4300,yMm:15900}});
  expect(c.shots[0].position.keys.map(k=>k.timeSeconds)).toEqual([0,2,5]);expect(c.shots[0].aim).toEqual(b.shots[0].aim);
  expect(apply(c,{kind:'remove-key',shotId:'outside',track:'position',previousTimeSeconds:2})).toEqual(b);
 });
 it('allows endpoint value replacement but no endpoint time move/removal, duplicates or missing key',()=>{
  const b=recipe(),n=apply(b,{kind:'replace-key',shotId:'outside',track:'position',previousTimeSeconds:0,key:{timeSeconds:0,xMm:4000,yMm:18250}});expect(n.shots[0].position.keys[0].xMm).toBe(4000);
  expect(applyWalkthroughPlanEditV1(b,{kind:'replace-key',shotId:'outside',track:'position',previousTimeSeconds:0,key:{timeSeconds:1,xMm:4000,yMm:18250}})).toEqual({ok:false,issue:'endpoint-protected'});
  expect(applyWalkthroughPlanEditV1(b,{kind:'remove-key',shotId:'outside',track:'position',previousTimeSeconds:5})).toEqual({ok:false,issue:'endpoint-protected'});
  expect(applyWalkthroughPlanEditV1(b,{kind:'remove-key',shotId:'outside',track:'position',previousTimeSeconds:2})).toEqual({ok:false,issue:'key-not-found'});
  const a=apply(b,{kind:'insert-key',shotId:'outside',track:'position',key:{timeSeconds:2,xMm:4000,yMm:18250}});
  expect(applyWalkthroughPlanEditV1(a,{kind:'insert-key',shotId:'outside',track:'position',key:{timeSeconds:2,xMm:4100,yMm:18100}})).toEqual({ok:false,issue:'duplicate-key'});
 });
 it('target/angle keys remain distinct, invalid target coincidence and angle rejected, independent pitch unchanged',()=>{
  const b=recipe(),n=apply(b,{kind:'replace-key',shotId:'inside',track:'yaw',previousTimeSeconds:2.64,key:{timeSeconds:2.64,degrees:-20}});
  if(n.shots[1].aim.kind==='yaw-pitch'&&b.shots[1].aim.kind==='yaw-pitch'){expect(n.shots[1].aim.pitch).toEqual(b.shots[1].aim.pitch);expect(n.shots[1].aim.yaw.keys[1].degrees).toBe(-20);}
  expect(applyWalkthroughPlanEditV1(b,{kind:'insert-key',shotId:'inside',track:'target',key:{timeSeconds:2,xMm:1,yMm:2,flMm:3}})).toEqual({ok:false,issue:'invalid-track-selection'});
  expect(applyWalkthroughPlanEditV1(b,{kind:'replace-key',shotId:'outside',track:'target',previousTimeSeconds:0,key:{timeSeconds:0,xMm:3950,yMm:18250,flMm:1620}})).toMatchObject({ok:false,issue:'validation-failed',validationIssue:'invalid-track'});
  expect(applyWalkthroughPlanEditV1(b,{kind:'replace-key',shotId:'inside',track:'pitch',previousTimeSeconds:0,key:{timeSeconds:0,degrees:90}})).toMatchObject({ok:false,issue:'validation-failed'});
 });
 it('sets one interpolation only, rejects unknown source/shot/track without mutating base',()=>{
  const b=recipe(),n=apply(b,{kind:'track-interpolation',shotId:'outside',track:'target',interpolation:'smoothstep'});expect(n.shots[0].position).toEqual(b.shots[0].position);expect(n.shots[0].aim.kind==='target'&&n.shots[0].aim.track.interpolation).toBe('smoothstep');
  expect(applyWalkthroughPlanEditV1(b,{kind:'track-interpolation',shotId:'missing',track:'position',interpolation:'linear'})).toEqual({ok:false,issue:'unknown-shot'});
  expect(applyWalkthroughPlanEditV1({...b,source:{...b.source,sha256:'invalid'}},{kind:'track-interpolation',shotId:'outside',track:'position',interpolation:'linear'})).toEqual({ok:false,issue:'invalid-base'});
 });
});
