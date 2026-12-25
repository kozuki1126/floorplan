import type {Ceiling,Fixture,Obstacle,Level,MaterialDefinition,Opening,StoreProject,Wall} from '../types';
import type {TenantFrontageGeometryMaster} from './tenantFrontageGeometry';
import {deriveTenantFrontageGeometry} from './tenantFrontageGeometry';
import {deriveTenantCorridorViewpoint} from './tenantConceptCorridorViewpointV2';
import {deriveTenantConceptInteriorPassage} from './tenantConceptInteriorPassage';
import {deriveTenantInteriorFloorReference} from './tenantConceptInteriorFloorReference';
export type TenantDepthConceptSource={project:Pick<StoreProject,'id'|'tenantContext'|'tenantFrontageLayouts'>;levels:readonly Pick<Level,'id'|'height'|'elevation'>[];walls:readonly Wall[];openings:readonly Opening[];materials:readonly MaterialDefinition[];fixtures?:readonly Fixture[];obstacles?:readonly Obstacle[];ceilings?:readonly Ceiling[]};
export type TenantDepthConceptSelection={commonAreaId:string;frontEntranceId:string;wallId:string;passageId:string;stationMm:number;normalOffsetMm:number;verticalFovDeg:35|45|60};
export type TenantDepthConceptDraft=Record<keyof TenantDepthConceptSelection,string>;
export const EMPTY_TENANT_DEPTH_DRAFT:TenantDepthConceptDraft=Object.freeze({commonAreaId:'',frontEntranceId:'',wallId:'',passageId:'',stationMm:'',normalOffsetMm:'',verticalFovDeg:''});
const mm=(x:string)=>/^\d{1,7}(?:\.\d)?$/.test(x)&&Number.isFinite(Number(x))?Number(x):null;
export function parseTenantDepthDraft(d:TenantDepthConceptDraft):TenantDepthConceptSelection|null{const stationMm=mm(d.stationMm),normalOffsetMm=mm(d.normalOffsetMm),fov=Number(d.verticalFovDeg);return d.commonAreaId&&d.frontEntranceId&&d.wallId&&d.passageId&&stationMm!==null&&normalOffsetMm!==null&&['35','45','60'].includes(d.verticalFovDeg)?{commonAreaId:d.commonAreaId,frontEntranceId:d.frontEntranceId,wallId:d.wallId,passageId:d.passageId,stationMm,normalOffsetMm,verticalFovDeg:fov as 35|45|60}:null;}
export function deriveTenantDepthConceptAdmission(source:TenantDepthConceptSource,selected:TenantFrontageGeometryMaster,selection:TenantDepthConceptSelection,aspect:number){
 const hold=(reason:string)=>({ok:false as const,reason});
 if(selected.edges.length!==1)return hold('single-edge-required');
 const edgeId=selected.edges[0]!.edgeId,{project,levels}=source,context=project.tenantContext,layouts=project.tenantFrontageLayouts;
 const fresh=deriveTenantFrontageGeometry(context,levels,layouts,[edgeId]);if(!fresh.ok||JSON.stringify(fresh.master)!==JSON.stringify(selected))return hold('stale-frontage-master');
 const internal=deriveTenantConceptInteriorPassage({source,edgeId,frontEntranceId:selection.frontEntranceId,wallId:selection.wallId,passageId:selection.passageId});if(!internal.ok)return hold('interior-'+internal.reason);
 const floor=deriveTenantInteriorFloorReference({context,levels,layouts,edgeId,frontEntranceId:selection.frontEntranceId,commonAreaId:selection.commonAreaId});if(!floor.ok)return hold('floor-'+floor.reason+(floor.detail?':'+floor.detail:''));
 const camera=deriveTenantCorridorViewpoint({...selection,context,levels,master:fresh.master,edgeId,aspect});if(!camera.ok)return hold('viewpoint-'+camera.reason);
 return {ok:true as const,master:fresh.master,interior:internal.manifest,floor:floor.manifest,viewpoint:camera.reference};
}
export type TenantDepthConceptAdmission=Extract<ReturnType<typeof deriveTenantDepthConceptAdmission>,{ok:true}>;
