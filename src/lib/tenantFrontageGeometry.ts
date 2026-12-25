import type { Level, TenantFrontageRectMm } from '../types';
import type { TenantFrontageFrame } from './tenantFrontageFrame';
import { projectTenantFrontagePoint, unprojectTenantFrontagePoint } from './tenantFrontageFrame';
import { inspectTenantFrontageLayoutsV1 } from './tenantFrontageLayoutsV1';
import { sanitizeTenantContextV1 } from './tenantContextV1';

/** Pure, serializable geometric concept only. Never attach to the normal shell,
 * equipment, BOM, primary export, collision/clearance, or construction paths. */
export const TENANT_FRONTAGE_GEOMETRY_PROFILE='tenant-frontage-concept-plane-v1';
export const TENANT_FRONTAGE_GEOMETRY_LIMITS=Object.freeze({edges:2,components:256,triangles:2000,groups:4,roundTripMm:1e-5,float32Mm:.1});
type Vec3=readonly [number,number,number];
type Quad=readonly [Vec3,Vec3,Vec3,Vec3];
type Triangles=readonly [number,number,number,number,number,number];
type Rect=Readonly<TenantFrontageRectMm>;
export type TenantFrontageSurface='panel-opaque'|'panel-glass-schematic'|'sign-overlay'|'shutter-closed-overlay';
type Base={
 id:string;layoutId:string;edgeId:string;
 rect:Rect; widthMm:number;heightMm:number;areaMm2:number;
 /** Absolute world metres: X = plan X, Y = building elevation, Z = plan Y. */
 worldCornersM:Quad; outwardNormal:Vec3;
 /** Coordinates used in future GPU buffer must remain within audited .1 mm. */
 float32CornersM:Quad;
 evidenceState:'reference'|'unknown';
};
export type TenantFrontageConceptComponent=(Base&{
 role:TenantFrontageSurface;
 thicknessMm:0;mesh:{indices:Triangles};depthClass:'base-panel'|'overlay-same-plane';
 linkedEntranceId?:string;
})|(Base&{
 role:'entrance-negative';thicknessMm:0;mesh:null;depthClass:'negative-area';
});
export type TenantFrontageConceptEdge={
 edgeId:string;layoutId:string;levelId:string;owner:'tenant'|'shared';frame:TenantFrontageFrame;
 status:'concept-reference-only'|'needs-review';reviewIssues:readonly string[];
 components:readonly TenantFrontageConceptComponent[];
 omittedUnknownIds:readonly string[];
 partitionAreaMm2:number;panelAreaMm2:number;entranceAreaMm2:number;unallocatedAreaMm2:number|null;
};
export type TenantFrontageGeometryMaster={
 profile:typeof TENANT_FRONTAGE_GEOMETRY_PROFILE;
 scope:'isolated-concept-geometry-only';worldConvention:'X-plan-right/Y-building-up/Z-plan-down/metres';
 thicknessMm:0;materialScope:'neutral-and-schematic-not-optical';
 constructionStatus:'unverified';operationStatus:'unverified';supportStatus:'unverified';
 edges:readonly TenantFrontageConceptEdge[];
 authoredComponentCount:number;surfaceCount:number;negativeCount:number;omittedUnknownCount:number;
 triangles:number;meshGroups:readonly TenantFrontageSurface[];
 maxRoundTripErrorMm:number;maxFloat32ErrorMm:number;
};
export type TenantFrontageGeometryResult=
 |{ok:true;master:TenantFrontageGeometryMaster}
 |{ok:false;issue:'invalid-selection'|'invalid-context'|'invalid-collection'|'selected-layout-hold'|'budget-limit'|'precision-hold'|'canonical-mismatch';edgeId?:string;elementId?:string;reason?:string};
