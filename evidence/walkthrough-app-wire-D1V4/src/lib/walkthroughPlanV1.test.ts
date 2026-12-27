import {describe,expect,it} from 'vitest';
import {createDefaultProject} from '../data/templates';
import {makeDocument} from './storage';
import type {FloorplanDocument,Opening,Wall} from '../types';
import {deriveWalkthroughSourceLinkV1,inspectWalkthroughPlanV1,validateWalkthroughPlanV1,walkthroughLensFovV1,walkthroughSourceCanonicalV1,type WalkthroughPlanV1,type WalkthroughSourceLinkV1} from './walkthroughPlanV1';

const source:WalkthroughSourceLinkV1=Object.freeze({projectId:'project-a',documentVersion:4,profile:'native-v4-scene-no-view-time-sha256-v1',sha256:'a'.repeat(64)});
const plan=(link=source):WalkthroughPlanV1=>({
 app:'floorplan-walkthrough-plan',version:1,id:'plan-13s',title:'朝灯珈琲 13s計画',coordinateUnit:'mm',timeUnit:'seconds',axis:'plan-x-right-y-down-local-fl',source:{...link},aspect:{width:16,height:9},frameRate:24,
 shots:[
  {id:'exterior',title:'外観',levelId:'level_ground',domain:'exterior',durationSeconds:5,transition:{kind:'start'},eyeHeightMm:1620,lens:{focalLengthMm:26,sensorWidthMm:36,nearClipMm:50},
   position:{interpolation:'smoothstep',keys:[{timeSeconds:0,xMm:3950,yMm:18250},{timeSeconds:5,xMm:5050,yMm:13900}]},
   aim:{kind:'target',track:{interpolation:'smoothstep',keys:[{timeSeconds:0,xMm:4500,yMm:11500,flMm:1450},{timeSeconds:5,xMm:5050,yMm:11500,flMm:1450}]}}},
  {id:'interior',title:'内観',levelId:'level_ground',domain:'interior',durationSeconds:8,transition:{kind:'hard-cut',reason:'closed-door-reference',openingId:'door-a'},eyeHeightMm:1620,lens:{focalLengthMm:26,sensorWidthMm:36,nearClipMm:50},
   position:{interpolation:'smoothstep',keys:[{timeSeconds:0,xMm:5000,yMm:10950},{timeSeconds:8,xMm:5000,yMm:5000}]},
   aim:{kind:'yaw-pitch',yaw:{interpolation:'smoothstep',keys:[{timeSeconds:0,degrees:0},{timeSeconds:2.64,degrees:-18},{timeSeconds:5.36,degrees:18},{timeSeconds:8,degrees:24}]},pitch:{interpolation:'smoothstep',keys:[{timeSeconds:0,degrees:-3},{timeSeconds:4.4,degrees:-5},{timeSeconds:8,degrees:-8}]}}}
 ]});
const mutate=(fn:(p:WalkthroughPlanV1)=>void)=>{const p=plan();fn(p);return validateWalkthroughPlanV1(p)};
const document=():FloorplanDocument=>{
 const project={...createDefaultProject('cafe'),id:'project-a',frontage:9,depth:11.5,ceilingHeight:2.8};
 const wall:Wall={id:'wall-a',name:'正面',levelId:'level_ground',start:{x:0,y:11.5},end:{x:9,y:11.5},thickness:.12,height:2.8,baseOffset:0,phase:'new',locked:false};
 const door:Opening={id:'door-a',name:'入口',kind:'door',hostWallId:wall.id,offset:4.5,width:1.6,height:2.1,sillHeight:0,handing:'left',operation:'sliding',leafCount:2,locked:false};
 return makeDocument(project,[],[],[],{walls:[wall],openings:[door]});
};
const linked=async(d:FloorplanDocument)=>{const link=await deriveWalkthroughSourceLinkV1(d);expect(link).not.toBeNull();return plan(link!);};

