import type {Point,TenantFrontageRectMm,Wall,Opening,MaterialDefinition} from '../types';
import {sanitizeTenantContextV1} from './tenantContextV1';
import {deriveTenantFrontageGeometry,type TenantFrontageGeometryMaster} from './tenantFrontageGeometry';
import {projectTenantFrontagePlan,type TenantFrontageFrame} from './tenantFrontageFrame';
import {deriveTenantDepthConceptAdmission,type TenantDepthConceptSelection} from './tenantDepthConceptAdmission';
import {deriveTenantDepthAuthoredCeilingAdmission,type TenantDepthAuthoredCeilingSource} from './tenantDepthAuthoredCeilingAdmission';
import {tenantFixturePolygonRelation} from './tenantDepthFixtureAdmission';

export type TenantEntranceRevealChoice={frontWallId:string;frontOpeningId:string;ceilingId?:string};
type V=readonly[number,number,number];
type Q=readonly[number,number,number,number]; // station lo/hi, FL low/high, 0.1mm integer
type G=readonly[number,number];
const GRID=10000,mmGrid=10;
const q=(m:number)=>Math.round(m*GRID);
const metric=(m:number)=>Number.isFinite(m)&&Math.abs(m)<=1000&&Math.abs(m*GRID-q(m))<1e-6;
const qmm=(n:number)=>Math.round(n*mmGrid);
const metricMm=(n:number)=>Number.isFinite(n)&&Math.abs(n)<=1e6&&Math.abs(n*mmGrid-qmm(n))<1e-5;
const area=(r:Q)=>BigInt(r[1]-r[0])*BigInt(r[3]-r[2]);
const clip=(a:Q,b:Q):Q|null=>{const r=[Math.max(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[2],b[2]),Math.min(a[3],b[3])]as const;return r[1]>r[0]&&r[3]>r[2]?r:null;};
const rectQ=(r:TenantFrontageRectMm):Q|null=>[r.startStationMm,r.endStationMm,r.bottomFlMm,r.topFlMm].every(metricMm)&&r.endStationMm>r.startStationMm&&r.topFlMm>r.bottomFlMm?[qmm(r.startStationMm),qmm(r.endStationMm),qmm(r.bottomFlMm),qmm(r.topFlMm)]:null;
function opaqueCoverage(r:Q,opaque:readonly Q[]){
 const pieces=opaque.flatMap(p=>{const c=clip(r,p);return c?[c]:[];});
 return pieces.every((a,i)=>pieces.slice(i+1).every(b=>!clip(a,b)))&&pieces.reduce((n,a)=>n+area(a),0n)===area(r);
}
function project(frame:TenantFrontageFrame,p:Point):G|null{
 if(!metric(p.x)||!metric(p.y))return null;
 const v=projectTenantFrontagePlan(frame,p);if(!v||![v.stationMm,v.normalMm].every(metricMm))return null;
 return [qmm(v.stationMm),qmm(v.normalMm)];
}
function rectangleInFrame(frame:TenantFrontageFrame,p:readonly Point[]){
 if(p.length!==4)return null;
 const v=p.map(x=>project(frame,x));if(v.some(x=>!x))return null;
 const g=v as G[],xs=g.map(x=>x[0]),ys=g.map(x=>x[1]),lo=Math.min(...xs),hi=Math.max(...xs),nl=Math.min(...ys),nh=Math.max(...ys);
 if(hi<=lo||nh<=nl||new Set(g.map(x=>x.join(','))).size!==4||g.some(x=>!([lo,hi].includes(x[0])&&[nl,nh].includes(x[1]))))return null;
 // Canonical polygon sanitization rejects crossing rings; all sides must
 // also be rectangular edge-adjacent, not a diagonal-order point set.
 if(g.some((x,i)=>{const y=g[(i+1)%g.length]!;return (x[0]===y[0])===(x[1]===y[1]);}))return null;
 return {lo,hi,nl,nh};
}
const validMaterial=(m:MaterialDefinition)=>m.category==='wall'&&!!m.name&&/^#[0-9a-fA-F]{6}$/.test(m.baseColor)&&Number.isFinite(m.roughness)&&m.roughness>=0&&m.roughness<=1&&Number.isFinite(m.metalness)&&m.metalness>=0&&m.metalness<=1&&m.opacity===1&&m.baseColorAssetId===undefined&&m.normalAssetId===undefined;
const wallCopy=(w:Wall)=>Object.freeze({...w,start:Object.freeze({...w.start}),end:Object.freeze({...w.end})});
const openingCopy=(o:Opening)=>Object.freeze({...o});
const BOX=[0,1,2,0,2,3,4,6,5,4,7,6,0,4,5,0,5,1,1,5,6,1,6,2,2,6,7,2,7,3,3,7,4,3,4,0]as const;
/** First M11 lane: exactly one front-boundary centerline host and one interior
 * host, one floor negative passage each. Explicit rectangular known common /
 * tenant context, no fixtures, optional exact existing M10 ceiling. Full source
 * is checked before read-only base projection; old M7 full source still HOLD.
 * No physical installation/door operation/approval or normal route claim. */
