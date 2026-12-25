import type {Fixture,Obstacle,Point} from '../types';
import {checkoutCutawayNominal,CHECKOUT_CUTAWAY_PRESET_ID} from './fixturePlacement';
import {sanitizeTenantContextV1} from './tenantContextV1';
import {deriveTenantDepthConceptAdmission,type TenantDepthConceptSource,type TenantDepthConceptSelection} from './tenantDepthConceptAdmission';
import type {TenantFrontageGeometryMaster} from './tenantFrontageGeometry';
export const TENANT_FIXTURE_PILOT=Object.freeze({presetId:CHECKOUT_CUTAWAY_PRESET_ID,revision:'0.1.0',lod:'far' as const,sha256:'7c017e1125ccaf7f0e663d959675a641accf9cbfc354e3693bc18832323e83c1',byteLength:30564,draws:4,triangles:496});
export type TenantDepthFixtureSource=TenantDepthConceptSource&{fixtures:readonly Fixture[];obstacles:readonly Obstacle[]};
type G=readonly[bigint,bigint];
const GRID=10000;
const metric=(n:number)=>Number.isFinite(n)&&Math.abs(n)<=1000&&Math.abs(n*GRID-Math.round(n*GRID))<1e-6;
const grid=(p:Point):G=>[BigInt(Math.round(p.x*GRID)),BigInt(Math.round(p.y*GRID))];
const metricPoint=(p:Point)=>metric(p.x)&&metric(p.y);
const edges=(p:readonly G[])=>p.map((a,i)=>[a,p[(i+1)%p.length]!] as const);
const cross=(a:G,b:G,c:G)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
const between=(x:bigint,a:bigint,b:bigint)=>x>=(a<b?a:b)&&x<=(a>b?a:b);
const on=(a:G,b:G,c:G)=>cross(a,b,c)===0n&&between(c[0],a[0],b[0])&&between(c[1],a[1],b[1]);
const opp=(a:bigint,b:bigint)=>(a<0n&&b>0n)||(a>0n&&b<0n);
const contact=(a:G,b:G,c:G,d:G)=>(opp(cross(a,b,c),cross(a,b,d))&&opp(cross(c,d,a),cross(c,d,b)))||on(a,b,c)||on(a,b,d)||on(c,d,a)||on(c,d,b);
const contacts=(a:readonly G[],b:readonly G[])=>edges(a).some(([u,v])=>edges(b).some(([p,q])=>contact(u,v,p,q)));
function inside(q:G,p:readonly G[]){let w=0;for(const[a,b]of edges(p)){if(on(a,b,q))return false;if(a[1]<=q[1]&&b[1]>q[1]&&cross(a,b,q)>0n)w++;if(a[1]>q[1]&&b[1]<=q[1]&&cross(a,b,q)<0n)w--;}return w!==0;}
function simple(p:readonly G[]){if(p.length<3||p.length>64||new Set(p.map(v=>v.join(','))).size!==p.length)return false;const e=edges(p);let area=0n;for(let i=0;i<e.length;i++){const[a,b]=e[i]!;area+=a[0]*b[1]-a[1]*b[0];for(let j=i+1;j<e.length;j++){if(j===i+1||(i===0&&j===e.length-1))continue;const[c,d]=e[j]!;if(contact(a,b,c,d))return false;}}return area!==0n;}
function ring(p:readonly Point[]){if(p.length<3||p.length>64||!p.every(metricPoint))return null;const g=p.map(grid);return simple(g)?g:null;}
const conflict=(a:readonly G[],b:readonly G[])=>contacts(a,b)||a.some(p=>inside(p,b))||b.some(p=>inside(p,a));
const rect=(x:number,y:number,w:number,h:number):Point[]=>[{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}];
/** Exact supported 0/90/180/270 rotation. No trig epsilon, no boundary touch. */
export function tenantFixtureFootprint(f:Fixture):Point[]|null {
 if(!checkoutCutawayNominal(f)||!metric(f.x)||!metric(f.y)||!([0,90,180,270] as number[]).includes(f.rotation))return null;
 const cx=f.x+f.width/2,cy=f.y+f.depth/2;
 const [c,s]=([[1,0],[0,1],[-1,0],[0,-1]] as const)[f.rotation/90]!;
 const local=[[-f.width/2,-f.depth/2],[f.width/2,-f.depth/2],[f.width/2,f.depth/2],[-f.width/2,f.depth/2]] as const;
 const p=local.map(([x,y])=>({x:cx+x*c-y*s,y:cy+x*s+y*c}));return p.every(metricPoint)?p.map(v=>({x:Math.round(v.x*GRID)/GRID,y:Math.round(v.y*GRID)/GRID})):null;
}
export function tenantFixturePolygonRelation(footprint:readonly Point[],other:readonly Point[],mode:'strict-inside'|'strict-disjoint'):boolean {
 const a=ring(footprint),b=ring(other);if(!a||!b)return false;
 return mode==='strict-inside'?a.every(p=>inside(p,b))&&!contacts(a,b):!conflict(a,b);
}
/** Explicit single-source authored floor fixture, reference-only. Fresh M7
 * depth admission is always derived, not supplied by caller. No mutation. */
