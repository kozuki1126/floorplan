import type { Level, TenantContextV1, TenantFrontageLayoutV1, TenantFrontageElementV1, TenantFrontageRectMm } from '../types';
import type { TenantFrontageLayoutIssue, TenantFrontageLayoutMaster } from './tenantFrontageLayout';
import { deriveTenantFrontageLayout } from './tenantFrontageLayout';
import type { TenantFrontageFrameIssue } from './tenantFrontageFrame';

export type TenantFrontageLayoutsIssue='invalid-collection'|'invalid-structure'|'duplicate-edge'|'duplicate-id'|'complexity-limit';
export type TenantFrontageLayoutHoldIssue='missing-context'|'foreign-level'|'context-id-conflict'|'layout-invalid';
export type TenantFrontageLayoutInspection =
 | {state:'concept-valid';layout:TenantFrontageLayoutV1;master:TenantFrontageLayoutMaster}
 | {state:'hold';layout:TenantFrontageLayoutV1;issue:TenantFrontageLayoutHoldIssue;layoutIssue?:TenantFrontageLayoutIssue;frameIssue?:TenantFrontageFrameIssue};
export type TenantFrontageLayoutsResult =
 | {ok:true;layouts:TenantFrontageLayoutV1[]|undefined;rows:TenantFrontageLayoutInspection[]}
 | {ok:false;issue:TenantFrontageLayoutsIssue;layoutIndex?:number};

type Obj=Record<string,unknown>;
const obj=(x:unknown):x is Obj=>!!x&&typeof x==='object'&&!Array.isArray(x);
const keys=(v:Obj,required:string[],optional:string[]=[]):boolean=>
 required.every(k=>Object.hasOwn(v,k))&&Object.keys(v).every(k=>required.includes(k)||optional.includes(k));
const text=(v:unknown):v is string=>typeof v==='string'&&v.length>0&&v.length<=256&&v.trim()===v;
const id=(v:unknown):v is string=>text(v)&&v.length<=128&&/^[a-zA-Z0-9_.:-]+$/.test(v);
const finite=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<=2_000_000;
const grid=(v:unknown):v is number=>finite(v)&&Math.abs(v*10-Math.round(v*10))<=1e-6;
const EPS=1e-6;
function evidence(v:unknown):boolean{
 if(!obj(v))return false;
 if(v.state==='unknown')return keys(v,['state']);
 if(v.state!=='reference'||!keys(v,['state','label'],['documentRef','recordedOn'])||!text(v.label)||(v.documentRef!==undefined&&!text(v.documentRef)))return false;
 if(v.recordedOn===undefined)return true;
 if(typeof v.recordedOn!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v.recordedOn))return false;
 const d=new Date(v.recordedOn+'T00:00:00Z');
 return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===v.recordedOn;
}
function rect(v:unknown):v is Obj&TenantFrontageRectMm{
 // Station endpoint can be irrational edge length from the authoring frame.
 // A current/valid frame checks grid-or-exact-endpoint without rounding.
 return obj(v)&&keys(v,['startStationMm','endStationMm','bottomFlMm','topFlMm'])
  &&finite(v.startStationMm)&&finite(v.endStationMm)&&grid(v.bottomFlMm)&&grid(v.topFlMm)
  &&v.startStationMm>=-EPS&&v.bottomFlMm>=-EPS
  &&v.endStationMm-v.startStationMm>EPS&&v.topFlMm-v.bottomFlMm>EPS;
}
const overlap=(a:TenantFrontageRectMm,b:TenantFrontageRectMm)=>Math.min(a.endStationMm,b.endStationMm)-Math.max(a.startStationMm,b.startStationMm)>EPS
 &&Math.min(a.topFlMm,b.topFlMm)-Math.max(a.bottomFlMm,b.bottomFlMm)>EPS;
const same=(a:TenantFrontageRectMm,b:TenantFrontageRectMm)=>a.startStationMm===b.startStationMm&&a.endStationMm===b.endStationMm&&a.bottomFlMm===b.bottomFlMm&&a.topFlMm===b.topFlMm;
/** Intrinsic shape and coherence independent of absent/changed facility context.
 * Relative-to-frame invalidity is not an excuse to discard valid authored data. */
