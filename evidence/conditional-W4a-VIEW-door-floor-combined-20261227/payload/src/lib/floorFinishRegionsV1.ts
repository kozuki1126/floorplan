import type { FloorFinishRegionsV1, FloorFinishRegionV1, MaterialDefinition, Obstacle, StoreProject, VerticalConnection, Zone, Level } from '../types';
import { resolveFootprintSetV4 } from './projectFootprintV4';

type Rect = { minX: number; minY: number; maxX: number; maxY: number };
type Context = { project: StoreProject; levels: readonly Level[]; materials: readonly MaterialDefinition[]; verticalConnections: readonly VerticalConnection[]; obstacles: readonly Obstacle[] };
type Result = { ok: true; assignment?: FloorFinishRegionsV1 } | { ok: false; issue: string };
const record = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const exact = (v: Record<string, unknown>, keys: readonly string[]) => Object.keys(v).length === keys.length && keys.every(k => Object.hasOwn(v, k));
const id = (v: unknown): v is string => typeof v === 'string' && v.trim() === v && v.length > 0 && v.length <= 256;
const grid = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= 10_000_000 && v === Math.round(v * 10)/10;
/** Convert existing metre source only for comparison; reject off-grid source, never rewrite it. */
const sourceMm=(m:number) => { const v=m*1000, n=Math.round(v*10)/10; return Math.abs(v-n)<1e-8 ? n : NaN; };
const overlap = (a: Rect, b: Rect) => Math.max(a.minX,b.minX) < Math.min(a.maxX,b.maxX) && Math.max(a.minY,b.minY) < Math.min(a.maxY,b.maxY);
/** V1 accepts only four perimeter corners, on a 0.1 mm authored grid. No sorting or snapping saved coordinates. */
function rectangle(value: unknown): Rect | null {
  if (!Array.isArray(value) || value.length !== 4) return null;
  const pts: Array<{x:number;y:number}> = [];
  for (const p of value) {
    if (!record(p) || !exact(p,['xMm','yMm']) || !grid(p.xMm) || !grid(p.yMm)) return null;
    pts.push({x:Math.round(p.xMm*10),y:Math.round(p.yMm*10)});
  }
  if (new Set(pts.map(p=>p.x+','+p.y)).size !== 4) return null;
  const xs = [...new Set(pts.map(p=>p.x))].sort((a,b)=>a-b);
  const ys = [...new Set(pts.map(p=>p.y))].sort((a,b)=>a-b);
  if (xs.length!==2 || ys.length!==2 || pts.some((p,i)=>{const q=pts[(i+1)%4];return (p.x===q.x)===(p.y===q.y);})) return null;
  return {minX:xs[0],maxX:xs[1],minY:ys[0],maxY:ys[1]};
}
const same = (a:Rect,b:Rect) => a.minX===b.minX && a.maxX===b.maxX && a.minY===b.minY && a.maxY===b.maxY;
/** The stored polygon is the authority. Zone-copy source merely records origin, never a moving link. */
export function floorFinishZoneCopyState(row: FloorFinishRegionV1, zones: readonly Zone[]): 'manual'|'matches-snapshot'|'changed-or-missing' {
  if (row.origin.kind==='manual') return 'manual';
  const {zoneId, snapshotPolygonMm} = row.origin;
  const z=zones.find(z=>z.id===zoneId && z.levelId===row.levelId);
  const saved=rectangle(snapshotPolygonMm);
  if (!z || !saved) return 'changed-or-missing';
  const local=z.polygon ?? [{x:0,y:0},{x:z.width,y:0},{x:z.width,y:z.depth},{x:0,y:z.depth}];
  const current=rectangle(local.map(p=>({xMm:sourceMm(p.x+z.x),yMm:sourceMm(p.y+z.y)})));
  return current && same(saved,current) ? 'matches-snapshot':'changed-or-missing';
}
/** Data admission only; no rendering, costing or construction clearance is asserted. */
export function inspectFloorFinishRegionsV1(raw: unknown, ctx: Context): Result {
  if (raw===undefined) return {ok:true};
  const fail=(issue:string):Result=>({ok:false,issue});
  if (!record(raw)||!exact(raw,['schemaVersion','coordinateUnit','regions'])||raw.schemaVersion!==1||raw.coordinateUnit!=='mm'||!Array.isArray(raw.regions)||raw.regions.length===0||raw.regions.length>128) return fail('schema');
  if (!ctx.project.footprint || ctx.project.tenantContext || ctx.project.footprint.levelOverrides.length || ctx.levels.length!==1 || ctx.verticalConnections.length || ctx.obstacles.some(o=>o.kind==='shaft')) return fail('unsupported-context');
  const level=ctx.levels[0];
  const set=resolveFootprintSetV4(ctx.project.footprint,level.id);
  if(set.regions.length!==1||set.regions[0].holes.length) return fail('unsupported-footprint');
  const region=set.regions[0];
  const shell=rectangle(region.outer.points.map(p=>({xMm:sourceMm(p.x),yMm:sourceMm(p.y)})));
  if (!shell) return fail('unsupported-footprint');
  const ids=new Set<string>(); const accepted:Rect[]=[];
  for(const r of raw.regions){
    if(!record(r)||!exact(r,['id','levelId','footprintRegionId','polygonMm','material','origin'])||!id(r.id)||ids.has(r.id)||r.levelId!==level.id||r.footprintRegionId!==region.id) return fail('identity');
    const box=rectangle(r.polygonMm);
    if(!box||box.minX<shell.minX||box.maxX>shell.maxX||box.minY<shell.minY||box.maxY>shell.maxY) return fail('outside-or-nonrectangular');
    if(accepted.some(b=>overlap(box,b))) return fail('overlap');
    const m=r.material;
    if(!record(m)) return fail('material');
    if(m.kind==='procedural'){
      if(!exact(m,['kind','preset'])||!['concrete','oak','terrazzo','dark-tile'].some(p=>p===m.preset)) return fail('material');
    }else if(m.kind==='registered-floor'){
      if(!exact(m,['kind','materialId'])||!id(m.materialId)||ctx.materials.filter(x=>x.id===m.materialId&&x.category==='floor').length!==1) return fail('material');
    }else return fail('material');
    const o=r.origin;
    if(!record(o)) return fail('origin');
    if(o.kind==='manual'){
      if(!exact(o,['kind'])) return fail('origin');
    }else if(o.kind==='zone-copy'){
      if(!exact(o,['kind','zoneId','snapshotPolygonMm'])||!id(o.zoneId)||!rectangle(o.snapshotPolygonMm)) return fail('origin');
    }else return fail('origin');
    ids.add(r.id); accepted.push(box);
  }
  // Exact validated input, cloned without reordering or rewriting any coordinate.
  return {ok:true,assignment:structuredClone(raw) as unknown as FloorFinishRegionsV1};
}
export function floorFinishRegionAreaM2(row: FloorFinishRegionV1): number | null {
  const r=rectangle(row.polygonMm);
  return r ? (r.maxX-r.minX)*(r.maxY-r.minY)/100_000_000 : null;
}
