import type { FloorplanDocument, SamplePlanningGap, SamplePlanningMemo, SamplePlanningReferenceV1, StoreProject } from '../types';
import type { BusinessSampleManifest } from './businessSampleDocument';
import { rectInsideProjectFootprint } from './geometry';

type GeometrySource = Pick<FloorplanDocument,'project'|'levels'|'verticalConnections'|'zones'|'fixtures'|'obstacles'|'walls'|'openings'|'ceilings'>;
const MAX_GAPS=128, MAX_TEXT=2048, MAX_LAYOUT_KEY=512_000;
const ID=/^[A-Za-z0-9_-]{1,128}$/;
const BACKLOG=/^BL-[0-9]{3,4}$/;
const record=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const text=(v:unknown,max=MAX_TEXT):v is string=>typeof v==='string'&&v.length>0&&v.length<=max&&v.trim().length>0;
const safeId=(v:unknown):v is string=>typeof v==='string'&&ID.test(v);
const integer=(v:unknown):v is number=>typeof v==='number'&&Number.isSafeInteger(v);
const positiveMm=(v:unknown):v is number=>integer(v)&&v>0&&v<=120000;
const canonical=(v:unknown):string=>JSON.stringify(sortKeys(v))??'null';
function sortKeys(v:unknown):unknown{
 if(Array.isArray(v))return v.map(sortKeys);
 if(record(v))return Object.fromEntries(Object.keys(v).sort().flatMap(k=>v[k]===undefined?[]:[[k,sortKeys(v[k])]]));
 return v;
}
const byId=<T extends {id:string}>(rows:readonly T[])=>[...rows].sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
/** Compare only authoring geometry and placement relationships. Exact canonical
 * string, no rounding/hash collision, no annotation, pricing or view settings. */
export function planningGeometryKey(source:GeometrySource):string{
 const {project:p}=source;
 return canonical({
  project:[p.frontage,p.depth,p.shellPolygon??null,p.footprint??null,p.floorElevation,p.ceilingHeight],
  levels:byId(source.levels).map(x=>[x.id,x.elevation,x.height]),
  verticalConnections:byId(source.verticalConnections).map(x=>[x.id,x.kind,x.fromLevelId,x.toLevelId,x.from,x.to,x.width??null,x.depth??null,x.stairSpecification??null,x.elevatorSpecification??null,x.servedLevelIds??null]),
  zones:byId(source.zones).map(x=>[x.id,x.levelId,x.x,x.y,x.width,x.depth,x.polygon??null]),
  fixtures:byId(source.fixtures).map(x=>[x.id,x.levelId,x.x,x.y,x.width,x.depth,x.height??null,x.rotation,x.phase??null,x.placementMode??null,x.supportFixtureId??null,x.hostWallId??null,x.hostWallSide??null,x.wallMountBaseElevation??null]),
  obstacles:byId(source.obstacles).map(x=>[x.id,x.levelId,x.x,x.y,x.width,x.depth]),
  walls:byId(source.walls).map(x=>[x.id,x.levelId,x.start,x.end,x.thickness,x.height,x.baseOffset,x.phase]),
  openings:byId(source.openings).map(x=>[x.id,x.hostWallId,x.kind,x.offset,x.width,x.height,x.sillHeight,x.handing,x.operation,x.opensToward??null,x.leafCount??null]),
  ceilings:byId(source.ceilings).map(x=>[x.id,x.levelId,x.x,x.y,x.width,x.depth,x.polygon??null,x.elevation,x.thickness]),
 });
}
/** Non-security manifest revision identifier. Origin payload and exact baseline
 * are stored separately; never use this digest as a trust/admission decision. */
function manifestVersion(sample:BusinessSampleManifest):string{
 const source=canonical(sample);let h=2166136261;
 for(let i=0;i<source.length;i++)h=Math.imul(h^source.charCodeAt(i),16777619);
 return 'manifest-v1-fnv32-'+(h>>>0).toString(16).padStart(8,'0')+'-'+source.length;
}
function parseRect(v:unknown,W:number,D:number):readonly [number,number,number,number]|undefined{
 if(!Array.isArray(v)||v.length!==4||!v.every(integer))return undefined;
 const [x,y,w,d]=v as [number,number,number,number];
 if(x<0||y<0||w<=0||d<=0||x+w>W||y+d>D)return undefined;
 return [x,y,w,d];
}
/** Optional metadata is validated atomically. Invalid row, schema, rect or
 * duplicated key drops the reference, never the architectural document. A
 * source level deleted since import remains an immutable unresolved origin. */
