import type { FloorplanDocument, Point } from '../types';

/** KPA1, first deliberately narrow source-only authority inspection.
 * No mutation, no construction, renderer, storage, generated topology, permissions,
 * compliance or generic tenant-wall authority. Only one rectangular kitchen front (+Y).
 * Stable explicit source reference; not inferred from walls, material or zone kind.
 * All record coordinates/dimensions use integer 0.1mm units. */
export interface KitchenFrontAuthorityV1 {
  schemaVersion:1;
  basis:'authored-design-reference';
  zoneId:string;
  levelId:string;
  edge:{startX01mm:number;endX01mm:number;y01mm:number};
  wallId:string;
  openingId:string;
  trim:{appearance:'legacy-portal-illustrative';jamb01mm:number;head01mm:number;outerHeight01mm:number;depth01mm:number};
}
type Source=Pick<FloorplanDocument,'project'|'levels'|'zones'|'walls'|'openings'|'materials'>;
type Issue='invalid-record'|'wrong-scope'|'invalid-zone'|'stale-edge'|'invalid-host'|'generated-conflict'|'boundary-conflict'|'invalid-material'|'invalid-opening'|'invalid-trim'|'read-only'|'locked';
type Fail={ok:false;issue:Issue};
export type KitchenFrontAuthorityResult={ok:true;reference?:KitchenFrontAuthorityV1;gross?:{fromX01mm:number;toX01mm:number;height01mm:number};clear?:{fromX01mm:number;toX01mm:number;width01mm:number;height01mm:number;upperVoidFrom01mm:number;upperVoidTo01mm:number};scope:'source-reference-only'}|Fail;
const fail=(issue:Issue):Fail=>({ok:false,issue});
const obj=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v)&&(Object.getPrototypeOf(v)===Object.prototype||Object.getPrototypeOf(v)===null);
const keys=(v:Record<string,unknown>,k:readonly string[])=>Object.keys(v).length===k.length&&k.every(n=>Object.hasOwn(v,n));
const id=(v:unknown):v is string=>typeof v==='string'&&/^[A-Za-z0-9_.:-]{1,128}$/.test(v);
const integer=(n:unknown):n is number=>typeof n==='number'&&Number.isSafeInteger(n)&&Math.abs(n)<=100000000;
const pos=(n:unknown):n is number=>integer(n)&&n>0;
const units=(m:number):number|null=>Number.isFinite(m)&&Math.abs(m)<=10000&&Math.round(m*10000)/10000===m?Math.round(m*10000):null;
const p01=(p:Point)=>({x:units(p.x),y:units(p.y)});
/** Record validation is deliberately separate from authorization to edit. Read-only and
 * locked sources can still be inspected; mutation admission rejects them explicitly. */