export function deriveTenantDepthEntranceRevealAdmission(source:TenantDepthAuthoredCeilingSource,master:TenantFrontageGeometryMaster,selection:TenantDepthConceptSelection,aspect:number,choice:TenantEntranceRevealChoice){
 const hold=(reason:string)=>({ok:false as const,reason});
 if(!choice.frontWallId||!choice.frontOpeningId||choice.frontWallId===selection.wallId||choice.frontOpeningId===selection.passageId||master.edges.length!==1||source.walls.length+source.openings.length>4096||[source.fixtures.length,source.ceilings.length,source.obstacles.length,source.materials.length].some(n=>n>4096))return hold('reveal-explicit-source-hold');
 const ctx=sanitizeTenantContextV1(source.project.tenantContext);if(!ctx||ctx.evidence.state!=='reference')return hold('reveal-context-hold');
 const levels=source.levels.filter(l=>l.id===ctx.levelId);if(levels.length!==1||![levels[0]!.elevation,levels[0]!.height].every(metric)||levels[0]!.height<=0)return hold('reveal-level-hold');
 const l=levels[0]!,edgeId=master.edges[0]!.edgeId,fresh=deriveTenantFrontageGeometry(ctx,source.levels,source.project.tenantFrontageLayouts,[edgeId]);
 if(!fresh.ok||JSON.stringify(fresh.master)!==JSON.stringify(master))return hold('reveal-stale-master-hold');
 const e=fresh.master.edges[0]!,edge=ctx.edges.find(x=>x.id===edgeId),frame=e.frame;
 if(edge?.role!=='mall-front'||edge.evidence.state!=='reference'||edge.owner!=='tenant'&&edge.owner!=='shared'||![frame.start.x,frame.start.y,frame.end.x,frame.end.y].every(metric)||![frame.tangent.x,frame.tangent.y,frame.outwardNormal.x,frame.outwardNormal.y].every(n=>[-1,0,1].includes(n))||!metricMm(frame.lengthMmExact))return hold('reveal-edge-axis-owner-hold');
 const determinant=frame.tangent.x*frame.outwardNormal.y-frame.tangent.y*frame.outwardNormal.x;if(Math.abs(determinant)!==1)return hold('reveal-edge-axis-owner-hold');
 const common=ctx.commonAreas.filter(c=>c.id===selection.commonAreaId);
 if(common.length!==1||common[0]!.evidence.state!=='reference')return hold('reveal-common-reference-hold');
 const tr=rectangleInFrame(frame,ctx.vertices),cr=rectangleInFrame(frame,common[0]!.polygon),length=qmm(frame.lengthMmExact);
 if(!tr||!cr||tr.lo!==0||tr.hi!==length||tr.nh!==0||tr.nl>=0||cr.lo!==0||cr.hi!==length||cr.nl!==0||cr.nh<=0)return hold('reveal-shared-rectangles-hold');
 const current=source.walls.filter(w=>w.levelId===ctx.levelId),front=source.walls.filter(w=>w.id===choice.frontWallId),inner=source.walls.filter(w=>w.id===selection.wallId);
 if(current.length!==2||front.length!==1||inner.length!==1||front[0]!.levelId!==l.id||inner[0]!.levelId!==l.id||current.some(w=>w!==front[0]&&w!==inner[0]))return hold('reveal-two-authored-walls-hold');
 if(source.openings.some(o=>source.walls.filter(w=>w.id===o.hostWallId).length!==1))return hold('reveal-opening-host-unknown-hold');
 const wall=front[0]!,open=source.openings.filter(o=>o.hostWallId===wall.id),allSelected=source.openings.filter(o=>o.id===choice.frontOpeningId),insideOpen=source.openings.filter(o=>o.hostWallId===inner[0]!.id);
 if(open.length!==1||allSelected.length!==1||open[0]!==allSelected[0]||insideOpen.length!==1||insideOpen[0]!.id!==selection.passageId)return hold('reveal-two-exact-openings-hold');
 const o=open[0]!;
 if(wall.phase!=='new'&&wall.phase!=='existing'||!wall.name||![wall.thickness,wall.height,wall.baseOffset].every(metric)||wall.baseOffset!==0||wall.height<=0||q(wall.height)>q(l.height)||wall.thickness<=0||wall.thickness>2)return hold('reveal-wall-fl-thickness-hold');
 const a=project(frame,wall.start),b=project(frame,wall.end);if(!a||!b||a[1]!==0||b[1]!==0||a[0]===b[0])return hold('reveal-wall-centerline-hold');
 const lo=Math.min(a[0],b[0]),hi=Math.max(a[0],b[0]),thickness=q(wall.thickness),height=q(wall.height),half=thickness/2;
 if(lo<=0||hi>=length||!Number.isInteger(half)||half<=0||-half<=tr.nl||half>=cr.nh)return hold('reveal-wall-half-footprint-hold');
 if(o.kind!=='passage'||o.operation!=='none'||o.sillHeight!==0||![o.offset,o.width,o.height,o.sillHeight].every(metric)||o.width<=0||o.height<=0||o.leafCount!==undefined||o.opensToward!==undefined)return hold('reveal-passive-opening-hold');
 const ow=q(o.width),oh=q(o.height),center=a[0]+Math.sign(b[0]-a[0])*q(o.offset),left=center-ow/2,right=center+ow/2;
 if(!Number.isInteger(left)||left<=lo||right>=hi||oh>=height)return hold('reveal-jamb-lintel-positive-hold');
 const entry=e.components.filter(c=>c.id===selection.frontEntranceId);
 if(entry.length!==1||entry[0]!.role!=='entrance-negative'||entry[0]!.evidenceState!=='reference'||JSON.stringify(rectQ(entry[0]!.rect))!==JSON.stringify([left,right,0,oh]))return hold('reveal-opening-frontage-rect-mismatch');
 const layouts=source.project.tenantFrontageLayouts?.filter(x=>x.id===e.layoutId&&x.edgeId===edgeId)??[];
 if(layouts.length!==1||layouts[0]!.evidence.state!=='reference')return hold('reveal-source-layout-hold');
 const cells:readonly Q[]=[[lo,left,0,height],[right,hi,0,height],[left,right,oh,height]];
 const opaque:Q[]=[];
 for(const component of layouts[0]!.elements){
  if(!component.rect){return hold('reveal-unknown-frontage-location-hold');}
  const r=rectQ(component.rect);if(!r)return hold('reveal-component-grid-hold');
  if(component.kind==='panel'&&component.panelKind==='opaque'&&component.evidence.state==='reference')opaque.push(r);
  else if(cells.some(c=>!!clip(c,r)))return hold('reveal-opaque-partition-conflict');
 }
 if(!cells.every(c=>opaqueCoverage(c,opaque)))return hold('reveal-opaque-coverage-hold');
 if(e.components.some(c=>c.role==='shutter-closed-overlay'&&c.linkedEntranceId===selection.frontEntranceId))return hold('reveal-closed-front-hold');
 const materials=source.materials.filter(m=>m.id===wall.materialId);if(!wall.materialId||materials.length!==1||!validMaterial(materials[0]!))return hold('reveal-wall-material-hold');const material=materials[0]!;
 const sx=q(frame.start.x),sz=q(frame.start.y),tx=frame.tangent.x,tz=frame.tangent.y,nx=frame.outwardNormal.x,nz=frame.outwardNormal.y,datum=q(l.elevation);
 const plan=(s:number,n:number):Point=>({x:(sx+tx*s+nx*n)/GRID,y:(sz+tz*s+nz*n)/GRID});
 const footprint=[plan(lo,-half),plan(hi,-half),plan(hi,half),plan(lo,half)];
 if(ctx.fixedReferences.some(r=>!tenantFixturePolygonRelation(footprint,r.polygon,'strict-disjoint')))return hold('reveal-landlord-fixed-volume-hold');
 for(const h of ctx.heightLimits)if(!tenantFixturePolygonRelation(footprint,h.polygon,'strict-disjoint')&&(h.evidence.state!=='reference'||h.maxFlM===null||!metric(h.maxFlM)||height>=q(h.maxFlM)))return hold('reveal-height-reference-hold');
 for(const u of ctx.utilityHandoffs){
  if(!u.location||!metric(u.location.flM))return hold('reveal-utility-location-hold');const pos=project(frame,u.location);if(!pos)return hold('reveal-utility-location-hold');
  if(pos[0]>=lo&&pos[0]<=hi&&pos[1]>=-half&&pos[1]<=half&&(u.evidence.state!=='reference'||q(u.location.flM)>=0&&q(u.location.flM)<=height))return hold('reveal-utility-reference-hold');
 }
 for(const o of source.obstacles.filter(o=>o.levelId===l.id)){
  if(![o.x,o.y,o.width,o.depth].every(metric)||o.width<=0||o.depth<=0||!tenantFixturePolygonRelation(footprint,[{x:o.x,y:o.y},{x:o.x+o.width,y:o.y},{x:o.x+o.width,y:o.y+o.depth},{x:o.x,y:o.y+o.depth}],'strict-disjoint'))return hold('reveal-obstacle-hold');
 }
 if(source.fixtures.some(f=>f.levelId===l.id))return hold('reveal-empty-fixture-scope-hold');
 // Read-only source projection only after full perimeter host and openings
 // are proved. The original M7/M10 functions are not changed. No arbitrary
 // omission of any other wall/opening or persisting this projection.
 const baseSource:TenantDepthAuthoredCeilingSource={...source,walls:source.walls.filter(w=>w.id!==wall.id),openings:source.openings.filter(x=>x.id!==o.id)};
 if(source.walls.length-baseSource.walls.length!==1||source.openings.length-baseSource.openings.length!==1)return hold('reveal-base-projection-hold');
 const depth=deriveTenantDepthConceptAdmission(baseSource,master,selection,aspect);
 if(!depth.ok)return hold('reveal-base-'+depth.reason);
 if(!tenantFixturePolygonRelation(footprint,depth.interior.wallFootprintM,'strict-disjoint'))return hold('reveal-interior-wall-conflict');
 const ceilings=source.ceilings.filter(c=>c.levelId===l.id);
 const ceiling=choice.ceilingId?deriveTenantDepthAuthoredCeilingAdmission(baseSource,master,selection,aspect,{ceilingId:choice.ceilingId,fixtureIds:[]}):null;
 if(ceilings.length===0?!!choice.ceilingId:!ceiling?.ok)return hold('reveal-ceiling-explicit-source-hold');
 if(ceiling?.ok&&!tenantFixturePolygonRelation(footprint,ceiling.manifest.footprintM,'strict-disjoint'))return hold('reveal-ceiling-wall-conflict');
 const indices=Object.freeze(determinant===1?[...BOX]:BOX.flatMap((_,i)=>i%3===0?[BOX[i]!,BOX[i+2]!,BOX[i+1]!]:[]));
 const roles=['front-wall-station-start-jamb','front-wall-station-end-jamb','front-wall-lintel']as const;
 let maxError=0;
 const solids=cells.map((r,i)=>{
  const corners=[plan(r[0],-half),plan(r[1],-half),plan(r[1],half),plan(r[0],half)];
  const world:V[]=[...corners.map(p=>[p.x,(datum+r[2])/GRID,p.y] as const),...corners.map(p=>[p.x,(datum+r[3])/GRID,p.y]as const)];
  const float32=world.map(p=>Object.freeze(p.map(Math.fround)as unknown as V));
  for(let j=0;j<8;j++)maxError=Math.max(maxError,Math.hypot(...world[j]!.map((n,k)=>n-float32[j]![k]!))*1000);
  return Object.freeze({role:roles[i]!,stationRangeMm:Object.freeze([r[0]/10,r[1]/10]),flRangeMm:Object.freeze([r[2]/10,r[3]/10]),worldVerticesM:Object.freeze(world.map(p=>Object.freeze(p))),float32VerticesM:Object.freeze(float32),indices,volumeM3:Number(area(r)*BigInt(thickness))/(GRID**3)});
 });
 const volume=Number((BigInt(hi-lo)*BigInt(height)-BigInt(ow)*BigInt(oh))*BigInt(thickness))/(GRID**3);
 if(maxError>.1||!Number.isFinite(maxError)||solids.some(s=>new Set(s.float32VerticesM.map(v=>v.join(','))).size!==8)||Math.abs(solids.reduce((n,s)=>n+s.volumeM3,0)-volume)>1e-9)return hold('reveal-geometry-precision-hold');
 const manifest=Object.freeze({scope:'one-authored-front-wall-negative-passage-reference-only' as const,edgeId,layoutId:e.layoutId,levelId:l.id,owner:edge.owner,frontWallId:wall.id,frontOpeningId:o.id,interiorWallId:selection.wallId,interiorOpeningId:selection.passageId,
  wallSource:wallCopy(wall),openingSource:openingCopy(o),materialSource:Object.freeze({id:material.id,name:material.name,baseColor:material.baseColor,roughness:material.roughness,metalness:material.metalness,scope:'design-color-only-not-optical-pbr' as const}),
  wallStationMm:Object.freeze([lo/10,hi/10]),normalFacesMm:Object.freeze([-half/10,half/10]),wallThicknessMm:thickness/10,wallHeightMm:height/10,levelDatumMm:datum/10,wallFootprintM:Object.freeze(footprint.map(p=>Object.freeze(p))),
  aperture:Object.freeze({stationStartMm:left/10,stationEndMm:right/10,widthMm:ow/10,heightMm:oh/10,sillMm:0,depthMm:thickness/10,mesh:null}),netVolumeM3:volume,solids:Object.freeze(solids),
  ceiling:ceiling?.ok?ceiling.manifest:null,expectedDraws:3,expectedTriangles:36,expectedTextures:0,materialCount:1,maxFloat32ErrorMm:maxError,
  unverified:['leaseOrLandlordApproval','accessibleOrActualDoorClearOpening','installationAndSupport','materialOptics','lighting','services','fireSafety','operation'] as const});
 return {ok:true as const,manifest,depth,baseSource};
}
export type TenantDepthEntranceRevealAdmission=Extract<ReturnType<typeof deriveTenantDepthEntranceRevealAdmission>,{ok:true}>;
