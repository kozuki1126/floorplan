import type {Level,TenantContextV1} from '../types';
import {sanitizeTenantContextV1} from './tenantContextV1';
import {inspectTenantFrontageLayoutsV1} from './tenantFrontageLayoutsV1';

export interface TenantContextAuthoringState {
 projectId:string;context:TenantContextV1|undefined;levels:readonly Level[];
 activeLevelId:string;layouts:unknown;readOnly:boolean;
}
export type TenantContextAuthoringIntent={kind:'create'|'edit';contextId:string};
export interface TenantContextAuthoringSession {
 baseline:string;kind:'create'|'edit';projectId:string;levelId:string;contextId:string;
 /** Existing draft is detached; null means no context and no automatically generated rectangle. */
 draft:TenantContextV1|null;
}
export interface TenantContextAuthoringImpact {
 retiredIds:readonly string[];heldLayoutIds:readonly string[];
}
export type TenantContextAuthoringIssue='read-only'|'locked-level'|'invalid-level'|'invalid-state'|'missing-context'|'context-exists'|'invalid-collection'|'stale'|'identity-changed'|'invalid-draft'|'fixed-reference-changed'|'id-conflict'|'edge-identity-changed'|'vertex-identity-changed'|'layout-rebind-required'|'impact-confirmation-required'|'unchanged';
type Failed={ok:false;issue:TenantContextAuthoringIssue;impact?:TenantContextAuthoringImpact};
const fail=(issue:TenantContextAuthoringIssue,impact?:TenantContextAuthoringImpact):Failed=>impact?{ok:false,issue,impact}:{ok:false,issue};
const id=(v:unknown):v is string=>typeof v==='string'&&v.length>0&&v.length<=128&&/^[A-Za-z0-9_.:-]+$/.test(v);
const clone=<T,>(v:T):T=>JSON.parse(JSON.stringify(v)) as T;
const same=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b);
const fingerprint=(s:TenantContextAuthoringState)=>JSON.stringify([s.projectId,s.activeLevelId,s.levels,s.context,s.layouts,s.readOnly]);
const sorted=(xs:Iterable<string>)=>[...xs].sort();
const coords=(v:{x:number;y:number})=>JSON.stringify([v.x===0?0:v.x,v.y===0?0:v.y]);
const contextIds=(c:TenantContextV1)=>[c.id,...c.vertices.map(v=>v.id),...c.edges.map(e=>e.id),...c.commonAreas.map(a=>a.id),...c.fixedReferences.map(a=>a.id),...c.heightLimits.map(a=>a.id),...c.utilityHandoffs.map(a=>a.id)];
function admit(s:TenantContextAuthoringState) {
 if(s.readOnly)return fail('read-only');
 if(!id(s.projectId)||!id(s.activeLevelId)||!Array.isArray(s.levels))return fail('invalid-state');
 const ids=new Set(s.levels.map(l=>l.id));
 const active=s.levels.filter(l=>l.id===s.activeLevelId);
 if(ids.size!==s.levels.length||active.length!==1||!id(active[0].id)||!Number.isFinite(active[0].height)||active[0].height<=0||!Number.isFinite(active[0].elevation))return fail('invalid-level');
 const level=active[0];if(level.locked)return fail('locked-level');
 const context=s.context===undefined?undefined:sanitizeTenantContextV1(s.context,ids);
 if(s.context!==undefined&&!context)return fail('invalid-state');
 if(context&&context.levelId!==level.id)return fail('invalid-level');
 const collection=inspectTenantFrontageLayoutsV1(s.layouts,context??undefined,s.levels);
 if(!collection.ok)return fail('invalid-collection');
 return {ok:true as const,level,context:context??undefined,collection,levelIds:ids};
}
/** Signed plan-coordinate input in mm -> m. No default/rounding/coercion, no exponent. */
export function parseTenantContextCoordinateMm(raw:string):number|null{
 if(typeof raw!=='string'||! /^-?\d+(?:\.\d)?$/.test(raw))return null;
 const n=Number(raw);
 if(!Number.isFinite(n)||Math.abs(n)>1_000_000)return null;
 return n===0?0:n/1000;
}
/** Explicit create/edit request. Does not mutate document or assign any geometry/ownership. */
export function beginTenantContextAuthoring(s:TenantContextAuthoringState,intent:TenantContextAuthoringIntent):{ok:true;session:TenantContextAuthoringSession}|Failed{
 const a=admit(s);if(!a.ok)return a;
 if(!intent||!id(intent.contextId)||(intent.kind!=='create'&&intent.kind!=='edit'))return fail('invalid-draft');
 if(intent.kind==='edit'&&(!a.context||a.context.id!==intent.contextId))return fail('missing-context');
 if(intent.kind==='create'&&a.context)return fail('context-exists');
 if(intent.kind==='create'&&(a.levelIds.has(intent.contextId)||intent.contextId===s.projectId||a.collection.rows.some(r=>[r.layout.tenantId,r.layout.id,r.layout.edgeId,...r.layout.elements.map(e=>e.id)].includes(intent.contextId))))return fail('id-conflict');
 return {ok:true,session:{baseline:fingerprint(s),kind:intent.kind,projectId:s.projectId,levelId:a.level.id,contextId:intent.contextId,draft:a.context?clone(a.context):null}};
}
/** Scope P1a: C1 geometry metadata only. Existing fixed/height/handoff records
 * are strictly retained; a future authoring lane can edit them separately.
 * A stored frontage layout is NEVER silently projected to a different frame or
 * revived from HOLD. Physical/landlord/lease/regulatory approval is out of scope. */