function structuralLayout(v:unknown):TenantFrontageLayoutV1|null{
 if(!obj(v)||!keys(v,['schemaVersion','coordinateUnit','id','tenantId','levelId','edgeId','heightMm','evidence','elements'])
  ||v.schemaVersion!==1||v.coordinateUnit!=='mm'||!id(v.id)||!id(v.tenantId)||!id(v.levelId)||!id(v.edgeId)
  ||[v.tenantId,v.levelId,v.edgeId].includes(v.id)||!evidence(v.evidence)
  ||(v.heightMm!==null&&(!grid(v.heightMm)||v.heightMm<=0))||!Array.isArray(v.elements)||v.elements.length>256)return null;
 const elements:TenantFrontageElementV1[]=[];
 for(const e of v.elements){
  if(!obj(e)||!id(e.id)||!evidence(e.evidence)||[v.id,v.tenantId,v.levelId,v.edgeId].includes(e.id))return null;
  const common=['id','kind','rect','evidence'];
  switch(e.kind){
   case 'panel':if(!keys(e,[...common,'panelKind'])||(e.panelKind!=='glass'&&e.panelKind!=='opaque'))return null;break;
   case 'entrance':case 'sign':case 'unknown':if(!keys(e,common))return null;break;
   case 'security-shutter':if(!keys(e,[...common,'pose','entranceId'])||e.pose!=='closed-reference'||!id(e.entranceId))return null;break;
   default:return null;
  }
  if(!(e.kind==='unknown'&&e.rect===null)){
   if(!rect(e.rect)||(typeof v.heightMm==='number'&&e.rect.topFlMm>v.heightMm+EPS))return null;
  }
  elements.push(e as unknown as TenantFrontageElementV1);
 }
 const partition=elements.filter((e):e is Extract<TenantFrontageElementV1,{kind:'panel'|'entrance'}>=>e.kind==='panel'||e.kind==='entrance');
 const entries=partition.filter((e):e is Extract<TenantFrontageElementV1,{kind:'entrance'}>=>e.kind==='entrance');
 const signs=elements.filter((e):e is Extract<TenantFrontageElementV1,{kind:'sign'}>=>e.kind==='sign');
 const shutters=elements.filter((e):e is Extract<TenantFrontageElementV1,{kind:'security-shutter'}>=>e.kind==='security-shutter');
 for(let a=0;a<partition.length;a++)for(let b=a+1;b<partition.length;b++)if(overlap(partition[a].rect,partition[b].rect))return null;
 for(let a=0;a<signs.length;a++){
  for(let b=a+1;b<signs.length;b++)if(overlap(signs[a].rect,signs[b].rect))return null;
  if(entries.some(e=>overlap(e.rect,signs[a].rect)))return null;
 }
 const linked=new Set<string>();
 for(const s of shutters){
  const e=entries.find(p=>p.id===s.entranceId);
  if(!e||linked.has(e.id)||!same(e.rect,s.rect))return null;
  linked.add(e.id);
 }
 return JSON.parse(JSON.stringify(v)) as TenantFrontageLayoutV1;
}
/** Native-v4 conceptual authoring metadata. Intrinsic malformed data fails atomically.
 * Semantic stale remains serialized and inspectable as HOLD; never auto-rebind/drop.
 * Consumers MUST use concept-valid rows only. No drawing, placement or approval here. */
export function inspectTenantFrontageLayoutsV1(
 raw:unknown,context:TenantContextV1|undefined,levels:readonly Pick<Level,'id'|'elevation'|'height'>[],
):TenantFrontageLayoutsResult{
 if(raw===undefined)return {ok:true,layouts:undefined,rows:[]};
 if(!Array.isArray(raw))return {ok:false,issue:'invalid-collection'};
 if(raw.length>32)return {ok:false,issue:'complexity-limit'};
 const ids=new Set<string>(),edges=new Set<string>(),layouts:TenantFrontageLayoutV1[]=[];
 let total=0;
 for(let i=0;i<raw.length;i++){
  const layout=structuralLayout(raw[i]);
  if(!layout)return {ok:false,issue:'invalid-structure',layoutIndex:i};
  if(edges.has(layout.edgeId))return {ok:false,issue:'duplicate-edge',layoutIndex:i};
  edges.add(layout.edgeId);total+=layout.elements.length;
  if(total>2048)return {ok:false,issue:'complexity-limit',layoutIndex:i};
  for(const token of [layout.id,...layout.elements.map(e=>e.id)]){
   if(ids.has(token))return {ok:false,issue:'duplicate-id',layoutIndex:i};
   ids.add(token);
  }
  layouts.push(layout);
 }
 const candidates=context?levels.filter(l=>l.id===context.levelId):[];
 const contextIds=new Set<string>([...levels.map(l=>l.id),...(context?[context.id,...context.vertices.map(v=>v.id),...context.edges.map(e=>e.id),...context.commonAreas.map(a=>a.id),
  ...context.fixedReferences.map(a=>a.id),...context.heightLimits.map(a=>a.id),...context.utilityHandoffs.map(a=>a.id)]:[])]);
 const rows:TenantFrontageLayoutInspection[]=layouts.map(layout=>{
  if(!context)return {state:'hold',layout,issue:'missing-context'};
  if(candidates.length!==1)return {state:'hold',layout,issue:'foreign-level'};
  if([layout.id,...layout.elements.map(e=>e.id)].some(i=>contextIds.has(i)))return {state:'hold',layout,issue:'context-id-conflict'};
  const r=deriveTenantFrontageLayout(context,candidates[0],layout);
  return r.ok?{state:'concept-valid',layout,master:r.master}:{state:'hold',layout,issue:'layout-invalid',layoutIssue:r.issue,...(r.frameIssue?{frameIssue:r.frameIssue}:{})};
 });
 return {ok:true,layouts,rows};
}
