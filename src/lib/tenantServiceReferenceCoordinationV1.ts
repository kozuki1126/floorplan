import type {Ceiling,Level,Opening,Point,TenantContextV1,TenantEvidenceV1,TenantReferenceOwnerV1,UtilityKind,Wall} from '../types';
import {sanitizeTenantContextV1} from './tenantContextV1';
import {inspectGvfrMountReference,type GvfrMountReferenceScene} from './gvfrMountReferenceV1';
import {sanitizeVentilationMountReferencesV1} from './ventilationMountReferencesV1';

/**
 * P3a source-only coordination prototype. Explicit identity and source review,
 * NEVER a connection, penetration, installation, capacity, owner consent or approval.
 * No persisted project property, authoring UI, native pose or normal output.
 */
export interface TenantAirReturnHandoffReferenceV1 {
 schemaVersion:1;id:string;tenantId:string;levelId:string;kind:'general-air-return';
 location:(Point&{flM:number})|null;owner:TenantReferenceOwnerV1;evidence:TenantEvidenceV1;
}
type UtilitySource={kind:'utility-handoff';handoffId:string;utilityKind:UtilityKind;owner:TenantReferenceOwnerV1};
type AirReturnSource={kind:'air-return-handoff';handoffId:string};
type WallTarget={kind:'wall-location-reference';wallId:string;owner:TenantReferenceOwnerV1;evidence:TenantEvidenceV1};
type OpeningTarget={kind:'opening-location-reference';openingId:string;hostWallId:string;owner:TenantReferenceOwnerV1;evidence:TenantEvidenceV1};
type MountTarget={kind:'gvfr-mount-reference';mountId:string;owner:TenantReferenceOwnerV1;evidence:TenantEvidenceV1};
type Common={schemaVersion:1;id:string;projectId:string;tenantId:string;levelId:string;evidence:TenantEvidenceV1;fingerprint:string|null};
export type TenantServiceReferenceLinkV1=Common&(
 |{source:UtilitySource;target:WallTarget|OpeningTarget}
 |{source:AirReturnSource;target:MountTarget}
);
export interface TenantServiceReferenceSceneV1 {
 projectId:string;activeLevelId:string;context:TenantContextV1|undefined;levels:readonly Level[];
 walls:readonly Wall[];openings:readonly Opening[];ceilings:readonly Ceiling[];
 ventilationMountReferences:unknown;
 /** Separate explicit return service. Never derive from utility kind exhaust. Experimental input only. */
 airReturnHandoffs:unknown;
}
export type TenantServiceReferenceIssue=
 'invalid-structure'|'duplicate-link'|'complexity-limit'|'standalone'|'different-level'|'invalid-context'|'invalid-level'|
 'foreign-project'|'foreign-tenant'|'foreign-level'|'source-missing'|'source-ambiguous'|'source-kind-mismatch'|'invalid-air-return-source'|
 'target-missing'|'target-ambiguous'|'target-invalid'|'target-host-mismatch'|'mount-hold'|'uncaptured'|'fingerprint-mismatch'|
 'context-evidence-unknown'|'handoff-evidence-unknown'|'handoff-location-unknown'|'source-owner-unknown'|'target-owner-unknown'|'target-evidence-unknown'|'link-evidence-unknown';
