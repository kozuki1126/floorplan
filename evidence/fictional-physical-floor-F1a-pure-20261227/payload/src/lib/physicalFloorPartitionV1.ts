import type { FloorFinishRegionV1, Level, MaterialDefinition, Obstacle, StoreProject, VerticalConnection } from '../types';
import { inspectFloorFinishRegionsV1 } from './floorFinishRegionsV1';
import { resolveFootprintSetV4 } from './projectFootprintV4';

/** Source-only physical top plan. Coordinates in exact integer deci-mm (0.1 mm). No geometry or material mutation. */
export interface FloorPartitionContextV1 {
  project:StoreProject;
  levels:readonly Level[];
  materials:readonly MaterialDefinition[];
  verticalConnections:readonly VerticalConnection[];
  obstacles:readonly Obstacle[];
}
export interface FloorPointDeciMmV1 {x:number;y:number}
export interface FloorRectDeciMmV1 {minX:number;minY:number;maxX:number;maxY:number}
export type FloorPartitionOwnerV1 =
  | {kind:'global-fallback';ownerKey:'global';material:{kind:'procedural';preset:StoreProject['floorFinish']}}
  | {kind:'authored';ownerKey:string;regionId:string;material:FloorFinishRegionV1['material']};
export interface FloorPartitionCellV1 {
  bounds:FloorRectDeciMmV1;
  ownerKey:string;
  /** Exact integer area string (0.01 mm² units), authoritative over number display. */
  areaDeciMm2:string;
  corners:readonly [FloorPointDeciMmV1,FloorPointDeciMmV1,FloorPointDeciMmV1,FloorPointDeciMmV1];
}
export interface FloorPartitionOwnerAreaV1 {
  owner:FloorPartitionOwnerV1;
  areaDeciMm2:string;
  areaM2:number;
}
export type FloorPartitionResultV1 =
  | {status:'legacy'}
  | {status:'hold';issue:string}
  | {status:'ready';levelId:string;footprintRegionId:string;bounds:FloorRectDeciMmV1;areaDeciMm2:string;areaM2:number;cells:FloorPartitionCellV1[];owners:FloorPartitionOwnerAreaV1[]};
/** Fixed admission budget; no silent approximation beyond this source-only gate. */
export const MAX_FLOOR_PARTITION_CELLS_V1=4096;
/** Plan XY -> world XZ, Y=FL. This winding faces world +Y. Shared cell edges use identical grid vertices. */
export const FLOOR_TOP_TRIANGLE_INDICES_V1=Object.freeze([0,3,1,1,3,2] as const);

const fail=(issue:string):FloorPartitionResultV1=>({status:'hold',issue});
const asGrid=(v:number,fromMetres:boolean):number|null=>{
  const mm=fromMetres?v*1000:v;
  if(!Number.isFinite(mm)||Math.abs(mm)>10_000_000)return null;
  const n=Math.round(mm*10);
  // Metre source is an existing normalized v4 number; allow only representation-level floating drift.
  if(fromMetres?Math.abs(mm-n/10)>=1e-8:mm!==n/10)return null;
  return Number.isSafeInteger(n)?n:null;
};
function rect(points:readonly {x:number;y:number}[],fromMetres:boolean):FloorRectDeciMmV1|null{
  if(points.length!==4)return null;
  const converted:FloorPointDeciMmV1[]=[];
  for(const p of points){
    const x=asGrid(p.x,fromMetres),y=asGrid(p.y,fromMetres);
    if(x===null||y===null)return null;
    converted.push({x,y});
  }
  const xs=[...new Set(converted.map(p=>p.x))].sort((a,b)=>a-b),ys=[...new Set(converted.map(p=>p.y))].sort((a,b)=>a-b);
  if(xs.length!==2||ys.length!==2||new Set(converted.map(p=>p.x+','+p.y)).size!==4)return null;
  if(converted.some((p,i)=>{const q=converted[(i+1)%4];return (p.x===q.x)===(p.y===q.y);}))return null;
  return {minX:xs[0],maxX:xs[1],minY:ys[0],maxY:ys[1]};
}
const area=(r:FloorRectDeciMmV1)=>BigInt(r.maxX-r.minX)*BigInt(r.maxY-r.minY);
const m2=(a:bigint)=>Number(a)/100_000_000;
const contains=(outer:FloorRectDeciMmV1,inner:FloorRectDeciMmV1)=>outer.minX<=inner.minX&&outer.maxX>=inner.maxX&&outer.minY<=inner.minY&&outer.maxY>=inner.maxY;
const corners=(r:FloorRectDeciMmV1):FloorPartitionCellV1['corners']=>[
  {x:r.minX,y:r.minY},{x:r.maxX,y:r.minY},{x:r.maxX,y:r.maxY},{x:r.minX,y:r.maxY},
];
const midpointIn=(x2:number,y2:number,r:FloorRectDeciMmV1)=>x2>2*r.minX&&x2<2*r.maxX&&y2>2*r.minY&&y2<2*r.maxY;

