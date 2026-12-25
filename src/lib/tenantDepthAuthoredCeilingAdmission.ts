import type {Ceiling,Point} from '../types';
import {sanitizeTenantContextV1} from './tenantContextV1';
import {deriveTenantDepthConceptAdmission,type TenantDepthConceptSelection} from './tenantDepthConceptAdmission';
import {tenantFixturePolygonRelation} from './tenantDepthFixtureAdmission';
import {deriveTenantDepthRosterAdmission,type TenantDepthRosterSource} from './tenantDepthFixtureRosterAdmission';
import type {TenantFrontageGeometryMaster} from './tenantFrontageGeometry';

export type TenantDepthAuthoredCeilingSource=TenantDepthRosterSource&{ceilings:readonly Ceiling[]};
export type TenantDepthAuthoredCeilingChoice={ceilingId:string;fixtureIds:readonly string[]};
type V=readonly [number,number,number];
const GRID=10000;
const q=(x:number)=>Math.round(x*GRID);
const metric=(x:number)=>Number.isFinite(x)&&Math.abs(x)<=1000&&Math.abs(x*GRID-q(x))<1e-6;
const exact=(x:number)=>q(x)/GRID;
const mm=(x:number)=>q(x)/10;
const rect=(x:number,z:number,w:number,d:number):Point[]=>[{x,y:z},{x:exact(x+w),y:z},{x:exact(x+w),y:exact(z+d)},{x,y:exact(z+d)}];
const inside=(n:number)=>Number.isFinite(n)&&n>=0&&n<=1;
const separated=(a:number,b:number,c:number,d:number)=>q(b)<q(c)||q(d)<q(a);
/** Rectangular source only, 8 corners and 12 outward-wound triangles.
 * Y is absolute in the concept scene; the authored ceiling.elevation is
 * underside FL. No inferred support, actual material, ceiling heights or lights. */
