import type { Level, Point, TenantContextV1, TenantReferenceOwnerV1 } from '../types';
import { sanitizeTenantContextV1 } from './tenantContextV1';

export type TenantFrontageFrameIssue =
 | 'invalid-context' | 'invalid-level' | 'foreign-level'
 | 'front-unselected' | 'stale-edge' | 'not-mall-front'
 | 'owner-unconfirmed' | 'landlord-reference-only' | 'degenerate-edge';
export interface TenantFrontageFrame {
 tenantId: string;
 levelId: string;
 edgeId: string;
 startVertexId: string;
 endVertexId: string;
 start: Point;
 end: Point;
 tangent: Point;
 outwardNormal: Point;
 lengthM: number;
 /** Euclidean edge length, not rounded to a mm grid. */
 lengthMmExact: number;
 levelElevationM: number;
 levelHeightM: number;
 /** True when canonical directed station runs right-to-left as seen from outside. */
 viewReversed: boolean;
 owner: Extract<TenantReferenceOwnerV1,'tenant'|'shared'>;
 selection: 'explicit'|'primary';
 /** A coordinate reference only, never authority to modify a facility or approve construction. */
 status: 'concept-reference-only';
}
export type TenantFrontageFrameResult =
 | {ok:true;frame:TenantFrontageFrame}
 | {ok:false;issue:TenantFrontageFrameIssue};
export interface TenantFrontagePlanCoordinate { stationMm:number;normalMm:number; }
export interface TenantFrontageCoordinate extends TenantFrontagePlanCoordinate { flMm:number; }
export interface TenantWorldCoordinate extends Point { elevationM:number; }
const fail=(issue:TenantFrontageFrameIssue):TenantFrontageFrameResult=>({ok:false,issue});
const finite=(...values:unknown[]):boolean=>values.every(v=>typeof v==='number'&&Number.isFinite(v));

/** A signed ring orientation in model plan coordinates (+X right, +Y down).
 * M1 validates 0.1mm grid points; integer arithmetic keeps the orientation exact. */
function ringHasPositiveArea(c:TenantContextV1):boolean{
 const grid=c.vertices.map(p=>({x:BigInt(Math.round(p.x*10000)),y:BigInt(Math.round(p.y*10000))}));
 return grid.reduce((sum,a,i)=>{
  const b=grid[(i+1)%grid.length];
  return sum+a.x*b.y-a.y*b.x;
 },0n)>0n;
}

/** Admission to the conceptual frame only. Neither unknown/landlord-owned
 * boundaries nor an explicit invalid selection may silently fall back to another edge.
 * Shared ownership is not construction or edit permission. */
export function deriveTenantFrontageFrame(
 rawContext:unknown,level:Pick<Level,'id'|'height'|'elevation'>,
 explicitEdgeId?:string|null,
):TenantFrontageFrameResult {
 const context=sanitizeTenantContextV1(rawContext);
 if(!context)return fail('invalid-context');
 if(!level||typeof level.id!=='string'||!level.id||!finite(level.height,level.elevation)||level.height<=0)return fail('invalid-level');
 if(context.levelId!==level.id)return fail('foreign-level');
 const edgeId=explicitEdgeId===undefined?context.primaryFrontEdgeId:explicitEdgeId;
 if(edgeId===null)return fail('front-unselected');
 if(typeof edgeId!=='string'||edgeId.length===0)return fail('stale-edge');
 const edge=context.edges.find(e=>e.id===edgeId);
 if(!edge)return fail('stale-edge');
 if(edge.role!=='mall-front')return fail('not-mall-front');
 if(edge.owner==='unknown')return fail('owner-unconfirmed');
 if(edge.owner==='landlord')return fail('landlord-reference-only');
 const a=context.vertices.find(v=>v.id===edge.startVertexId);
 const b=context.vertices.find(v=>v.id===edge.endVertexId);
 if(!a||!b)return fail('degenerate-edge');
 const dx=b.x-a.x,dy=b.y-a.y,lengthM=Math.hypot(dx,dy);
 if(!finite(dx,dy,lengthM)||lengthM<=0)return fail('degenerate-edge');
 const tangent={x:dx/lengthM,y:dy/lengthM},positive=ringHasPositiveArea(context);
 const outwardNormal=positive?{x:tangent.y,y:-tangent.x}:{x:-tangent.y,y:tangent.x};
 return {ok:true,frame:{
  tenantId:context.id,levelId:level.id,edgeId:edge.id,startVertexId:a.id,endVertexId:b.id,
  start:{x:a.x,y:a.y},end:{x:b.x,y:b.y},tangent,outwardNormal,lengthM,lengthMmExact:lengthM*1000,
  levelElevationM:level.elevation,levelHeightM:level.height,viewReversed:positive,
  owner:edge.owner,selection:explicitEdgeId===undefined?'primary':'explicit',status:'concept-reference-only',
 }};
}

