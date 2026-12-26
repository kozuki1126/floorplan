import type {Level,Point,TenantEvidenceV1,TenantFrontageRectMm,TenantReferenceOwnerV1} from '../types';
import {sanitizeTenantContextV1} from './tenantContextV1';
import {inspectTenantFrontageLayoutsV1} from './tenantFrontageLayoutsV1';
import {projectTenantFrontagePlan,tenantFrontageViewStation} from './tenantFrontageFrame';
/** Source-bound conceptual entrance location on the selected lease edge.
 * Not a real wall opening, physical width, route, installation or approval. */
export interface TenantFrontageEntranceLocatorSceneV1{
 projectId:string;activeLevelId:string;context:unknown;layouts:unknown;levels:readonly Pick<Level,'id'|'height'|'elevation'>[];
}
export interface TenantFrontageEntranceLocatorSelectionV1{projectId:string;tenantId:string;levelId:string;edgeId:string;layoutId:string;entranceId:string}
export type TenantFrontageEntranceLocatorV1={ok:false;reason:string}|{
 ok:true;projectId:string;tenantId:string;levelId:string;edgeId:string;layoutId:string;entranceId:string;
 scope:'concept-entrance-boundary-projection-only';edgeOwner:TenantReferenceOwnerV1;levelDatumMm:number;edgeLengthMm:number;viewReversed:boolean;
 rect:TenantFrontageRectMm;canonical:{startMarginMm:number;endMarginMm:number;widthMm:number;heightMm:number};
 view:{leftMarginMm:number;rightMarginMm:number;leftStationMm:number;rightStationMm:number};
 plan:{lease:Point[];common:Array<{id:string;polygon:Point[];evidence:TenantEvidenceV1}>;edgeStart:Point;edgeEnd:Point;entranceStart:Point;entranceEnd:Point;commonSideNormal:Point};
 provenance:{context:TenantEvidenceV1;edge:TenantEvidenceV1;layout:TenantEvidenceV1;entrance:TenantEvidenceV1};
 reviewIssues:string[];approval:'not-assessed';physicalOpening:'not-assessed';clearance:'not-assessed';
};
const hold=(reason:string):TenantFrontageEntranceLocatorV1=>({ok:false,reason});
const EPS_MM=1e-6;
const exact=(a:number,b:number)=>Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=EPS_MM;
const evidence=(e:TenantEvidenceV1):TenantEvidenceV1=>({...e});
const pt=(p:Point)=>({x:p.x,y:p.y});
/** Fresh canonical layout master only. Never use primary edge/nearest object,
 * viewed left/right as authored station or rounded XY from a screenshot. */
export function deriveTenantFrontageEntranceLocator(scene:TenantFrontageEntranceLocatorSceneV1,choice:TenantFrontageEntranceLocatorSelectionV1|null):TenantFrontageEntranceLocatorV1{
 if(scene.context===undefined)return hold('standalone');
 if(!choice||![choice.projectId,choice.tenantId,choice.levelId,choice.edgeId,choice.layoutId,choice.entranceId].every(v=>typeof v==='string'&&v.length>0))return hold('explicit-source-required');
 if(choice.projectId!==scene.projectId)return hold('foreign-project');
 const context=sanitizeTenantContextV1(scene.context);
 if(!context)return hold('invalid-context');
 if(choice.tenantId!==context.id)return hold('foreign-tenant');
 if(choice.levelId!==scene.activeLevelId||context.levelId!==scene.activeLevelId)return hold('foreign-level');
 const level=scene.levels.filter(l=>l.id===scene.activeLevelId);
 if(level.length!==1||!Number.isFinite(level[0].elevation)||!Number.isFinite(level[0].height)||level[0].height<=0)return hold('invalid-level');
 const rows=inspectTenantFrontageLayoutsV1(scene.layouts,context,scene.levels);
 if(!rows.ok)return hold(rows.issue);
 const matched=rows.rows.filter(r=>r.layout.id===choice.layoutId);
 if(matched.length!==1||matched[0].layout.edgeId!==choice.edgeId||matched[0].layout.tenantId!==choice.tenantId||matched[0].layout.levelId!==choice.levelId)return hold('layout-id-or-edge-mismatch');
 const row=matched[0];if(row.state!=='concept-valid')return hold('layout-hold');
 const master=row.master,frame=master.frame;
 const edge=context.edges.filter(e=>e.id===choice.edgeId),entries=master.layout.elements.filter(e=>e.id===choice.entranceId),geoms=master.elements.filter(e=>e.id===choice.entranceId);
 if(edge.length!==1||entries.length!==1||geoms.length!==1||entries[0].kind!=='entrance'||geoms[0].kind!=='entrance')return hold('not-registered-entrance');
 const g=geoms[0],r=g.rect,plan=g.planEndpoints,view=g.viewRect;
 if(!r||!plan||!view||frame.selection!=='explicit'||g.widthMm===null||g.heightMm===null)return hold('geometry-unavailable');
 const a=projectTenantFrontagePlan(frame,plan.start),b=projectTenantFrontagePlan(frame,plan.end);
 const va=tenantFrontageViewStation(frame,r.startStationMm),vb=tenantFrontageViewStation(frame,r.endStationMm);
 if(!a||!b||va===null||vb===null||!exact(a.stationMm,r.startStationMm)||!exact(b.stationMm,r.endStationMm)||!exact(a.normalMm,0)||!exact(b.normalMm,0)
 ||!exact(view.leftMm,Math.min(va,vb))||!exact(view.rightMm,Math.max(va,vb))||!exact(view.bottomFlMm,r.bottomFlMm)||!exact(view.topFlMm,r.topFlMm)
 ||!exact(g.widthMm,r.endStationMm-r.startStationMm)||!exact(g.heightMm,r.topFlMm-r.bottomFlMm)
 ||r.startStationMm< -EPS_MM||r.endStationMm>frame.lengthMmExact+EPS_MM)return hold('projection-identity-hold');
 return {ok:true,projectId:choice.projectId,tenantId:choice.tenantId,levelId:choice.levelId,edgeId:choice.edgeId,layoutId:choice.layoutId,entranceId:choice.entranceId,
  scope:'concept-entrance-boundary-projection-only',edgeOwner:frame.owner,levelDatumMm:frame.levelElevationM*1000,edgeLengthMm:frame.lengthMmExact,viewReversed:frame.viewReversed,
  rect:{...r},canonical:{startMarginMm:r.startStationMm,endMarginMm:frame.lengthMmExact-r.endStationMm,widthMm:g.widthMm,heightMm:g.heightMm},
  view:{leftMarginMm:view.leftMm,rightMarginMm:frame.lengthMmExact-view.rightMm,leftStationMm:view.leftMm,rightStationMm:view.rightMm},
  plan:{lease:context.vertices.map(pt),common:context.commonAreas.map(c=>({id:c.id,polygon:c.polygon.map(pt),evidence:evidence(c.evidence)})),edgeStart:pt(frame.start),edgeEnd:pt(frame.end),entranceStart:pt(plan.start),entranceEnd:pt(plan.end),commonSideNormal:pt(frame.outwardNormal)},
  provenance:{context:evidence(context.evidence),edge:evidence(edge[0].evidence),layout:evidence(master.layout.evidence),entrance:evidence(entries[0].evidence)},
  reviewIssues:[...master.reviewIssues,...(context.evidence.state==='unknown'?['context-source-unknown']:[]),...(edge[0].evidence.state==='unknown'?['edge-source-unknown']:[])],
  approval:'not-assessed',physicalOpening:'not-assessed',clearance:'not-assessed'};
}
