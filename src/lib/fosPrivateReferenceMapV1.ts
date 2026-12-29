import type {FloorplanDocument,Point} from '../types';
import {fixturePolygon,orientedSegmentRect,polygonArea,resolveProjectFootprintRegions2D} from './geometry';
import {fixturePlacementMode} from './fixturePlacement';
import {verticalConnectionOccupancyPolygons} from './verticalConnectionPlacement';
import {floorPointTicksFromPointer,type FloorPointTicks} from './floorPointPlacementIntentV1';
export type FosMapBounds=Readonly<{x:number;y:number;width:number;height:number}>;
type Ring=readonly Readonly<Point>[];
type Block=Readonly<{kind:'fixture'|'wall'|'obstacle'|'core';id:string;polygon:Ring}>;
export type FosReferenceMapGeometry=Readonly<{levelId:string;bounds:FosMapBounds;regions:readonly Readonly<{id:string;outer:Ring;holes:readonly Ring[]}>[];blockers:readonly Block[]}>;
const freezeRing=(p:Point[]):Ring=>Object.freeze(p.map(v=>Object.freeze({...v})));
const ringOK=(r:Point[])=>r.length>=3&&r.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)&&Math.abs(p.x)<=500&&Math.abs(p.y)<=500)&&polygonArea(r)>1e-10;
const rect=(x:number,y:number,w:number,h:number):Point[]=>[{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}];
/** Read-only exact blocker drawing for the same active-level planar envelope
 * check; not ordinary architectural drawing, not operation/route clearance. */
export function buildFosPrivateReferenceMap(d:FloorplanDocument,levelId:string):FosReferenceMapGeometry|null{
 try{
  if(d.levels.filter(l=>l.id===levelId).length!==1)return null;
  const footprint=resolveProjectFootprintRegions2D(d.project,levelId);
  if(!footprint.ok||!footprint.regions.length||footprint.regions.some(r=>!ringOK(r.outer)||r.holes.some(h=>!ringOK(h))))return null;
  const pts=footprint.regions.flatMap(r=>r.outer);
  const minX=Math.min(...pts.map(p=>p.x)),minY=Math.min(...pts.map(p=>p.y)),maxX=Math.max(...pts.map(p=>p.x)),maxY=Math.max(...pts.map(p=>p.y));
  const pad=Math.max(.2,Math.max(maxX-minX,maxY-minY)*.04);
  const bounds=Object.freeze({x:minX-pad,y:minY-pad,width:maxX-minX+2*pad,height:maxY-minY+2*pad});
  const blocks:Block[]=[];
  const add=(kind:Block['kind'],id:string,p:Point[])=>{if(!ringOK(p))throw Error('invalid blocker');blocks.push(Object.freeze({kind,id,polygon:freezeRing(p)}));};
  for(const f of d.fixtures)if(f.levelId===levelId&&f.phase!=='demolish'&&fixturePlacementMode(f)==='floor')add('fixture',f.id,fixturePolygon(f));
  for(const w of d.walls)if(w.levelId===levelId&&w.phase!=='demolish'){
   if(!Number.isFinite(w.thickness)||w.thickness<=0)throw Error('wall thickness');
   add('wall',w.id,orientedSegmentRect(w.start,w.end,w.thickness));
  }
  for(const o of d.obstacles)if(o.levelId===levelId)add('obstacle',o.id,rect(o.x,o.y,o.width,o.depth));
  for(const [i,p] of (verticalConnectionOccupancyPolygons(d.verticalConnections,d.levels).get(levelId)??[]).entries())add('core','core-'+i,p);
  return Object.freeze({levelId,bounds,regions:Object.freeze(footprint.regions.map(r=>Object.freeze({id:r.id,outer:freezeRing(r.outer),holes:Object.freeze(r.holes.map(freezeRing))}))),blockers:Object.freeze(blocks)});
 }catch{return null;}
}
type Matrix=Readonly<{a:number;b:number;c:number;d:number;e:number;f:number;is2D?:boolean}>;
/** Exact inverse affine transformation of current SVG screen CTM, not a
 * bounding-client-box ratio. Letterbox outside viewBox is rejected. */
export function fosPrivatePointFromScreen(x:number,y:number,m:Matrix|null,b:FosMapBounds):FloorPointTicks|null{
 if(!m||m.is2D===false||![x,y,m.a,m.b,m.c,m.d,m.e,m.f,b.x,b.y,b.width,b.height].every(Number.isFinite)||b.width<=0||b.height<=0)return null;
 const det=m.a*m.d-m.b*m.c;if(!Number.isFinite(det)||Math.abs(det)<1e-12)return null;
 const u=x-m.e,v=y-m.f;const px=(m.d*u-m.c*v)/det,py=(-m.b*u+m.a*v)/det;
 if(px<b.x||py<b.y||px>b.x+b.width||py>b.y+b.height)return null;
 return floorPointTicksFromPointer(px,py,null);
}
export const fosReferenceRingPath=(r:Ring)=>r.length?'M '+r.map(p=>p.x+' '+p.y).join(' L ')+' Z':'';
