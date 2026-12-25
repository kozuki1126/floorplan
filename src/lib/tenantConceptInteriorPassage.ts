import type {Level,MaterialDefinition,Opening,Point,StoreProject,Wall} from '../types';
import {sanitizeTenantContextV1} from './tenantContextV1';
import {deriveTenantFrontageGeometry} from './tenantFrontageGeometry';
/** Isolated authored interior wall + one explicit negative passage aperture.
 * Does not generate a wall/door from facade rects, unknown landlord geometry,
 * material assumptions or design inference; not a construction/clearance result. */
export const TENANT_INTERIOR_PASSAGE_PROFILE='tenant-concept-interior-passage-reference-v1';
type V=readonly[number,number,number];type G=readonly[number,number];
type Source={project:Pick<StoreProject,'id'|'tenantContext'|'tenantFrontageLayouts'>;levels:readonly Pick<Level,'id'|'height'|'elevation'>[];walls:readonly Wall[];openings:readonly Opening[];materials:readonly MaterialDefinition[]};
export type TenantInteriorPassageInput={source:Source;edgeId:string;frontEntranceId:string;wallId:string;passageId:string};
type Hold='source-hold'|'frontage-hold'|'frontage-closed-or-unknown'|'wall-missing-or-ambiguous'|'unsupported-multiple-interior-walls'|'wall-datum-hold'|'wall-not-strictly-interior'|'landlord-reference-conflict'|'height-reference-conflict'|'passage-hold'|'material-hold'|'precision-hold';
type Solid={role:'left-jamb-wall'|'right-jamb-wall'|'lintel-wall';stationRangeMm:readonly[number,number];flRangeMm:readonly[number,number];worldVerticesM:readonly V[];float32VerticesM:readonly V[];indices:readonly number[];volumeM3:number};
export type TenantInteriorPassageResult={ok:false;reason:Hold}|{ok:true;manifest:{
 profile:typeof TENANT_INTERIOR_PASSAGE_PROFILE;scope:'isolated-authored-wall-and-negative-aperture-only';projectId:string;tenantId:string;levelId:string;frontEdgeId:string;frontLayoutId:string;frontEntranceId:string;wallId:string;passageId:string;
 wallSource:Wall;passageSource:Opening;materialSource:Pick<MaterialDefinition,'id'|'name'|'baseColor'|'roughness'|'metalness'|'opacity'>;
 frontageReference:{widthMm:number;heightMm:number;thickness:'unverified-no-mesh';closedShutterAbsentInAuthoredConcept:true};
 wallFootprintM:readonly Point[];wallLengthMm:number;wallThicknessMm:number;wallHeightMm:number;wallBaseFlMm:0;aperture:{startStationMm:number;endStationMm:number;bottomFlMm:0;topFlMm:number;widthMm:number;heightMm:number;mesh:null};
 solids:readonly Solid[];expectedDraws:3;expectedTriangles:36;materialCount:1;textureCount:0;maxFloat32ErrorMm:number;netWallVolumeM3:number;
 unknownLandlordReferenceIds:readonly string[];omittedFrontageUnknownIds:readonly string[];construction:'unverified';actualMaterial:'unverified';operation:'not-modeled';actualClearOpening:'unverified';actualInteriorVisibility:'unverified';actualSafety:'unverified';unmodeledContext:'all-fixtures-utilities-landlord-volume-and-other-levels';
}};
const fail=(reason:Hold):TenantInteriorPassageResult=>({ok:false,reason});
const GRID=10000; // exact 0.1mm grid, m
const metric=(n:unknown):n is number=>typeof n==='number'&&Number.isFinite(n)&&Math.abs(n)<=1000&&Math.abs(n*GRID-Math.round(n*GRID))<1e-6;
const grid=(n:number)=>Math.round(n*GRID);
const cross=(a:G,b:G,c:G)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
const on=(a:G,b:G,c:G)=>cross(a,b,c)===0&&c[0]>=Math.min(a[0],b[0])&&c[0]<=Math.max(a[0],b[0])&&c[1]>=Math.min(a[1],b[1])&&c[1]<=Math.max(a[1],b[1]);
const opp=(a:number,b:number)=>(a<0&&b>0)||(a>0&&b<0);
const contact=(a:G,b:G,c:G,d:G)=>(opp(cross(a,b,c),cross(a,b,d))&&opp(cross(c,d,a),cross(c,d,b)))||on(a,b,c)||on(a,b,d)||on(c,d,a)||on(c,d,b);
const edges=(p:readonly G[])=>p.map((a,i)=>[a,p[(i+1)%p.length]!]as const);
function inside(q:G,p:readonly G[]){let winding=0;for(const [a,b]of edges(p)){if(on(a,b,q))return false;if(a[1]<=q[1]&&b[1]>q[1]&&cross(a,b,q)>0)winding++;if(a[1]>q[1]&&b[1]<=q[1]&&cross(a,b,q)<0)winding--;}return winding!==0;}
const validColor=(m:MaterialDefinition)=>m.category==='wall'&&/^#[0-9a-fA-F]{6}$/.test(m.baseColor)&&Number.isFinite(m.roughness)&&m.roughness>=0&&m.roughness<=1&&Number.isFinite(m.metalness)&&m.metalness>=0&&m.metalness<=1&&m.opacity===1&&m.baseColorAssetId===undefined&&m.normalAssetId===undefined;
// Corners ordered along local station, wall normal, then up. Construct outward
// triangles; positive Y up; station×normal in X/Z has cross = -Y.
const INDEX=[0,1,2,0,2,3,4,6,5,4,7,6,0,4,5,0,5,1,1,5,6,1,6,2,2,6,7,2,7,3,3,7,4,3,4,0]as const;
/** Deliberately bounded first lane: exactly one authored non-demolished wall on
 * tenant level; axis-aligned, FL0, grid exact; one floor-based passage, no leaf.
 * Unsupported conditions HOLD instead of approximation, trimming or geometry edits. */