/**
 * Deterministic conforming grid partition of a validated F0 rectangular slab.
 * Cells replace the top face later; there are no duplicate/overlapping overlays,
 * no new finish thickness and no inference from planning Zone kind or tint.
 */
export function partitionPhysicalFloorV1(ctx:FloorPartitionContextV1):FloorPartitionResultV1{
  const raw=ctx.project.floorFinishRegionsV1;
  if(raw===undefined)return {status:'legacy'};
  const admitted=inspectFloorFinishRegionsV1(raw,ctx);
  if(!admitted.ok)return fail(admitted.issue);
  if(!admitted.assignment||!ctx.project.footprint||ctx.levels.length!==1)return fail('assignment-missing');
  const levelId=ctx.levels[0].id, set=resolveFootprintSetV4(ctx.project.footprint,levelId);
  if(set.regions.length!==1)return fail('unsupported-footprint');
  const footprint=set.regions[0], bounds=rect(footprint.outer.points,true);
  if(!bounds)return fail('unsupported-grid');
  const regions:Array<{owner:FloorPartitionOwnerV1;bounds:FloorRectDeciMmV1}>=[];
  const owners:FloorPartitionOwnerV1[]=[{kind:'global-fallback',ownerKey:'global',material:{kind:'procedural',preset:ctx.project.floorFinish}}];
  for(const row of admitted.assignment.regions){
    const b=rect(row.polygonMm.map(p=>({x:p.xMm,y:p.yMm})),false);
    if(!b||!contains(bounds,b))return fail('unsupported-grid');
    const owner:FloorPartitionOwnerV1={kind:'authored',ownerKey:'authored:'+row.id,regionId:row.id,material:{...row.material}};
    regions.push({owner,bounds:b});owners.push(owner);
  }
  const xs=[...new Set([bounds.minX,bounds.maxX,...regions.flatMap(r=>[r.bounds.minX,r.bounds.maxX])])].sort((a,b)=>a-b);
  const ys=[...new Set([bounds.minY,bounds.maxY,...regions.flatMap(r=>[r.bounds.minY,r.bounds.maxY])])].sort((a,b)=>a-b);
  if((xs.length-1)*(ys.length-1)>MAX_FLOOR_PARTITION_CELLS_V1)return fail('partition-cell-budget');
  const cells:FloorPartitionCellV1[]=[];
  const sums=new Map(owners.map(o=>[o.ownerKey,0n]));
  for(let iy=0;iy<ys.length-1;iy++)for(let ix=0;ix<xs.length-1;ix++){
    const b={minX:xs[ix],maxX:xs[ix+1],minY:ys[iy],maxY:ys[iy+1]};
    if(b.minX>=b.maxX||b.minY>=b.maxY||!contains(bounds,b))return fail('partition-cell-invalid');
    const matches=regions.filter(r=>midpointIn(b.minX+b.maxX,b.minY+b.maxY,r.bounds));
    if(matches.length>1)return fail('partition-overlap');
    const owned=matches[0];
    if(owned&&!contains(owned.bounds,b))return fail('partition-boundary');
    const ownerKey=owned?.owner.ownerKey??'global';
    const a=area(b);
    sums.set(ownerKey,(sums.get(ownerKey)??0n)+a);
    cells.push({bounds:b,ownerKey,areaDeciMm2:a.toString(),corners:corners(b)});
  }
  const total=area(bounds), assigned=regions.reduce((s,r)=>s+area(r.bounds),0n);
  if(assigned>total||regions.some(r=>sums.get(r.owner.ownerKey)!==area(r.bounds))||sums.get('global')!==total-assigned||[...sums.values()].reduce((s,n)=>s+n,0n)!==total)return fail('partition-area-mismatch');
  return {status:'ready',levelId,footprintRegionId:footprint.id,bounds,areaDeciMm2:total.toString(),areaM2:m2(total),cells,owners:owners.map(owner=>{const a=sums.get(owner.ownerKey)!;return {owner,areaDeciMm2:a.toString(),areaM2:m2(a)};})};
}
