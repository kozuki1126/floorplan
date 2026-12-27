import {applyWalkthroughPlanEditV1,type WalkthroughPlanEditV1,type WalkthroughEditTrackV1} from './walkthroughPlanEditV1';
import type {WalkthroughPlanV1,WalkthroughShotV1} from './walkthroughPlanV1';
import type {WalkthroughSidecarRecord} from './walkthroughSidecarSessionV1';

export type WalkthroughExistingShotEditV1=Extract<WalkthroughPlanEditV1,{kind:'shot-basics'|'replace-key'}>;
export type WalkthroughExistingShotApplyResultV1='applied'|'unchanged'|'invalid'|'source'|'stale';
export type WalkthroughShotInspectorTrackV1='basics'|WalkthroughEditTrackV1;
type Raw=Record<string,string>;
type Key=WalkthroughShotV1['position']['keys'][number]|(WalkthroughShotV1['position']['keys'][number]&{flMm:number})|{timeSeconds:number;degrees:number};
export function walkthroughInspectorKeysV1(shot:WalkthroughShotV1,track:WalkthroughShotInspectorTrackV1):readonly Key[]{
 if(track==='position')return shot.position.keys;
 if(track==='target'&&shot.aim.kind==='target')return shot.aim.track.keys;
 if((track==='yaw'||track==='pitch')&&shot.aim.kind==='yaw-pitch')return shot.aim[track].keys;
 return [];
}
export function walkthroughInspectorRawV1(shot:WalkthroughShotV1,track:WalkthroughShotInspectorTrackV1,time:number):Raw|null{
 if(track==='basics')return {title:shot.title,eyeHeightMm:String(shot.eyeHeightMm),focalLengthMm:String(shot.lens.focalLengthMm),sensorWidthMm:String(shot.lens.sensorWidthMm),nearClipMm:String(shot.lens.nearClipMm)};
 const key=walkthroughInspectorKeysV1(shot,track).find(k=>k.timeSeconds===time);
 if(!key)return null;
 if('degrees'in key)return {degrees:String(key.degrees)};
 return {xMm:String(key.xMm),yMm:String(key.yMm),...('flMm'in key?{flMm:String(key.flMm)}:{})};
}
export function walkthroughInspectorDecimalV1(raw:string):number|null{
 if(raw.length>16||! /^-?\d+(?:\.\d)?$/.test(raw))return null;
 const n=Number(raw);return Number.isFinite(n)?n:null;
}
export function buildWalkthroughExistingShotEditV1(shot:WalkthroughShotV1,track:WalkthroughShotInspectorTrackV1,time:number,raw:Raw):WalkthroughExistingShotEditV1|null{
 const reference=walkthroughInspectorRawV1(shot,track,time);
 if(!reference||Object.keys(raw).length!==Object.keys(reference).length||!Object.keys(reference).every(k=>Object.hasOwn(raw,k)&&typeof raw[k]==='string'))return null;
 const values:Record<string,number>={};
 for(const [k,v]of Object.entries(raw)){if(k==='title')continue;const number=walkthroughInspectorDecimalV1(v);if(number===null)return null;values[k]=number;}
 if(track==='basics')return {kind:'shot-basics',shotId:shot.id,title:raw.title,eyeHeightMm:values.eyeHeightMm,lens:{focalLengthMm:values.focalLengthMm,sensorWidthMm:values.sensorWidthMm,nearClipMm:values.nearClipMm}};
 const key:Key=track==='position'?{timeSeconds:time,xMm:values.xMm,yMm:values.yMm}:track==='target'?{timeSeconds:time,xMm:values.xMm,yMm:values.yMm,flMm:values.flMm}:{timeSeconds:time,degrees:values.degrees};
 return {kind:'replace-key',shotId:shot.id,track,previousTimeSeconds:time,key};
}
const canonical=(v:unknown):string=>JSON.stringify(v,(_k,value:unknown)=>value&&typeof value==='object'&&!Array.isArray(value)?Object.fromEntries(Object.entries(value).sort(([a],[b])=>a<b?-1:a>b?1:0)):value);
export function prepareExistingShotEditV1(record:WalkthroughSidecarRecord,raw:unknown):{kind:'invalid'|'unchanged'}|{kind:'changed';plan:WalkthroughPlanV1}{
 if(!raw||typeof raw!=='object')return {kind:'invalid'};
 const action=raw as WalkthroughExistingShotEditV1;
 if(action.kind!=='shot-basics'&&(action.kind!=='replace-key'||!action.key||action.previousTimeSeconds!==action.key.timeSeconds))return {kind:'invalid'};
 const result=applyWalkthroughPlanEditV1(record.plan,raw);
 if(!result.ok)return {kind:'invalid'};
 return canonical(result.plan)===canonical(record.plan)?{kind:'unchanged'}:{kind:'changed',plan:result.plan};
}
/** W4a never promotes a stale editorial record or permits a current reference
 * to become invalid through a draft. All source links remain immutable. */
export function canAcceptExistingShotEditV1(before:WalkthroughSidecarRecord,after:WalkthroughSidecarRecord):boolean{
 if(canonical(before.plan.source)!==canonical(after.plan.source)||after.rendererAdmission!==false)return false;
 if(before.sourceState==='current')return after.sourceState==='current';
 if(before.sourceState==='stale'&&before.sourceIssue==='source-fingerprint-changed'||before.sourceState==='source-unconfirmed'){
  return after.sourceState==='source-unconfirmed'||after.sourceState==='stale'&&after.sourceIssue==='source-fingerprint-changed';
 }
 return false;
}