const L=TENANT_FRONTAGE_GEOMETRY_LIMITS;
const fail=(issue:Extract<TenantFrontageGeometryResult,{ok:false}>['issue'],detail:Omit<Extract<TenantFrontageGeometryResult,{ok:false}>,'ok'|'issue'>={}):TenantFrontageGeometryResult=>({ok:false,issue,...detail});
const vec=(x:number,y:number,z:number):Vec3=>[x,y,z];
const finite=(v:Vec3)=>v.every(Number.isFinite);
const sub=(a:Vec3,b:Vec3):Vec3=>vec(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
const cross=(a:Vec3,b:Vec3):Vec3=>vec(a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]);
const dot=(a:Vec3,b:Vec3)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const magnitude=(v:Vec3)=>Math.hypot(...v);
function normalDot(q:Quad,normal:Vec3,t:Triangles,i:number){
 const [a,b,c]=[q[t[i]!]!,q[t[i+1]!]!,q[t[i+2]!]!];
 return dot(cross(sub(b,a),sub(c,a)),normal);
}
const convert=(p:Vec3)=>({x:p[0],elevationM:p[1],y:p[2]});
function quad(frame:TenantFrontageFrame,rect:Rect){
 const authored=[[rect.startStationMm,rect.bottomFlMm],[rect.endStationMm,rect.bottomFlMm],[rect.endStationMm,rect.topFlMm],[rect.startStationMm,rect.topFlMm]] as const;
 const points=authored.map(([stationMm,flMm])=>unprojectTenantFrontagePoint(frame,{stationMm,normalMm:0,flMm}));
 if(points.some(p=>p===null))return null;
 const world=points.map(p=>vec(p!.x,p!.elevationM,p!.y)) as unknown as Quad;
 if(!world.every(finite))return null;
 const gpu=world.map(p=>vec(Math.fround(p[0]),Math.fround(p[1]),Math.fround(p[2]))) as unknown as Quad;
 if(!gpu.every(finite))return null;
 let inverseError=0,floatError=0;
 for(let i=0;i<4;i++){
  const p=projectTenantFrontagePoint(frame,convert(world[i]!)),g=projectTenantFrontagePoint(frame,convert(gpu[i]!));
  if(!p||!g)return null;
  const [s,fl]=authored[i]!;
  inverseError=Math.max(inverseError,Math.abs(p.stationMm-s),Math.abs(p.normalMm),Math.abs(p.flMm-fl));
  floatError=Math.max(floatError,magnitude(sub(world[i]!,gpu[i]!))*1000,Math.abs(g.stationMm-s),Math.abs(g.normalMm),Math.abs(g.flMm-fl));
 }
 if(inverseError>L.roundTripMm||floatError>L.float32Mm)return null;
 const outward=vec(frame.outwardNormal.x,0,frame.outwardNormal.y);
 const positive:Triangles=[0,1,2,0,2,3],negative:Triangles=[0,2,1,0,3,2];
 const triangles=normalDot(world,outward,positive,0)>0?positive:negative;
 // A sub-mm edge must not collapse or invert when cast to Float32.
 if([world,gpu].some(q=>normalDot(q,outward,triangles,0)<=0||normalDot(q,outward,triangles,3)<=0))return null;
 return {world,gpu,outward,triangles,inverseError,floatError};
}
const groups:readonly TenantFrontageSurface[]=['panel-opaque','panel-glass-schematic','sign-overlay','shutter-closed-overlay'];

/** Explicit isolation request; no default front, no stale substitution.
 * Selected held/missing edges, malformed collection, or budget/precision failure
 * fail atomically with no master. Unselected layouts do not contribute geometry. */