/** Canonical station along the persisted edge, positive normal toward common/exterior.
 * Does not clamp to the edge: off-edge and exterior points are meaningful in review. */
export function projectTenantFrontagePlan(frame:TenantFrontageFrame,p:Point):TenantFrontagePlanCoordinate|null{
 if(!p||!finite(p.x,p.y))return null;
 const dx=p.x-frame.start.x,dy=p.y-frame.start.y;
 const stationMm=(dx*frame.tangent.x+dy*frame.tangent.y)*1000;
 const normalMm=(dx*frame.outwardNormal.x+dy*frame.outwardNormal.y)*1000;
 return finite(stationMm,normalMm)?{stationMm,normalMm}:null;
}
export function unprojectTenantFrontagePlan(frame:TenantFrontageFrame,p:TenantFrontagePlanCoordinate):Point|null{
 if(!p||!finite(p.stationMm,p.normalMm))return null;
 const x=frame.start.x+(p.stationMm*frame.tangent.x+p.normalMm*frame.outwardNormal.x)/1000;
 const y=frame.start.y+(p.stationMm*frame.tangent.y+p.normalMm*frame.outwardNormal.y)/1000;
 return finite(x,y)?{x,y}:null;
}
/** Absolute building elevation in metres versus edge-local FL in millimetres. */
export function projectTenantFrontagePoint(frame:TenantFrontageFrame,p:TenantWorldCoordinate):TenantFrontageCoordinate|null{
 if(!p||!finite(p.elevationM))return null;
 const plan=projectTenantFrontagePlan(frame,p);
 const flMm=(p.elevationM-frame.levelElevationM)*1000;
 return plan&&finite(flMm)?{...plan,flMm}:null;
}
export function unprojectTenantFrontagePoint(frame:TenantFrontageFrame,p:TenantFrontageCoordinate):TenantWorldCoordinate|null{
 if(!p||!finite(p.flMm))return null;
 const plan=unprojectTenantFrontagePlan(frame,p);
 const elevationM=frame.levelElevationM+p.flMm/1000;
 return plan&&finite(elevationM)?{...plan,elevationM}:null;
}
/** Presentation only: inverse uses the same involution. Never alter authored IDs/stations. */
export function tenantFrontageViewStation(frame:TenantFrontageFrame,stationMm:number):number|null{
 if(!finite(stationMm))return null;
 const viewMm=frame.viewReversed?frame.lengthMmExact-stationMm:stationMm;
 return finite(viewMm)?viewMm:null;
}
export const tenantFrontageCanonicalStation=tenantFrontageViewStation;
/** Reference range test only, not a permission/placement or building-regulation check.
 * Numerical tolerance 1e-6mm << the supported 0.1mm input precision. */
export function isWithinTenantFrontageStation(frame:TenantFrontageFrame,stationMm:number):boolean{
 return finite(stationMm)&&stationMm>=-1e-6&&stationMm<=frame.lengthMmExact+1e-6;
}