export function prepareTenantContextAuthoringSave(
 s:TenantContextAuthoringState,session:TenantContextAuthoringSession,rawDraft:unknown,
 acknowledgedImpact?:TenantContextAuthoringImpact,
):{ok:true;context:TenantContextV1;impact:TenantContextAuthoringImpact}|Failed{
 const a=admit(s);if(!a.ok)return a;
 if(!session||session.baseline!==fingerprint(s)||session.projectId!==s.projectId||session.levelId!==a.level.id)return fail('stale');
 if((session.kind==='create'&&a.context)||(session.kind==='edit'&&(!a.context||a.context.id!==session.contextId))||(session.kind!=='create'&&session.kind!=='edit'))return fail('identity-changed');
 const draft=sanitizeTenantContextV1(rawDraft,a.levelIds);
 if(!draft)return fail('invalid-draft');
 if(draft.id!==session.contextId||draft.levelId!==a.level.id)return fail('identity-changed');
 const previous=a.context;
 if(!same(draft.fixedReferences,previous?.fixedReferences??[])||!same(draft.heightLimits,previous?.heightLimits??[])||!same(draft.utilityHandoffs,previous?.utilityHandoffs??[]))return fail('fixed-reference-changed');
 const previousIds=new Set(previous?contextIds(previous):[]);
 const reserved=new Set([s.projectId,...a.levelIds,...a.collection.rows.flatMap(r=>[r.layout.id,...r.layout.elements.map(e=>e.id)])]);
 const historicalRefs=new Set(a.collection.rows.flatMap(r=>[r.layout.tenantId,r.layout.edgeId]));
 if(contextIds(draft).some(i=>!previousIds.has(i)&&historicalRefs.has(i)))return fail('id-conflict');
 if(contextIds(draft).some(i=>reserved.has(i)))return fail('id-conflict');
 // No new context or newly named edge may bind previously orphaned layout.
 if(!previous&&a.collection.rows.some(r=>r.layout.tenantId===draft.id))return fail('id-conflict');
 const oldVertices=previous?.vertices??[],oldEdges=previous?.edges??[],oldCommon=previous?.commonAreas??[];
 for(const v of draft.vertices){
  if(previousIds.has(v.id)&&!oldVertices.some(x=>x.id===v.id))return fail('id-conflict');
  if(oldVertices.some(x=>x.id!==v.id&&coords(x)===coords(v))&&!oldVertices.some(x=>x.id===v.id))return fail('vertex-identity-changed');
 }
 for(const e of draft.edges){
  if(previousIds.has(e.id)&&!oldEdges.some(x=>x.id===e.id))return fail('id-conflict');
  const old=oldEdges.find(x=>x.id===e.id);
  if(old&&(old.startVertexId!==e.startVertexId||old.endVertexId!==e.endVertexId))return fail('edge-identity-changed');
  const samePair=oldEdges.find(x=>x.startVertexId===e.startVertexId&&x.endVertexId===e.endVertexId);
  const reversed=oldEdges.find(x=>x.startVertexId===e.endVertexId&&x.endVertexId===e.startVertexId);
  if((samePair&&samePair.id!==e.id)||reversed)return fail('edge-identity-changed');
  if(!old&&a.collection.rows.some(r=>r.layout.edgeId===e.id))return fail('id-conflict');
 }
 for(const area of draft.commonAreas){
  if(previousIds.has(area.id)&&!oldCommon.some(x=>x.id===area.id))return fail('id-conflict');
 }
 if(previous&&same(previous,draft))return fail('unchanged');
 const inspected=inspectTenantFrontageLayoutsV1(s.layouts,draft,s.levels);
 if(!inspected.ok)return fail('invalid-collection');
 const newlyHeld:string[]=[];
 for(const before of a.collection.rows){
  const after=inspected.rows.find(r=>r.layout.id===before.layout.id);
  if(!after||!same(before.layout,after.layout))return fail('invalid-collection');
  if(before.state==='hold'&&after.state==='concept-valid')return fail('layout-rebind-required');
  if(before.state==='concept-valid'&&after.state==='concept-valid'&&!same(before.master.frame,after.master.frame))return fail('layout-rebind-required');
  if(before.state==='concept-valid'&&after.state==='hold')newlyHeld.push(before.layout.id);
 }
 const nextIds=new Set(contextIds(draft));
 const impact={retiredIds:sorted([...previousIds].filter(i=>!nextIds.has(i))),heldLayoutIds:sorted(newlyHeld)};
 if(impact.retiredIds.length||impact.heldLayoutIds.length){
  if(!acknowledgedImpact||!Array.isArray(acknowledgedImpact.retiredIds)||!Array.isArray(acknowledgedImpact.heldLayoutIds)
   ||!same(sorted(acknowledgedImpact.retiredIds),impact.retiredIds)||!same(sorted(acknowledgedImpact.heldLayoutIds),impact.heldLayoutIds))return fail('impact-confirmation-required',impact);
 }
 return {ok:true,context:draft,impact};
}