export function deriveTenantFrontageGeometry(
 rawContext:unknown,levels:readonly Pick<Level,'id'|'elevation'|'height'>[],rawLayouts:unknown,selectedEdgeIds:readonly string[],
):TenantFrontageGeometryResult{
 if(!Array.isArray(selectedEdgeIds)||selectedEdgeIds.length<1||selectedEdgeIds.length>L.edges||selectedEdgeIds.some(e=>typeof e!=='string'||!e)||new Set(selectedEdgeIds).size!==selectedEdgeIds.length)return fail('invalid-selection');
 const context=sanitizeTenantContextV1(rawContext);
 if(!context)return fail('invalid-context');
 const inspection=inspectTenantFrontageLayoutsV1(rawLayouts,context,levels);
 if(!inspection.ok)return fail('invalid-collection',{reason:inspection.issue});
 const selected=selectedEdgeIds.map(edgeId=>inspection.rows.find(r=>r.layout.edgeId===edgeId));
 for(let i=0;i<selected.length;i++){
  const row=selected[i];
  if(!row||row.state!=='concept-valid')return fail('selected-layout-hold',{edgeId:selectedEdgeIds[i],reason:row?.state==='hold'?(row.frameIssue??row.layoutIssue??row.issue):'no-authored-layout'});
 }
 const masters=selected.flatMap(r=>r?.state==='concept-valid'?[r.master]:[]);
 if(masters.length!==selectedEdgeIds.length)return fail('canonical-mismatch');
 const authoredComponentCount=masters.reduce((n,m)=>n+m.elements.length,0);
 if(authoredComponentCount>L.components)return fail('budget-limit',{reason:'authored-components'});
 const edges:TenantFrontageConceptEdge[]=[];let triangles=0,surfaceCount=0,negativeCount=0,omittedUnknownCount=0,maxRoundTripErrorMm=0,maxFloat32ErrorMm=0;
 const used=new Set<TenantFrontageSurface>();
 for(const m of masters){
  const frame=m.frame,edgeId=frame.edgeId;
  if((frame.owner!=='tenant'&&frame.owner!=='shared')||frame.status!=='concept-reference-only')return fail('canonical-mismatch',{edgeId});
  const components:TenantFrontageConceptComponent[]=[],omittedUnknownIds:string[]=[];
  for(const g of m.elements){
   const e=m.layout.elements.find(x=>x.id===g.id);const elementId=g.id;
   if(!e||e.kind!==g.kind)return fail('canonical-mismatch',{edgeId,elementId});
   if(e.kind==='unknown'){omittedUnknownIds.push(e.id);omittedUnknownCount++;continue;}
   if(!g.rect||!e.rect||!g.widthMm||!g.heightMm||!g.areaMm2||g.rect.startStationMm!==e.rect.startStationMm||g.rect.endStationMm!==e.rect.endStationMm||g.rect.bottomFlMm!==e.rect.bottomFlMm||g.rect.topFlMm!==e.rect.topFlMm)return fail('canonical-mismatch',{edgeId,elementId});
   const q=quad(frame,g.rect);if(!q)return fail('precision-hold',{edgeId,elementId});
   maxRoundTripErrorMm=Math.max(maxRoundTripErrorMm,q.inverseError);maxFloat32ErrorMm=Math.max(maxFloat32ErrorMm,q.floatError);
   const base:Base={id:e.id,layoutId:m.layout.id,edgeId,rect:{...g.rect},widthMm:g.widthMm,heightMm:g.heightMm,areaMm2:g.areaMm2,worldCornersM:q.world,float32CornersM:q.gpu,outwardNormal:q.outward,evidenceState:e.evidence.state};
   if(e.kind==='entrance'){components.push({...base,role:'entrance-negative',thicknessMm:0,mesh:null,depthClass:'negative-area'});negativeCount++;continue;}
   const role:TenantFrontageSurface=e.kind==='panel'?(e.panelKind==='glass'?'panel-glass-schematic':'panel-opaque'):e.kind==='sign'?'sign-overlay':'shutter-closed-overlay';
   used.add(role);triangles+=2;surfaceCount++;
   if(triangles>L.triangles||used.size>L.groups)return fail('budget-limit',{edgeId,elementId,reason:'surface-groups-or-triangles'});
   components.push({...base,role,thicknessMm:0,mesh:{indices:q.triangles},depthClass:e.kind==='panel'?'base-panel':'overlay-same-plane',...(e.kind==='security-shutter'?{linkedEntranceId:e.entranceId}:{})});
  }
  edges.push({edgeId,layoutId:m.layout.id,levelId:frame.levelId,owner:frame.owner,frame,status:m.status,reviewIssues:[...m.reviewIssues],components,omittedUnknownIds,partitionAreaMm2:m.partitionAreaMm2,panelAreaMm2:m.panelAreaMm2,entranceAreaMm2:m.entranceAreaMm2,unallocatedAreaMm2:m.unallocatedAreaMm2});
 }
 return {ok:true,master:{profile:TENANT_FRONTAGE_GEOMETRY_PROFILE,scope:'isolated-concept-geometry-only',worldConvention:'X-plan-right/Y-building-up/Z-plan-down/metres',thicknessMm:0,materialScope:'neutral-and-schematic-not-optical',constructionStatus:'unverified',operationStatus:'unverified',supportStatus:'unverified',edges,authoredComponentCount,surfaceCount,negativeCount,omittedUnknownCount,triangles,meshGroups:groups.filter(g=>used.has(g)),maxRoundTripErrorMm,maxFloat32ErrorMm}};
}