export function deriveTenantDepthFixtureAdmission(source:TenantDepthFixtureSource,master:TenantFrontageGeometryMaster,selection:TenantDepthConceptSelection,aspect:number,fixtureId:string){
 const hold=(reason:string)=>({ok:false as const,reason});
 if(!fixtureId||source.fixtures.length>4096||source.obstacles.length>4096)return hold('fixture-source-hold');
 const depth=deriveTenantDepthConceptAdmission(source,master,selection,aspect);if(!depth.ok)return hold('fixture-depth-'+depth.reason);
 const ctx=sanitizeTenantContextV1(source.project.tenantContext);if(!ctx)return hold('fixture-context-hold');
 const matches=source.fixtures.filter(f=>f.id===fixtureId),same=source.fixtures.filter(f=>f.levelId===ctx.levelId);
 if(matches.length!==1||same.length!==1||same[0]!==matches[0])return hold('fixture-single-current-level-hold');
 const f=matches[0]!,p=tenantFixtureFootprint(f);if(!p||f.phase!=='new'&&f.phase!=='existing')return hold('fixture-exact-floor-identity-hold');
 if(!tenantFixturePolygonRelation(p,depth.floor.sourcePolygonM,'strict-inside'))return hold('fixture-tenant-boundary-hold');
 if(!tenantFixturePolygonRelation(p,depth.floor.sourceCommonPolygonM,'strict-disjoint')||!tenantFixturePolygonRelation(p,depth.interior.wallFootprintM,'strict-disjoint'))return hold('fixture-common-or-wall-hold');
 // M7 canonical source admits only one current-level interior wall. Other
 // tenant context references remain visibly unknown; do not infer extent.
 if(ctx.fixedReferences.some(r=>!tenantFixturePolygonRelation(p,r.polygon,'strict-disjoint')))return hold('fixture-landlord-reference-hold');
 for(const h of ctx.heightLimits){if(!ring(h.polygon))return hold('fixture-height-reference-hold');if(!tenantFixturePolygonRelation(p,h.polygon,'strict-disjoint')&&(h.evidence.state!=='reference'||h.maxFlM===null||h.maxFlM<(f.height??Infinity)))return hold('fixture-height-reference-hold');}
 for(const o of source.obstacles.filter(o=>o.levelId===ctx.levelId)){if(!metric(o.x)||!metric(o.y)||!metric(o.width)||!metric(o.depth)||o.width<=0||o.depth<=0||!tenantFixturePolygonRelation(p,rect(o.x,o.y,o.width,o.depth),'strict-disjoint'))return hold('fixture-obstacle-hold');}
 const levels=source.levels.filter(l=>l.id===ctx.levelId);if(levels.length!==1||!metric(levels[0]!.height)||levels[0]!.height<(f.height??Infinity)||levels[0]!.elevation!==depth.floor.floorHeightM)return hold('fixture-level-height-hold');
 const center=[f.x+f.width/2,depth.floor.floorHeightM,f.y+f.depth/2] as const;
 if(!center.every(metric))return hold('fixture-transform-hold');
 const manifest=Object.freeze({scope:'single-authored-floor-fixture-reference-only' as const,fixtureId:f.id,levelId:f.levelId,presetId:TENANT_FIXTURE_PILOT.presetId,model:f.model!,widthMm:1200,depthMm:600,heightMm:900,rotationDeg:f.rotation,rotationY:-f.rotation*Math.PI/180,centerM:Object.freeze(center),footprintM:Object.freeze(p.map(v=>Object.freeze(v))),scale:1 as const,flMm:0 as const,geometry:TENANT_FIXTURE_PILOT,unverified:['actualFloor','physicalSupport','installation','operation','routeClearance','opticalMaterial','otherUnknownLandlordAndFrontage'] as const});
 return {ok:true as const,manifest,depth};
}
export type TenantDepthFixtureAdmission=Extract<ReturnType<typeof deriveTenantDepthFixtureAdmission>,{ok:true}>;
