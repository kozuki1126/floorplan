import type {FloorplanDocument,TenantFrontageRectMm} from '../types';
import {sanitizeTenantContextV1} from './tenantContextV1';
import {inspectTenantFrontageLayoutsV1} from './tenantFrontageLayoutsV1';

/** Dormant, read-only comparison. Global facade lettering is NOT a persisted tenant-sign link. */
export const TENANT_SIGN_FIT_PRIVATE_FLAG_V1='VITE_TENANT_SIGN_FIT_V1_PRIVATE';
export type TenantSignSourceV1=Pick<FloorplanDocument,'project'|'levels'|'walls'|'openings'|'ceilings'>;
export type SignSelectionV1={edgeId:string;layoutId:string;signId:string;sourceToken:string};
export type SignDraftV1={kind:'letter-height'|'frame-top-fl';valueMm:number};
const EPS=1e-6;
const validMm=(n:number)=>Number.isFinite(n)&&Math.abs(n)<=2_000_000&&Math.abs(n*10-Math.round(n*10))<=EPS;
const mm=(n:number)=>Math.round(n*10)/10;
const positive=(n:number)=>validMm(n)&&n>0;
/** Synchronous, nonpersistent exact snapshot string. Not cryptographic/authentication evidence. */
export function tenantSignSourceTokenV1(source:TenantSignSourceV1,levelId:string){
 const p=source.project;
 return JSON.stringify([p.id,levelId,p.facade,p.tenantContext,p.tenantFrontageLayouts,source.levels,source.walls,source.openings,source.ceilings]);
}
const hold=(reason:string)=>({state:'hold' as const,reason});
function selectionContext(source:TenantSignSourceV1,levelId:string){
 if(!source.project.tenantContext)return {state:'not-applicable' as const};
 const context=sanitizeTenantContextV1(source.project.tenantContext);
 if(!context||context.levelId!==levelId)return hold('context-or-level');
 const inspection=inspectTenantFrontageLayoutsV1(source.project.tenantFrontageLayouts,context,source.levels);
 if(!inspection.ok)return hold(inspection.issue);
 return {state:'current' as const,context,inspection};
}
export function listTenantSignSelectionsV1(source:TenantSignSourceV1,levelId:string,enabled=false){
 if(enabled!==true)return {state:'disabled' as const};
 const c=selectionContext(source,levelId);
 if(c.state!=='current')return c;
 const sourceToken=tenantSignSourceTokenV1(source,levelId);
 const selections=c.inspection.rows.flatMap(row=>row.state==='concept-valid'
  &&row.layout.levelId===levelId
  ?row.layout.elements.filter(e=>e.kind==='sign').map(e=>({edgeId:row.layout.edgeId,layoutId:row.layout.id,signId:e.id,sourceToken}))
  :[]);
 return selections.length?{state:'current' as const,selections}:hold('no-current-concept-sign');
}
export const signHeightStatusV1=(letterHeightMm:number,rect:TenantFrontageRectMm)=>{
 const heightMm=mm(rect.topFlMm-rect.bottomFlMm);
 const remainingMm=mm(heightMm-letterHeightMm);
 return {heightMm,remainingMm,status:remainingMm<0?'height-overflow' as const:remainingMm===0?'no-height-margin' as const:'height-only-fits' as const};
};
export function inspectTenantSignFitV1(source:TenantSignSourceV1,levelId:string,selection:SignSelectionV1|undefined,draft?:SignDraftV1,enabled=false){
 if(enabled!==true)return {state:'disabled' as const};
 const c=selectionContext(source,levelId);
 if(c.state!=='current')return c;
 if(!selection)return hold('explicit-selection-required');
 if(selection.sourceToken!==tenantSignSourceTokenV1(source,levelId))return hold('stale-source');
 const row=c.inspection.rows.find(r=>r.layout.id===selection.layoutId&&r.layout.edgeId===selection.edgeId);
 if(!row||row.state!=='concept-valid'||row.layout.levelId!==levelId)return hold('edge-layout-hold');
 const sign=row.layout.elements.find(e=>e.id===selection.signId);
 if(!sign||sign.kind!=='sign'||row.layout.heightMm===null)return hold('sign-or-concept-height');
 if(sign.evidence.state!=='reference'||row.layout.evidence.state!=='reference'
  ||c.context.evidence.state!=='reference'||c.context.edges.find(e=>e.id===row.layout.edgeId)?.evidence.state!=='reference')return hold('reference-evidence-unknown');
 const f=source.project.facade;
 if(!f||typeof f.signText!=='string'||!f.signText.trim()||[...f.signText].length>48
  ||!positive(f.signLetterHeight*1000)||!positive(f.signBandHeight*1000)
  ||!['none','halo','backlit','projected'].includes(f.signIllumination))return hold('missing-explicit-facade-lettering');
 const letterHeightMm=mm(f.signLetterHeight*1000),bandHeightMm=mm(f.signBandHeight*1000);
 const rect={...sign.rect};
 const original={rect,widthMm:rect.endStationMm-rect.startStationMm,letterHeightMm,bandHeightMm,text:f.signText,illumination:f.signIllumination,...signHeightStatusV1(letterHeightMm,rect)};
 const restrictions={
  owner:row.master.frame.owner, reviewIssues:[...row.master.reviewIssues],
  commonAreaReferenceCount:c.context.commonAreas.length, fixedReferenceCount:c.context.fixedReferences.length,
  heightLimitCount:c.context.heightLimits.length,unknownHeightLimitCount:c.context.heightLimits.filter(h=>h.maxFlM===null||h.evidence.state==='unknown').length,
  powerHandoffs:c.context.utilityHandoffs.filter(h=>h.kind==='power').map(h=>({id:h.id,locationKnown:h.location!==null,capacityKnown:h.capacity!==null,evidence:h.evidence.state})),
  actualTextWidth:'not-assessed' as const, fontGlyph:'not-assessed' as const, actualSafeMargins:'not-assessed' as const,
  actualHost:'not-assessed' as const, facilityHeight:'not-assessed' as const, commonSpace:'not-assessed' as const,
  electrical:'not-assessed' as const, installation:'not-assessed' as const, fireEgress:'not-assessed' as const,
  authority:'explicit-comparison-only-not-a-sign-binding' as const,
 };
 let preview:null|{state:'hold';reason:string}|{state:'reference';kind:SignDraftV1['kind'];rect:TenantFrontageRectMm;letterHeightMm:number;heightMm:number;remainingMm:number;status:ReturnType<typeof signHeightStatusV1>['status']}=null;
 if(draft!==undefined){
  if(!positive(draft.valueMm))preview=hold('invalid-draft-mm');
  else if(draft.kind==='letter-height'){
   if(draft.valueMm<150||draft.valueMm>1200)preview=hold('letter-height-outside-source-control-range');
   else preview={state:'reference',kind:draft.kind,rect:{...rect},letterHeightMm:draft.valueMm,...signHeightStatusV1(draft.valueMm,rect)};
  }else if(draft.kind==='frame-top-fl'){
   const candidate={...rect,topFlMm:draft.valueMm};
   // Keep lower FL and station endpoints fixed. No moving entrance or other authored rows.
   const trialLayouts=c.inspection.rows.map(r=>r.layout.id!==row.layout.id?r.layout:
    {...r.layout,elements:r.layout.elements.map(e=>e.id===sign.id?{...sign,rect:candidate}:e)});
   const checked=inspectTenantFrontageLayoutsV1(trialLayouts,c.context,source.levels);
   const trial=checked.ok?checked.rows.find(r=>r.layout.id===row.layout.id&&r.layout.edgeId===row.layout.edgeId):undefined;
   if(candidate.topFlMm<=candidate.bottomFlMm||!trial||trial.state!=='concept-valid')preview=hold('frame-concept-geometry-hold');
   else preview={state:'reference',kind:draft.kind,rect:candidate,letterHeightMm,...signHeightStatusV1(letterHeightMm,candidate)};
  }else preview=hold('unsupported-draft');
 }
 return {state:'reference' as const,selection:{...selection},original,restrictions,preview};
}