export function deriveTenantConceptInteriorPassage(input:TenantInteriorPassageInput):TenantInteriorPassageResult{
 const {source,edgeId,frontEntranceId,wallId,passageId}=input,ctx=sanitizeTenantContextV1(source.project.tenantContext);
 if(!source.project.id||!ctx||ctx.evidence.state!=='reference'||!edgeId||!frontEntranceId||!wallId||!passageId||source.walls.length+source.openings.length>4096)return fail('source-hold');
 const lv=source.levels.filter(l=>l.id===ctx.levelId);if(lv.length!==1||!metric(lv[0]!.height)||lv[0]!.height<=0||!metric(lv[0]!.elevation))return fail('source-hold');const l=lv[0]!;
 const master=deriveTenantFrontageGeometry(ctx,source.levels,source.project.tenantFrontageLayouts,[edgeId]);if(!master.ok)return fail('frontage-hold');
 const f=master.master.edges[0]!,edge=ctx.edges.find(e=>e.id===edgeId),entry=f.components.find(c=>c.id===frontEntranceId);
 if(edge?.evidence.state!=='reference'||!entry||entry.role!=='entrance-negative'||entry.evidenceState!=='reference'||entry.rect.bottomFlMm!==0||f.components.some(c=>c.role==='shutter-closed-overlay'&&c.linkedEntranceId===frontEntranceId))return fail('frontage-closed-or-unknown');
 const found=source.walls.filter(w=>w.id===wallId);if(found.length!==1||found[0]!.levelId!==l.id||found[0]!.phase==='demolish')return fail('wall-missing-or-ambiguous');const w=found[0]!;
 if(source.walls.filter(x=>x.levelId===l.id).length!==1)return fail('unsupported-multiple-interior-walls');
 if(![w.start.x,w.start.y,w.end.x,w.end.y,w.thickness,w.height,w.baseOffset].every(metric)||w.baseOffset!==0||w.thickness<=0||w.height<=0||w.height>l.height||(w.phase!=='new'&&w.phase!=='existing'))return fail('wall-datum-hold');
 const a:G=[grid(w.start.x),grid(w.start.y)],b:G=[grid(w.end.x),grid(w.end.y)],dx=b[0]-a[0],dz=b[1]-a[1],length=Math.abs(dx)+Math.abs(dz),thickness=grid(w.thickness),height=grid(w.height);
 if((dx!==0&&dz!==0)||length<=0||thickness%2!==0)return fail('wall-datum-hold');
 const tx=dx/length,tz=dz/length,nx=-tz,nz=tx;
 const plan=(station:number,normal:number):G=>[a[0]+station*tx+normal*nx,a[1]+station*tz+normal*nz];
 const ring=ctx.vertices.map(p=>[grid(p.x),grid(p.y)]as const);const half=thickness/2,foot=[plan(0,-half),plan(length,-half),plan(length,half),plan(0,half)];
 if(!foot.every(p=>inside(p,ring))||edges(foot).some(([u,v])=>edges(ring).some(([p,q])=>contact(u,v,p,q))))return fail('wall-not-strictly-interior');
 const touchesFoot=(polygon:readonly Point[])=>{const p=polygon.map(q=>[grid(q.x),grid(q.y)]as const);return foot.some(q=>inside(q,p))||p.some(q=>inside(q,foot))||edges(foot).some(([u,v])=>edges(p).some(([a0,b0])=>contact(u,v,a0,b0)));};
 // Conservative source reference conflict even when the fixed reference's
 // vertical extent might clear: no physical non-overlap assertion.
 if(ctx.fixedReferences.some(r=>touchesFoot(r.polygon)))return fail('landlord-reference-conflict');
 if(ctx.heightLimits.some(r=>touchesFoot(r.polygon)&&(r.evidence.state==='unknown'||r.maxFlM===null||r.maxFlM<w.height)))return fail('height-reference-conflict');
 const openings=source.openings.filter(o=>o.hostWallId===wallId),selected=source.openings.filter(o=>o.id===passageId);
 if(openings.length!==1||selected.length!==1||selected[0]!==openings[0])return fail('passage-hold');const o=selected[0]!;
 if(o.kind!=='passage'||o.operation!=='none'||o.sillHeight!==0||![o.offset,o.width,o.height,o.sillHeight].every(metric)||o.width<=0||o.height<=0)return fail('passage-hold');
 const ow=grid(o.width),oh=grid(o.height),left=grid(o.offset)-ow/2,right=left+ow;if(ow%2!==0||left<=0||right>=length||oh>=height)return fail('passage-hold');
 const materials=source.materials.filter(m=>m.id===w.materialId);if(!w.materialId||materials.length!==1||!validColor(materials[0]!))return fail('material-hold');const m=materials[0]!;
 let maxError=0;
 function box(role:Solid['role'],lo:number,hi:number,bottom:number,top:number):Solid{
  const p=[plan(lo,-half),plan(hi,-half),plan(hi,half),plan(lo,half)];
  const world=[...p.map(q=>[q[0]/GRID,l.elevation+bottom/GRID,q[1]/GRID]as const),...p.map(q=>[q[0]/GRID,l.elevation+top/GRID,q[1]/GRID]as const)];
  const gpu=world.map(q=>q.map(Math.fround)as unknown as V);for(let i=0;i<world.length;i++)maxError=Math.max(maxError,Math.hypot(...world[i]!.map((v,j)=>v-gpu[i]![j]!))*1000);
  return {role,stationRangeMm:[lo/10,hi/10],flRangeMm:[bottom/10,top/10],worldVerticesM:world,float32VerticesM:gpu,indices:[...INDEX],volumeM3:(hi-lo)*(top-bottom)*thickness/(GRID**3)};
 }
 const solids=[box('left-jamb-wall',0,left,0,height),box('right-jamb-wall',right,length,0,height),box('lintel-wall',left,right,oh,height)];
 if(!Number.isFinite(maxError)||maxError>.1||solids.some(p=>new Set(p.float32VerticesM.map(v=>v.join(','))).size!==8))return fail('precision-hold');
 const volume=(length*height-ow*oh)*thickness/(GRID**3);if(Math.abs(solids.reduce((sum,p)=>sum+p.volumeM3,0)-volume)>1e-9)return fail('precision-hold');
 return {ok:true,manifest:{profile:TENANT_INTERIOR_PASSAGE_PROFILE,scope:'isolated-authored-wall-and-negative-aperture-only',projectId:source.project.id,tenantId:ctx.id,levelId:l.id,frontEdgeId:edgeId,frontLayoutId:f.layoutId,frontEntranceId,wallId,passageId,wallSource:{...w,start:{...w.start},end:{...w.end}},passageSource:{...o},materialSource:{id:m.id,name:m.name,baseColor:m.baseColor,roughness:m.roughness,metalness:m.metalness,opacity:m.opacity},
 frontageReference:{widthMm:entry.widthMm,heightMm:entry.heightMm,thickness:'unverified-no-mesh',closedShutterAbsentInAuthoredConcept:true},wallFootprintM:foot.map(q=>({x:q[0]/GRID,y:q[1]/GRID})),wallLengthMm:length/10,wallThicknessMm:thickness/10,wallHeightMm:height/10,wallBaseFlMm:0,aperture:{startStationMm:left/10,endStationMm:right/10,bottomFlMm:0,topFlMm:oh/10,widthMm:ow/10,heightMm:oh/10,mesh:null},solids,expectedDraws:3,expectedTriangles:36,materialCount:1,textureCount:0,maxFloat32ErrorMm:maxError,netWallVolumeM3:volume,
 unknownLandlordReferenceIds:ctx.fixedReferences.filter(x=>x.evidence.state==='unknown'||x.bottomFlM===null||x.topFlM===null).map(x=>x.id),omittedFrontageUnknownIds:[...f.omittedUnknownIds],construction:'unverified',actualMaterial:'unverified',operation:'not-modeled',actualClearOpening:'unverified',actualInteriorVisibility:'unverified',actualSafety:'unverified',unmodeledContext:'all-fixtures-utilities-landlord-volume-and-other-levels'}};
}
