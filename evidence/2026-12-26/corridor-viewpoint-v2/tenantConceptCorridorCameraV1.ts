import type {Level,Point} from '../types';
import {sanitizeTenantContextV1} from './tenantContextV1';
import {deriveTenantConceptCommonFloor} from './tenantConceptCommonFloor';
import {projectTenantFrontagePoint,unprojectTenantFrontagePoint} from './tenantFrontageFrame';
import {TENANT_FRONTAGE_GEOMETRY_PROFILE,type TenantFrontageGeometryMaster} from './tenantFrontageGeometry';

/** Pure camera reference only. No real camera, renderer, view-mode, geometry,
 * document, layout, export or physical accessibility/line-of-sight admission. */
export const TENANT_CORRIDOR_CAMERA_PROFILE='tenant-corridor-eye-reference-v1';
const EPS=1e-7; // metres, negligible against source 0.1-mm precision
const EYE_FL_MM=1600; // explicit illustrative adult-eye datum, not a safety/comfort standard
const VERTICAL_FOV_DEG=45;
type Vec3=readonly [number,number,number];
type Hold='invalid-selection'|'source-hold'|'invalid-reference-coordinate'|'station-not-shared'|'eye-not-in-common'|'reference-segment-outside-common'|'fixed-reference-in-fan'|'height-reference-hold'|'camera-precision-hold'|'empty-surface-hold';
export interface TenantCorridorCameraInput {
 context:unknown;levels:readonly Pick<Level,'id'|'height'|'elevation'>[];master:TenantFrontageGeometryMaster;
 /** Explicit saved edge and area, never primary or nearest fallback. */
 edgeId:string;commonAreaId:string;stationMm:number;normalOffsetMm:number;aspect:number;
}
export interface TenantCorridorCameraReference {
 profile:typeof TENANT_CORRIDOR_CAMERA_PROFILE;scope:'reference-point-and-framing-only';
 tenantId:string;levelId:string;edgeId:string;layoutId:string;commonAreaId:string;
 stationMm:number;normalOffsetMm:number;eyeFlMm:1600;verticalFovDeg:45;aspect:number;
 eyeM:Vec3;targetM:Vec3;up:readonly [0,1,0];nearM:number;farM:number;
 sourceSharedStationIntervalsMm:readonly (readonly [number,number])[];
 inverseErrorMm:number;cameraAutoFit:false;pointInSourceCommonPolygon:true;normalSegmentInSourceCommonPolygon:true;
 /** Screen-space arithmetic, not actual rendered pixels or physical clear visibility. */
 framing:{ndcBounds:readonly [number,number,number,number];authoredComponentCornerCount:number;insideNdcCornerCount:number;outsideNdcCornerCount:number;
  facePlaneStationWindowMm:readonly [number,number];facePlaneFlWindowMm:readonly [number,number];
  stationOverlapMm:number;stationOverlapRatio:number;status:'all-reference-corners-in-frame'|'cropped-reference';};
 sourceGuard:'no-matching-fixed-or-low-height-reference-in-plan-fan';
 actualWalkingPosition:'unverified';actualLineOfSight:'unverified';actualFloorElevation:'unverified';actualSafety:'unverified';
}
export type TenantCorridorCameraResult={ok:true;reference:TenantCorridorCameraReference}|{ok:false;reason:Hold;detail?:string};
const fail=(reason:Hold,detail?:string):TenantCorridorCameraResult=>({ok:false,reason,...(detail?{detail}:{})});
const sub=(a:Point,b:Point):Point=>({x:a.x-b.x,y:a.y-b.y});
const dot=(a:Point,b:Point)=>a.x*b.x+a.y*b.y;
const cross=(a:Point,b:Point)=>a.x*b.y-a.y*b.x;
const len=(a:Point)=>Math.hypot(a.x,a.y);
const clamp=(x:number)=>Math.max(0,Math.min(1,x));
const at=(a:Point,b:Point,t:number):Point=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
const gridMm=(x:number)=>Number.isFinite(x)&&Math.abs(x*10-Math.round(x*10))<=1e-7;
function pointDistance(p:Point,a:Point,b:Point){const d=sub(b,a),n=dot(d,d);return n<=EPS*EPS?len(sub(p,a)):len(sub(p,at(a,b,clamp(dot(sub(p,a),d)/n))));}
function classify(p:Point,ring:readonly Point[]):'inside'|'boundary'|'outside'{
 let inside=false;for(let i=0;i<ring.length;i++){const a=ring[i]!,b=ring[(i+1)%ring.length]!;if(pointDistance(p,a,b)<=EPS)return 'boundary';if((a.y>p.y)!==(b.y>p.y)&&p.x<a.x+(b.x-a.x)*(p.y-a.y)/(b.y-a.y))inside=!inside;}
 return inside?'inside':'outside';
}
/** Contact interval along a→b; shared endpoint contact is retained, not
 * treated as positive free space. Numeric tolerance is distance-scaled. */