export function inspectKitchenFrontAuthorityV1(raw:unknown,source:Source):KitchenFrontAuthorityResult {
 if(raw===undefined)return {ok:true,scope:'source-reference-only'};
 if(!obj(raw)||!keys(raw,['schemaVersion','basis','zoneId','levelId','edge','wallId','openingId','trim'])||raw.schemaVersion!==1||raw.basis!=='authored-design-reference'||!id(raw.zoneId)||!id(raw.levelId)||!id(raw.wallId)||!id(raw.openingId)||!obj(raw.edge)||!keys(raw.edge,['startX01mm','endX01mm','y01mm'])||!integer(raw.edge.startX01mm)||!integer(raw.edge.endX01mm)||!integer(raw.edge.y01mm)||!obj(raw.trim)||!keys(raw.trim,['appearance','jamb01mm','head01mm','outerHeight01mm','depth01mm'])||raw.trim.appearance!=='legacy-portal-illustrative'||!pos(raw.trim.jamb01mm)||!pos(raw.trim.head01mm)||!pos(raw.trim.outerHeight01mm)||!pos(raw.trim.depth01mm))return fail('invalid-record');
 const edge=raw.edge as unknown as KitchenFrontAuthorityV1['edge'];
 const trim=raw.trim as unknown as KitchenFrontAuthorityV1['trim'];
 // Initial scope one standalone level and no custom shell path / tenant context.
 if(source.project.tenantContext!==undefined||source.project.shellPolygon!==undefined||source.levels.length!==1||source.levels[0].id!==raw.levelId)return fail('wrong-scope');
 const level=source.levels[0];const H=units(level.height),W=units(source.project.frontage),D=units(source.project.depth);
 if(H===null||W===null||D===null||H<=0||W<=0||D<=0||units(level.elevation)===null||units(source.project.ceilingHeight)!==H)return fail('wrong-scope');
 // V4 exact rectangular footprint: never assume the bounding box is the actual shell.
 const fp=source.project.footprint;if(!fp||fp.schemaVersion!==4||fp.coordinateUnit!=='m'||fp.levelOverrides.length!==0||fp.base.regions.length!==1)return fail('wrong-scope');
 const ring=fp.base.regions[0];if(ring.holes.length!==0||ring.outer.points.length!==4)return fail('wrong-scope');
 const corners=new Set(['0,0',W+',0',W+','+D,'0,'+D]);const ringPoints=ring.outer.points.map(p01);
 if(!ringPoints.every((p,i)=>p.x!==null&&p.y!==null&&corners.has(String(p.x)+','+String(p.y))&&(p.x===ringPoints[(i+1)%4].x||p.y===ringPoints[(i+1)%4].y))||new Set(ringPoints.map(p=>String(p.x)+','+String(p.y))).size!==4)return fail('wrong-scope');
 const matches=source.zones.filter(z=>z.id===raw.zoneId);if(matches.length!==1)return fail('invalid-zone');
 const z=matches[0];const x=units(z.x),y=units(z.y),w=units(z.width),d=units(z.depth);
 if(z.kind!=='kitchen'||z.levelId!==level.id||z.polygon!==undefined||x===null||y===null||w===null||d===null||w<=0||d<=0||x<0||y<0||x+w>W||y+d>=D)return fail('invalid-zone');
 if(edge.startX01mm!==x||edge.endX01mm!==x+w||edge.y01mm!==y+d)return fail('stale-edge');
 // Do not accept a fabricated generated id or mix generated ownership in this first slice.
 if(source.walls.some(w=>w.levelId===level.id&&w.id.startsWith('za-wall-'))||raw.openingId.startsWith('za-opening-'))return fail('generated-conflict');
 const hosts=source.walls.filter(w=>w.id===raw.wallId);if(hosts.length!==1)return fail('invalid-host');
 const host=hosts[0];const a=p01(host.start),b=p01(host.end);const t=units(host.thickness);
 if(host.levelId!==level.id||host.phase==='demolish'||units(host.baseOffset)!==0||units(host.height)!==H||t===null||t<=0||a.y!==edge.y01mm||b.y!==edge.y01mm||!((a.x===edge.startX01mm&&b.x===edge.endX01mm)||(b.x===edge.startX01mm&&a.x===edge.endX01mm)))return fail('invalid-host');
 // Conservative first slice: unrelated wall bounding boxes cannot intersect the
 // open front span and centreline; endpoint-only contacts are not a duplicate.
 // Never generalize this to a construction joint or collision test.
 for(const other of source.walls){
  if(other===host||other.levelId!==level.id||other.phase==='demolish')continue;
  const p=p01(other.start),q=p01(other.end);
  if(p.x===null||p.y===null||q.x===null||q.y===null)return fail('boundary-conflict');
  if(Math.max(p.x,q.x)>edge.startX01mm&&Math.min(p.x,q.x)<edge.endX01mm&&Math.min(p.y,q.y)<=edge.y01mm&&Math.max(p.y,q.y)>=edge.y01mm)return fail('boundary-conflict');
 }
 const mats=source.materials.filter(m=>m.id===host.materialId);
 if(mats.length!==1||mats[0].category!=='wall'||mats[0].opacity!==1||!/^#[0-9a-f]{6}$/i.test(mats[0].baseColor)||![mats[0].roughness,mats[0].metalness].every(v=>Number.isFinite(v)&&v>=0&&v<=1)||!Number.isFinite(mats[0].textureScale)||mats[0].textureScale<=0)return fail('invalid-material');
 const hosted=source.openings.filter(o=>o.hostWallId===host.id),om=source.openings.filter(o=>o.id===raw.openingId);
 if(hosted.length!==1||om.length!==1||hosted[0]!==om[0])return fail('invalid-opening');
 const opening=om[0];const offset=units(opening.offset),width=units(opening.width);
 if(opening.kind!=='passage'||opening.operation!=='none'||opening.leafAppearance!==undefined||opening.leafCount!==undefined||opening.opensToward!==undefined||units(opening.sillHeight)!==0||units(opening.height)!==H||offset===null||width===null||width<=0||width%2!==0)return fail('invalid-opening');
 const center=a.x===edge.startX01mm?x+offset:x+w-offset;const from=center-width/2,to=center+width/2;
 if(from<=x||to>=x+w)return fail('invalid-opening');
 if(trim.jamb01mm*2>=width||trim.head01mm>=trim.outerHeight01mm||trim.outerHeight01mm>=H||trim.depth01mm<t)return fail('invalid-trim');
 const reference:KitchenFrontAuthorityV1={schemaVersion:1,basis:'authored-design-reference',zoneId:raw.zoneId,levelId:raw.levelId,edge:{...edge},wallId:raw.wallId,openingId:raw.openingId,trim:{...trim}};
 return {ok:true,reference,gross:{fromX01mm:from,toX01mm:to,height01mm:H},clear:{fromX01mm:from+trim.jamb01mm,toX01mm:to-trim.jamb01mm,width01mm:width-2*trim.jamb01mm,height01mm:trim.outerHeight01mm-trim.head01mm,upperVoidFrom01mm:trim.outerHeight01mm,upperVoidTo01mm:H},scope:'source-reference-only'};
}
export function admitKitchenFrontAuthorityEditV1(raw:unknown,source:Source,activeLevelId:string,readOnly:boolean):KitchenFrontAuthorityResult{
 if(readOnly)return fail('read-only');
 const result=inspectKitchenFrontAuthorityV1(raw,source);
 if(!result.ok||!result.reference)return result;
 const r=result.reference;
 if(activeLevelId!==r.levelId)return fail('wrong-scope');
 if(source.levels.some(l=>l.id===r.levelId&&l.locked)||source.zones.some(z=>z.id===r.zoneId&&z.locked)||source.walls.some(w=>w.id===r.wallId&&w.locked)||source.openings.some(o=>o.id===r.openingId&&o.locked))return fail('locked');
 return result;
}
