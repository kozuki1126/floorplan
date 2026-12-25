import type {Level,Point,TenantEvidenceV1} from '../types';
import {sanitizeTenantContextV1} from './tenantContextV1';
import {deriveTenantFrontageFrame} from './tenantFrontageFrame';
import {TENANT_FRONTAGE_GEOMETRY_PROFILE,type TenantFrontageGeometryMaster} from './tenantFrontageGeometry';

export const TENANT_COMMON_FLOOR_PROFILE='tenant-concept-common-floor-reference-v1';
const GRID=10_000; // existing persisted 0.1mm coordinate grid
type G=readonly [bigint,bigint];
type V=readonly [number,number,number];
type Triangle=readonly [number,number,number];
type RefEvidence=Extract<TenantEvidenceV1,{state:'reference'}>;
export type TenantCommonFloorManifest={
 profile:typeof TENANT_COMMON_FLOOR_PROFILE;scope:'separate-common-fl0-reference-plane-only';
 tenantId:string;levelId:string;edgeId:string;layoutId:string;commonAreaId:string;commonAreaName:string;
 source:RefEvidence;edgeSource:RefEvidence;contextSource:RefEvidence;
 floorHeightM:number;thicknessMm:0;actualFloorFinish:'unverified';actualFloorElevation:'unverified';cameraStandingPosition:'unverified';
 sharedStationIntervalsMm:readonly (readonly [number,number])[];sharedFrontLengthMm:number;
 sourcePolygonM:readonly Readonly<Point>[];worldVerticesM:readonly V[];float32VerticesM:readonly V[];
 triangles:readonly Triangle[];areaM2:number;twiceAreaGridUnits:string;maxFloat32ErrorMm:number;float32AreaErrorM2:number;
 expectedDraws:1;expectedTextures:0;expectedTriangles:number;
};
export type TenantCommonFloorResult={ok:true;manifest:TenantCommonFloorManifest}|{ok:false;reason:'selection-hold'|'context-hold'|'stale-frame'|'unknown-source'|'common-area-missing'|'no-shared-front'|'outside-common-half-plane'|'triangulation-hold'|'precision-hold'};
const fail=(reason:Extract<TenantCommonFloorResult,{ok:false}>['reason']):TenantCommonFloorResult=>({ok:false,reason});
const grid=(p:Point):G=>[BigInt(Math.round(p.x*GRID)),BigInt(Math.round(p.y*GRID))];
const cross=(a:G,b:G,c:G)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
const dot=(a:G,b:G,c:G)=>(c[0]-a[0])*(b[0]-a[0])+(c[1]-a[1])*(b[1]-a[1]);
const abs=(n:bigint)=>n<0n?-n:n;
const min=(a:bigint,b:bigint)=>a<b?a:b,max=(a:bigint,b:bigint)=>a>b?a:b;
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
function sameFrame(a:ReturnType<typeof deriveTenantFrontageFrame>,b:TenantFrontageGeometryMaster['edges'][number]['frame']):boolean{
 if(!a.ok)return false;const f=a.frame;
 return f.tenantId===b.tenantId&&f.levelId===b.levelId&&f.edgeId===b.edgeId&&f.startVertexId===b.startVertexId&&f.endVertexId===b.endVertexId&&f.owner===b.owner&&f.viewReversed===b.viewReversed
 &&f.start.x===b.start.x&&f.start.y===b.start.y&&f.end.x===b.end.x&&f.end.y===b.end.y&&f.lengthMmExact===b.lengthMmExact&&f.levelElevationM===b.levelElevationM&&f.levelHeightM===b.levelHeightM
 &&f.tangent.x===b.tangent.x&&f.tangent.y===b.tangent.y&&f.outwardNormal.x===b.outwardNormal.x&&f.outwardNormal.y===b.outwardNormal.y;
}
/** M4.1 manifest only; never used by normal shell or existing renderer today.
 * Explicit source area + one selected persisted face, exact shared segment,
 * outward-only half-plane, source known, no auto floor/pattern/material/camera. */
