import type {FloorplanDocument,UtilityKind,TenantEvidenceV1} from '../types';
import {sanitizeTenantContextV1} from './tenantContextV1';
import {inspectTenantFrontageLayoutsV1} from './tenantFrontageLayoutsV1';
import {parseTenantServiceReferenceMetadataV1} from './tenantServiceReferenceMetadataV1';
import {inspectTenantServiceReferenceLinksV1} from './tenantServiceReferenceCoordinationV1';
/** Reference coverage only: independent of placed fixtures. Missing record never means
 * physical absence, zero capacity, not required, approval or a safe design. */
export type TenantHandoffCoverageKeyV1='boundary'|'shared-area'|'landlord-fixed'|'height-limit'|'front-entrance'|'front-sign'|'utility'|'air-return'|'service-link';
export type TenantHandoffCoverageStateV1='reference-recorded'|'not-recorded'|'review-fields'|'hold';
export type TenantHandoffCoverageIssueV1={id:string;fields:string[]};
export type TenantHandoffCoverageRowV1={key:TenantHandoffCoverageKeyV1;state:TenantHandoffCoverageStateV1;recordIds:string[];review:TenantHandoffCoverageIssueV1[];missingKinds?:UtilityKind[];holdReason?:string};
export type TenantHandoffCoverageV1=
 |{state:'not-applicable';reason:'standalone'|'different-level';rows:[]}
 |{state:'hold';reason:'invalid-context'|'invalid-level';rows:[];approval:'not-assessed'}
 |{state:'reference-only';contextId:string;levelId:string;rows:TenantHandoffCoverageRowV1[];reviewGroupCount:number;approval:'not-assessed';physicalAbsence:'not-assessed';requiredness:'not-assessed';capacity:'not-assessed';connection:'not-designed'};
