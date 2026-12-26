import type {StoreProject,Level,Wall,Opening,MaterialDefinition,Point} from '../types';
import {sanitizeTenantContextV1} from './tenantContextV1';
import {deriveTenantFrontageFrame} from './tenantFrontageFrame';
import {normalizeProjectFootprintV4} from './projectFootprintV4';
import {tenantFixturePolygonRelation} from './tenantDepthFixtureAdmission';

/** Independent authored wall design reference. No normal renderer/export/persistence hook.
 * Tenant lease edge is not inferred to be the building exterior shell.
 * 1 integer tick = 0.1mm. Unknown/ambiguous unsupported construction is HOLD. */
export const REGISTERED_WALL_DESIGN_REFERENCE='registered-wall-design-dimension-reference-v1';
export type RegisteredWallDesignSource={project:StoreProject;levels:readonly Level[];walls:readonly Wall[];openings:readonly Opening[];materials:readonly MaterialDefinition[]};
export type RegisteredWallDesignChoice={projectId:string;tenantId:string;levelId:string;edgeId:string;commonAreaId:string;wallId:string;selectedOpeningId?:string;sourceSnapshot:string};
type V=readonly [number,number,number];
type Rect=readonly [number,number,number,number];
type Face={id:string;cellId:string;localTicks:readonly V[];worldVerticesM:readonly V[]};
const hold=(reason:string)=>({ok:false as const,reason});
const GRID=10000;
const q=(n:number):number|null=>Number.isFinite(n)&&Math.abs(n)<=2000&&Math.abs(n*GRID-Math.round(n*GRID))<=1e-6?Math.round(n*GRID):null;
const ints=(xs:readonly (number|null)[]):xs is number[]=>xs.every(x=>x!==null);
const unique=(xs:readonly string[])=>xs.every(x=>typeof x==='string'&&x.length>0)&&new Set(xs).size===xs.length;
const coord=(p:Point):[number,number]|null=>{const x=q(p.x),y=q(p.y);return x===null||y===null?null:[x,y]};
const sorted=(x:number[])=>[...new Set(x)].sort((a,b)=>a-b);
const bigArea=(r:Rect)=>BigInt(r[1]-r[0])*BigInt(r[3]-r[2]);
const hit=(a:Rect,b:Rect)=>Math.min(a[1],b[1])>Math.max(a[0],b[0])&&Math.min(a[3],b[3])>Math.max(a[2],b[2]);
const determinant=(a:V,b:V,c:V)=>BigInt(a[0])*(BigInt(b[1])*BigInt(c[2])-BigInt(b[2])*BigInt(c[1]))-BigInt(a[1])*(BigInt(b[0])*BigInt(c[2])-BigInt(b[2])*BigInt(c[0]))+BigInt(a[2])*(BigInt(b[0])*BigInt(c[1])-BigInt(b[1])*BigInt(c[0]));
const axis=(a:[number,number],b:[number,number]):{length:number;tx:number;ty:number}|null=>{
 const dx=b[0]-a[0],dy=b[1]-a[1];if((dx===0)===(dy===0))return null;
 const length=Math.abs(dx)+Math.abs(dy);return {length,tx:dx/length,ty:dy/length};
};
const materialOk=(m:MaterialDefinition)=>m.category==='wall'&&m.opacity===1&&/^#[0-9a-f]{6}$/i.test(m.baseColor)&&Number.isFinite(m.roughness)&&m.roughness>=0&&m.roughness<=1&&Number.isFinite(m.metalness)&&m.metalness>=0&&m.metalness<=1&&Number.isFinite(m.textureScale)&&m.textureScale>0&&!m.baseColorAssetId&&!m.normalAssetId;
export function registeredWallDesignSnapshot(source:RegisteredWallDesignSource):string{return JSON.stringify(source);}
function supportPolygon(w:Wall):Point[]|null{
 const a=coord(w.start),b=coord(w.end),t=q(w.thickness);if(!a||!b||t===null||t<=0||t%2!==0)return null;
 const d=axis(a,b);if(!d)return null;const nx=-d.ty,ny=d.tx,h=t/2;
 return [[0,-h],[d.length,-h],[d.length,h],[0,h]].map(([s,n])=>({x:(a[0]+d.tx*s!+nx*n!)/GRID,y:(a[1]+d.ty*s!+ny*n!)/GRID}));
}
/** Explicit selected current wall and all its negative authored openings. Source-only envelope,
 * never an actual structural or accessible door geometry. No upper shell/context meshes. */