type ReadoutBase={linkId:string;issues:TenantServiceReferenceIssue[];approval:'not-assessed';connection:'not-designed';capacity:'not-assessed'};
export type TenantServiceReferenceReadout=ReadoutBase&{
 state:'reference-only'|'unknown'|'stale'|'needs-confirmation'|'hold'|'not-applicable';
 /** Never implies a matching connection or physically permissible use. */
 identityMatch:boolean;
 sourceOwner:TenantReferenceOwnerV1|null;targetOwner:TenantReferenceOwnerV1|null;
 sourceKind:UtilityKind|'general-air-return'|null;sourceId:string|null;targetId:string|null;
};
type Obj=Record<string,unknown>;
const obj=(v:unknown):v is Obj=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const keys=(v:Obj,list:string[])=>Object.keys(v).length===list.length&&list.every(k=>Object.hasOwn(v,k));
const id=(v:unknown):v is string=>typeof v==='string'&&v.length>0&&v.length<=128&&/^[a-zA-Z0-9_.:-]+$/.test(v);
const text=(v:unknown):v is string=>typeof v==='string'&&v.length>0&&v.length<=256&&v.trim()===v;
const finite=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<=2000;
const metric=(v:unknown):v is number=>finite(v)&&Math.abs(v*10000-Math.round(v*10000))<=1e-6;
const owner=(v:unknown):v is TenantReferenceOwnerV1=>v==='tenant'||v==='landlord'||v==='shared'||v==='unknown';
const utility=(v:unknown):v is UtilityKind=>v==='power'||v==='water'||v==='drain'||v==='gas'||v==='exhaust'||v==='refrigerant'||v==='data';
const date=(v:unknown)=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!Number.isNaN(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
function ev(v:unknown):v is TenantEvidenceV1{
 if(!obj(v))return false;
 if(v.state==='unknown')return keys(v,['state']);
 return v.state==='reference'&&Object.keys(v).every(k=>['state','label','documentRef','recordedOn'].includes(k))&&text(v.label)&&(!Object.hasOwn(v,'documentRef')||text(v.documentRef))&&(!Object.hasOwn(v,'recordedOn')||date(v.recordedOn));
}
const evKey=(e:TenantEvidenceV1)=>e.state==='unknown'?['unknown']:['reference',e.label,e.documentRef??null,e.recordedOn??null];
const point=(p:unknown):p is Point=>obj(p)&&finite(p.x)&&finite(p.y);
const location=(p:unknown):p is Point&{flM:number}=>obj(p)&&keys(p,['x','y','flM'])&&metric(p.x)&&metric(p.y)&&metric(p.flM);
const locationKey=(p:(Point&{flM:number})|null)=>p===null?null:[p.x,p.y,p.flM];
const clone=<T,>(v:T):T=>JSON.parse(JSON.stringify(v)) as T;
function isAir(raw:unknown):raw is TenantAirReturnHandoffReferenceV1{
 return obj(raw)&&keys(raw,['schemaVersion','id','tenantId','levelId','kind','location','owner','evidence'])
  &&raw.schemaVersion===1&&id(raw.id)&&id(raw.tenantId)&&id(raw.levelId)&&raw.kind==='general-air-return'
  &&(raw.location===null||location(raw.location))&&owner(raw.owner)&&ev(raw.evidence);
}
export function sanitizeTenantServiceReferenceLinkV1(raw:unknown):TenantServiceReferenceLinkV1|null{
 if(!obj(raw)||!keys(raw,['schemaVersion','id','projectId','tenantId','levelId','evidence','fingerprint','source','target'])
  ||raw.schemaVersion!==1||!id(raw.id)||!id(raw.projectId)||!id(raw.tenantId)||!id(raw.levelId)||!ev(raw.evidence)
  ||!(raw.fingerprint===null||typeof raw.fingerprint==='string'&&raw.fingerprint.length>0&&raw.fingerprint.length<=131072)||!obj(raw.source)||!obj(raw.target))return null;
 const s=raw.source,t=raw.target;
 if(!id(s.handoffId)||!owner(t.owner)||!ev(t.evidence)||[raw.projectId,raw.tenantId,raw.levelId,s.handoffId].includes(raw.id))return null;
 if(s.kind==='utility-handoff'){
  if(!keys(s,['kind','handoffId','utilityKind','owner'])||!utility(s.utilityKind)||!owner(s.owner))return null;
  if(t.kind==='wall-location-reference'){
   if(!keys(t,['kind','wallId','owner','evidence'])||!id(t.wallId)||t.wallId===raw.id)return null;
  }else if(t.kind==='opening-location-reference'){
   if(!keys(t,['kind','openingId','hostWallId','owner','evidence'])||!id(t.openingId)||!id(t.hostWallId)||[t.openingId,t.hostWallId].includes(raw.id))return null;
  }else return null;
 }else if(s.kind==='air-return-handoff'){
  if(!keys(s,['kind','handoffId'])||t.kind!=='gvfr-mount-reference'||!keys(t,['kind','mountId','owner','evidence'])||!id(t.mountId)||t.mountId===raw.id)return null;
 }else return null;
 return clone(raw) as unknown as TenantServiceReferenceLinkV1;
}
const targetId=(t:TenantServiceReferenceLinkV1['target'])=>t.kind==='wall-location-reference'?t.wallId:t.kind==='opening-location-reference'?t.openingId:t.mountId;
const base=(id:string):ReadoutBase=>({linkId:id,issues:[],approval:'not-assessed',connection:'not-designed',capacity:'not-assessed'});
const none=(id:string,state:TenantServiceReferenceReadout['state'],issue:TenantServiceReferenceIssue):TenantServiceReferenceReadout=>({...base(id),state,issues:[issue],identityMatch:false,sourceOwner:null,targetOwner:null,sourceKind:null,sourceId:null,targetId:null});
type Resolved={ok:true;fingerprint:string;issues:TenantServiceReferenceIssue[];sourceOwner:TenantReferenceOwnerV1;sourceKind:UtilityKind|'general-air-return'}|{ok:false;issue:TenantServiceReferenceIssue};
const fail=(issue:TenantServiceReferenceIssue):Resolved=>({ok:false,issue});
const wallKey=(w:Wall)=>[w.id,w.levelId,w.start.x,w.start.y,w.end.x,w.end.y,w.thickness,w.height,w.baseOffset,w.phase];
function validWall(w:Wall,l:Level){
 return w.levelId===l.id&&w.phase!=='demolish'&&point(w.start)&&point(w.end)&&Math.hypot(w.end.x-w.start.x,w.end.y-w.start.y)>1e-9&&
  finite(w.thickness)&&w.thickness>0&&finite(w.height)&&w.height>0&&finite(w.baseOffset)&&w.baseOffset>=0;
}
function resolve(link:TenantServiceReferenceLinkV1,scene:TenantServiceReferenceSceneV1):Resolved{
 if(scene.context===undefined)return fail('standalone');
 if(link.projectId!==scene.projectId)return fail('foreign-project');
 const level=scene.levels.filter(l=>l.id===link.levelId);
 if(level.length!==1||!finite(level[0].height)||level[0].height<=0||!finite(level[0].elevation))return fail('invalid-level');
 const ctx=sanitizeTenantContextV1(scene.context,new Set(scene.levels.map(l=>l.id)));
 if(!ctx)return fail('invalid-context');
 if(ctx.id!==link.tenantId)return fail('foreign-tenant');
 if(ctx.levelId!==link.levelId)return fail('foreign-level');
 if(scene.activeLevelId!==link.levelId)return fail('different-level');
 if(scene.walls.length+scene.openings.length+scene.ceilings.length>4096)return fail('complexity-limit');
 const l=level[0],issues:TenantServiceReferenceIssue[]=[];
 let sourceKey:unknown,sourceOwner:TenantReferenceOwnerV1,sourceKind:UtilityKind|'general-air-return',sourceEvidence:TenantEvidenceV1,sourceLocation:(Point&{flM:number})|null;
 if(link.source.kind==='utility-handoff'){
  const s=link.source;
  const found=ctx.utilityHandoffs.filter(h=>h.id===s.handoffId);
  if(found.length!==1)return fail(found.length?'source-ambiguous':'source-missing');
  const h=found[0];if(h.kind!==s.utilityKind)return fail('source-kind-mismatch');
  sourceKind=h.kind;sourceOwner=s.owner;sourceEvidence=h.evidence;sourceLocation=h.location;
  sourceKey=['utility-handoff',h.id,h.name,h.kind,locationKey(h.location),evKey(h.evidence),s.owner];
 }else{
  const s=link.source;
  if(!Array.isArray(scene.airReturnHandoffs)||scene.airReturnHandoffs.length>64||!scene.airReturnHandoffs.every(isAir))return fail('invalid-air-return-source');
  const list:TenantAirReturnHandoffReferenceV1[]=scene.airReturnHandoffs;
  if(new Set(list.map(h=>h.id)).size!==list.length)return fail('source-ambiguous');
  const found=list.filter(h=>h.id===s.handoffId);
  if(found.length!==1)return fail(found.length?'source-ambiguous':'source-missing');
  const h=found[0];if(h.tenantId!==link.tenantId||h.levelId!==link.levelId)return fail('foreign-level');
  if(ctx.utilityHandoffs.some(x=>x.id===h.id))return fail('source-ambiguous');
  sourceKind=h.kind;sourceOwner=h.owner;sourceEvidence=h.evidence;sourceLocation=h.location;
  sourceKey=['air-return-handoff',h.id,h.tenantId,h.levelId,h.kind,locationKey(h.location),h.owner,evKey(h.evidence)];
 }
 if(ctx.evidence.state==='unknown')issues.push('context-evidence-unknown');
 if(sourceEvidence.state==='unknown')issues.push('handoff-evidence-unknown');
 if(sourceLocation===null)issues.push('handoff-location-unknown');
 if(sourceOwner==='unknown')issues.push('source-owner-unknown');
 if(link.target.owner==='unknown')issues.push('target-owner-unknown');
 if(link.target.evidence.state==='unknown')issues.push('target-evidence-unknown');
 if(link.evidence.state==='unknown')issues.push('link-evidence-unknown');
 const t=link.target;let targetKey:unknown;
 if(t.kind==='gvfr-mount-reference'){
  const coll=sanitizeVentilationMountReferencesV1(scene.ventilationMountReferences);
  if(!coll.ok)return fail('target-invalid');
  const found=(coll.references??[]).filter(m=>m.id===t.mountId);
  if(found.length!==1)return fail(found.length?'target-ambiguous':'target-missing');
  const mount=found[0];
  const mountScene:GvfrMountReferenceScene={projectId:scene.projectId,activeLevelId:scene.activeLevelId,levels:scene.levels,walls:scene.walls,openings:scene.openings,ceilings:scene.ceilings,readOnly:true};
  const result=inspectGvfrMountReference(mount,mountScene);
  if(!result.ok)return fail('mount-hold');
  if(mount.evidence.state==='unknown'&&!issues.includes('target-evidence-unknown'))issues.push('target-evidence-unknown');
  // Coordinate keys explicit and deterministic; no coordinate or distance match implies connection.
  const x=mount.target;
  targetKey=['gvfr-mount-reference',mount.id,mount.projectId,mount.levelId,mount.product.assetId,mount.hostFingerprint,
   x.mode==='wall-reference'?[x.mode,x.hostId,x.side,x.stationMm,x.bottomFlMm]:[x.mode,x.hostId,x.centerXMm,x.centerYMm,x.headingDeg],
   mount.cutoutState,mount.concealedSpaceState,mount.evidence.state==='unknown'?['unknown']:['reference',mount.evidence.label]];
 }else{
  const wallId=t.kind==='wall-location-reference'?t.wallId:t.hostWallId;
  const found=scene.walls.filter(w=>w.id===wallId);
  if(found.length!==1)return fail(found.length?'target-ambiguous':'target-missing');
  if(scene.ceilings.some(c=>c.id===wallId)||scene.openings.some(o=>o.id===wallId))return fail('target-ambiguous');
  const w=found[0];if(!validWall(w,l))return fail('target-invalid');
  if(t.kind==='wall-location-reference')targetKey=[t.kind,wallKey(w)];
  else{
   const openings=scene.openings.filter(o=>o.id===t.openingId);
   if(openings.length!==1)return fail(openings.length?'target-ambiguous':'target-missing');
   if(scene.walls.some(w=>w.id===t.openingId)||scene.ceilings.some(c=>c.id===t.openingId))return fail('target-ambiguous');
   const o=openings[0];if(o.hostWallId!==t.hostWallId)return fail('target-host-mismatch');
   const L=Math.hypot(w.end.x-w.start.x,w.end.y-w.start.y);
   if(!finite(o.offset)||!finite(o.width)||!finite(o.height)||!finite(o.sillHeight)||o.width<=0||o.height<=0||o.sillHeight<0||
    o.offset-o.width/2<-1e-9||o.offset+o.width/2>L+1e-9||o.sillHeight+o.height>w.height+1e-9||!['door','window','passage'].includes(o.kind))return fail('target-invalid');
   targetKey=[t.kind,wallKey(w),o.id,o.hostWallId,o.kind,o.offset,o.width,o.height,o.sillHeight];
  }
 }
 const fingerprint=JSON.stringify([link.id,link.projectId,link.tenantId,link.levelId,l.elevation,l.height,evKey(ctx.evidence),sourceKey,targetKey,t.owner,evKey(t.evidence),evKey(link.evidence)]);
 if(fingerprint.length>131072)return fail('complexity-limit');
 return {ok:true,fingerprint,issues,sourceOwner,sourceKind};
}
/** Inspect one explicit record. No lookup by proximity, names, or fallback.
 * Unknown context/owner/source never means approval. Stale retains saved record. */
export function inspectTenantServiceReferenceLinkV1(raw:unknown,scene:TenantServiceReferenceSceneV1):TenantServiceReferenceReadout{
 const link=sanitizeTenantServiceReferenceLinkV1(raw);
 if(!link)return none('', 'hold','invalid-structure');
 const r=resolve(link,scene);
 if(!r.ok)return none(link.id,r.issue==='standalone'||r.issue==='different-level'?'not-applicable':link.fingerprint===null?'needs-confirmation':'stale',r.issue);
 const stable=link.fingerprint===r.fingerprint;
 const state=link.fingerprint===null?'needs-confirmation':!stable?'stale':r.issues.length?'unknown':'reference-only';
 return {...base(link.id),state,identityMatch:stable,issues:[...(link.fingerprint===null?['uncaptured' as const]:!stable?['fingerprint-mismatch' as const]:[]),...r.issues],
  sourceOwner:r.sourceOwner,targetOwner:link.target.owner,sourceKind:r.sourceKind,sourceId:link.source.handoffId,targetId:targetId(link.target)};
}
/** Prepare detached candidate, only for an explicitly supplied new link with null fingerprint.
 * No automatic recapture or storage; future user authoring layer must re-check state. */
export function prepareTenantServiceReferenceLinkV1(raw:unknown,scene:TenantServiceReferenceSceneV1):{ok:true;link:TenantServiceReferenceLinkV1;readout:TenantServiceReferenceReadout}|{ok:false;issue:TenantServiceReferenceIssue}{
 const link=sanitizeTenantServiceReferenceLinkV1(raw);
 if(!link)return {ok:false,issue:'invalid-structure'};
 if(link.fingerprint!==null)return {ok:false,issue:'fingerprint-mismatch'};
 const r=resolve(link,scene);if(!r.ok)return r;
 const next={...link,fingerprint:r.fingerprint};return {ok:true,link:next,readout:inspectTenantServiceReferenceLinkV1(next,scene)};
}
/** Optional collection only. Never infer connections when absent/empty. Duplicate exact pair
 * is rejected; multiple deliberately distinct reference targets are not flow/capacity allocation. */
export function inspectTenantServiceReferenceLinksV1(raw:unknown,scene:TenantServiceReferenceSceneV1):{ok:true;rows:TenantServiceReferenceReadout[]}|{ok:false;issue:TenantServiceReferenceIssue}{
 if(raw===undefined)return {ok:true,rows:[]};
 if(!Array.isArray(raw))return {ok:false,issue:'invalid-structure'};
 if(raw.length>128)return {ok:false,issue:'complexity-limit'};
 const links=raw.map(sanitizeTenantServiceReferenceLinkV1);
 if(links.some(l=>l===null))return {ok:false,issue:'invalid-structure'};
 const ids=new Set<string>(),pairs=new Set<string>();let total=0;
 for(const link of links as TenantServiceReferenceLinkV1[]){
  const pair=JSON.stringify([link.projectId,link.tenantId,link.levelId,link.source.kind,link.source.handoffId,link.target.kind,targetId(link.target)]);
  if(ids.has(link.id)||pairs.has(pair))return {ok:false,issue:'duplicate-link'};
  ids.add(link.id);pairs.add(pair);total+=link.fingerprint?.length??0;
  if(total>1_000_000)return {ok:false,issue:'complexity-limit'};
 }
 return {ok:true,rows:(links as TenantServiceReferenceLinkV1[]).map(l=>inspectTenantServiceReferenceLinkV1(l,scene))};
}
