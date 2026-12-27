import {validateWalkthroughPlanV1,type WalkthroughPlanV1,type WalkthroughShotV1,type WalkthroughPlanValidationV1} from './walkthroughPlanV1';
import {WALKTHROUGH_SIDECAR_MAX_BYTES} from './walkthroughSidecarSessionV1';

type Valid=Extract<WalkthroughPlanValidationV1,{ok:true}>;
export type WalkthroughEditTrackV1='position'|'target'|'yaw'|'pitch';
type PositionKey=WalkthroughShotV1['position']['keys'][number];
type TargetKey=PositionKey&{flMm:number};
type AngleKey={timeSeconds:number;degrees:number};
type Key=PositionKey|TargetKey|AngleKey;
export type WalkthroughPlanEditV1=
 | {kind:'append-shot';shot:WalkthroughShotV1}
 | {kind:'shot-basics';shotId:string;title:string;eyeHeightMm:number;lens:WalkthroughShotV1['lens']}
 | {kind:'duration-keep-key-times';shotId:string;durationSeconds:number}
 | {kind:'transition';shotId:string;transition:WalkthroughShotV1['transition']}
 | {kind:'track-interpolation';shotId:string;track:WalkthroughEditTrackV1;interpolation:'linear'|'smoothstep'}
 | {kind:'insert-key';shotId:string;track:WalkthroughEditTrackV1;key:Key}
 | {kind:'replace-key';shotId:string;track:WalkthroughEditTrackV1;previousTimeSeconds:number;key:Key}
 | {kind:'remove-key';shotId:string;track:WalkthroughEditTrackV1;previousTimeSeconds:number};
type EditIssue='invalid-base'|'invalid-action'|'unknown-shot'|'invalid-track-selection'|'key-not-found'|'endpoint-protected'|'duplicate-key'|'validation-failed'|'file-size';
export type WalkthroughPlanEditResultV1=Valid|{ok:false;issue:EditIssue;validationIssue?:Exclude<WalkthroughPlanValidationV1,Valid>['issue'];shotIndex?:number};
const obj=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v)&&(Object.getPrototypeOf(v)===Object.prototype||Object.getPrototypeOf(v)===null);
const keys=(v:Record<string,unknown>,list:readonly string[])=>Object.keys(v).length===list.length&&list.every(k=>Object.hasOwn(v,k));
const number=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v);
const hold=(issue:EditIssue):WalkthroughPlanEditResultV1=>({ok:false,issue});
const actionFields:Record<WalkthroughPlanEditV1['kind'],readonly string[]>={
 'append-shot':['kind','shot'],'shot-basics':['kind','shotId','title','eyeHeightMm','lens'],
 'duration-keep-key-times':['kind','shotId','durationSeconds'],'transition':['kind','shotId','transition'],
 'track-interpolation':['kind','shotId','track','interpolation'],'insert-key':['kind','shotId','track','key'],
 'replace-key':['kind','shotId','track','previousTimeSeconds','key'],'remove-key':['kind','shotId','track','previousTimeSeconds'],
};
// Common track view is used only on a validated independent deep clone;
// field/tuple compatibility is then revalidated by the native W3 validator.
type EditableTrack={interpolation:'linear'|'smoothstep';keys:Key[]};
function getTrack(shot:WalkthroughShotV1,key:unknown):EditableTrack|undefined{
 if(key==='position')return shot.position;
 if(key==='target'&&shot.aim.kind==='target')return shot.aim.track;
 if((key==='yaw'||key==='pitch')&&shot.aim.kind==='yaw-pitch')return shot.aim[key];
 return undefined;
}
function allTracks(shot:WalkthroughShotV1):EditableTrack[]{
 return shot.aim.kind==='target'?[shot.position,shot.aim.track]:[shot.position,shot.aim.yaw,shot.aim.pitch];
}
/** Atomic editorial edit. Never modifies input or source link, never makes
 * a project/history/renderer claim. Strict existing validator is final gate.
 * Duration preserves interior timestamps and only moves terminal key times;
 * shortening across an interior key HOLDs, no proportional guess or clamping. */
