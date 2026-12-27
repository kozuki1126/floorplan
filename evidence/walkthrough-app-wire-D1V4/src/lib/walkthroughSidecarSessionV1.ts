import type {FloorplanDocument,ViewMode,ViewTemplate} from '../types';
import {inspectWalkthroughPlanV1,validateWalkthroughPlanV1,type WalkthroughPlanInspectionV1,type WalkthroughPlanV1} from './walkthroughPlanV1';

/** Sidecar-only file boundary. It is never the ordinary document import,
 * never an AssetModel, and never persisted in StoreProject/viewSettings. */
export const WALKTHROUGH_SIDECAR_MAX_BYTES=512*1024;
export type WalkthroughSidecarRecord=Extract<WalkthroughPlanInspectionV1,{ok:true}>;
export type SidecarOwner={projectId:string;replacementEpoch:number};
export type WalkthroughSidecarSession={owner:SidecarOwner;record:WalkthroughSidecarRecord|null};
export type WalkthroughSidecarScope={
 viewMode:ViewMode;committedTemplate:ViewTemplate;rightTab:'view'|'other';panelAvailable:boolean;
 topologyPending:boolean;appDialogOpen:boolean;tenantConceptActive:boolean;pendingThreeExports:number;
};
export type WalkthroughSidecarIssue='stale-session'|'file-size'|'read-failed'|'invalid-json'|'invalid-plan'|'foreign-project'|'source-unconfirmed'|'save-failed';
type Hold={ok:false;issue:WalkthroughSidecarIssue};
type Prepared={ok:true;record:WalkthroughSidecarRecord};
const hold=(issue:WalkthroughSidecarIssue):Hold=>({ok:false,issue});
const sameOwner=(a:SidecarOwner,b:SidecarOwner)=>a.projectId===b.projectId&&a.replacementEpoch===b.replacementEpoch;
export function emptyWalkthroughSidecarSession(owner:SidecarOwner):WalkthroughSidecarSession{return {owner:{...owner},record:null};}
/** Explicit accepted replacement increments epoch, even with same project id.
 * Ordinary layout edit keeps owner, but requires new source inspection. */
export function reconcileWalkthroughSidecarSession(session:WalkthroughSidecarSession,owner:SidecarOwner):WalkthroughSidecarSession{
 if(!sameOwner(session.owner,owner)||session.record&&session.record.plan.source.projectId!==owner.projectId)return emptyWalkthroughSidecarSession(owner);
 return session;
}
/** After async inspect, install only against the actual current owner and
 * generation. A late completion cannot clear/overwrite another session. */
export function acceptWalkthroughSidecarRecord(session:WalkthroughSidecarSession,owner:SidecarOwner,record:WalkthroughSidecarRecord,stillCurrent:()=>boolean):WalkthroughSidecarSession{
 if(!stillCurrent()||!sameOwner(session.owner,owner)||record.plan.source.projectId!==owner.projectId)return session;
 return {...session,record};
}
/** Clear only the explicitly selected current reference. */
export function clearWalkthroughSidecarRecord(session:WalkthroughSidecarSession,owner:SidecarOwner,stillCurrent:()=>boolean):WalkthroughSidecarSession{
 return stillCurrent()&&sameOwner(session.owner,owner)?emptyWalkthroughSidecarSession(owner):session;
}
/** Actual committed scope only, never optimistic displayTemplate state.
 * Viewing or locked level is not a write barrier for this independent file. */
export function canUseWalkthroughSidecarScope(s:WalkthroughSidecarScope):boolean{
 return s.viewMode==='three'&&(s.committedTemplate==='presentation'||s.committedTemplate==='walkthrough')
   &&s.rightTab==='view'&&s.panelAvailable&&!s.topologyPending&&!s.appDialogOpen&&!s.tenantConceptActive&&s.pendingThreeExports===0;
}
type FileReaderSource={size:number;arrayBuffer:()=>Promise<ArrayBuffer>};
/** Called by explicit local file selection. Owner supplies a lease callback
 * covering epoch, project id, exact source snapshot, request generation and
 * eligible panel scope. Never publish result after an async lease expires. */
export async function prepareWalkthroughSidecarImport(file:FileReaderSource,document:FloorplanDocument,stillCurrent:()=>boolean):Promise<Hold|Prepared>{
 if(!stillCurrent())return hold('stale-session');
 if(!Number.isSafeInteger(file.size)||file.size<=0||file.size>WALKTHROUGH_SIDECAR_MAX_BYTES)return hold('file-size');
 let buffer:ArrayBuffer;
 try{buffer=await file.arrayBuffer();}catch{return hold(stillCurrent()?'read-failed':'stale-session');}
 if(!stillCurrent())return hold('stale-session');
 if(buffer.byteLength!==file.size||buffer.byteLength>WALKTHROUGH_SIDECAR_MAX_BYTES)return hold('file-size');
 let parsed:unknown;
 try{parsed=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(buffer));}catch{return hold('invalid-json');}
 const validated=validateWalkthroughPlanV1(parsed);
 if(!validated.ok)return hold('invalid-plan');
 // Do not expose a foreign project's title/trajectory in the live session.
 if(validated.plan.source.projectId!==document.project.id)return hold('foreign-project');
 return refreshWalkthroughSidecarRecord(validated.plan,document,stillCurrent);
}
export async function refreshWalkthroughSidecarRecord(plan:WalkthroughPlanV1,document:FloorplanDocument,stillCurrent:()=>boolean):Promise<Hold|Prepared>{
 if(!stillCurrent())return hold('stale-session');
 if(plan.source.projectId!==document.project.id)return hold('foreign-project');
 let checked:WalkthroughPlanInspectionV1;
 try{checked=await inspectWalkthroughPlanV1(plan,document);}catch{return hold(stillCurrent()?'source-unconfirmed':'stale-session');}
 if(!stillCurrent())return hold('stale-session');
 if(!checked.ok)return hold('invalid-plan');
 if(checked.sourceIssue==='foreign-project')return hold('foreign-project');
 // 'current' is only source identity; stale/unconfirmed are still valid
 // editorial sidecars, visible and savable without gaining render authority.
 return {ok:true,record:checked};
}
export type WalkthroughSidecarFile={filename:string;json:string;mediaType:'application/json;charset=utf-8'};
/** Explicit save copy only; source link stays immutable, stale is not refreshed.
 * File semantics are preserved, not original whitespace or JSON property order. */
export function prepareWalkthroughSidecarDownload(plan:WalkthroughPlanV1,owner:SidecarOwner,stillCurrent:()=>boolean):Hold|{ok:true;file:WalkthroughSidecarFile}{
 if(!stillCurrent())return hold('stale-session');
 const validated=validateWalkthroughPlanV1(plan);if(!validated.ok)return hold('invalid-plan');
 if(validated.plan.source.projectId!==owner.projectId)return hold('foreign-project');
 const json=JSON.stringify(validated.plan,null,2)+'\n';
 if(new TextEncoder().encode(json).byteLength>WALKTHROUGH_SIDECAR_MAX_BYTES)return hold('file-size');
 if(!stillCurrent())return hold('stale-session');
 const safe=validated.plan.id.replace(/[^A-Za-z0-9_.-]/g,'_').slice(0,80);
 return {ok:true,file:{filename:'walkthrough_'+safe+'.floorplan-walkthrough.json',json,mediaType:'application/json;charset=utf-8'}};
}