describe('walkthrough sidecar-v1 structural validation',()=>{
 it('accepts exact cafe path tracks and authored hard cut, preserves original source and 312 frames',()=>{
  const p=plan(),snapshot=JSON.stringify(p),r=validateWalkthroughPlanV1(p);
  expect(r).toMatchObject({ok:true,durationSeconds:13,scope:'editorial-plan-only',collision:'not-assessed',render:'not-assessed'});
  if(!r.ok)throw Error('invalid');expect(r.plan).toEqual(p);expect(r.plan).not.toBe(p);expect(r.durationSeconds*p.frameRate).toBe(312);expect(JSON.stringify(p)).toBe(snapshot);
  const f=walkthroughLensFovV1(p.shots[0],p.aspect)!;expect(f.horizontalDeg).toBeCloseTo(69.39,2);expect(f.verticalDeg).toBeCloseTo(42.55,2);
 });
 it('rejects unsupported schema and unknown/missing fields instead of stripping them',()=>{
  expect(validateWalkthroughPlanV1({...plan(),version:2})).toEqual({ok:false,issue:'unsupported-version'});
  expect(validateWalkthroughPlanV1({...plan(),extra:true})).toEqual({ok:false,issue:'invalid-plan'});
  expect(mutate(p=>{(p.shots[0] as any).extra=1})).toMatchObject({ok:false,issue:'invalid-shot'});
  expect(mutate(p=>{p.source.sha256='trusted'})).toEqual({ok:false,issue:'invalid-source-link'});
  // Invalid-source case must not pollute the shared default or later cases.
  expect(source.sha256).toBe('a'.repeat(64));expect(validateWalkthroughPlanV1(plan())).toMatchObject({ok:true});
 });
 it('rejects duplicate shot id/invalid time units/nonframe-aligned boundary',()=>{
  expect(mutate(p=>{p.shots[1].id=p.shots[0].id})).toMatchObject({ok:false,issue:'invalid-shot'});
  expect(validateWalkthroughPlanV1({...plan(),timeUnit:'ms'})).toEqual({ok:false,issue:'invalid-plan'});
  expect(mutate(p=>{p.shots[0].durationSeconds=5.001})).toMatchObject({ok:false,issue:'invalid-shot'});
 });
 it('rejects missing/continuous cuts, forbids auto-cross-level transitions',()=>{
  expect(mutate(p=>{(p.shots[1] as any).transition={kind:'continuous'}})).toMatchObject({ok:false,issue:'invalid-transition'});
  expect(mutate(p=>{(p.shots[1] as any).transition={kind:'hard-cut',reason:'closed-door-reference'}})).toMatchObject({ok:false,issue:'invalid-transition'});
  expect(mutate(p=>{p.shots[1].levelId='other'})).toMatchObject({ok:false,issue:'invalid-transition'});
  expect(mutate(p=>{p.shots[1].levelId='other';p.shots[1].transition={kind:'hard-cut',reason:'level-change'}})).toMatchObject({ok:true});
 });
 it('rejects nonfinite and off-grid coordinates, time, lens and eye FL',()=>{
  for(const n of [NaN,Infinity,3950.01,1_000_000.1])expect(mutate(p=>{p.shots[0].position.keys[0].xMm=n})).toMatchObject({ok:false,issue:'invalid-track'});
  expect(mutate(p=>{p.shots[0].position.keys[1].timeSeconds=4.9999})).toMatchObject({ok:false,issue:'invalid-track'});
  expect(mutate(p=>{p.shots[0].lens.focalLengthMm=0})).toMatchObject({ok:false,issue:'invalid-shot'});
  expect(mutate(p=>{p.shots[0].eyeHeightMm=NaN})).toMatchObject({ok:false,issue:'invalid-shot'});
  expect(mutate(p=>{p.shots[0].position.keys[0].xMm=3950.1})).toMatchObject({ok:true});
 });
 it('rejects nonmonotonic/missing endpoints, coincident look target and impossible pitch',()=>{
  expect(mutate(p=>{p.shots[0].position.keys[0].timeSeconds=1})).toMatchObject({ok:false,issue:'invalid-track'});
  expect(mutate(p=>{p.shots[0].position.keys.splice(1,0,{timeSeconds:0,xMm:1,yMm:2})})).toMatchObject({ok:false,issue:'invalid-track'});
  expect(mutate(p=>{const s=p.shots[0];if(s.aim.kind==='target')s.aim.track.keys[0]={...s.position.keys[0],flMm:s.eyeHeightMm}})).toMatchObject({ok:false,issue:'invalid-track'});
  expect(mutate(p=>{const a=p.shots[1].aim;if(a.kind==='yaw-pitch')a.pitch.keys[1].degrees=90})).toMatchObject({ok:false,issue:'invalid-track'});
 });
 it('bounded shot and key counts fail closed',()=>{
  expect(validateWalkthroughPlanV1({...plan(),shots:[]})).toEqual({ok:false,issue:'limit'});
  expect(validateWalkthroughPlanV1({...plan(),shots:Array(33).fill(plan().shots[0])})).toEqual({ok:false,issue:'limit'});
  expect(mutate(p=>{p.shots[0].position.keys=Array(129).fill(p.shots[0].position.keys[0])})).toMatchObject({ok:false,issue:'invalid-track'});
 });
});
describe('walkthrough exact native source identity and live source status',()=>{
 it('unbound sidecar and bound current source never mean renderer/collision admission',async()=>{
  expect(await inspectWalkthroughPlanV1(plan())).toMatchObject({ok:true,sourceState:'unbound',rendererAdmission:false});
  const d=document(),p=await linked(d),snapshot=JSON.stringify([p,d]);
  expect(await inspectWalkthroughPlanV1(p,d)).toMatchObject({ok:true,sourceState:'current',rendererAdmission:false,collision:'not-assessed'});
  expect(JSON.stringify([p,d])).toBe(snapshot);
 });
 it('view setting and timestamp edits do not stale, but geometry and source appearance do',async()=>{
  const d=document(),p=await linked(d);
  expect(await inspectWalkthroughPlanV1(p,{...d,updatedAt:'2099-01-01T00:00:00.000Z',viewSettings:{...d.viewSettings,template:'presentation',exposure:2}})).toMatchObject({sourceState:'current'});
  const geometry={...d,walls:d.walls.map(w=>({...w,end:{...w.end,x:8.9}}))};
  expect(await inspectWalkthroughPlanV1(p,geometry)).toMatchObject({sourceState:'stale',sourceIssue:'source-fingerprint-changed'});
  expect(await inspectWalkthroughPlanV1(p,{...d,project:{...d.project,floorFinish:'oak'}})).toMatchObject({sourceState:'stale',sourceIssue:'source-fingerprint-changed'});
  expect(await inspectWalkthroughPlanV1(p,{...d,project:{...d.project,id:'foreign'}})).toMatchObject({sourceState:'stale',sourceIssue:'foreign-project'});
  expect(walkthroughSourceCanonicalV1({...d,project:{...d.project,depth:NaN}})).toBeNull();
 });
 it('same source fingerprint is insufficient for forged door/level/eye references',async()=>{
  const d=document(),p=await linked(d);
  const wrongDoor=structuredClone(p);wrongDoor.shots[1].transition={kind:'hard-cut',reason:'closed-door-reference',openingId:'missing'};
  expect(await inspectWalkthroughPlanV1(wrongDoor,d)).toMatchObject({sourceState:'stale',sourceIssue:'missing-closed-door-reference'});
  const wrongLevel=structuredClone(p);wrongLevel.shots[0].levelId='unknown';wrongLevel.shots[1].levelId='unknown';
  expect(await inspectWalkthroughPlanV1(wrongLevel,d)).toMatchObject({sourceState:'stale',sourceIssue:'missing-level'});
  const eye=structuredClone(p);eye.shots[1].eyeHeightMm=2800;
  expect(await inspectWalkthroughPlanV1(eye,d)).toMatchObject({sourceState:'stale',sourceIssue:'eye-outside-storey'});
 });
});
