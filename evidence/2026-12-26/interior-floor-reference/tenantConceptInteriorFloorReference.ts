import type {Level,Point,TenantEvidenceV1} from '../types';
import {sanitizeTenantContextV1} from './tenantContextV1';
import {deriveTenantFrontageGeometry} from './tenantFrontageGeometry';
import {deriveTenantConceptCommonFloor} from './tenantConceptCommonFloor';
/** Separate source boundary FL0 *reference plane*, not a finished floor, slab,
 * usable area, collision or lease assessment. Existing common floor unchanged. */
export const TENANT_INTERIOR_FLOOR_PROFILE='tenant-concept-interior-floor-reference-v1';
export type TenantInteriorFloorInput={context:unknown;levels:readonly Pick<Level,'id'|'height'|'elevation'>[];layouts:unknown;edgeId:string;frontEntranceId:string;commonAreaId:string;};
const GRID=10000;type G=readonly[bigint,bigint];type V=readonly[number,number,number];type Triangle=readonly[number,number,number];type Evidence=Extract<TenantEvidenceV1,{state:'reference'}>;
type Hold='invalid-context'|'invalid-selection'|'common-source-hold'|'front-entrance-hold'|'entrance-not-fully-shared'|'triangulation-hold'|'precision-hold';
export type TenantInteriorFloorResult={ok:false;reason:Hold;detail?:string}|{ok:true;manifest:{
 profile:typeof TENANT_INTERIOR_FLOOR_PROFILE;role:'tenant-interior-floor-reference';scope:'source-boundary-fl0-plane-only';tenantId:string;levelId:string;edgeId:string;frontLayoutId:string;frontEntranceId:string;commonAreaId:string;
 contextEvidence:Evidence;entranceEvidenceState:'reference';sourceVertexIds:readonly string[];sourcePolygonM:readonly Readonly<Point>[];sourceCommonPolygonM:readonly Readonly<Point>[];
 floorHeightM:number;sourceFlMm:0;thicknessMm:0;actualFloorElevation:'unverified';actualFloorFinish:'unverified';actualSlab:'unverified';actualLoad:'unverified';actualWalkingSurface:'unverified';actualVisibility:'unverified';legalLeaseArea:'unverified';
 sourceGrossBoundaryAreaM2:number;twiceAreaGridUnits:string;areaScope:'gross-source-polygon-not-usable-area';commonAreaSeparate:true;sharedEntranceStationMm:readonly[number,number];sharedFrontStationIntervalsMm:readonly(readonly[number,number])[];
 worldVerticesM:readonly V[];float32VerticesM:readonly V[];triangles:readonly Triangle[];maxFloat32ErrorMm:number;float32AreaErrorM2:number;expectedDraws:1;expectedTextures:0;expectedTriangles:number;
 omittedLandlordFixedIds:readonly string[];omittedUnknownFrontageIds:readonly string[];noEquipmentOrUtilityOrObstaclesGenerated:true;
}};
const fail=(reason:Hold,detail?:string):TenantInteriorFloorResult=>({ok:false,reason,...(detail?{detail}:{})});
// Same bounded exact-grid triangulation approach as the existing common floor
// manifest; no edits to that established proof in this isolated pilot.
const grid=(p:Point):G=>[BigInt(Math.round(p.x*GRID)),BigInt(Math.round(p.y*GRID))];
const cross=(a:G,b:G,c:G)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
const dot=(a:G,b:G,c:G)=>(c[0]-a[0])*(b[0]-a[0])+(c[1]-a[1])*(b[1]-a[1]);
const abs=(n:bigint)=>n<0n?-n:n;
const ringArea2=(p:readonly G[])=>p.reduce((n,q,i)=>{const r=p[(i+1)%p.length]!;return n+q[0]*r[1]-r[0]*q[1];},0n);
const onSegment=(a:G,b:G,c:G)=>cross(a,b,c)===0n&&dot(a,b,c)>=0n&&dot(a,b,c)<=dot(a,b,b);
/** Exact-grid, bounded ear clipping. Consecutive collinear source vertices
 * remain in the manifest/vertex array; triangulation may omit zero-area
 * boundary points only when exactly on the replacement segment. */
function upwardTriangles(p:readonly G[]):Triangle[]|null{
 const polygonArea=ringArea2(p),direction=polygonArea>0n?1n:-1n;
 if(polygonArea===0n)return null;
 const active=p.map((_,i)=>i),triangles:Triangle[]=[];
 const oriented=(a:number,b:number,c:number):Triangle=>direction>0n?[a,c,b]:[a,b,c]; // X/Z plane ⇒ negative plan winding = +Y
 for(let guard=0;active.length>3&&guard<128;guard++){
  let clipped=false;
  // First remove true collinear interior vertices, never retrace or alter polygon geometry.
  for(let j=0;j<active.length;j++){
   const a=active[(j+active.length-1)%active.length]!,b=active[j]!,c=active[(j+1)%active.length]!;
   if(onSegment(p[a]!,p[c]!,p[b]!)){active.splice(j,1);clipped=true;break;}
  }
  if(clipped)continue;
  for(let j=0;j<active.length;j++){
   const a=active[(j+active.length-1)%active.length]!,b=active[j]!,c=active[(j+1)%active.length]!;
   if(cross(p[a]!,p[b]!,p[c]!)*direction<=0n)continue;
   const inside=(i:number)=>i!==a&&i!==b&&i!==c&&cross(p[a]!,p[b]!,p[i]!)*direction>=0n&&cross(p[b]!,p[c]!,p[i]!)*direction>=0n&&cross(p[c]!,p[a]!,p[i]!)*direction>=0n;
   if(active.some(inside))continue;
   triangles.push(oriented(a,b,c));active.splice(j,1);clipped=true;break;
  }
  if(!clipped)return null;
 }
 if(active.length!==3)return null;
 const [a,b,c]=active as [number,number,number];
 if(cross(p[a]!,p[b]!,p[c]!)*direction<=0n)return null;
 triangles.push(oriented(a,b,c));
 if(triangles.some(t=>cross(p[t[0]]!,p[t[1]]!,p[t[2]]!)>=0n))return null;
 const sum=triangles.reduce((n,t)=>n+abs(cross(p[t[0]]!,p[t[1]]!,p[t[2]]!)),0n);
 return sum===abs(polygonArea)&&triangles.length<=p.length-2?triangles:null;
}