export function applyWalkthroughPlanEditV1(rawPlan:unknown,rawAction:unknown):WalkthroughPlanEditResultV1{
 const original=validateWalkthroughPlanV1(rawPlan);
 if(!original.ok)return hold('invalid-base');
 if(!obj(rawAction)||typeof rawAction.kind!=='string'||!Object.hasOwn(actionFields,rawAction.kind)||!keys(rawAction,actionFields[rawAction.kind as WalkthroughPlanEditV1['kind']]))return hold('invalid-action');
 const sourceBefore=JSON.stringify(original.plan.source),plan=original.plan;
 if(rawAction.kind==='append-shot'){
  // Explicit full authored shot only, no fabricated default camera path or cut.
  plan.shots.push(rawAction.shot as WalkthroughShotV1);
 }else{
  if(typeof rawAction.shotId!=='string')return hold('invalid-action');
  const shot=plan.shots.find(s=>s.id===rawAction.shotId);if(!shot)return hold('unknown-shot');
  if(rawAction.kind==='shot-basics'){
   shot.title=rawAction.title as string;shot.eyeHeightMm=rawAction.eyeHeightMm as number;shot.lens=rawAction.lens as WalkthroughShotV1['lens'];
  }else if(rawAction.kind==='duration-keep-key-times'){
   const next=rawAction.durationSeconds;if(!number(next))return hold('invalid-action');
   for(const track of allTracks(shot)){
    if(next<=track.keys[track.keys.length-2].timeSeconds)return hold('endpoint-protected');
    track.keys[track.keys.length-1]={...track.keys[track.keys.length-1],timeSeconds:next};
   }
   shot.durationSeconds=next;
  }else if(rawAction.kind==='transition'){
   shot.transition=rawAction.transition as WalkthroughShotV1['transition'];
  }else{
   const track=getTrack(shot,rawAction.track);if(!track)return hold('invalid-track-selection');
   if(rawAction.kind==='track-interpolation'){
    track.interpolation=rawAction.interpolation as EditableTrack['interpolation'];
   }else if(rawAction.kind==='insert-key'||rawAction.kind==='replace-key'||rawAction.kind==='remove-key'){
    const previous=rawAction.previousTimeSeconds;
    const idx=rawAction.kind==='insert-key'?-1:track.keys.findIndex(k=>k.timeSeconds===previous);
    if(rawAction.kind!=='insert-key'&&idx<0)return hold('key-not-found');
    if(rawAction.kind==='remove-key'){
     if(idx===0||idx===track.keys.length-1)return hold('endpoint-protected');
     track.keys.splice(idx,1);
    }else{
     const key=rawAction.key;
     if(!obj(key)||!number(key.timeSeconds))return hold('invalid-action');
     const time=key.timeSeconds;
     if(rawAction.kind==='insert-key'&&(time<=0||time>=shot.durationSeconds))return hold('endpoint-protected');
     if(rawAction.kind==='replace-key'&&(idx===0||idx===track.keys.length-1)&&time!==previous)return hold('endpoint-protected');
     if(rawAction.kind==='replace-key'&&idx>0&&idx<track.keys.length-1&&(time<=0||time>=shot.durationSeconds))return hold('endpoint-protected');
     if(track.keys.some((k,i)=>i!==idx&&k.timeSeconds===time))return hold('duplicate-key');
     if(idx>=0)track.keys.splice(idx,1);
     track.keys.push(key as unknown as Key);track.keys.sort((a,b)=>a.timeSeconds-b.timeSeconds);
    }
   }else return hold('invalid-action');
  }
 }
 const validated=validateWalkthroughPlanV1(plan);
 if(!validated.ok)return {ok:false,issue:'validation-failed',validationIssue:validated.issue,...(validated.shotIndex===undefined?{}:{shotIndex:validated.shotIndex})};
 // Source links are not an editable field in any operation. Export size guard
 // matches the existing independent JSON file boundary.
 if(JSON.stringify(validated.plan.source)!==sourceBefore)return hold('invalid-action');
 if(new TextEncoder().encode(JSON.stringify(validated.plan,null,2)+'\n').byteLength>WALKTHROUGH_SIDECAR_MAX_BYTES)return hold('file-size');
 return validated;
}