function intersection(a:Point,b:Point,c:Point,d:Point):readonly [number,number]|null{
 const u=sub(b,a),v=sub(d,c),w=sub(c,a),lu=len(u),lv=len(v);if(lu<=EPS||lv<=EPS)return null;
 const det=cross(u,v),te=EPS/lu,ve=EPS/lv;
 if(Math.abs(det)>lu*lv*1e-13){const t=cross(w,v)/det,q=cross(w,u)/det;return t>=-te&&t<=1+te&&q>=-ve&&q<=1+ve?[clamp(t),clamp(t)]:null;}
 if(Math.abs(cross(w,u))/lu>EPS||Math.abs(cross(sub(d,a),u))/lu>EPS)return null;
 const t=dot(w,u)/(lu*lu),q=dot(sub(d,a),u)/(lu*lu),lo=Math.max(0,Math.min(t,q)),hi=Math.min(1,Math.max(t,q));return hi>=lo-te?[clamp(lo),clamp(hi)]:null;
}
function edges(p:readonly Point[]):[Point,Point][]{return p.map((a,i)=>[a,p[(i+1)%p.length]!]);}
function normalSegmentInCommon(target:Point,eye:Point,p:readonly Point[]){
 if(classify(target,p)!=='boundary'||classify(eye,p)!=='inside'||classify(at(target,eye,.5),p)!=='inside')return false;
 const distance=len(sub(eye,target));if(distance<=EPS)return false;
 // Target is the single permitted boundary contact: any later touch/crossing
 // or collinear boundary overlap rejects even if eye happens to be inside.
 return edges(p).every(([a,b])=>{const t=intersection(target,eye,a,b);return !t||t[1]*distance<=EPS;});
}
function contacts(a:readonly Point[],b:readonly Point[]):boolean{
 return a.some(p=>classify(p,b)!=='outside')||b.some(p=>classify(p,a)!=='outside')||edges(a).some(([p,q])=>edges(b).some(([u,v])=>intersection(p,q,u,v)!==null));
}
/** Canonical standing point on *source common polygon*, not a measured or
 * approved circulation camera. Existing M4 floor evidence gate is mandatory.
 * Source-known fixed reference or a low/unknown height constraint in the
 * full-edge plan fan produces HOLD, even if it might physically clear. No
 * floor-height/occlusion inference, camera relocation or auto-fit. */