export function sanitizePlanningReference(value:unknown):SamplePlanningReferenceV1|undefined{
 if(!record(value)||value.schemaVersion!==1||!record(value.origin))return undefined;
 const o=value.origin;
 if(o.sourceKind!=='builtin-business-sample'||!safeId(o.sampleId)||!safeId(o.sourceLevelId)
  ||typeof o.sourceVersion!=='string'||!/^manifest-v1-fnv32-[0-9a-f]{8}-[1-9][0-9]{0,8}$/.test(o.sourceVersion)
  ||!Array.isArray(o.originalFootprintMm)||o.originalFootprintMm.length!==2||!o.originalFootprintMm.every(positiveMm))return undefined;
 const [W,D]=o.originalFootprintMm as [number,number];
 if(!text(value.baselineLayoutKey,MAX_LAYOUT_KEY)||!Array.isArray(value.gaps)||value.gaps.length>MAX_GAPS)return undefined;
 // Only a canonical geometry object, not HTML/URL or an executable expression.
 try{
  const parsed=JSON.parse(value.baselineLayoutKey);
  if(!record(parsed)||canonical(parsed)!==value.baselineLayoutKey||!Array.isArray(parsed.project)||!Array.isArray(parsed.levels)||!Array.isArray(parsed.fixtures)
   ||!parsed.levels.some(row=>Array.isArray(row)&&row[0]===o.sourceLevelId)
   ||typeof parsed.project[0]!=='number'||typeof parsed.project[1]!=='number'
   ||Math.round(parsed.project[0]*1000)!==W||Math.round(parsed.project[1]*1000)!==D)return undefined;
 }catch{return undefined;}
 const gaps:SamplePlanningGap[]=[],keys=new Set<string>();
 for(const row of value.gaps){
  if(!record(row)||!safeId(row.key)||keys.has(row.key)||!text(row.label,256)||!text(row.reason)||!['P0','P1','P2'].includes(row.priority as string)||row.state!=='unplaced-reference'
   ||!Array.isArray(row.backlogIds)||row.backlogIds.length>32||!row.backlogIds.every(id=>typeof id==='string'&&BACKLOG.test(id))||new Set(row.backlogIds).size!==row.backlogIds.length)return undefined;
  if(row.sizeBasis!==undefined&&!text(row.sizeBasis,512))return undefined;
  const r=row.rectMm===undefined?undefined:parseRect(row.rectMm,W,D);
  if(row.rectMm!==undefined&&!r)return undefined;
  let candidateReference:SamplePlanningGap['candidateReference'];
  if(row.candidateReference!==undefined){
   const c=row.candidateReference;
   if(!record(c)||c.state!=='unregistered-reference'||!text(c.label,256))return undefined;
   candidateReference={label:c.label,state:'unregistered-reference'};
  }
  keys.add(row.key);
  gaps.push({key:row.key,label:row.label,priority:row.priority as SamplePlanningGap['priority'],backlogIds:[...row.backlogIds] as string[],reason:row.reason,state:'unplaced-reference',...(row.sizeBasis===undefined?{}:{sizeBasis:row.sizeBasis as string}),...(r?{rectMm:r}:{}),...(candidateReference?{candidateReference}:{})});
 }
 const planningMemos:SamplePlanningMemo[]=[];
 if(value.planningMemos!==undefined){
  if(!Array.isArray(value.planningMemos)||value.planningMemos.length>64)return undefined;
  const memoKeys=new Set<string>();
  for(const m of value.planningMemos){
   if(!record(m)||!safeId(m.key)||memoKeys.has(m.key)||!text(m.label,256)||!text(m.detail)||m.state!=='layout-trial-not-fulfillment'||'rectMm'in m||'requiredRectMm'in m)return undefined;
   if(m.backlogIds!==undefined&&(!Array.isArray(m.backlogIds)||m.backlogIds.length>32||!m.backlogIds.every(id=>typeof id==='string'&&BACKLOG.test(id))||new Set(m.backlogIds).size!==m.backlogIds.length))return undefined;
   memoKeys.add(m.key);
   planningMemos.push({key:m.key,label:m.label,detail:m.detail,state:'layout-trial-not-fulfillment',...(m.backlogIds===undefined?{}:{backlogIds:[...m.backlogIds as string[]]})});
  }
 }
 return {schemaVersion:1,origin:{sampleId:o.sampleId,sourceVersion:o.sourceVersion,sourceLevelId:o.sourceLevelId,originalFootprintMm:[W,D],sourceKind:'builtin-business-sample'},baselineLayoutKey:value.baselineLayoutKey,gaps,...(value.planningMemos===undefined?{}:{planningMemos})};
}
export function createSamplePlanningReference(sample:BusinessSampleManifest,normalized:GeometrySource,sourceLevelId='level_ground'):SamplePlanningReferenceV1|undefined{
 if(!normalized.levels.some(x=>x.id===sourceLevelId)||sample.gaps.some(x=>x.placementState!=='unplaced'))return undefined;
 return sanitizePlanningReference({
  schemaVersion:1,origin:{sampleId:sample.id,sourceVersion:manifestVersion(sample),sourceLevelId,originalFootprintMm:[...sample.footprintMm],sourceKind:'builtin-business-sample'},
  baselineLayoutKey:planningGeometryKey(normalized),...(sample.planningMemos===undefined?{}:{planningMemos:sample.planningMemos}),gaps:sample.gaps.map(g=>({key:g.key,label:g.label,priority:g.priority,backlogIds:[...(g.backlogIds??[])],reason:g.reason,state:'unplaced-reference',...(g.requiredRectMm===undefined?{}:{rectMm:g.requiredRectMm}),...(g.sizeBasis===undefined?{}:{sizeBasis:g.sizeBasis}),...(g.candidateReference===undefined?{}:{candidateReference:g.candidateReference})})),
 });
}
export type PlanningReferenceStatus='original-layout'|'edited-layout'|'source-level-missing';
export function planningReferenceStatus(source:GeometrySource):PlanningReferenceStatus|null{
 const r=source.project.planningReference;if(!r)return null;
 if(!source.levels.some(x=>x.id===r.origin.sourceLevelId))return 'source-level-missing';
 return planningGeometryKey(source)===r.baselineLayoutKey?'original-layout':'edited-layout';
}
export function planningGapRect(gap:SamplePlanningGap){
 if(!gap.rectMm)return null;
 const [x,y,width,depth]=gap.rectMm;return {x:x/1000,y:y/1000,width:width/1000,depth:depth/1000};
}
export function drawablePlanningGap(gap:SamplePlanningGap,reference:SamplePlanningReferenceV1,project:StoreProject,activeLevelId:string,status:PlanningReferenceStatus):boolean{
 const r=planningGapRect(gap);
 return !!r&&status!=='source-level-missing'&&activeLevelId===reference.origin.sourceLevelId&&rectInsideProjectFootprint(r,project,activeLevelId,0);
}