export const TENANT_CEILING_TRIANGLES=Object.freeze([0,1,2,0,2,3,4,6,5,4,7,6,0,4,5,0,5,1,1,5,6,1,6,2,2,6,7,2,7,3,3,7,4,3,4,0]);
export function deriveTenantDepthAuthoredCeilingAdmission(source:TenantDepthAuthoredCeilingSource,master:TenantFrontageGeometryMaster,selection:TenantDepthConceptSelection,aspect:number,choice:TenantDepthAuthoredCeilingChoice){
 const hold=(reason:string)=>({ok:false as const,reason});
 if(!choice.ceilingId||[source.ceilings.length,source.fixtures.length,source.obstacles.length,source.materials.length].some(n=>n>4096))return hold('ceiling-source-hold');
 const depth=deriveTenantDepthConceptAdmission(source,master,selection,aspect);
 if(!depth.ok)return hold('ceiling-depth-'+depth.reason);
 const ctx=sanitizeTenantContextV1(source.project.tenantContext);if(!ctx)return hold('ceiling-context-hold');
 const levels=source.levels.filter(l=>l.id===ctx.levelId);if(levels.length!==1||![levels[0]!.height,levels[0]!.elevation].every(metric)||levels[0]!.height<=0||levels[0]!.elevation!==depth.floor.floorHeightM)return hold('ceiling-level-hold');
 const level=levels[0]!,same=source.ceilings.filter(c=>c.levelId===ctx.levelId),matches=source.ceilings.filter(c=>c.id===choice.ceilingId);
 if(same.length!==1||matches.length!==1||same[0]!==matches[0])return hold('ceiling-one-current-level-hold');
 const c=matches[0]!;
 if(c.polygon!==undefined||!c.name||![c.x,c.y,c.width,c.depth,c.elevation,c.thickness].every(metric)||c.width<.001||c.depth<.001||c.width>60||c.depth>60||c.elevation<=0||c.thickness<.005||c.thickness>2||q(c.elevation)+q(c.thickness)>q(level.height))return hold('ceiling-authored-rect-fl-hold');
 const materials=source.materials.filter(m=>m.id===c.materialId),m=materials[0];
 if(!c.materialId||materials.length!==1||!m||!m.name||m.category!=='ceiling'||!/^#[0-9a-fA-F]{6}$/.test(m.baseColor)||m.opacity!==1||!inside(m.roughness)||!inside(m.metalness)||!Number.isFinite(m.textureScale)||m.textureScale<=0||m.baseColorAssetId!==undefined||m.normalAssetId!==undefined)return hold('ceiling-explicit-opaque-design-material-hold');
 const footprint=rect(c.x,c.y,c.width,c.depth),limit=exact(c.elevation+c.thickness);
 if(!tenantFixturePolygonRelation(footprint,depth.floor.sourcePolygonM,'strict-inside'))return hold('ceiling-tenant-boundary-hold');
 if(!tenantFixturePolygonRelation(footprint,depth.floor.sourceCommonPolygonM,'strict-disjoint')||!tenantFixturePolygonRelation(footprint,depth.interior.wallFootprintM,'strict-disjoint'))return hold('ceiling-common-or-wall-hold');
 for(const f of ctx.fixedReferences){
  if(tenantFixturePolygonRelation(footprint,f.polygon,'strict-disjoint'))continue;
  if(f.evidence.state!=='reference'||f.bottomFlM===null||f.topFlM===null||!metric(f.bottomFlM)||!metric(f.topFlM)||!separated(c.elevation,limit,f.bottomFlM,f.topFlM))return hold('ceiling-landlord-fixed-volume-hold');
 }
 for(const h of ctx.heightLimits)if(!tenantFixturePolygonRelation(footprint,h.polygon,'strict-disjoint')&&(h.evidence.state!=='reference'||h.maxFlM===null||!metric(h.maxFlM)||q(limit)>=q(h.maxFlM)))return hold('ceiling-height-reference-hold');
 // Utility handoff is a point datum, not a pipe volume. Reject unknown
 // location and applicable point in the proposed slab; never infer its route.
 for(const u of ctx.utilityHandoffs){
  if(!u.location||![u.location.x,u.location.y,u.location.flM].every(metric))return hold('ceiling-utility-location-hold');
  const p=u.location;
  if(q(p.x)>=q(c.x)&&q(p.x)<=q(c.x+c.width)&&q(p.y)>=q(c.y)&&q(p.y)<=q(c.y+c.depth)&&(u.evidence.state!=='reference'||q(p.flM)>=q(c.elevation)&&q(p.flM)<=q(limit)))return hold('ceiling-utility-reference-hold');
 }
 for(const o of source.obstacles.filter(o=>o.levelId===ctx.levelId))if(![o.x,o.y,o.width,o.depth].every(metric)||o.width<=0||o.depth<=0||!tenantFixturePolygonRelation(footprint,rect(o.x,o.y,o.width,o.depth),'strict-disjoint'))return hold('ceiling-obstacle-hold');
 const current=source.fixtures.filter(f=>f.levelId===ctx.levelId);
 const roster=choice.fixtureIds.length===2?deriveTenantDepthRosterAdmission(source,master,selection,aspect,choice.fixtureIds):null;
 if(current.length===0?choice.fixtureIds.length!==0:!roster?.ok)return hold('ceiling-pair-or-empty-source-hold');
 const members=roster?.ok?roster.manifest.roster:[];
 for(const f of members)if(!tenantFixturePolygonRelation(footprint,f.footprintM,'strict-disjoint')&&!separated(c.elevation,limit,0,f.dimensionsMm[2]/1000))return hold('ceiling-fixture-volume-hold');
 const low=exact(level.elevation+c.elevation),high=exact(level.elevation+limit),x=exact(c.x+c.width),z=exact(c.y+c.depth);
 const verts:V[]=[[c.x,low,c.y],[x,low,c.y],[x,low,z],[c.x,low,z],[c.x,high,c.y],[x,high,c.y],[x,high,z],[c.x,high,z]];
 const float32VerticesM=verts.map(v=>Object.freeze(v.map(Math.fround) as unknown as V)),maxVertexErrorMm=Math.max(...verts.flatMap((v,i)=>v.map((n,k)=>Math.abs(n-float32VerticesM[i]![k]!)*1000)));
 if(!Number.isFinite(maxVertexErrorMm)||maxVertexErrorMm>.05||new Set(float32VerticesM.map(v=>v.join(','))).size!==8)return hold('ceiling-float32-precision-hold');
 const manifest=Object.freeze({scope:'authored-rect-ceiling-reference-only' as const,ceilingId:c.id,name:c.name,levelId:level.id,edgeId:master.edges[0]!.edgeId,role:'tenant-authored-ceiling-reference:'+c.id,source:Object.freeze({xMm:mm(c.x),zMm:mm(c.y),widthMm:mm(c.width),depthMm:mm(c.depth),undersideFlMm:mm(c.elevation),topFlMm:mm(limit),thicknessMm:mm(c.thickness),levelDatumMm:mm(level.elevation)}),
  footprintAreaM2:q(c.width)*q(c.depth)/(GRID*GRID),footprintM:Object.freeze(footprint.map(v=>Object.freeze(v))),absoluteY:Object.freeze([low,high] as const),worldVerticesM:Object.freeze(verts.map(v=>Object.freeze(v))),float32VerticesM:Object.freeze(float32VerticesM),indices:TENANT_CEILING_TRIANGLES,
  material:Object.freeze({id:m.id,name:m.name,category:m.category,baseColor:m.baseColor,roughness:m.roughness,metalness:m.metalness,opacity:m.opacity,textureScale:m.textureScale,scope:'source-design-color-only-not-pbr-or-actual-finish' as const}),
  roster:roster?.ok?roster.manifest:null,expectedDraws:1,expectedTriangles:12,expectedTextures:0,maxVertexErrorMm,
  unverified:['installedCeiling','supportAndFixings','servicesAndLighting','materialOptics','usableHeightCode','fireAndEgress','unknownReferenceVolumes'] as const});
 return {ok:true as const,depth,manifest};
}
export type TenantDepthAuthoredCeilingAdmission=Extract<ReturnType<typeof deriveTenantDepthAuthoredCeilingAdmission>,{ok:true}>;
