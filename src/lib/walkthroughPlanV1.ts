import type {FloorplanDocument,ViewSettings} from '../types';
import {canonicalDocumentJson,recoverySha} from './a3RecoveryCanonicalSource';

/** Separate editorial sidecar. No StoreProject/ViewSettings field or renderer
 * admission is introduced. Coordinates use plan +X right, +Y frontage/down;
 * vertical values are shot level-local FL, never absolute building elevation. */
export type WalkthroughSourceLinkV1={projectId:string;documentVersion:4;profile:'native-v4-scene-no-view-time-sha256-v1';sha256:string};
type Easing='linear'|'smoothstep';
type PositionKey={timeSeconds:number;xMm:number;yMm:number};
type TargetKey=PositionKey&{flMm:number};
/** Yaw=0 along negative plan Y, positive toward +X; positive pitch looks up. */
type AngleKey={timeSeconds:number;degrees:number};
type Track<K>={interpolation:Easing;keys:K[]};
type ShotAim=
 | {kind:'target';track:Track<TargetKey>}
 | {kind:'yaw-pitch';yaw:Track<AngleKey>;pitch:Track<AngleKey>};
type ShotTransition=
 | {kind:'start'}
 | {kind:'hard-cut';reason:'editorial'|'level-change'}
 | {kind:'hard-cut';reason:'closed-door-reference';openingId:string};
export interface WalkthroughShotV1 {
 id:string;title:string;levelId:string;domain:'exterior'|'interior'|'common-corridor-reference';
 durationSeconds:number;transition:ShotTransition;
 eyeHeightMm:number;lens:{focalLengthMm:number;sensorWidthMm:number;nearClipMm:number};
 position:Track<PositionKey>;aim:ShotAim;
}
export interface WalkthroughPlanV1 {
 app:'floorplan-walkthrough-plan';version:1;id:string;title:string;
 coordinateUnit:'mm';timeUnit:'seconds';axis:'plan-x-right-y-down-local-fl';
 source:WalkthroughSourceLinkV1;aspect:{width:number;height:number};frameRate:number;
 shots:WalkthroughShotV1[];
}
type Issue='invalid-plan'|'unsupported-version'|'invalid-source-link'|'invalid-shot'|'invalid-transition'|'invalid-track'|'limit';
export type WalkthroughPlanValidationV1=
 | {ok:true;plan:WalkthroughPlanV1;durationSeconds:number;scope:'editorial-plan-only';collision:'not-assessed';render:'not-assessed'}
 | {ok:false;issue:Issue;shotIndex?:number};
type SourceState='unbound'|'source-unconfirmed'|'stale'|'current';
export type WalkthroughPlanInspectionV1=
 | Exclude<WalkthroughPlanValidationV1,{ok:true}>
 | (Extract<WalkthroughPlanValidationV1,{ok:true}>&{sourceState:SourceState;sourceIssue?:'source-fingerprint-changed'|'foreign-project'|'missing-level'|'missing-closed-door-reference'|'eye-outside-storey';rendererAdmission:false});

