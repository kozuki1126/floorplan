import {sanitizeTenantContextV1} from './tenantContextV1';
import {
 inspectTenantServiceReferenceLinksV1,prepareTenantServiceReferenceLinkV1,sanitizeTenantServiceReferenceLinkV1,
 type TenantServiceReferenceIssue,type TenantServiceReferenceLinkV1,type TenantServiceReferenceReadout,type TenantServiceReferenceSceneV1,
} from './tenantServiceReferenceCoordinationV1';

/**
 * P3b source-only explicit NEW coordination reference authoring.
 * No persistence, UI, geometry, cutout, connection, native/quantity/price admission.
 * Existing stale/unknown records are retained unchanged; rebind requires future
 * versioned history/impact design, not in-place recapture or replacement.
 */
export interface TenantServiceReferenceAuthoringStateV1 {
 scene:TenantServiceReferenceSceneV1;links:unknown;readOnly:boolean;
}
export type TenantServiceReferenceAuthoringIssue=
 'read-only'|'locked-level'|'locked-host'|'invalid-level'|'invalid-context'|'other-level'|'invalid-collection'|'invalid-id'|
 'id-conflict'|'complexity-limit'|'stale-session'|'invalid-draft'|'identity-changed'|'existing-record-immutable'|
 'reference-not-ready'|'duplicate-link'|'source-not-verified';
export type TenantServiceReferenceAuthoringSessionV1={
 kind:'create';projectId:string;tenantId:string;levelId:string;linkId:string;
 /** Exact current source/host/collection baseline, not an authorization/signature. */
 baseline:string;draft:null;
};
type Failure={ok:false;issue:TenantServiceReferenceAuthoringIssue;referenceIssue?:TenantServiceReferenceIssue;readout?:TenantServiceReferenceReadout};
type Admitted={ok:true;links:TenantServiceReferenceLinkV1[]|undefined;baseline:string;tenantId:string;levelId:string};
const fail=(issue:TenantServiceReferenceAuthoringIssue,extra:Pick<Failure,'referenceIssue'|'readout'>={}):Failure=>({ok:false,issue,...extra});
const id=(v:unknown):v is string=>typeof v==='string'&&v.length>0&&v.length<=128&&/^[a-zA-Z0-9_.:-]+$/.test(v);
const recordId=(v:unknown):string|null=>v!==null&&typeof v==='object'&&'id' in v&&id(v.id)?v.id:null;
function reserveIds(s:TenantServiceReferenceAuthoringStateV1,links:readonly TenantServiceReferenceLinkV1[]):Set<string>{
 const x=s.scene,c=x.context!;
 return new Set([x.projectId,c.id,...x.levels.map(l=>l.id),...c.vertices.map(v=>v.id),...c.edges.map(e=>e.id),
  ...c.commonAreas.map(a=>a.id),...c.fixedReferences.map(a=>a.id),...c.heightLimits.map(a=>a.id),...c.utilityHandoffs.map(h=>h.id),
  ...x.walls.map(w=>w.id),...x.openings.map(o=>o.id),...x.ceilings.map(c=>c.id),
  ...[x.airReturnHandoffs,x.ventilationMountReferences].flatMap(v=>Array.isArray(v)?v.map(recordId).filter((i):i is string=>i!==null):[]),
  ...links.map(l=>l.id)]);
}
function admit(s:TenantServiceReferenceAuthoringStateV1):Admitted|Failure{
 if(s.readOnly)return fail('read-only');
 const x=s.scene,levels=x.levels.filter(l=>l.id===x.activeLevelId);
 if(levels.length!==1||!Number.isFinite(levels[0].height)||levels[0].height<=0||!Number.isFinite(levels[0].elevation)||
  new Set(x.levels.map(l=>l.id)).size!==x.levels.length)return fail('invalid-level');
 if(levels[0].locked)return fail('locked-level');
 const ctx=sanitizeTenantContextV1(x.context,new Set(x.levels.map(l=>l.id)));
 if(!ctx)return fail('invalid-context');
 if(ctx.levelId!==x.activeLevelId)return fail('other-level');
 if(!id(x.projectId))return fail('invalid-id');
 if(x.levels.length>128||x.walls.length+x.openings.length+x.ceilings.length>4096||
  Array.isArray(x.airReturnHandoffs)&&x.airReturnHandoffs.length>64||Array.isArray(x.ventilationMountReferences)&&x.ventilationMountReferences.length>128)return fail('complexity-limit');
 // Reuse P3a structural + duplicate pair/ID gate; semantic HOLD never erases a row.
 const inspected=inspectTenantServiceReferenceLinksV1(s.links,x);
 if(!inspected.ok)return fail(inspected.issue==='complexity-limit'?'complexity-limit':'invalid-collection',{referenceIssue:inspected.issue});
 const links=s.links===undefined?undefined:(s.links as unknown[]).map(v=>sanitizeTenantServiceReferenceLinkV1(v)!);
 // Intentionally conservative: while drafting, a relevant project/level/source/host/
 // evidence or reference collection change invalidates the session. Unrelated fixtures,
 // budgets and render state are not inputs. No live document state read here.
 let baseline:string;
 try{
  baseline=JSON.stringify([x.projectId,x.activeLevelId,ctx,x.levels,x.walls,x.openings,x.ceilings,
   x.airReturnHandoffs===undefined?['absent']:['present',x.airReturnHandoffs],
   x.ventilationMountReferences===undefined?['absent']:['present',x.ventilationMountReferences],
   links===undefined?['absent']:['present',links]]);
 }catch{return fail('invalid-collection');}
 if(baseline.length>4_000_000)return fail('complexity-limit');
 return {ok:true,links,baseline,tenantId:ctx.id,levelId:ctx.levelId};
}
/** New intent explicitly identifies only a fresh link ID; no source/target auto-selection. */
export function beginTenantServiceReferenceAuthoringV1(s:TenantServiceReferenceAuthoringStateV1,intent:{kind:'create';linkId:string}):{ok:true;session:TenantServiceReferenceAuthoringSessionV1}|Failure{
 const a=admit(s);if(!a.ok)return a;
 if(!intent||intent.kind!=='create'||!id(intent.linkId))return fail('invalid-id');
 if((a.links??[]).some(l=>l.id===intent.linkId))return fail('existing-record-immutable');
 if(reserveIds(s,a.links??[]).has(intent.linkId))return fail('id-conflict');
 return {ok:true,session:{kind:'create',projectId:s.scene.projectId,tenantId:a.tenantId,levelId:a.levelId,linkId:intent.linkId,baseline:a.baseline,draft:null}};
}
export type TenantServiceReferenceAuthoringSaveV1={
 ok:true;links:TenantServiceReferenceLinkV1[];link:TenantServiceReferenceLinkV1;
 readout:TenantServiceReferenceReadout;
 /** Existing source records kept in original order, including semantic stale/unknown. */
 retainedIds:string[];
};
/** Prepare detached replacement collection only. Future caller may commit once
 * after rechecking current state. No implicit approval or evidence escalation.
 * Unknown owner/evidence/position may be drafted, but v1 cannot save it as a
 * newly captured record. Existing imported unknown/stale remain byte-retained.
 */