export function deriveTenantCorridorCameraReference(input:TenantCorridorCameraInput):TenantCorridorCameraResult{
 const {master,levels,edgeId,commonAreaId,stationMm,normalOffsetMm,aspect}=input;
 if(!edgeId||!commonAreaId||master.profile!==TENANT_FRONTAGE_GEOMETRY_PROFILE||master.scope!=='isolated-concept-geometry-only'||master.edges.length!==1||master.edges[0]!.edgeId!==edgeId)return fail('invalid-selection');
 if(!gridMm(stationMm)||!gridMm(normalOffsetMm)||normalOffsetMm<500||normalOffsetMm>10000||!Number.isFinite(aspect)||aspect<.2||aspect>4)return fail('invalid-reference-coordinate');
 const context=sanitizeTenantContextV1(input.context);if(!context)return fail('source-hold','invalid-context');
 // Reuse exact current source area, same saved selected edge and level/frame.
 const floor=deriveTenantConceptCommonFloor(context,levels,master,commonAreaId);if(!floor.ok)return fail('source-hold',floor.reason);
 const manifest=floor.manifest,edge=master.edges[0]!,frame=edge.frame;
 if(!edge.components.length||!master.surfaceCount)return fail('empty-surface-hold');
 if(frame.levelHeightM*1000<=EYE_FL_MM)return fail('height-reference-hold','level-reference-height');
 // Strictly inside a shared interval; no corner-only or gap anchor.
 if(!manifest.sharedStationIntervalsMm.some(([a,b])=>stationMm>a+EPS*1000&&stationMm<b-EPS*1000))return fail('station-not-shared');
 const eye=unprojectTenantFrontagePoint(frame,{stationMm,normalMm:normalOffsetMm,flMm:EYE_FL_MM});
 const target=unprojectTenantFrontagePoint(frame,{stationMm,normalMm:0,flMm:EYE_FL_MM});
 if(!eye||!target)return fail('camera-precision-hold');
 const ring=manifest.sourcePolygonM;
 if(classify(eye,ring)!=='inside')return fail('eye-not-in-common');
 if(!normalSegmentInCommon(target,eye,ring))return fail('reference-segment-outside-common');
 const fan=[{x:eye.x,y:eye.y},frame.start,frame.end];
 // We intentionally do not assert clear line-of-sight: omitted physical data
 // is unknown. Conservative plan checks block ANY intersecting fixed ref,
 // even a known high beam, until that reference geometry is visually modeled.
 const blocker=context.fixedReferences.find(f=>contacts(f.polygon,fan));if(blocker)return fail('fixed-reference-in-fan',blocker.id);
 const topFlMm=Math.max(EYE_FL_MM,...edge.components.map(c=>c.rect.topFlMm));
 const limit=context.heightLimits.find(h=>contacts(h.polygon,fan)&&(h.maxFlM===null||h.evidence.state==='unknown'||h.maxFlM*1000<=topFlMm+EPS*1000));if(limit)return fail('height-reference-hold',limit.id);
 const eyeInverse=projectTenantFrontagePoint(frame,eye),targetInverse=projectTenantFrontagePoint(frame,target);if(!eyeInverse||!targetInverse)return fail('camera-precision-hold');
 const inverseErrorMm=Math.max(Math.abs(eyeInverse.stationMm-stationMm),Math.abs(eyeInverse.normalMm-normalOffsetMm),Math.abs(eyeInverse.flMm-EYE_FL_MM),Math.abs(targetInverse.stationMm-stationMm),Math.abs(targetInverse.normalMm),Math.abs(targetInverse.flMm-EYE_FL_MM));
 if(!Number.isFinite(inverseErrorMm)||inverseErrorMm>.1)return fail('camera-precision-hold');
 const eyeM:Vec3=[eye.x,eye.elevationM,eye.y],targetM:Vec3=[target.x,target.elevationM,target.y];
 const tan=Math.tan(VERTICAL_FOV_DEG*Math.PI/360),depth=normalOffsetMm/1000;
 const forward={x:-frame.outwardNormal.x,y:-frame.outwardNormal.y},right={x:-forward.y,y:forward.x};
 // Horizontal reference camera, exact no-fit lens; project all occupied
 // reference corners in the same plane. NDC outside is honestly a crop.
 const corners=edge.components.flatMap(c=>c.worldCornersM);const projected=corners.map(p=>{
  const d={x:p[0]-eye.x,y:p[2]-eye.y},z=dot(d,forward);
  return {x:dot(d,right)/(z*tan*aspect),y:(p[1]-eye.elevationM)/(z*tan),z};
 });
 if(!projected.length||projected.some(p=>![p.x,p.y,p.z].every(Number.isFinite)||p.z<=.01))return fail('camera-precision-hold');
 const ndcBounds=[Math.min(...projected.map(p=>p.x)),Math.min(...projected.map(p=>p.y)),Math.max(...projected.map(p=>p.x)),Math.max(...projected.map(p=>p.y))]as const;
 const inside=projected.filter(p=>Math.abs(p.x)<=1+1e-9&&Math.abs(p.y)<=1+1e-9).length;
 const halfW=normalOffsetMm*tan*aspect,halfH=normalOffsetMm*tan;
 const stationWindow=[stationMm-halfW,stationMm+halfW]as const,flWindow=[EYE_FL_MM-halfH,EYE_FL_MM+halfH]as const;
 const overlap=Math.max(0,Math.min(frame.lengthMmExact,stationWindow[1])-Math.max(0,stationWindow[0]));
 return {ok:true,reference:{profile:TENANT_CORRIDOR_CAMERA_PROFILE,scope:'reference-point-and-framing-only',tenantId:manifest.tenantId,levelId:manifest.levelId,edgeId:manifest.edgeId,layoutId:manifest.layoutId,commonAreaId:manifest.commonAreaId,stationMm,normalOffsetMm,eyeFlMm:EYE_FL_MM,verticalFovDeg:VERTICAL_FOV_DEG,aspect,eyeM,targetM,up:[0,1,0],nearM:.01,farM:Math.max(20,depth*4),sourceSharedStationIntervalsMm:manifest.sharedStationIntervalsMm,inverseErrorMm,cameraAutoFit:false,pointInSourceCommonPolygon:true,normalSegmentInSourceCommonPolygon:true,framing:{ndcBounds,authoredComponentCornerCount:corners.length,insideNdcCornerCount:inside,outsideNdcCornerCount:corners.length-inside,facePlaneStationWindowMm:stationWindow,facePlaneFlWindowMm:flWindow,stationOverlapMm:overlap,stationOverlapRatio:overlap/frame.lengthMmExact,status:inside===corners.length?'all-reference-corners-in-frame':'cropped-reference'},sourceGuard:'no-matching-fixed-or-low-height-reference-in-plan-fan',actualWalkingPosition:'unverified',actualLineOfSight:'unverified',actualFloorElevation:'unverified',actualSafety:'unverified'}};
}