const MAX_SHOTS=32,MAX_KEYS_PER_TRACK=128,MAX_KEYS_TOTAL=2048,MAX_DURATION_SECONDS=600,MAX_SOURCE_BYTES=2*1024*1024;
const obj=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v)&&(Object.getPrototypeOf(v)===Object.prototype||Object.getPrototypeOf(v)===null);
const keys=(v:Record<string,unknown>,names:readonly string[])=>Object.keys(v).length===names.length&&names.every(k=>Object.hasOwn(v,k));
const id=(v:unknown):v is string=>typeof v==='string'&&/^[A-Za-z0-9_.:-]{1,128}$/.test(v);
const text=(v:unknown):v is string=>typeof v==='string'&&v.length>0&&v.length<=160&&v.trim()===v&&!/[\u0000-\u001f\u007f]/.test(v);
const finite=(v:unknown,min:number,max:number):v is number=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
const grid=(v:unknown,multiplier:number,min:number,max:number):v is number=>finite(v,min,max)&&Number.isSafeInteger(Math.round(v*multiplier))&&Math.abs(v*multiplier-Math.round(v*multiplier))<=1e-6;
const mm=(v:unknown,min=-1_000_000,max=1_000_000)=>grid(v,10,min,max);
const seconds=(v:unknown,min=0,max=MAX_DURATION_SECONDS)=>grid(v,1000,min,max);
const tick=(n:number)=>Math.round(n*1000);
const fail=(issue:Issue,shotIndex?:number):WalkthroughPlanValidationV1=>({ok:false,issue,...(shotIndex===undefined?{}:{shotIndex})});
function sourceLink(v:unknown):v is WalkthroughSourceLinkV1{
 return obj(v)&&keys(v,['projectId','documentVersion','profile','sha256'])&&id(v.projectId)&&v.documentVersion===4&&v.profile==='native-v4-scene-no-view-time-sha256-v1'&&typeof v.sha256==='string'&&/^[a-f0-9]{64}$/.test(v.sha256);
}
function track(v:unknown,duration:number,fields:readonly string[],check:(v:Record<string,unknown>)=>boolean):boolean{
 if(!obj(v)||!keys(v,['interpolation','keys'])||(v.interpolation!=='linear'&&v.interpolation!=='smoothstep')||!Array.isArray(v.keys)||v.keys.length<2||v.keys.length>MAX_KEYS_PER_TRACK)return false;
 let previous=-1;
 for(const k of v.keys){
  if(!obj(k)||!keys(k,['timeSeconds',...fields])||!seconds(k.timeSeconds,0,duration)||!check(k))return false;
  const time=tick(k.timeSeconds as number);if(time<=previous)return false;previous=time;
 }
 return tick((v.keys[0] as PositionKey).timeSeconds)===0&&previous===tick(duration);
}
const positionFields=['xMm','yMm'];
const positionCheck=(v:Record<string,unknown>)=>mm(v.xMm)&&mm(v.yMm);
const targetCheck=(v:Record<string,unknown>)=>positionCheck(v)&&mm(v.flMm);
const angleCheck=(min:number,max:number)=>(v:Record<string,unknown>)=>grid(v.degrees,10,min,max);
function transition(v:unknown,previous:WalkthroughShotV1|undefined,levelId:string):boolean{
 if(!obj(v))return false;
 if(!previous)return keys(v,['kind'])&&v.kind==='start';
 // Every boundary is an explicit editorial discontinuity. No camera path
 // interpolation, hidden doorway traversal or scene/door motion across shots.
 if(v.kind!=='hard-cut')return false;
 if(previous.levelId!==levelId)return keys(v,['kind','reason'])&&v.reason==='level-change';
 if(v.reason==='closed-door-reference')return keys(v,['kind','reason','openingId'])&&id(v.openingId);
 return keys(v,['kind','reason'])&&v.reason==='editorial';
}

/** Atomic strict validation; unknown keys, unsupported schema, nonfinite,
 * unbounded or inconsistent track/cut data are rejected, never healed. */
