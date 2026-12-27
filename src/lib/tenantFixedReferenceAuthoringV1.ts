import type {FloorplanDocument,Level,Point,TenantContextV1,TenantFixedReferenceV1} from '../types';
import {sanitizeTenantContextV1} from './tenantContextV1';
import {parseTenantContextCoordinateMm} from './tenantContextAuthoringV1';
import {inspectTenantFrontageLayoutsV1} from './tenantFrontageLayoutsV1';
import {parseTenantServiceReferenceMetadataV1} from './tenantServiceReferenceMetadataV1';
import {inspectTenantServiceReferenceLinksV1,type TenantServiceReferenceSceneV1} from './tenantServiceReferenceCoordinationV1';
import {sanitizeVentilationMountReferencesV1} from './ventilationMountReferencesV1';

/** Append one documented landlord fixed-reference rectangle within the lease only.
 * Does not create an obstacle, beam, ceiling, wall, opening or approval. Unknown
 * vertical extent stays a pair of nulls; documented owner is source-asserted. */
export type TenantFixedReferenceSource=Pick<FloorplanDocument,'project'|'levels'|'walls'|'openings'|'ceilings'|'fixtures'|'fixtureTypes'|'obstacles'|'materials'|'assets'|'underlays'|'zones'|'verticalConnections'>;
export interface TenantFixedReferenceState{source:TenantFixedReferenceSource;activeLevelId:string;readOnly:boolean}
export interface TenantFixedReferenceSession{baseline:string;projectId:string;tenantId:string;levelId:string;referenceId:string}
export interface TenantFixedReferenceDraft{name:string;kind:''|TenantFixedReferenceV1['kind'];owner:''|'landlord';xMm:string;yMm:string;widthMm:string;depthMm:string;extentMode:''|'documented'|'unknown';bottomFlMm:string;topFlMm:string;sourceLabel:string;sourceRef:string;recordedOn:string}
export type TenantFixedReferenceIssue='read-only'|'locked-level'|'invalid-level'|'missing-context'|'invalid-context'|'context-source-unknown'|'invalid-metadata'|'invalid-id'|'id-conflict'|'stale-session'|'invalid-draft'|'source-required'|'fixed-kind-required'|'landlord-source-required'|'extent-state-required'|'invalid-fl-order'|'outside-level-fl'|'outside-lease'|'duplicate-reference'|'collection-limit-or-invalid'|'existing-reference-changed'|'preview-changed';
type Failure={ok:false;issue:TenantFixedReferenceIssue};
export type TenantFixedReferencePrepared={ok:true;projectPatch:{tenantContext:TenantContextV1};reference:TenantFixedReferenceV1;areaMm2:number;levelDatumMm:number;scope:'landlord-fixed-reference-only';ownership:'source-recorded-landlord';approval:'not-assessed'}|Failure;
const fail=(issue:TenantFixedReferenceIssue):Failure=>({ok:false,issue});
const id=(v:unknown):v is string=>typeof v==='string'&&/^[A-Za-z0-9_.:-]{1,128}$/.test(v);
const text=(v:unknown):v is string=>typeof v==='string'&&v.length>0&&v.length<=256&&v.trim()===v&&!/[\u0000-\u001f\ufffe\uffff\ud800-\udfff]/u.test(v);
const same=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b);
const exactIds=(s:TenantFixedReferenceSource)=>[...s.levels,...s.walls,...s.openings,...s.ceilings,...s.fixtures,...s.fixtureTypes,...s.obstacles,...s.materials,...s.assets,...s.underlays,...s.zones,...s.verticalConnections].map(x=>x.id);
const contextIds=(c:TenantContextV1)=>[c.id,...c.vertices.map(v=>v.id),...c.edges.map(e=>e.id),...c.commonAreas.map(a=>a.id),...c.fixedReferences.map(a=>a.id),...c.heightLimits.map(a=>a.id),...c.utilityHandoffs.map(a=>a.id)];
export const tenantFixedReferenceScopeKey=(s:TenantFixedReferenceState)=>JSON.stringify([s.activeLevelId,s.readOnly,s.source.project,s.source.levels,s.source.walls,s.source.openings,s.source.ceilings,s.source.fixtures,exactIds(s.source)]);
const serviceScene=(s:TenantFixedReferenceState,context:TenantContextV1):TenantServiceReferenceSceneV1=>{
 const d=s.source;return {projectId:d.project.id,activeLevelId:s.activeLevelId,context,levels:d.levels,walls:d.walls,openings:d.openings,ceilings:d.ceilings,airReturnHandoffs:d.project.tenantAirReturnHandoffReferencesV1,ventilationMountReferences:d.project.ventilationMountReferencesV1};
};
function admit(s:TenantFixedReferenceState){
 if(s.readOnly)return fail('read-only');
 const d=s.source,ids=new Set(d.levels.map(l=>l.id)),active=d.levels.filter(l=>l.id===s.activeLevelId);
 if(!id(d.project.id)||!id(s.activeLevelId)||ids.size!==d.levels.length||active.length!==1||!Number.isFinite(active[0].height)||active[0].height<=0||!Number.isFinite(active[0].elevation))return fail('invalid-level');
 const level:Level=active[0];if(level.locked)return fail('locked-level');
 if(d.project.tenantContext===undefined)return fail('missing-context');
 const context=sanitizeTenantContextV1(d.project.tenantContext,ids);
 if(!context)return fail('invalid-context');
 if(context.levelId!==level.id)return fail('invalid-level');
 if(context.evidence.state!=='reference')return fail('context-source-unknown');
 const layouts=inspectTenantFrontageLayoutsV1(d.project.tenantFrontageLayouts,context,d.levels);
 const meta=parseTenantServiceReferenceMetadataV1(d.project),mounts=sanitizeVentilationMountReferencesV1(d.project.ventilationMountReferencesV1);
 const links=inspectTenantServiceReferenceLinksV1(d.project.tenantServiceReferenceLinksV1,serviceScene(s,context));
 if(!layouts.ok||!meta.ok||!mounts.ok||!links.ok)return fail('invalid-metadata');
 const reserved=new Set([d.project.id,...exactIds(d),...contextIds(context),...layouts.rows.flatMap(r=>[r.layout.id,r.layout.tenantId,r.layout.edgeId,r.layout.levelId,...r.layout.elements.map(e=>e.id)]),
  ...(meta.metadata.tenantAirReturnHandoffReferencesV1??[]).flatMap(a=>[a.id,a.tenantId,a.levelId]),
  ...(meta.metadata.tenantServiceReferenceLinksV1??[]).flatMap(l=>[l.id,l.projectId,l.tenantId,l.levelId,l.source.handoffId,...(l.target.kind==='wall-location-reference'?[l.target.wallId]:l.target.kind==='opening-location-reference'?[l.target.openingId,l.target.hostWallId]:[l.target.mountId])]),
  ...(mounts.references??[]).flatMap(m=>[m.id,m.projectId,m.levelId,m.target.hostId])]);
 return {ok:true as const,context,level,layouts,links,reserved};
}
export function beginTenantFixedReference(s:TenantFixedReferenceState,referenceId:string):{ok:true;session:TenantFixedReferenceSession}|Failure{
 const a=admit(s);if(!a.ok)return a;
 if(!id(referenceId))return fail('invalid-id');
 if(a.reserved.has(referenceId))return fail('id-conflict');
 return {ok:true,session:{baseline:tenantFixedReferenceScopeKey(s),projectId:s.source.project.id,tenantId:a.context.id,levelId:a.level.id,referenceId}};
}
// Exact integer 0.1mm topology. A rectangle can have all four corners inside a
// concave lease yet cross a notch. Reject any lease-boundary segment traversing
// its open interior. Contact with the rectangle's outside edge is not crossing.
type G={x:bigint;y:bigint};
type Rect={x0:bigint;y0:bigint;x1:bigint;y1:bigint};
const grid=(m:number)=>BigInt(Math.round(m*10000));
const gp=(p:Point):G=>({x:grid(p.x),y:grid(p.y)});
const meter=(n:bigint)=>Number(n)/10000;
const between=(p:bigint,a:bigint,b:bigint)=>(p>=a&&p<=b)||(p>=b&&p<=a);
const edges=(p:readonly G[])=>p.map((a,i)=>[a,p[(i+1)%p.length]] as const);
const corners=(r:Rect):G[]=>[{x:r.x0,y:r.y0},{x:r.x1,y:r.y0},{x:r.x1,y:r.y1},{x:r.x0,y:r.y1}];
function closedInside(p:G,ring:readonly G[]):boolean{
 let winding=0;
 for(const [a,b]of edges(ring)){
  const c=(b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x);
  if(c===0n&&between(p.x,a.x,b.x)&&between(p.y,a.y,b.y))return true;
  if(a.y<=p.y&&b.y>p.y&&c>0n)winding++;else if(a.y>p.y&&b.y<=p.y&&c<0n)winding--;
 }
 return winding!==0;
}
type Fraction={n:bigint;d:bigint};
const frac=(n:bigint,d:bigint):Fraction=>d<0n?{n:-n,d:-d}:{n,d};
const less=(a:Fraction,b:Fraction)=>a.n*b.d<b.n*a.d;
function segmentEntersOpenRect(a:G,b:G,r:Rect):boolean{
 let lo:Fraction={n:0n,d:1n},hi:Fraction={n:1n,d:1n};
 for(const [p,d,min,max]of [[a.x,b.x-a.x,r.x0,r.x1],[a.y,b.y-a.y,r.y0,r.y1]]){
  if(d===0n){if(p<=min||p>=max)return false;continue;}
  const t0=frac(min-p,d),t1=frac(max-p,d),l=less(t0,t1)?t0:t1,h=less(t0,t1)?t1:t0;
  if(less(lo,l))lo=l;if(less(h,hi))hi=h;
  if(!less(lo,hi))return false;
 }
 return less(lo,hi);
}
function insideRect(r:Rect,ring:readonly G[]){return corners(r).every(p=>closedInside(p,ring))&&!edges(ring).some(([a,b])=>segmentEntersOpenRect(a,b,r));}
function sameRegion(old:readonly Point[],r:Rect){
 const g=old.map(gp);
 if(!g.every(p=>between(p.x,r.x0,r.x1)&&between(p.y,r.y0,r.y1)&&(p.x===r.x0||p.x===r.x1||p.y===r.y0||p.y===r.y1)))return false;
 const a=edges(g).reduce((n,[p,q])=>n+p.x*q.y-p.y*q.x,0n);
 return (a<0n?-a:a)===2n*(r.x1-r.x0)*(r.y1-r.y0);
}
const kinds:readonly TenantFixedReferenceV1['kind'][]=['column','shaft','beam','ceiling','partition','other'];
const draftKeys=['name','kind','owner','xMm','yMm','widthMm','depthMm','extentMode','bottomFlMm','topFlMm','sourceLabel','sourceRef','recordedOn']as const;
export function prepareTenantFixedReference(s:TenantFixedReferenceState,session:TenantFixedReferenceSession,raw:TenantFixedReferenceDraft):TenantFixedReferencePrepared{
 const a=admit(s);if(!a.ok)return a;
 if(!session||session.baseline!==tenantFixedReferenceScopeKey(s)||session.projectId!==s.source.project.id||session.tenantId!==a.context.id||session.levelId!==a.level.id)return fail('stale-session');
 if(!id(session.referenceId))return fail('invalid-id');if(a.reserved.has(session.referenceId))return fail('id-conflict');
 if(!raw||typeof raw!=='object'||Object.keys(raw).length!==draftKeys.length||!draftKeys.every(k=>Object.hasOwn(raw,k)&&typeof raw[k]==='string')||!text(raw.name))return fail('invalid-draft');
 if(!text(raw.sourceLabel)||!text(raw.sourceRef))return fail('source-required');
 if(!raw.kind||!kinds.includes(raw.kind))return fail('fixed-kind-required');
 // The model only represents landlord-owned records. Never coerce unknown,
 // shared or tenant owners to landlord or assume from the kind/location.
 if(raw.owner!=='landlord')return fail('landlord-source-required');
 const x=parseTenantContextCoordinateMm(raw.xMm),y=parseTenantContextCoordinateMm(raw.yMm),w=parseTenantContextCoordinateMm(raw.widthMm),d=parseTenantContextCoordinateMm(raw.depthMm);
 if(x===null||y===null||w===null||d===null||w<=0||d<=0)return fail('invalid-draft');
 const rect={x0:grid(x),y0:grid(y),x1:grid(x)+grid(w),y1:grid(y)+grid(d)};
 if(!insideRect(rect,a.context.vertices.map(gp)))return fail('outside-lease');
 let bottomFlM:number|null=null,topFlM:number|null=null;
 if(raw.extentMode==='unknown'){
  if(raw.bottomFlMm!==''||raw.topFlMm!=='')return fail('invalid-draft');
 }else if(raw.extentMode==='documented'){
  const bottom=parseTenantContextCoordinateMm(raw.bottomFlMm),top=parseTenantContextCoordinateMm(raw.topFlMm);
  if(bottom===null||top===null)return fail('invalid-draft');
  // The same canonical tenth-mm grid is used for FL as for plan coordinates.
  const b=grid(bottom),t=grid(top);
  if(b<0n||meter(t)>a.level.height+1e-9)return fail('outside-level-fl');
  if(t<=b)return fail('invalid-fl-order');
  bottomFlM=meter(b);topFlM=meter(t);
 }else return fail('extent-state-required');
 // Reject duplicate same-kind/full-plan/same-FL records; preserve distinct
 // documented vertical bands and kinds. Overlap is never an approval or
 // physical object merge. Explicit lease containment excludes common area.
 if(a.context.fixedReferences.some(f=>f.kind===raw.kind
  &&sameRegion(f.polygon,rect)
  &&(f.bottomFlM===null?bottomFlM===null:bottomFlM!==null&&grid(f.bottomFlM)===grid(bottomFlM))
  &&(f.topFlM===null?topFlM===null:topFlM!==null&&grid(f.topFlM)===grid(topFlM))))return fail('duplicate-reference');
 const reference:TenantFixedReferenceV1={id:session.referenceId,name:raw.name,kind:raw.kind,owner:'landlord',polygon:corners(rect).map(p=>({x:meter(p.x),y:meter(p.y)})),bottomFlM,topFlM,evidence:{state:'reference',label:raw.sourceLabel,documentRef:raw.sourceRef,...(raw.recordedOn?{recordedOn:raw.recordedOn}:{})}};
 const context=sanitizeTenantContextV1({...a.context,fixedReferences:[...a.context.fixedReferences,reference]},new Set(s.source.levels.map(l=>l.id)));
 if(!context)return fail('collection-limit-or-invalid');
 const {fixedReferences,...before}=a.context,{fixedReferences:next,...after}=context;
 if(!same(before,after)||next.length!==fixedReferences.length+1||!same(next.slice(0,-1),fixedReferences)||!same(next[next.length-1],reference))return fail('existing-reference-changed');
 const layouts=inspectTenantFrontageLayoutsV1(s.source.project.tenantFrontageLayouts,context,s.source.levels),links=inspectTenantServiceReferenceLinksV1(s.source.project.tenantServiceReferenceLinksV1,serviceScene(s,context));
 if(!layouts.ok||!links.ok||!same(layouts,a.layouts)||!same(links,a.links))return fail('existing-reference-changed');
 return {ok:true,projectPatch:{tenantContext:context},reference:next[next.length-1],areaMm2:Number((rect.x1-rect.x0)*(rect.y1-rect.y0))/100,levelDatumMm:a.level.elevation*1000,scope:'landlord-fixed-reference-only',ownership:'source-recorded-landlord',approval:'not-assessed'};
}
/** Recalculate from fresh source and draft; no persisted state mutation here. */
export function prepareTenantFixedReferenceCommit(s:TenantFixedReferenceState,session:TenantFixedReferenceSession,raw:TenantFixedReferenceDraft,checked:unknown):TenantFixedReferencePrepared{
 const fresh=prepareTenantFixedReference(s,session,raw);if(!fresh.ok)return fresh;
 return same(fresh.reference,checked)?fresh:fail('preview-changed');
}
