import type {StoreProject,Level,Wall,Opening,MaterialDefinition,Zone,Fixture,Obstacle,Ceiling,Point} from '../types';
import {sanitizeTenantContextV1} from './tenantContextV1';
import {deriveTenantFrontageLayout} from './tenantFrontageLayout';
import {normalizeProjectFootprintV4,resolveFootprintSetV4} from './projectFootprintV4';
import {createFacadeEdgeId} from './facadeDesign';
import {tenantFixturePolygonRelation} from './tenantDepthFixtureAdmission';

/** Static non-persistent design trial. 1 tick = 0.1mm; no renderer/GLB/persistence hook. */
type Rect = readonly [s0:number,s1:number,f0:number,f1:number];
type Source = {project:StoreProject;levels:readonly Level[];walls:readonly Wall[];openings:readonly Opening[];materials:readonly MaterialDefinition[];zones:readonly Zone[];fixtures:readonly Fixture[];obstacles:readonly Obstacle[];ceilings:readonly Ceiling[]};
export type ExistingShellCell = {id:string;rect:Rect;thicknessTicks:1600};
export type ShellOwnershipChoice = {projectId:string;tenantId:string;levelId:string;edgeId:string;startVertexId:string;endVertexId:string;layoutId:string;wallId:string;openingId:string;entranceId:string;materialId:string;footprintSetId:string;regionId:string;ringId:string;boundaryEdgeId:string;upperPolicy:'retain-existing-generated-reference';snapshot:string};
type Cell = {id:string;rect:Rect;normalTicks:readonly [number,number];role:'authored-wall'|'generated-upper-reference'|'generated-context-reference';wallId?:string;openingId?:string;materialId?:string;oldCellId?:string};
const hold=(reason:string)=>({state:'hold' as const,reason});
const hidden={state:'legacy-unchanged'} as const;
const q=(n:number):number|null=>Number.isFinite(n)&&Math.abs(n)<=2000&&Math.abs(n*10000-Math.round(n*10000))<=1e-6?Math.round(n*10000):null;
const qm=(n:number):number|null=>q(n/1000);
const int=(n:number)=>Number.isSafeInteger(n)&&Math.abs(n)<=20000000;
const area=(r:Rect)=>(r[1]-r[0])*(r[3]-r[2]);
const hit=(a:Rect,b:Rect):Rect|null=>{const r:Rect=[Math.max(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[2],b[2]),Math.min(a[3],b[3])];return r[0]<r[1]&&r[2]<r[3]?r:null};
const rect=(r:Rect)=>r.length===4&&r.every(int)&&r[0]>=0&&r[2]>=0&&r[1]>r[0]&&r[3]>r[2];
const cover=(r:Rect,rs:readonly Rect[])=>rs.reduce((n,x)=>{const v=hit(r,x);return n+(v?area(v):0)},0)===area(r);
const pairwise=(rs:readonly Rect[])=>rs.every((r,i)=>rs.slice(i+1).every(t=>!hit(r,t)));
const unique=(ids:readonly string[])=>ids.every(Boolean)&&new Set(ids).size===ids.length;
function subtract(r:Rect,c:Rect):Rect[]{
 const a=hit(r,c);if(!a)return [r];
 const out:Rect[]=[[r[0],a[0],r[2],r[3]],[a[1],r[1],r[2],r[3]],[a[0],a[1],r[2],a[2]],[a[0],a[1],a[3],r[3]]];
 return out.filter(t=>t[0]<t[1]&&t[2]<t[3]);
}
/** Snapshot only for the explicit current trial, not a persistent authorization/token. */
export function shellOwnershipSnapshot(s:Source,old:readonly ExistingShellCell[]){return JSON.stringify([s,old]);}
export function planRegisteredShellOwnership(s:Source,old:readonly ExistingShellCell[],c:ShellOwnershipChoice|null){
 if(!c)return hidden;
 if(c.upperPolicy!=='retain-existing-generated-reference'||c.projectId!==s.project.id||c.snapshot!==shellOwnershipSnapshot(s,old))return hold('explicit-source-stale');
 const ctx=sanitizeTenantContextV1(s.project.tenantContext);
 const ls=s.levels.filter(l=>l.id===c.levelId),ws=s.walls.filter(w=>w.id===c.wallId),os=s.openings.filter(o=>o.id===c.openingId),ms=s.materials.filter(m=>m.id===c.materialId);
 if(!ctx||ctx.id!==c.tenantId||ctx.levelId!==c.levelId||ctx.evidence.state!=='reference'||ls.length!==1||ws.length!==1||os.length!==1||ms.length!==1
  ||!unique(s.levels.map(l=>l.id))||!unique(s.walls.map(w=>w.id))||!unique(s.openings.map(o=>o.id))||!unique(s.materials.map(m=>m.id))||s.walls.length+s.openings.length>4096)return hold('source');
 const level=ls[0]!,wall=ws[0]!,opening=os[0]!,material=ms[0]!;
 const edge=ctx.edges.filter(e=>e.id===c.edgeId);
 const layouts=s.project.tenantFrontageLayouts?.filter(l=>l.id===c.layoutId&&l.edgeId===c.edgeId)??[];
 if(edge.length!==1||edge[0]!.evidence.state!=='reference'||edge[0]!.startVertexId!==c.startVertexId||edge[0]!.endVertexId!==c.endVertexId||layouts.length!==1||layouts[0]!.evidence.state!=='reference')return hold('edge-layout');
 const derived=deriveTenantFrontageLayout(ctx,level,layouts[0]);
 if(!derived.ok)return hold('layout');
 const frame=derived.master.frame, L=q(frame.lengthM),H=q(level.height),datum=q(level.elevation);
 if(frame.selection!=='explicit'||L===null||H===null||datum===null||H<=0||![frame.tangent.x,frame.tangent.y,frame.outwardNormal.x,frame.outwardNormal.y].every(n=>[-1,0,1].includes(n)))return hold('axis-grid');
 const point=(p:Point):[number,number]|null=>{if(q(p.x)===null||q(p.y)===null)return null;const dx=p.x-frame.start.x,dy=p.y-frame.start.y;const st=q(dx*frame.tangent.x+dy*frame.tangent.y),n=q(dx*frame.outwardNormal.x+dy*frame.outwardNormal.y);return st===null||n===null?null:[st,n]};
 const fp=normalizeProjectFootprintV4(s.project);
 if(!fp.ok)return hold('footprint');
 const set=resolveFootprintSetV4(fp.model,c.levelId);
 if(set.id!==c.footprintSetId||set.regions.length!==1||set.regions[0]!.holes.length!==0)return hold('footprint');
 const region=set.regions[0]!,ring=region.outer;
 const xy=(p:Point)=>[q(p.x),q(p.y)] as const;
 const rectangle=(ps:readonly Point[])=>ps.length===4&&ps.every(p=>xy(p).every(v=>v!==null))&&new Set(ps.map(p=>q(p.x))).size===2&&new Set(ps.map(p=>q(p.y))).size===2&&new Set(ps.map(p=>xy(p).join(','))).size===4&&ps.every((p,i)=>{const n=ps[(i+1)%4]!;return q(p.x)===q(n.x)||q(p.y)===q(n.y)});
 if(region.id!==c.regionId||ring.id!==c.ringId||!rectangle(ring.points)||!rectangle(ctx.vertices)||JSON.stringify(ring.points.map(p=>xy(p).join(',')).sort())!==JSON.stringify(ctx.vertices.map(p=>xy(p).join(',')).sort()))return hold('footprint');
 const candidates=ring.points.flatMap((a,i)=>{const b=ring.points[(i+1)%ring.points.length]!,u=point(a),v=point(b);return u&&v&&u[1]===0&&v[1]===0&&Math.min(u[0],v[0])===0&&Math.max(u[0],v[0])===L?[{a,b}]:[]});
 if(candidates.length!==1||createFacadeEdgeId(c.levelId,region.id,ring.id,candidates[0]!.a,candidates[0]!.b)!==c.boundaryEdgeId)return hold('boundary-id');
 const w0=point(wall.start),w1=point(wall.end),th=q(wall.thickness),wh=q(wall.height),off=q(opening.offset),ow=q(opening.width),oh=q(opening.height);
 if(wall.levelId!==c.levelId||wall.baseOffset!==0||(wall.phase!=='new'&&wall.phase!=='existing')||!w0||!w1||w0[1]!==0||w1[1]!==0||th===null||wh===null||off===null||ow===null||oh===null||th<=0||th>20000||th%2!==0||wh<=0||wh>H||ow<=0||ow%2!==0||oh<=0||oh>=wh||opening.hostWallId!==wall.id||opening.kind!=='passage'||opening.operation!=='none'||opening.sillHeight!==0||opening.leafCount!==undefined||opening.opensToward!==undefined)return hold('wall-opening-grid');
 const lo=Math.min(w0[0],w1[0]),hi=Math.max(w0[0],w1[0]),mid=w0[0]+Math.sign(w1[0]-w0[0])*off,ol=mid-ow/2,or=mid+ow/2;
 if(lo<=0||hi>=L||ol<=lo||or>=hi||off<=0||!unique([wall.id,opening.id,c.entranceId])||s.openings.filter(o=>o.hostWallId===wall.id).length!==1)return hold('opening-host');
 // All current candidate exterior neighbors must be explicitly disjoint. Interior walls elsewhere are unchanged.
 for(const w of s.walls.filter(w=>w.levelId===c.levelId&&w.id!==wall.id)){
  const a=point(w.start),b=point(w.end);if(!a||!b)return hold('adjacent-unknown');
  const t=q(w.thickness);if(t===null||t<=0)return hold('adjacent-unknown');
  const near=Math.max(1200,t/2+200);
  if(a[1]===0||b[1]===0||a[1]*b[1]<0||Math.abs(a[1])<=near&&Math.abs(b[1])<=near&&Math.min(L,Math.max(a[0],b[0]))>Math.max(0,Math.min(a[0],b[0])))return hold('adjacent-owner');
 }
 if(s.openings.some(o=>s.walls.filter(w=>w.id===o.hostWallId).length!==1))return hold('opening-host');
 if(wall.materialId!==material.id||material.category!=='wall'||material.opacity!==1||!/^#[0-9a-f]{6}$/i.test(material.baseColor)||![material.roughness,material.metalness,material.textureScale].every(Number.isFinite)||material.roughness<0||material.roughness>1||material.metalness<0||material.metalness>1||material.textureScale<=0||material.baseColorAssetId||material.normalAssetId)return hold('material');
 const sourceRects:Rect[]=[[lo,ol,0,wh],[or,hi,0,wh],[ol,or,oh,wh]],aperture:Rect=[ol,or,0,oh],owned:Rect=[lo,hi,0,wh];
 const asRect=(r:{startStationMm:number;endStationMm:number;bottomFlMm:number;topFlMm:number}):Rect|null=>{const p=[qm(r.startStationMm),qm(r.endStationMm),qm(r.bottomFlMm),qm(r.topFlMm)];return p.every(v=>v!==null)?p as unknown as Rect:null};
 const panels:Rect[]=[];let entry=false;
 for(const el of layouts[0]!.elements){
  if(!el.rect)return hold('frontage-unknown');
  const r=asRect(el.rect);if(!r||!rect(r))return hold('frontage-grid');
  if(el.id===c.entranceId){if(el.kind!=='entrance'||el.evidence.state!=='reference'||JSON.stringify(r)!==JSON.stringify(aperture))return hold('entrance-mismatch');entry=true;}
  if(el.kind==='panel'&&el.panelKind==='opaque'&&el.evidence.state==='reference')panels.push(r);
  else if(sourceRects.some(x=>hit(x,r))||el.kind==='security-shutter'&&el.entranceId===c.entranceId)return hold('frontage-conflict');
 }
 if(!entry||!pairwise(panels)||!sourceRects.every(r=>cover(r,panels)))return hold('opaque-coverage');
 const world=(st:number,n:number):Point=>({x:frame.start.x+(st*frame.tangent.x+n*frame.outwardNormal.x)/10000,y:frame.start.y+(st*frame.tangent.y+n*frame.outwardNormal.y)/10000});
 const footprint=[world(lo,-th/2),world(hi,-th/2),world(hi,th/2),world(lo,th/2)];
 if(ctx.fixedReferences.some(x=>!tenantFixturePolygonRelation(footprint,x.polygon,'strict-disjoint'))||ctx.heightLimits.some(x=>!tenantFixturePolygonRelation(footprint,x.polygon,'strict-disjoint')&&(x.evidence.state!=='reference'||x.maxFlM===null||q(x.maxFlM)===null||q(x.maxFlM)!<=wh)))return hold('fixed-height');
 if(ctx.utilityHandoffs.some(x=>{if(!x.location)return true;const p=point(x.location),f=q(x.location.flM);return !p||f===null||p[0]>=lo&&p[0]<=hi&&Math.abs(p[1])<=th/2&&(x.evidence.state!=='reference'||f>=0&&f<=wh)}))return hold('utility');
 // First non-persistent trial admits empty fixture/obstacle/zone scope only. No guessed assembly.
 if(s.fixtures.some(x=>x.levelId===c.levelId)||s.obstacles.some(x=>x.levelId===c.levelId)||s.zones.some(x=>x.levelId===c.levelId))return hold('nonempty-scope');
 if(s.ceilings.some(x=>x.levelId===c.levelId&&(![x.x,x.y,x.width,x.depth,x.elevation,x.thickness].every(v=>q(v)!==null)||x.width<=0||x.depth<=0||!tenantFixturePolygonRelation(footprint,[{x:x.x,y:x.y},{x:x.x+x.width,y:x.y},{x:x.x+x.width,y:x.y+x.depth},{x:x.x,y:x.y+x.depth}],'strict-disjoint'))))return hold('ceiling-conflict');
 if(old.length===0||old.length>256||!unique(old.map(x=>x.id))||old.some(x=>x.thicknessTicks!==1600||!rect(x.rect)||x.rect[1]>L||x.rect[3]>H)||!pairwise(old.map(x=>x.rect)))return hold('old-shell-domain');
 // The supplied old generated cell witness must separately be proven against actual raw GLB before use.
 // Fail closed if it conflicts with source aperture or leaves any owned positive cell without old coverage.
 if(old.some(x=>hit(x.rect,aperture))||!sourceRects.every(r=>cover(r,old.map(x=>x.rect))))return hold('old-shell-conflict');
 const upper:Rect=[lo,hi,wh,H];
 const cells:Cell[]=sourceRects.map((r,i)=>({id:wall.id+':authored:'+i,rect:r,normalTicks:[-th/2,th/2],role:'authored-wall',wallId:wall.id,openingId:opening.id,materialId:material.id}));
 for(const x of old){
  const residual=subtract(x.rect,owned);
  for(const r of residual){
   const u=hit(r,upper);
   if(u)cells.push({id:x.id+':upper:'+u.join(','),rect:u,normalTicks:[-800,800],role:'generated-upper-reference',oldCellId:x.id});
   for(const t of subtract(r,upper))cells.push({id:x.id+':context:'+t.join(','),rect:t,normalTicks:[-800,800],role:'generated-context-reference',oldCellId:x.id});
  }
 }
 if(!unique(cells.map(x=>x.id))||!pairwise(cells.map(x=>x.rect))||cells.some(x=>hit(x.rect,aperture)))return hold('partition');
 return {state:'planned-reference-only' as const,scope:'static-owner-plan-old-shell-witness-unverified',edgeId:c.edgeId,boundaryEdgeId:c.boundaryEdgeId,levelId:c.levelId,datumTicks:datum,frame:{start:frame.start,tangent:frame.tangent,outwardNormal:frame.outwardNormal},authoredWallId:wall.id,openingId:opening.id,aperture,sourceHeightTicks:wh,referenceHeightTicks:H,sourceThicknessTicks:th,referenceThicknessTicks:1600,upperPolicy:c.upperPolicy,cells};
}