export function validateWalkthroughPlanV1(raw:unknown):WalkthroughPlanValidationV1{
 if(!obj(raw)||raw.app!=='floorplan-walkthrough-plan')return fail('invalid-plan');
 if(raw.version!==1)return fail('unsupported-version');
 if(!keys(raw,['app','version','id','title','coordinateUnit','timeUnit','axis','source','aspect','frameRate','shots'])||!id(raw.id)||!text(raw.title)||raw.coordinateUnit!=='mm'||raw.timeUnit!=='seconds'||raw.axis!=='plan-x-right-y-down-local-fl')return fail('invalid-plan');
 if(!sourceLink(raw.source))return fail('invalid-source-link');
 if(!obj(raw.aspect)||!keys(raw.aspect,['width','height'])||!finite(raw.aspect.width,1,64)||!finite(raw.aspect.height,1,64)||!Number.isSafeInteger(raw.aspect.width)||!Number.isSafeInteger(raw.aspect.height)||raw.aspect.width/raw.aspect.height<0.5||raw.aspect.width/raw.aspect.height>3||!finite(raw.frameRate,1,60)||!Number.isSafeInteger(raw.frameRate))return fail('invalid-plan');
 if(!Array.isArray(raw.shots)||raw.shots.length===0||raw.shots.length>MAX_SHOTS)return fail('limit');
 const ids=new Set<string>([raw.id]);let totalTicks=0,totalKeys=0;let previous:WalkthroughShotV1|undefined;
 for(let i=0;i<raw.shots.length;i++){
  const s=raw.shots[i];
  if(!obj(s)||!keys(s,['id','title','levelId','domain','durationSeconds','transition','eyeHeightMm','lens','position','aim'])||!id(s.id)||ids.has(s.id)||!text(s.title)||!id(s.levelId)||(s.domain!=='exterior'&&s.domain!=='interior'&&s.domain!=='common-corridor-reference')||!seconds(s.durationSeconds,.001,MAX_DURATION_SECONDS)||!mm(s.eyeHeightMm,200,3000))return fail('invalid-shot',i);
  ids.add(s.id);const duration=s.durationSeconds as number;
  // Shot boundaries and total duration must align to real output frames;
  // never round a hard cut or silently omit a subframe shot.
  if(tick(duration)*(raw.frameRate as number)%1000!==0)return fail('invalid-shot',i);
  totalTicks+=tick(duration);
  if(totalTicks>MAX_DURATION_SECONDS*1000)return fail('limit',i);
  if(!transition(s.transition,previous,s.levelId as string))return fail('invalid-transition',i);
  if(!obj(s.lens)||!keys(s.lens,['focalLengthMm','sensorWidthMm','nearClipMm'])||!mm(s.lens.focalLengthMm,10,100)||!mm(s.lens.sensorWidthMm,10,70)||!mm(s.lens.nearClipMm,1,1000))return fail('invalid-shot',i);
  if(!track(s.position,duration,positionFields,positionCheck)||!obj(s.aim))return fail('invalid-track',i);
  const position=s.position as Track<PositionKey>;totalKeys+=position.keys.length;
  if(s.aim.kind==='target'){
   if(!keys(s.aim,['kind','track'])||!track(s.aim.track,duration,[...positionFields,'flMm'],targetCheck))return fail('invalid-track',i);
   const aim=s.aim.track as Track<TargetKey>;totalKeys+=aim.keys.length;
   for(const key of aim.keys){
    const coincident=position.keys.find(p=>tick(p.timeSeconds)===tick(key.timeSeconds));
    if(coincident&&coincident.xMm===key.xMm&&coincident.yMm===key.yMm&&s.eyeHeightMm===key.flMm)return fail('invalid-track',i);
   }
  }else if(s.aim.kind==='yaw-pitch'){
   if(!keys(s.aim,['kind','yaw','pitch'])||!track(s.aim.yaw,duration,['degrees'],angleCheck(-360,360))||!track(s.aim.pitch,duration,['degrees'],angleCheck(-89,89)))return fail('invalid-track',i);
   // Unwrapped authored yaw values interpolate numerically; no auto wrap or
   // shortest-path substitution. Independent tracks retain separate key times.
   totalKeys+=(s.aim.yaw as Track<AngleKey>).keys.length+(s.aim.pitch as Track<AngleKey>).keys.length;
  }else return fail('invalid-track',i);
  if(totalKeys>MAX_KEYS_TOTAL)return fail('limit',i);
  previous=s as unknown as WalkthroughShotV1;
 }
 return {ok:true,plan:JSON.parse(JSON.stringify(raw)) as WalkthroughPlanV1,durationSeconds:totalTicks/1000,scope:'editorial-plan-only',collision:'not-assessed',render:'not-assessed'};
}