export function planRegisteredWallDesignReference(source:RegisteredWallDesignSource,choice:RegisteredWallDesignChoice|null){
 if(!choice)return hold('selection-required');
 try{
  if(choice.projectId!==source.project.id||choice.sourceSnapshot!==registeredWallDesignSnapshot(source))return hold('source-stale');
  if(!unique(source.levels.map(l=>l.id))||!unique(source.walls.map(w=>w.id))||!unique(source.openings.map(o=>o.id))||!unique(source.materials.map(m=>m.id))||source.walls.length+source.openings.length>4096)return hold('duplicate-source');
  const ctx=sanitizeTenantContextV1(source.project.tenantContext);
  const level=source.levels.find(l=>l.id===choice.levelId),wall=source.walls.find(w=>w.id===choice.wallId);
  if(!ctx||ctx.id!==choice.tenantId||ctx.levelId!==choice.levelId||ctx.evidence.state!=='reference'||!level||!wall||wall.levelId!==level.id)return hold('tenant-level-wall');
  if(!normalizeProjectFootprintV4(source.project).ok)return hold('invalid-footprint');
  const edge=ctx.edges.find(e=>e.id===choice.edgeId),common=ctx.commonAreas.filter(c=>c.id===choice.commonAreaId);
  if(!edge||edge.evidence.state!=='reference'||edge.role!=='mall-front'||(edge.owner!=='tenant'&&edge.owner!=='shared')||common.length!==1||common[0]!.evidence.state!=='reference')return hold('edge-owner-common');
  const fr=deriveTenantFrontageFrame(ctx,level,choice.edgeId);if(!fr.ok)return hold('edge-frame');
  const frame=fr.frame,es=coord(frame.start),ee=coord(frame.end),a=coord(wall.start),b=coord(wall.end);
  if(!es||!ee||!a||!b||!axis(es,ee)||![frame.tangent.x,frame.tangent.y,frame.outwardNormal.x,frame.outwardNormal.y].every(n=>[-1,0,1].includes(n)))return hold('axis-grid');
  const h=q(wall.height),t=q(wall.thickness),datum=q(level.elevation),storey=q(level.height),d=axis(a,b);
  if(!d||h===null||t===null||datum===null||storey===null||storey<=0||h<=0||h>storey||t<4||t>20000||t%2!==0||wall.baseOffset!==0||(wall.phase!=='existing'&&wall.phase!=='new'))return hold('wall-dimensions-phase');
  const material=source.materials.find(m=>m.id===wall.materialId);if(!material||!materialOk(material))return hold('wall-material');
  const est=(p:[number,number])=>(p[0]-es[0])*frame.tangent.x+(p[1]-es[1])*frame.tangent.y;
  const enorm=(p:[number,number])=>(p[0]-es[0])*frame.outwardNormal.x+(p[1]-es[1])*frame.outwardNormal.y;
  const edgeL=axis(es,ee)!.length,e0=est(a),e1=est(b);
  if(enorm(a)!==0||enorm(b)!==0||Math.min(e0,e1)<=0||Math.max(e0,e1)>=edgeL||Math.abs(e0-e1)!==d.length)return hold('wall-edge-contact');
  const nx=frame.outwardNormal.x,ny=frame.outwardNormal.y,half=t/2,L=d.length,W=(s:number,n:number):Point=>({x:(a[0]+d.tx*s+nx*n)/GRID,y:(a[1]+d.ty*s+ny*n)/GRID});
  const footprint=[W(0,-half),W(L,-half),W(L,half),W(0,half)];
  const inner=[W(0,-half),W(L,-half),W(L,-1),W(0,-1)],outer=[W(0,1),W(L,1),W(L,half),W(0,half)];
  if(!tenantFixturePolygonRelation(inner,ctx.vertices,'strict-inside')||!tenantFixturePolygonRelation(outer,common[0]!.polygon,'strict-inside'))return hold('tenant-common-half-domain');
  if(ctx.fixedReferences.some(f=>!tenantFixturePolygonRelation(footprint,f.polygon,'strict-disjoint')))return hold('landlord-fixed-contact');
  if(ctx.heightLimits.some(f=>!tenantFixturePolygonRelation(footprint,f.polygon,'strict-disjoint')&&(f.evidence.state!=='reference'||f.maxFlM===null||q(f.maxFlM)===null||q(f.maxFlM)!<=h)))return hold('height-reference-contact');
  for(const u of ctx.utilityHandoffs){if(!u.location)return hold('utility-location-unknown');const p=coord(u.location),f=q(u.location.flM);
   if(!p||f===null)return hold('utility-grid');
   const ds=(p[0]-a[0])*d.tx+(p[1]-a[1])*d.ty,dn=(p[0]-a[0])*nx+(p[1]-a[1])*ny;
   if(ds>=0&&ds<=L&&Math.abs(dn)<=half&&(u.evidence.state!=='reference'||f>=0&&f<=h))return hold('utility-reference-contact');
  }
  for(const other of source.walls.filter(w=>w.levelId===level.id&&w.id!==wall.id)){
   const poly=supportPolygon(other);
   if(!poly)return hold('other-wall-unknown');
   if(!tenantFixturePolygonRelation(footprint,poly,'strict-disjoint'))return hold('other-wall-contact');
  }
  if(source.openings.some(o=>source.walls.filter(w=>w.id===o.hostWallId).length!==1))return hold('opening-host');
  const selected=source.openings.filter(o=>o.hostWallId===wall.id);
  if(selected.length<1||selected.length>8||choice.selectedOpeningId!==undefined&&!selected.some(o=>o.id===choice.selectedOpeningId))return hold('opening-selection-count');
  const apertures:{id:string;kind:Opening['kind'];rect:Rect;source:Opening}[]=[];
  for(const o of selected){
   const vals=[q(o.offset),q(o.width),q(o.height),q(o.sillHeight)];
   if(!ints(vals))return hold('opening-grid');const [center,w,oh,sill]=vals as [number,number,number,number];
   if(!['door','window','passage'].includes(o.kind)||!['left','right'].includes(o.handing)||!['swing-in','swing-out','sliding','fixed','none'].includes(o.operation)||o.opensToward!==undefined&&!['positive-normal','negative-normal'].includes(o.opensToward)||o.leafCount!==undefined&&![1,2].includes(o.leafCount)||o.kind==='passage'&&(o.operation!=='none'||sill!==0)||center<=0||w<=0||w%2!==0||oh<=0||sill<0||center-w/2<=0||center+w/2>=L||sill+oh>=h)return hold('opening-dimensions');
   apertures.push({id:o.id,kind:o.kind,rect:[center-w/2,center+w/2,sill,sill+oh],source:{...o}});
  }
  apertures.sort((a,b)=>a.rect[0]-b.rect[0]||a.id.localeCompare(b.id));
  if(apertures.some((a,i)=>i>0&&a.rect[0]<=apertures[i-1]!.rect[1]))return hold('opening-station-touch-overlap');
  const ss=sorted([0,L,...apertures.flatMap(o=>[o.rect[0],o.rect[1]])]),ff=sorted([0,h,...apertures.flatMap(o=>[o.rect[2],o.rect[3]])]);
  if((ss.length-1)*(ff.length-1)>512)return hold('cell-budget');
  const cells:{id:string;rect:Rect}[]=[],occupancy=new Map<string,{id:string;rect:Rect}>();
  const key=(i:number,j:number)=>i+':'+j;
  for(let i=0;i<ss.length-1;i++)for(let j=0;j<ff.length-1;j++){
   const r:Rect=[ss[i]!,ss[i+1]!,ff[j]!,ff[j+1]!];if(apertures.some(o=>hit(o.rect,r)))continue;
   const c={id:wall.id+':cell:'+r.join(','),rect:r};cells.push(c);occupancy.set(key(i,j),c);
  }
  const area=BigInt(L)*BigInt(h)-apertures.reduce((n,o)=>n+bigArea(o.rect),0n);
  if(area<=0n||cells.reduce((n,c)=>n+bigArea(c.rect),0n)!==area)return hold('area');
  const axes=[ss,ff,[-half,half]],faces:Face[]=[],seen=new Set<string>(),edgeCount=new Map<string,number>();let signed=0n;
  const world=(p:V):V=>[(a[0]+d.tx*p[0]+nx*p[2])/GRID,(datum+p[1])/GRID,(a[1]+d.ty*p[0]+ny*p[2])/GRID];
  const orientation=d.tx*ny-d.ty*nx;if(Math.abs(orientation)!==1)return hold('world-axis');
  for(const [index,c]of occupancy){
   const [i,j]=index.split(':').map(Number)as[number,number],ix=[i,j,0];
   for(let d0=0;d0<3;d0++)for(const sign of [-1,1]){
    if(d0===0&&occupancy.has(key(i+sign,j))||d0===1&&occupancy.has(key(i,j+sign)))continue;
    const u=(d0+1)%3,v=(d0+2)%3;
    const verts:V[]=[[0,0],[1,0],[1,1],[0,1]].map(([x,y])=>{const p=[0,0,0];p[d0]=axes[d0]![ix[d0]!+(sign>0?1:0)]!;p[u]=axes[u]![ix[u]!+x!]!;p[v]=axes[v]![ix[v]!+y!]!;return p as unknown as V});
    if(sign<0)verts.reverse();
    const k=verts.map(p=>p.join(',')).sort().join('|');if(seen.has(k))return hold('duplicate-face');seen.add(k);
    for(let n=0;n<4;n++){const e=[verts[n]!.join(','),verts[(n+1)%4]!.join(',')].sort().join('|');edgeCount.set(e,(edgeCount.get(e)??0)+1);}
    signed+=determinant(verts[0]!,verts[1]!,verts[2]!)+determinant(verts[0]!,verts[2]!,verts[3]!);
    const w=verts.map(world);if(orientation<0)w.reverse();
    faces.push({id:c.id+':face:'+d0+':'+sign,cellId:c.id,localTicks:verts,worldVerticesM:w});
   }
  }
  const volume=area*BigInt(t);
  if(signed!==6n*volume||[...edgeCount.values()].some(n=>n!==2)||faces.length>3072||faces.some(f=>f.worldVerticesM.some(v=>Math.hypot(...v.map(x=>x-Math.fround(x)))*1000>.1||v.some(x=>Math.round(Math.fround(x)*GRID)!==Math.round(x*GRID)))))return hold('boundary-proof');
  return {ok:true as const,manifest:{scope:REGISTERED_WALL_DESIGN_REFERENCE,referenceOnly:true,normalFacadeUnchanged:true,upperShell:'not-in-reference-scope' as const,sourceIdentity:{projectId:source.project.id,tenantId:ctx.id,levelId:level.id,edgeId:edge.id,commonAreaId:common[0]!.id,wallId:wall.id,selectedOpeningId:choice.selectedOpeningId??null,owner:edge.owner,ownerScope:'tenant-boundary-reference-not-permission' as const,materialId:material.id},sourceWall:{...wall,start:{...wall.start},end:{...wall.end}},sourceMaterial:{id:material.id,baseColor:material.baseColor,scope:'design-color-only'},datumTicks:datum,lengthTicks:L,thicknessTicks:t,heightTicks:h,sourceFrame:{startTicks:a,tangent:[d.tx,d.ty],outwardNormal:[nx,ny],tenantEdgeStationTicks:[e0,e1]},footprintM:footprint,apertures,cells,faces,areaTicks2:area.toString(),volumeTicks3:volume.toString(),expectedTriangles:faces.length*2,expectedRoleDraws:1,omitted:['normal-facade','upper-shell','floor','ceiling','fixtures','obstacles','door-leaf-frame-operation'],unverified:['landlord-approval','construction','structural-load','physical-clearance','fire-safety','JIS','material-optics','native-GPU']}};
 }catch{return hold('reference-source-error');}
}
