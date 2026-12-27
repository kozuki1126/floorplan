import type { Opening, Wall, Zone } from '../types';

type Authority = NonNullable<Zone['frontWallAuthorityV1']>;
const eps = 0.004;
const validId = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v === v.trim();
export function sanitizeZoneFrontWallAuthorityV1(v: unknown): Authority | undefined {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return undefined;
  const a = v as Record<string, unknown>;
  if (Object.keys(a).length !== 2 || !validId(a.wallId) || !Array.isArray(a.openingIds) || a.openingIds.length === 0 || !a.openingIds.every(validId) || new Set(a.openingIds).size !== a.openingIds.length) return undefined;
  return { wallId: a.wallId, openingIds: [...a.openingIds] };
}
/** Explicit authoring only: no nearby-wall inference. Check actual host geometry at every scene rebuild. */
export function zoneUsesExplicitFrontWallAuthorityV1(zone: Zone, interiorWalls: readonly Wall[], openings: readonly Opening[], height: number): boolean {
  const a = sanitizeZoneFrontWallAuthorityV1(zone.frontWallAuthorityV1);
  if (!a || zone.kind !== 'kitchen' || zone.polygon !== undefined || ![zone.x,zone.y,zone.width,zone.depth,height].every(Number.isFinite) || zone.width <= 0 || zone.depth <= 0 || height <= 0) return false;
  const matching = interiorWalls.filter(w=>w.id===a.wallId);
  if (matching.length !== 1) return false;
  const w = matching[0];
  if (w.levelId !== zone.levelId || w.phase === 'demolish' || ![w.start.x,w.start.y,w.end.x,w.end.y,w.thickness,w.height,w.baseOffset].every(Number.isFinite) || w.thickness <= 0 || w.height < height-eps || Math.abs(w.baseOffset)>eps) return false;
  // Exactly the +Y face, finite full-height registered wall, physically adjacent to 90mm legacy wall band.
  const front = zone.y+zone.depth;
  if (Math.abs(w.start.y-w.end.y)>eps || Math.min(w.start.y,w.end.y)<front-eps || Math.max(w.start.y,w.end.y)-front>w.thickness/2+0.045+eps) return false;
  if (Math.min(w.start.x,w.end.x)>zone.x+eps || Math.max(w.start.x,w.end.x)<zone.x+zone.width-eps) return false;
  const hosted = openings.filter(o=>o.hostWallId===w.id);
  if (hosted.length !== a.openingIds.length || new Set(hosted.map(o=>o.id)).size !== hosted.length || hosted.some(o=>!a.openingIds.includes(o.id))) return false;
  const length = Math.hypot(w.end.x-w.start.x,w.end.y-w.start.y);
  let cursor=0;
  for(const o of [...hosted].sort((x,y)=>x.offset-y.offset)) {
    if (!['window','passage','door'].includes(o.kind) || ![o.offset,o.width,o.height,o.sillHeight].every(Number.isFinite) || o.width<=0.02 || o.height<=0.02 || o.sillHeight<0 || o.sillHeight+o.height>w.height+eps) return false;
    const from=o.offset-o.width/2,to=o.offset+o.width/2;
    if (from<cursor-eps || to>length+eps) return false;
    // Each explicitly linked opening must actually intersect this zone's front span.
    const x0=w.start.x+(w.end.x-w.start.x)*from/length, x1=w.start.x+(w.end.x-w.start.x)*to/length;
    if (Math.min(x0,x1)<zone.x-eps || Math.max(x0,x1)>zone.x+zone.width+eps) return false;
    cursor=to;
  }
  return true;
}