// This profile is a versioned constant, not whatever future default display
// settings happen to be. Source scene identity ignores viewport-only changes and
// modified time; all other canonical native document fields remain bound.
const NEUTRAL_VIEW:ViewSettings={
 template:'work',projection:'perspective',layers:{spaces:true,walls:true,openings:true,ceilings:false,fixtures:true,obstacles:true,annotations:true,underlays:true},
 sectionBox:{enabled:false,minX:-1000,maxX:1000,minY:-1000,maxY:1000,minZ:-1000,maxZ:1000},showShadows:true,showEdges:true,showGrid:true,exposure:1
};
export function walkthroughSourceCanonicalV1(document:FloorplanDocument):string|null{
 try{
  if(document.app!=='floorplan'||document.version!==4||!id(document.project.id))return null;
  const text=canonicalDocumentJson({...document,updatedAt:'1970-01-01T00:00:00.000Z',viewSettings:NEUTRAL_VIEW});
  return new TextEncoder().encode(text).byteLength<=MAX_SOURCE_BYTES?text:null;
 }catch{return null;}
}
export async function deriveWalkthroughSourceLinkV1(document:FloorplanDocument):Promise<WalkthroughSourceLinkV1|null>{
 const canonical=walkthroughSourceCanonicalV1(document);if(canonical===null)return null;
 try{return {projectId:document.project.id,documentVersion:4,profile:'native-v4-scene-no-view-time-sha256-v1',sha256:await recoverySha(canonical)};}catch{return null;}
}

/** Compare with current native source, never trust the saved sidecar digest
 * alone. Stale plans remain editable/exportable as sidecars but do not
 * authorize playback. This is not W1 asset/GLB byte validation or collision. */
export async function inspectWalkthroughPlanV1(raw:unknown,document?:FloorplanDocument):Promise<WalkthroughPlanInspectionV1>{
 const validated=validateWalkthroughPlanV1(raw);if(!validated.ok)return validated;
 const base={...validated,rendererAdmission:false as const};
 if(!document)return {...base,sourceState:'unbound'};
 if(document.project.id!==validated.plan.source.projectId)return {...base,sourceState:'stale',sourceIssue:'foreign-project'};
 const source=await deriveWalkthroughSourceLinkV1(document);
 if(!source)return {...base,sourceState:'source-unconfirmed'};
 if(source.sha256!==validated.plan.source.sha256)return {...base,sourceState:'stale',sourceIssue:'source-fingerprint-changed'};
 for(const s of validated.plan.shots){
  const levels=document.levels.filter(l=>l.id===s.levelId);
  if(levels.length!==1||!Number.isFinite(levels[0].height)||!Number.isFinite(levels[0].elevation)||levels[0].height<=0)return {...base,sourceState:'stale',sourceIssue:'missing-level'};
  if(s.domain==='interior'&&s.eyeHeightMm>=levels[0].height*1000)return {...base,sourceState:'stale',sourceIssue:'eye-outside-storey'};
  if(s.transition.kind==='hard-cut'&&s.transition.reason==='closed-door-reference'){
   const openingId=s.transition.openingId;
   const openings=document.openings.filter(o=>o.id===openingId);
   const walls=openings.length===1?document.walls.filter(w=>w.id===openings[0].hostWallId&&w.levelId===s.levelId&&w.phase!=='demolish'):[];
   if(openings.length!==1||openings[0].kind!=='door'||!['sliding','swing-in','swing-out'].includes(openings[0].operation)||walls.length!==1)return {...base,sourceState:'stale',sourceIssue:'missing-closed-door-reference'};
   // Opening schema has no physical pose. 'closed-door-reference' records
   // editorial intent only, not an authenticated door state or movement.
  }
 }
 return {...base,sourceState:'current'};
}

/** Perspective lens readout, not an actual rendered frame or FOV proof. */
export function walkthroughLensFovV1(shot:Pick<WalkthroughShotV1,'lens'>,aspect:WalkthroughPlanV1['aspect']):{horizontalDeg:number;verticalDeg:number}|null{
 if(!mm(shot.lens.focalLengthMm,10,100)||!mm(shot.lens.sensorWidthMm,10,70)||!finite(aspect.width,1,64)||!finite(aspect.height,1,64)||aspect.width/aspect.height<.5||aspect.width/aspect.height>3)return null;
 const f=shot.lens.focalLengthMm,s=shot.lens.sensorWidthMm;
 return {horizontalDeg:2*Math.atan(s/(2*f))*180/Math.PI,verticalDeg:2*Math.atan(s*aspect.height/(2*f*aspect.width))*180/Math.PI};
}