export function prepareTenantServiceReferenceAuthoringSaveV1(
 s:TenantServiceReferenceAuthoringStateV1,session:TenantServiceReferenceAuthoringSessionV1,rawDraft:unknown,
):TenantServiceReferenceAuthoringSaveV1|Failure{
 const a=admit(s);if(!a.ok)return a;
 if(!session||session.kind!=='create'||session.draft!==null||session.baseline!==a.baseline||
  session.projectId!==s.scene.projectId||session.tenantId!==a.tenantId||session.levelId!==a.levelId)return fail('stale-session');
 const draft=sanitizeTenantServiceReferenceLinkV1(rawDraft);
 if(!draft||draft.fingerprint!==null)return fail('invalid-draft');
 if(draft.id!==session.linkId||draft.projectId!==session.projectId||draft.tenantId!==session.tenantId||draft.levelId!==session.levelId)return fail('identity-changed');
 if((a.links??[]).some(l=>l.id===draft.id))return fail('existing-record-immutable');
 if(reserveIds(s,a.links??[]).has(draft.id))return fail('id-conflict');
 // v1 authoring also respects explicit locks of target geometry. This is a
 // conservative edit guard only; it is NOT an owner/installation approval test.
 const t=draft.target;
 if(t.kind==='wall-location-reference'&&s.scene.walls.some(w=>w.id===t.wallId&&w.locked)||
  t.kind==='opening-location-reference'&&(s.scene.walls.some(w=>w.id===t.hostWallId&&w.locked)||s.scene.openings.some(o=>o.id===t.openingId&&o.locked)))return fail('locked-host');
 const r=prepareTenantServiceReferenceLinkV1(draft,s.scene);
 if(!r.ok)return fail('reference-not-ready',{referenceIssue:r.issue});
 if(r.readout.state!=='reference-only'||!r.readout.identityMatch)return fail('source-not-verified',{readout:r.readout});
 // Owner/evidence source claims are author-declared and current in reference
 // metadata only: no external authority confirmation or physical compatibility.
 const links=[...(a.links??[]),r.link];
 const checked=inspectTenantServiceReferenceLinksV1(links,s.scene);
 if(!checked.ok)return fail(checked.issue==='duplicate-link'?'duplicate-link':checked.issue==='complexity-limit'?'complexity-limit':'invalid-collection',{referenceIssue:checked.issue});
 const original=a.links??[];
 const retainedIds=original.map(x=>x.id);
 return {ok:true,links,link:r.link,readout:r.readout,retainedIds};
}