export function deriveTenantConceptCommonFloor(
 contextRaw:unknown,levels:readonly Pick<Level,'id'|'height'|'elevation'>[],master:TenantFrontageGeometryMaster,commonAreaId:string|null,
):TenantCommonFloorResult{
 if(!commonAreaId||master.profile!==TENANT_FRONTAGE_GEOMETRY_PROFILE||master.scope!=='isolated-concept-geometry-only'||master.thicknessMm!==0||master.edges.length!==1)return fail('selection-hold');
 const edge=master.edges[0]!,frame=edge.frame;
 const ctx=sanitizeTenantContextV1(contextRaw);if(!ctx||ctx.id!==frame.tenantId||ctx.levelId!==frame.levelId)return fail('context-hold');
 const current=levels.filter(l=>l.id===ctx.levelId);if(current.length!==1||!sameFrame(deriveTenantFrontageFrame(ctx,current[0]!,edge.edgeId),frame))return fail('stale-frame');
 const sourceEdge=ctx.edges.find(e=>e.id===edge.edgeId),area=ctx.commonAreas.find(e=>e.id===commonAreaId);
 if(!area)return fail('common-area-missing');
 if(!sourceEdge||ctx.evidence.state!=='reference'||sourceEdge.evidence.state!=='reference'||area.evidence.state!=='reference')return fail('unknown-source');
 const p=area.polygon.map(grid),a=grid(frame.start),b=grid(frame.end),length2=dot(a,b,b);
 if(length2<=0n)return fail('stale-frame');
 // Outward sign is the exact persisted ring direction (no floating half-plane tolerance).
 if(p.some(q=>frame.viewReversed?cross(a,b,q)>0n:cross(a,b,q)<0n))return fail('outside-common-half-plane');
 const overlap:[bigint,bigint][]=[];
 for(let i=0;i<p.length;i++){
  const u=p[i]!,v=p[(i+1)%p.length]!;
  if(cross(a,b,u)!==0n||cross(a,b,v)!==0n)continue;
  const du=dot(a,b,u),dv=dot(a,b,v),lo=max(0n,min(du,dv)),hi=min(length2,max(du,dv));
  if(hi>lo)overlap.push([lo,hi]);
 }
 overlap.sort((x,y)=>x[0]<y[0]?-1:x[0]>y[0]?1:0);
 const merged:[bigint,bigint][]=[];
 for(const interval of overlap){const last=merged.at(-1);if(last&&interval[0]<=last[1])last[1]=max(last[1],interval[1]);else merged.push([...interval]);}
 if(!merged.length)return fail('no-shared-front');
 const station=(n:bigint)=>n===0n?0:n===length2?frame.lengthMmExact:Number(n)/Number(length2)*frame.lengthMmExact;
 const sharedFrontLengthMm=station(merged.reduce((n,[u,v])=>n+v-u,0n));
 if(!Number.isFinite(sharedFrontLengthMm)||sharedFrontLengthMm<.1-1e-7)return fail('no-shared-front');
 const triangles=upwardTriangles(p);if(!triangles)return fail('triangulation-hold');
 const worldVerticesM=area.polygon.map(q=>[q.x,frame.levelElevationM,q.y] as const),float32VerticesM=worldVerticesM.map(q=>q.map(Math.fround) as unknown as V);
 const maxFloat32ErrorMm=Math.max(...worldVerticesM.map((q,i)=>Math.hypot(...q.map((v,k)=>v-float32VerticesM[i]![k]!))*1000));
 if(!Number.isFinite(maxFloat32ErrorMm)||maxFloat32ErrorMm>.1)return fail('precision-hold');
 let floatArea=0;
 for(const [i,j,k] of triangles){
  const u=float32VerticesM[i]!,v=float32VerticesM[j]!,w=float32VerticesM[k]!;
  const twice=(v[2]-u[2])*(w[0]-u[0])-(v[0]-u[0])*(w[2]-u[2]); // upward Y component
  if(!Number.isFinite(twice)||twice<=0)return fail('precision-hold');
  floatArea+=twice/2;
 }
 const exactTwice=abs(ringArea2(p)),areaM2=Number(exactTwice)/(2*GRID*GRID);
 const perimeterM=area.polygon.reduce((n,q,i)=>{const r=area.polygon[(i+1)%area.polygon.length]!;return n+Math.hypot(q.x-r.x,q.y-r.y);},0);
 const float32AreaErrorM2=Math.abs(floatArea-areaM2),areaErrorBoundM2=perimeterM*.0001+area.polygon.length*1e-8;
 if(!Number.isFinite(float32AreaErrorM2)||float32AreaErrorM2>areaErrorBoundM2)return fail('precision-hold');
 return {ok:true,manifest:{profile:TENANT_COMMON_FLOOR_PROFILE,scope:'separate-common-fl0-reference-plane-only',tenantId:ctx.id,levelId:ctx.levelId,edgeId:edge.edgeId,layoutId:edge.layoutId,commonAreaId:area.id,commonAreaName:area.name,source:area.evidence,edgeSource:sourceEdge.evidence,contextSource:ctx.evidence,floorHeightM:frame.levelElevationM,thicknessMm:0,actualFloorFinish:'unverified',actualFloorElevation:'unverified',cameraStandingPosition:'unverified',sharedStationIntervalsMm:merged.map(([u,v])=>[station(u),station(v)]),sharedFrontLengthMm,sourcePolygonM:area.polygon.map(q=>({...q})),worldVerticesM,float32VerticesM,triangles,areaM2,twiceAreaGridUnits:String(exactTwice),maxFloat32ErrorMm,float32AreaErrorM2,expectedDraws:1,expectedTextures:0,expectedTriangles:triangles.length}};
}