const UTILITY_KINDS:readonly UtilityKind[]=['power','water','drain','gas','exhaust','refrigerant','data'];
const issue=(id:string,fields:(string|false)[]):TenantHandoffCoverageIssueV1=>({id,fields:fields.filter((f):f is string=>typeof f==='string')});
const evidence=(e:TenantEvidenceV1)=>e.state==='unknown'?'source-unknown':false;
function row(key:TenantHandoffCoverageKeyV1,ids:string[],review:TenantHandoffCoverageIssueV1[],missingKinds?:UtilityKind[]):TenantHandoffCoverageRowV1{
 const r=review.filter(x=>x.fields.length>0);return {key,state:!ids.length?'not-recorded':r.length||(missingKinds?.length??0)>0?'review-fields':'reference-recorded',recordIds:ids,review:r,...(missingKinds===undefined?{}:{missingKinds})};
}
function hold(key:TenantHandoffCoverageKeyV1,reason:string,ids:string[]=[]):TenantHandoffCoverageRowV1{return {key,state:'hold',recordIds:ids,review:[],holdReason:reason};}
export function inspectTenantHandoffCoverageV1(document:Pick<FloorplanDocument,'project'|'levels'|'walls'|'openings'|'ceilings'>,activeLevelId:string):TenantHandoffCoverageV1{
 const raw=document.project.tenantContext;if(raw===undefined)return {state:'not-applicable',reason:'standalone',rows:[]};
 if(!activeLevelId||document.levels.filter(l=>l.id===activeLevelId).length!==1)return {state:'hold',reason:'invalid-level',rows:[],approval:'not-assessed'};
 const context=sanitizeTenantContextV1(raw,new Set(document.levels.map(l=>l.id)));if(!context)return {state:'hold',reason:'invalid-context',rows:[],approval:'not-assessed'};
 if(context.levelId!==activeLevelId)return {state:'not-applicable',reason:'different-level',rows:[]};
 const rows:TenantHandoffCoverageRowV1[]=[];
 rows.push(row('boundary',[context.id,...context.edges.map(e=>e.id)],[issue(context.id,[evidence(context.evidence),context.primaryFrontEdgeId===null&&'primary-front-not-recorded']),...context.edges.map(e=>issue(e.id,[e.owner==='unknown'&&'owner-unknown',e.role==='unknown'&&'role-unknown',evidence(e.evidence)]))]));
 rows.push(row('shared-area',context.commonAreas.map(a=>a.id),context.commonAreas.map(a=>issue(a.id,[evidence(a.evidence)]))));
 rows.push(row('landlord-fixed',context.fixedReferences.map(a=>a.id),context.fixedReferences.map(a=>issue(a.id,[evidence(a.evidence),(a.bottomFlM===null||a.topFlM===null)&&'fl-range-unknown']))));
 rows.push(row('height-limit',context.heightLimits.map(a=>a.id),context.heightLimits.map(a=>issue(a.id,[evidence(a.evidence),a.maxFlM===null&&'upper-fl-unknown']))));
 const front=inspectTenantFrontageLayoutsV1(document.project.tenantFrontageLayouts,context,document.levels);
 for(const pair of [{key:'front-entrance',kind:'entrance'},{key:'front-sign',kind:'sign'}] as const){
  if(!front.ok){rows.push(hold(pair.key,front.issue));continue;}
  if(context.primaryFrontEdgeId===null){rows.push(row(pair.key,[],[]));continue;}
  const candidates=front.rows.filter(x=>x.layout.edgeId===context.primaryFrontEdgeId);
  if(!candidates.length){rows.push(row(pair.key,[],[]));continue;}
  if(candidates.length!==1||candidates[0]!.state!=='concept-valid'){rows.push(hold(pair.key,'frontage-layout-hold',candidates.map(x=>x.layout.id)));continue;}
  const layout=candidates[0]!.layout;const elements=layout.elements.filter(e=>e.kind===pair.kind);const unknown=layout.elements.filter(e=>e.kind==='unknown');
  const review=[issue(layout.id,[evidence(layout.evidence),layout.heightMm===null&&'frontage-height-unknown']),...elements.map(e=>issue(e.id,[evidence(e.evidence)])),...unknown.map(e=>issue(e.id,['element-kind-unknown']))];rows.push(row(pair.key,elements.map(e=>e.id),review));
 }
 // These utility kinds are a supported record vocabulary, not requirements for each store.
 const utility=context.utilityHandoffs;const missing=UTILITY_KINDS.filter(k=>!utility.some(x=>x.kind===k));rows.push(row('utility',utility.map(x=>x.id),utility.map(x=>issue(x.id,[evidence(x.evidence),x.location===null&&'location-unknown',x.capacity===null&&'capacity-unknown'])),missing));
 const metadata=parseTenantServiceReferenceMetadataV1(document.project);
 if(!metadata.ok){rows.push(hold('air-return',metadata.issue),hold('service-link',metadata.issue));}
 else{
  const air=metadata.metadata.tenantAirReturnHandoffReferencesV1??[];const airCurrent=air.filter(x=>x.tenantId===context.id&&x.levelId===activeLevelId);const airStale=air.filter(x=>x.tenantId===context.id&&x.levelId!==activeLevelId||x.levelId===activeLevelId&&x.tenantId!==context.id);
  rows.push(airStale.length?hold('air-return','air-return-scope-mismatch',airStale.map(x=>x.id)):row('air-return',airCurrent.map(x=>x.id),airCurrent.map(x=>issue(x.id,[evidence(x.evidence),x.owner==='unknown'&&'owner-unknown',x.location===null&&'location-unknown']))));
  const links=metadata.metadata.tenantServiceReferenceLinksV1??[];const current=links.filter(x=>x.tenantId===context.id&&x.levelId===activeLevelId);const stale=links.filter(x=>x.tenantId===context.id&&x.levelId!==activeLevelId||x.levelId===activeLevelId&&x.tenantId!==context.id);
  const linked=inspectTenantServiceReferenceLinksV1(current,{projectId:document.project.id,context,activeLevelId,levels:document.levels,walls:document.walls,openings:document.openings,ceilings:document.ceilings,ventilationMountReferences:document.project.ventilationMountReferencesV1,airReturnHandoffs:air});
  if(stale.length)rows.push(hold('service-link','service-link-scope-mismatch',stale.map(x=>x.id)));else if(!linked.ok)rows.push(hold('service-link',linked.issue));else rows.push(row('service-link',current.map(x=>x.id),linked.rows.filter(x=>x.state!=='reference-only').map(x=>issue(x.linkId,x.issues.length?[...x.issues]:['reference-review-required']))));
 }
 return {state:'reference-only',contextId:context.id,levelId:activeLevelId,rows,reviewGroupCount:rows.filter(x=>x.state!=='reference-recorded').length,approval:'not-assessed',physicalAbsence:'not-assessed',requiredness:'not-assessed',capacity:'not-assessed',connection:'not-designed'};
}
