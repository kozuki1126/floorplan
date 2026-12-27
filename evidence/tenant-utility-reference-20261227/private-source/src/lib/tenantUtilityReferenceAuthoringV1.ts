import type {FloorplanDocument,Level,Point,TenantContextV1,TenantUtilityHandoffV1,UtilityKind} from '../types';
import {sanitizeTenantContextV1} from './tenantContextV1';
import {parseTenantContextCoordinateMm} from './tenantContextAuthoringV1';
import {inspectTenantFrontageLayoutsV1} from './tenantFrontageLayoutsV1';
import {parseTenantServiceReferenceMetadataV1} from './tenantServiceReferenceMetadataV1';
import {inspectTenantServiceReferenceLinksV1,type TenantServiceReferenceSceneV1} from './tenantServiceReferenceCoordinationV1';
import {sanitizeVentilationMountReferencesV1} from './ventilationMountReferencesV1';

/** Existing-schema non-exhaust facility utility source reference only.
 * No equipment/host/penetration/connection/permission, owner inference or
 * capacity evaluation. Coordinates and literal source capacity are optional,
 * explicitly unknown or documented; exhaust and general return stay separate. */
export type TenantUtilityReferenceSource=Pick<FloorplanDocument,'project'|'levels'|'walls'|'openings'|'ceilings'|'fixtures'|'fixtureTypes'|'obstacles'|'materials'|'assets'|'underlays'|'zones'|'verticalConnections'>;
export interface TenantUtilityReferenceState{source:TenantUtilityReferenceSource;activeLevelId:string;readOnly:boolean}
export interface TenantUtilityReferenceSession{baseline:string;projectId:string;tenantId:string;levelId:string;handoffId:string}
export type NonExhaustUtilityKind=Exclude<UtilityKind,'exhaust'>;
export interface TenantUtilityReferenceDraft{name:string;kind:''|NonExhaustUtilityKind;locationMode:''|'documented'|'unknown';xMm:string;yMm:string;flMm:string;capacityMode:''|'documented'|'unknown';capacityValue:string;capacityUnit:string;sourceLabel:string;sourceRef:string;recordedOn:string}
export type TenantUtilityReferenceIssue='read-only'|'locked-level'|'invalid-level'|'missing-context'|'invalid-context'|'context-source-unknown'|'invalid-metadata'|'invalid-id'|'id-conflict'|'stale-session'|'invalid-draft'|'source-required'|'utility-kind-required'|'location-state-required'|'capacity-state-required'|'invalid-capacity'|'outside-lease'|'outside-level-fl'|'duplicate-location'|'duplicate-source'|'collection-limit-or-invalid'|'existing-reference-changed'|'preview-changed';
type Failure={ok:false;issue:TenantUtilityReferenceIssue};
export type TenantUtilityReferencePrepared={ok:true;projectPatch:{tenantContext:TenantContextV1};handoff:TenantUtilityHandoffV1;locationClass:'inside'|'boundary'|'unknown';levelDatumMm:number;scope:'facility-utility-reference-only';owner:'not-in-source-schema';connection:'not-designed';capacityEvaluation:'not-assessed';approval:'not-assessed'}|Failure;
const fail=(issue:TenantUtilityReferenceIssue):Failure=>({ok:false,issue});
const id=(v:unknown):v is string=>typeof v==='string'&&/^[A-Za-z0-9_.:-]{1,128}$/.test(v);
const text=(v:unknown):v is string=>typeof v==='string'&&v.length>0&&v.length<=256&&v.trim()===v&&!/[\u0000-\u001f\ufffe\uffff\ud800-\udfff]/u.test(v);
const same=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b);
const exactIds=(s:TenantUtilityReferenceSource)=>[...s.levels,...s.walls,...s.openings,...s.ceilings,...s.fixtures,...s.fixtureTypes,...s.obstacles,...s.materials,...s.assets,...s.underlays,...s.zones,...s.verticalConnections].map(x=>x.id);
export const tenantUtilityReferenceScopeKey=(s:TenantUtilityReferenceState)=>JSON.stringify([s.activeLevelId,s.readOnly,s.source.project,s.source.levels,s.source.walls,s.source.openings,s.source.ceilings,s.source.fixtures,s.source.obstacles,exactIds(s.source)]);
const serviceScene=(s:TenantUtilityReferenceState,context:TenantContextV1):TenantServiceReferenceSceneV1=>{
 const d=s.source;return {projectId:d.project.id,activeLevelId:s.activeLevelId,context,levels:d.levels,walls:d.walls,openings:d.openings,ceilings:d.ceilings,ventilationMountReferences:d.project.ventilationMountReferencesV1,airReturnHandoffs:d.project.tenantAirReturnHandoffReferencesV1};
};
const contextIds=(c:TenantContextV1)=>[c.id,...c.vertices.map(x=>x.id),...c.edges.map(x=>x.id),...c.commonAreas.map(x=>x.id),...c.fixedReferences.map(x=>x.id),...c.heightLimits.map(x=>x.id),...c.utilityHandoffs.map(x=>x.id)];
// Exact winding on already-validated 0.1 mm-grid points; no tolerance-based
// expansion or snapping a slightly outside datum back into the lease.
type Grid={x:bigint;y:bigint};
const grid=(p:Point):Grid=>({x:BigInt(Math.round(p.x*10000)),y:BigInt(Math.round(p.y*10000))});
function locationClass(point:Point,ring:readonly Point[]):'inside'|'boundary'|'outside'{
 const p=grid(point),vs=ring.map(grid);let winding=0;
 for(let i=0;i<vs.length;i++){
  const a=vs[i],b=vs[(i+1)%vs.length],cross=(b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x);
  if(cross===0n&&(p.x>=a.x&&p.x<=b.x||p.x>=b.x&&p.x<=a.x)&&(p.y>=a.y&&p.y<=b.y||p.y>=b.y&&p.y<=a.y))return 'boundary';
  if(a.y<=p.y&&b.y>p.y&&cross>0n)winding++;else if(a.y>p.y&&b.y<=p.y&&cross<0n)winding--;
 }
 return winding?'inside':'outside';
}
function admit(s:TenantUtilityReferenceState){
 if(s.readOnly)return fail('read-only');
 const d=s.source;
 if(!id(d.project.id)||!id(s.activeLevelId))return fail('invalid-level');
 const ids=new Set(d.levels.map(l=>l.id)),active=d.levels.filter(l=>l.id===s.activeLevelId);
 if(ids.size!==d.levels.length||active.length!==1||!Number.isFinite(active[0].height)||active[0].height<=0||!Number.isFinite(active[0].elevation))return fail('invalid-level');
 const level:Level=active[0];if(level.locked)return fail('locked-level');
 if(d.project.tenantContext===undefined)return fail('missing-context');
 const context=sanitizeTenantContextV1(d.project.tenantContext,ids);
 if(!context)return fail('invalid-context');
 if(context.levelId!==level.id)return fail('invalid-level');
 if(context.evidence.state!=='reference')return fail('context-source-unknown');
 const layouts=inspectTenantFrontageLayoutsV1(d.project.tenantFrontageLayouts,context,d.levels);
 const metadata=parseTenantServiceReferenceMetadataV1(d.project),mounts=sanitizeVentilationMountReferencesV1(d.project.ventilationMountReferencesV1);
 const links=inspectTenantServiceReferenceLinksV1(d.project.tenantServiceReferenceLinksV1,serviceScene(s,context));
 if(!layouts.ok||!metadata.ok||!mounts.ok||!links.ok)return fail('invalid-metadata');
 const reserved=new Set([d.project.id,...exactIds(d),...contextIds(context),...layouts.rows.flatMap(r=>[r.layout.id,r.layout.tenantId,r.layout.edgeId,r.layout.levelId,...r.layout.elements.map(e=>e.id)]),
  ...(metadata.metadata.tenantAirReturnHandoffReferencesV1??[]).flatMap(a=>[a.id,a.tenantId,a.levelId]),
  ...(metadata.metadata.tenantServiceReferenceLinksV1??[]).flatMap(l=>[l.id,l.projectId,l.tenantId,l.levelId,l.source.handoffId,...(l.target.kind==='wall-location-reference'?[l.target.wallId]:l.target.kind==='opening-location-reference'?[l.target.openingId,l.target.hostWallId]:[l.target.mountId])]),
  ...(mounts.references??[]).flatMap(m=>[m.id,m.projectId,m.levelId,m.target.hostId])]);
 return {ok:true as const,context,level,layouts,metadata,links,reserved};
}
export function beginTenantUtilityReference(s:TenantUtilityReferenceState,handoffId:string):{ok:true;session:TenantUtilityReferenceSession}|Failure{
 const a=admit(s);if(!a.ok)return a;
 if(!id(handoffId))return fail('invalid-id');
 if(a.reserved.has(handoffId))return fail('id-conflict');
 return {ok:true,session:{baseline:tenantUtilityReferenceScopeKey(s),projectId:s.source.project.id,tenantId:a.context.id,levelId:a.level.id,handoffId}};
}
const posKey=(p:(Point&{flM:number})|null)=>p===null?null:JSON.stringify([Math.round(p.x*10000),Math.round(p.y*10000),Math.round(p.flM*10000)]);
const allowedKinds:readonly NonExhaustUtilityKind[]=['power','water','drain','gas','refrigerant','data'];
const canonicalMeter=(m:number)=>Number(BigInt(Math.round(m*10000)))/10000;
// No unit normalization or cross-kind arithmetic. Require exact decimal
// round-trip to the schema's numeric capacity; reject precision loss.
function parseCapacity(raw:string):number|null{
 if(!/^(?:0|[1-9]\d{0,12})(?:\.\d{1,6})?$/.test(raw))return null;
 const normalized=raw.includes('.')?raw.replace(/0+$/,'').replace(/\.$/,''):raw;
 const n=Number(raw);return Number.isFinite(n)&&n>=0&&n<=1e12&&String(n)===normalized?n:null;
}
const draftKeys=['name','kind','locationMode','xMm','yMm','flMm','capacityMode','capacityValue','capacityUnit','sourceLabel','sourceRef','recordedOn'] as const;
export function prepareTenantUtilityReference(s:TenantUtilityReferenceState,session:TenantUtilityReferenceSession,raw:TenantUtilityReferenceDraft):TenantUtilityReferencePrepared{
 const a=admit(s);if(!a.ok)return a;
 if(!session||session.baseline!==tenantUtilityReferenceScopeKey(s)||session.projectId!==s.source.project.id||session.tenantId!==a.context.id||session.levelId!==a.level.id)return fail('stale-session');
 if(!id(session.handoffId))return fail('invalid-id');
 if(a.reserved.has(session.handoffId))return fail('id-conflict');
 if(!raw||typeof raw!=='object'||Object.keys(raw).length!==draftKeys.length||!draftKeys.every(k=>Object.hasOwn(raw,k)&&typeof raw[k]==='string')||!text(raw.name))return fail('invalid-draft');
 if(!text(raw.sourceLabel)||!text(raw.sourceRef))return fail('source-required');
 if(!raw.kind||!allowedKinds.includes(raw.kind))return fail('utility-kind-required');
 let location:TenantUtilityHandoffV1['location']=null,cls:'inside'|'boundary'|'unknown'='unknown';
 if(raw.locationMode==='unknown'){
  if(raw.xMm!==''||raw.yMm!==''||raw.flMm!=='')return fail('invalid-draft');
 }else if(raw.locationMode==='documented'){
  const x=parseTenantContextCoordinateMm(raw.xMm),y=parseTenantContextCoordinateMm(raw.yMm),fl=parseTenantContextCoordinateMm(raw.flMm);
  if(x===null||y===null||fl===null)return fail('invalid-draft');
  if(fl<0||fl>a.level.height+1e-9)return fail('outside-level-fl');
  const exact={x:canonicalMeter(x),y:canonicalMeter(y),flM:canonicalMeter(fl)};
  const classification=locationClass(exact,a.context.vertices);if(classification==='outside')return fail('outside-lease');
  const k=posKey(exact);
  // Same exact location is a conservative duplicate/ambiguous source HOLD;
  // no automatic co-location, snapping to another datum, or host creation.
  if(a.context.utilityHandoffs.some(h=>posKey(h.location)===k)||(a.metadata.metadata.tenantAirReturnHandoffReferencesV1??[]).some(h=>h.levelId===a.level.id&&posKey(h.location)===k))return fail('duplicate-location');
  location=exact;cls=classification;
 }else return fail('location-state-required');
 let capacity:TenantUtilityHandoffV1['capacity']=null;
 if(raw.capacityMode==='unknown'){
  if(raw.capacityValue!==''||raw.capacityUnit!=='')return fail('invalid-capacity');
 }else if(raw.capacityMode==='documented'){
  const value=parseCapacity(raw.capacityValue);
  if(value===null||!text(raw.capacityUnit))return fail('invalid-capacity');
  capacity={value,unit:raw.capacityUnit};
 }else return fail('capacity-state-required');
 const handoff:TenantUtilityHandoffV1={id:session.handoffId,name:raw.name,kind:raw.kind,location,capacity,evidence:{state:'reference',label:raw.sourceLabel,documentRef:raw.sourceRef,...(raw.recordedOn?{recordedOn:raw.recordedOn}:{})}};
 // Unknown location is not a collision. Distinct unknown sources remain
 // independent; exact repeated payload is held rather than auto-merged.
 const sourceKey=(h:TenantUtilityHandoffV1)=>[h.name,h.kind,posKey(h.location),h.capacity?.value??null,h.capacity?.unit??null,h.evidence.state,h.evidence.state==='reference'?[h.evidence.label,h.evidence.documentRef??null,h.evidence.recordedOn??null]:null];
 if(a.context.utilityHandoffs.some(h=>same(sourceKey(h),sourceKey(handoff))))return fail('duplicate-source');
 const context=sanitizeTenantContextV1({...a.context,utilityHandoffs:[...a.context.utilityHandoffs,handoff]},new Set(s.source.levels.map(l=>l.id)));
 if(!context)return fail('collection-limit-or-invalid');
 // No replacement/re-capture/deletion of old context, other utility records,
 // optional link rows or existing authorised layout states.
 const {utilityHandoffs,...before}=a.context,{utilityHandoffs:next,...after}=context;
 if(!same(before,after)||next.length!==utilityHandoffs.length+1||!same(next.slice(0,-1),utilityHandoffs)||!same(next[next.length-1],handoff))return fail('existing-reference-changed');
 const layouts=inspectTenantFrontageLayoutsV1(s.source.project.tenantFrontageLayouts,context,s.source.levels);
 const links=inspectTenantServiceReferenceLinksV1(s.source.project.tenantServiceReferenceLinksV1,serviceScene(s,context));
 if(!layouts.ok||!links.ok||!same(layouts,a.layouts)||!same(links,a.links))return fail('existing-reference-changed');
 return {ok:true,projectPatch:{tenantContext:context},handoff:next[next.length-1],locationClass:cls,levelDatumMm:a.level.elevation*1000,scope:'facility-utility-reference-only',owner:'not-in-source-schema',connection:'not-designed',capacityEvaluation:'not-assessed',approval:'not-assessed'};
}
/** Compare preview to a newly prepared record, never trust a prior patch.
 * Only the caller's exact current history transaction may apply projectPatch. */
export function prepareTenantUtilityReferenceCommit(s:TenantUtilityReferenceState,session:TenantUtilityReferenceSession,draft:TenantUtilityReferenceDraft,checked:unknown):TenantUtilityReferencePrepared{
 const r=prepareTenantUtilityReference(s,session,draft);if(!r.ok)return r;
 if(!same(checked,r.handoff))return fail('preview-changed');
 return r;
}
