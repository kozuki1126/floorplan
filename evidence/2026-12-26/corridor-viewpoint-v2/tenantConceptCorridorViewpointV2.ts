import {deriveTenantCorridorCameraReference,type TenantCorridorCameraInput,type TenantCorridorCameraReference,type TenantCorridorCameraResult} from './tenantConceptCorridorCameraV1';
import type {TenantFrontageConceptComponent} from './tenantFrontageGeometry';

/** Independent read-only lens comparison. Does not change the V1 45° camera
 * contract, fitted scene, scene admission, ordinary exports or physical LOS. */
export const TENANT_CORRIDOR_VIEWPOINT_PROFILE='tenant-corridor-explicit-viewpoint-v2';
export const TENANT_CORRIDOR_VERTICAL_FOV_CHOICES=Object.freeze([35,45,60]as const);
type Fov=typeof TENANT_CORRIDOR_VERTICAL_FOV_CHOICES[number];
type Clip='fully-framed-reference'|'partly-framed-reference'|'outside-or-boundary-only-reference';
type ComponentFraming={
 id:string;role:TenantFrontageConceptComponent['role'];nature:'authored-surface'|'entrance-negative-no-mesh';
 status:Clip;framedPlaneAreaMm2:number;sourcePlaneAreaMm2:number;fraction:number;
};
export interface TenantCorridorViewpointInput extends TenantCorridorCameraInput {verticalFovDeg:number;}
type V1Hold=Extract<TenantCorridorCameraResult,{ok:false}>;
export type TenantCorridorViewpointResult=V1Hold|{ok:false;reason:'invalid-fov'|'framing-precision-hold'}|{ok:true;reference:{
 profile:typeof TENANT_CORRIDOR_VIEWPOINT_PROFILE;scope:'explicit-customer-point-framing-only';camera:Omit<TenantCorridorCameraReference,'profile'|'scope'|'verticalFovDeg'|'framing'>&{verticalFovDeg:Fov};
 /** Analytic plane intersections only; cannot identify occlusion, material, pixels, or actual submitted roles. */
 framing:{stationWindowMm:readonly[number,number];flWindowMm:readonly[number,number];ndcBounds:readonly[number,number,number,number];
 stationCoverageMm:number;stationCoverageRatio:number;components:readonly ComponentFraming[];
 /** A role may occur in several lists when its components have different clipping. */
 fullyFramedSurfaceRoles:readonly TenantFrontageConceptComponent['role'][];
 partiallyClippedSurfaceRoles:readonly TenantFrontageConceptComponent['role'][];
 outsideSurfaceRoles:readonly TenantFrontageConceptComponent['role'][];
 omittedUnknownIds:readonly string[];allKnownAuthoredReferencesFullyFramed:boolean;status:'whole-known-authored-plane-framed'|'cropped-known-authored-plane';};
 referenceWholeStorefrontFit:'separate-concept-view-not-customer-point';physicalVisibility:'unverified';
}};
const overlap=(a:number,b:number,c:number,d:number)=>Math.max(0,Math.min(b,d)-Math.max(a,c));
const unique=(xs:TenantFrontageConceptComponent['role'][])=>[...new Set(xs)];
export function deriveTenantCorridorViewpoint(input:TenantCorridorViewpointInput):TenantCorridorViewpointResult{
 const {verticalFovDeg}=input;
 if(!TENANT_CORRIDOR_VERTICAL_FOV_CHOICES.some(v=>v===verticalFovDeg))return {ok:false,reason:'invalid-fov'};
 const fov=verticalFovDeg as Fov;
 // Mandatory existing exact coordinate, source polygon, shared-contact,
 // segment and conservative FULL-edge fixed/height guards. No FOV-specific
 // relaxation of blockers: narrowing lens never admits an uncertain position.
 const original=deriveTenantCorridorCameraReference(input);
 if(!original.ok)return original;
 const {profile:_profile,scope:_scope,verticalFovDeg:_legacyFov,framing:legacy,...camera}=original.reference;
 const edge=input.master.edges[0]!;
 const tan=Math.tan(fov*Math.PI/360),halfH=camera.normalOffsetMm*tan,halfW=halfH*camera.aspect;
 const stationWindow=[camera.stationMm-halfW,camera.stationMm+halfW]as const;
 const flWindow=[camera.eyeFlMm-halfH,camera.eyeFlMm+halfH]as const;
 const ndcScale=Math.tan(Math.PI/8)/tan;
 const ndc=legacy.ndcBounds.map(v=>v*ndcScale)as unknown as readonly[number,number,number,number];
 if(![...stationWindow,...flWindow,...ndc].every(Number.isFinite)||halfH<=0||halfW<=0)return {ok:false,reason:'framing-precision-hold'};
 const coverage=overlap(0,edge.frame.lengthMmExact,...stationWindow);
 const components:ComponentFraming[]=[];
 for(const c of edge.components){
  const {startStationMm:a,endStationMm:b,bottomFlMm:lo,topFlMm:hi}=c.rect;
  const area=(b-a)*(hi-lo);
  if(![a,b,lo,hi,area,c.areaMm2].every(Number.isFinite)||b<=a||hi<=lo||Math.abs(area-c.areaMm2)>Math.max(.01,area*1e-10))return {ok:false,reason:'framing-precision-hold'};
  const w=overlap(a,b,...stationWindow),h=overlap(lo,hi,...flWindow);
  // Exact zero-area contact never describes an actually framed surface. Tiny
  // arithmetic residual at a physical boundary remains conservative outside.
  const framed=w<=1e-7||h<=1e-7?0:w*h;
  const whole=a>=stationWindow[0]&&b<=stationWindow[1]&&lo>=flWindow[0]&&hi<=flWindow[1];
  const status:Clip=framed===0?'outside-or-boundary-only-reference':whole?'fully-framed-reference':'partly-framed-reference';
  const fraction=framed/area;
  if(!Number.isFinite(fraction)||fraction<0||fraction>1+1e-10)return {ok:false,reason:'framing-precision-hold'};
  components.push({id:c.id,role:c.role,nature:c.mesh===null?'entrance-negative-no-mesh':'authored-surface',status,sourcePlaneAreaMm2:area,framedPlaneAreaMm2:framed,fraction:Math.min(1,fraction)});
 }
 const surfaces=components.filter(c=>c.nature==='authored-surface');
 const roles=(s:Clip)=>unique(surfaces.filter(c=>c.status===s).map(c=>c.role));
 const all=components.every(c=>c.status==='fully-framed-reference');
 return {ok:true,reference:{profile:TENANT_CORRIDOR_VIEWPOINT_PROFILE,scope:'explicit-customer-point-framing-only',camera:{...camera,verticalFovDeg:fov},
 framing:{stationWindowMm:stationWindow,flWindowMm:flWindow,ndcBounds:ndc,stationCoverageMm:coverage,stationCoverageRatio:coverage/edge.frame.lengthMmExact,components,
 fullyFramedSurfaceRoles:roles('fully-framed-reference'),partiallyClippedSurfaceRoles:roles('partly-framed-reference'),outsideSurfaceRoles:roles('outside-or-boundary-only-reference'),
 omittedUnknownIds:[...edge.omittedUnknownIds],allKnownAuthoredReferencesFullyFramed:all,status:all?'whole-known-authored-plane-framed':'cropped-known-authored-plane'},referenceWholeStorefrontFit:'separate-concept-view-not-customer-point',physicalVisibility:'unverified'}};
}
