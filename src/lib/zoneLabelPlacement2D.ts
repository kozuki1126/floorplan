import type {Point,Zone} from '../types';
import {findZoneLabelCenter,overlapArea,polygonBounds,rectInsidePolygon,rectsOverlap,zoneCentroid,zonePolygon,type Rect} from './geometry';
/** Editor-only local recovery. Never alter the legacy common geometry helper
 * used by A3, DXF and other views. */
const AXIS_CANDIDATE_LIMIT=16;
const OVERLAP_EPSILON=1e-9;
export function zoneLabelRect2D(center:Point,width:number,depth:number):Rect{
 return {x:center.x-width/2,y:center.y-depth/2,width,depth};
}
export function zoneLabelOverlapsBlockers2D(rect:Rect,blockers:readonly Rect[]):boolean{
 return blockers.some(b=>overlapArea(rect,b)>OVERLAP_EPSILON);
}
export function clearZoneLabelRect2D(zone:Zone,rect:Rect,blockers:readonly Rect[]):boolean{
 return rectInsidePolygon(rect,zonePolygon(zone),.002)&&!zoneLabelOverlapsBlockers2D(rect,blockers);
}
export type ClearZoneLabelPlacement2D={center:Point;bounds:Rect;search:'preferred'|'grid'|'edge'};
/** A previously legal position always wins exactly. Search only after known
 * collision. Candidates from blocker edges and zone edges are deterministic
 * and bounded (≤16²); all local blockers are still checked, even if their
 * candidate edges were omitted by the bound. */
export function findClearZoneLabelPlacement2D(zone:Zone,blockers:readonly Rect[],width:number,depth:number,scale:number,preferred?:Point):ClearZoneLabelPlacement2D|null{
 if(![width,depth,scale].every(Number.isFinite)||width<=0||depth<=0||scale<=0)return null;
 const polygon=zonePolygon(zone),bounds=polygonBounds(polygon),centroid=zoneCentroid(zone);
 const local=blockers.filter(b=>rectsOverlap(bounds,b));
 const check=(center:Point,search:ClearZoneLabelPlacement2D['search']):ClearZoneLabelPlacement2D|null=>{
  const rect=zoneLabelRect2D(center,width,depth);
  return rectInsidePolygon(rect,polygon,.002)&&local.every(b=>overlapArea(rect,b)<=OVERLAP_EPSILON)&&blockers.every(b=>overlapArea(rect,b)<=OVERLAP_EPSILON)?{center,bounds:rect,search}:null;
 };
 const first=preferred&&check(preferred,'preferred');
 if(first)return first;
 const grid=check(findZoneLabelCenter(zone,local,width,depth),'grid');
 if(grid)return grid;
 const minX=bounds.x+width/2,maxX=bounds.x+bounds.width-width/2,minY=bounds.y+depth/2,maxY=bounds.y+bounds.depth-depth/2;
 if(minX>maxX||minY>maxY)return null;
 // Existing blockers already include the screen clearance. A one-pixel
 // reserve on their edge-derived coordinates avoids unstable exact tangency.
 const reserve=1/scale;
 const axis=(min:number,max:number,center:number,pref:number|undefined,edges:number[])=>{
  const valid=(v:number)=>Number.isFinite(v)&&v>=min&&v<=max;
  const unique=(values:number[])=>Array.from(new Set(values.filter(valid)));
  const core=unique([min,max,Math.max(min,Math.min(max,center)),...(pref===undefined?[]:[pref])]);
  const other=unique(edges).filter(v=>!core.includes(v)).sort((a,b)=>Math.abs(a-center)-Math.abs(b-center)||a-b);
  return core.concat(other.slice(0,Math.max(0,AXIS_CANDIDATE_LIMIT-core.length)));
 };
 const xs=axis(minX,maxX,centroid.x,preferred?.x,local.flatMap(b=>[b.x-width/2-reserve,b.x+b.width+width/2+reserve]));
 const ys=axis(minY,maxY,centroid.y,preferred?.y,local.flatMap(b=>[b.y-depth/2-reserve,b.y+b.depth+depth/2+reserve]));
 const candidates=ys.flatMap(y=>xs.map(x=>({x,y}))).sort((a,b)=>Math.hypot(a.x-centroid.x,a.y-centroid.y)-Math.hypot(b.x-centroid.x,b.y-centroid.y)||a.x-b.x||a.y-b.y);
 for(const center of candidates){const p=check(center,'edge');if(p)return p;}
 return null;
}