/** Derive from current canonical context + authored frontage, not caller-supplied vertices.
 * Tenant/common interior non-overlap follows existing strict context sanitizer;
 * require explicit source entrance at FL0, no authored closed shutter and whole
 * entrance interval shared with selected common polygon (no inferred extension). */
export function deriveTenantInteriorFloorReference(input:TenantInteriorFloorInput):TenantInteriorFloorResult{
 const ctx=sanitizeTenantContextV1(input.context);
 if(!ctx||ctx.evidence.state!=='reference')return fail('invalid-context');
 const {edgeId,frontEntranceId,commonAreaId,levels}=input;if(!edgeId||!frontEntranceId||!commonAreaId)return fail('invalid-selection');
 const master=deriveTenantFrontageGeometry(ctx,levels,input.layouts,[edgeId]);if(!master.ok)return fail('invalid-selection',master.issue);
 const existing=deriveTenantConceptCommonFloor(ctx,levels,master.master,commonAreaId);if(!existing.ok)return fail('common-source-hold',existing.reason);
 const common=existing.manifest,edge=master.master.edges[0]!,entry=edge.components.find(c=>c.id===frontEntranceId);
 if(!entry||entry.role!=='entrance-negative'||entry.evidenceState!=='reference'||entry.rect.bottomFlMm!==0||edge.components.some(c=>c.role==='shutter-closed-overlay'&&c.linkedEntranceId===frontEntranceId))return fail('front-entrance-hold');
 const station=[entry.rect.startStationMm,entry.rect.endStationMm]as const;
 // 1e-6 mm arithmetic tolerance only (six orders under source grid); never
 // enlarge a known partial contact into a full opening.
 if(!common.sharedStationIntervalsMm.some(([lo,hi])=>station[0]>=lo-1e-6&&station[1]<=hi+1e-6))return fail('entrance-not-fully-shared');
 const polygon=ctx.vertices.map(v=>({x:v.x,y:v.y}));const p=polygon.map(grid),triangles=upwardTriangles(p);if(!triangles||triangles.length<1||triangles.length>62)return fail('triangulation-hold');
 const world=polygon.map(v=>[v.x,common.floorHeightM,v.y]as const),gpu=world.map(v=>v.map(Math.fround)as unknown as V);
 const maxError=Math.max(...world.map((q,i)=>Math.hypot(...q.map((v,k)=>v-gpu[i]![k]!))*1000));if(!Number.isFinite(maxError)||maxError>.1)return fail('precision-hold');
 let floatArea=0;for(const [i,j,k]of triangles){const u=gpu[i]!,v=gpu[j]!,w=gpu[k]!,twice=(v[2]-u[2])*(w[0]-u[0])-(v[0]-u[0])*(w[2]-u[2]);if(!Number.isFinite(twice)||twice<=0)return fail('precision-hold');floatArea+=twice/2;}
 const exactTwice=abs(ringArea2(p)),area=Number(exactTwice)/(2*GRID*GRID),perimeter=polygon.reduce((n,q,i)=>{const r=polygon[(i+1)%polygon.length]!;return n+Math.hypot(q.x-r.x,q.y-r.y);},0),error=Math.abs(floatArea-area);
 if(!Number.isFinite(error)||error>perimeter*.0001+polygon.length*1e-8)return fail('precision-hold');
 return {ok:true,manifest:{profile:TENANT_INTERIOR_FLOOR_PROFILE,role:'tenant-interior-floor-reference',scope:'source-boundary-fl0-plane-only',tenantId:ctx.id,levelId:ctx.levelId,edgeId,frontLayoutId:edge.layoutId,frontEntranceId,commonAreaId,contextEvidence:ctx.evidence,entranceEvidenceState:'reference',sourceVertexIds:ctx.vertices.map(v=>v.id),sourcePolygonM:polygon,sourceCommonPolygonM:common.sourcePolygonM.map(q=>({...q})),floorHeightM:common.floorHeightM,sourceFlMm:0,thicknessMm:0,actualFloorElevation:'unverified',actualFloorFinish:'unverified',actualSlab:'unverified',actualLoad:'unverified',actualWalkingSurface:'unverified',actualVisibility:'unverified',legalLeaseArea:'unverified',sourceGrossBoundaryAreaM2:area,twiceAreaGridUnits:exactTwice.toString(),areaScope:'gross-source-polygon-not-usable-area',commonAreaSeparate:true,sharedEntranceStationMm:station,sharedFrontStationIntervalsMm:common.sharedStationIntervalsMm,worldVerticesM:world,float32VerticesM:gpu,triangles,maxFloat32ErrorMm:maxError,float32AreaErrorM2:error,expectedDraws:1,expectedTextures:0,expectedTriangles:triangles.length,omittedLandlordFixedIds:ctx.fixedReferences.map(x=>x.id),omittedUnknownFrontageIds:[...edge.omittedUnknownIds],noEquipmentOrUtilityOrObstaclesGenerated:true}};
}
