import type { Level, TenantEvidenceV1 } from '../types';
import type { TenantFrontageFrame, TenantFrontageFrameIssue } from './tenantFrontageFrame';
import { deriveTenantFrontageFrame, isWithinTenantFrontageStation, tenantFrontageViewStation, unprojectTenantFrontagePlan } from './tenantFrontageFrame';

export interface TenantFrontageRectMm {
 startStationMm:number;endStationMm:number;bottomFlMm:number;topFlMm:number;
}
type ElementBase={id:string;evidence:TenantEvidenceV1};
export type TenantFrontageElementV1 =
 | (ElementBase & {kind:'panel';panelKind:'glass'|'opaque';rect:TenantFrontageRectMm})
 | (ElementBase & {kind:'entrance';rect:TenantFrontageRectMm})
 | (ElementBase & {kind:'sign';rect:TenantFrontageRectMm})
 | (ElementBase & {kind:'security-shutter';pose:'closed-reference';entranceId:string;rect:TenantFrontageRectMm})
 | (ElementBase & {kind:'unknown';rect:TenantFrontageRectMm|null});
/** Transient conceptual master. Not yet a persisted StoreProject field or approved facade. */
export interface TenantFrontageLayoutV1 {
 schemaVersion:1;coordinateUnit:'mm';id:string;tenantId:string;levelId:string;edgeId:string;
 /** Authored concept height; null means missing, never unlimited. */
 heightMm:number|null;
 evidence:TenantEvidenceV1;
 elements:TenantFrontageElementV1[];
}
export type TenantFrontageLayoutIssue =
 | 'invalid-layout'|'identity-mismatch'|'frontage-frame-hold'|'invalid-height'|'invalid-element'
 | 'duplicate-id'|'outside-station'|'outside-height'|'partition-overlap'|'sign-overlap'
 | 'sign-over-entrance'|'shutter-link-invalid'|'shutter-opening-mismatch'|'duplicate-shutter';
export type TenantFrontageElementLayer='partition'|'overlay'|'reference-only';
export interface TenantFrontageElementGeometry {
 id:string;kind:TenantFrontageElementV1['kind'];layer:TenantFrontageElementLayer;
 /** Canonical reference rectangle; unknown geometries never become partition or admitted components. */
 rect:TenantFrontageRectMm|null;
 widthMm:number|null;heightMm:number|null;areaMm2:number|null;
 viewRect:{leftMm:number;rightMm:number;bottomFlMm:number;topFlMm:number}|null;
 planEndpoints:{start:{x:number;y:number};end:{x:number;y:number}}|null;
}
export interface TenantFrontageLayoutMaster {
 layout:TenantFrontageLayoutV1;
 frame:TenantFrontageFrame;
 status:'concept-reference-only'|'needs-review';
 reviewIssues:string[];
 elements:TenantFrontageElementGeometry[];
 /** Partition includes entrances as allocated apertures, never counts sign/shutter/unknown overlays. */
 partitionAreaMm2:number;
 panelAreaMm2:number;
 entranceAreaMm2:number;
 unallocatedAreaMm2:number|null;
}
export type TenantFrontageLayoutResult =
 | {ok:true;master:TenantFrontageLayoutMaster}
 | {ok:false;issue:TenantFrontageLayoutIssue;elementIds?:string[];frameIssue?:TenantFrontageFrameIssue};

type Obj=Record<string,unknown>;
const obj=(v:unknown):v is Obj=>!!v&&typeof v==='object'&&!Array.isArray(v);
const keys=(v:Obj,required:string[],optional:string[]=[]):boolean=>
 required.every(k=>Object.hasOwn(v,k))&&Object.keys(v).every(k=>required.includes(k)||optional.includes(k));
const text=(v:unknown):v is string=>typeof v==='string'&&v.length>0&&v.length<=256&&v.trim()===v;
const id=(v:unknown):v is string=>text(v)&&v.length<=128&&/^[a-zA-Z0-9_.:-]+$/.test(v);
const finite=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v);
/** 0.1mm input grid; exact irrational endpoint exception is validated separately. */
const grid=(v:unknown):v is number=>finite(v)&&Math.abs(v)<=2_000_000&&Math.abs(v*10-Math.round(v*10))<=1e-6;
const EPS=1e-6;
function evidence(v:unknown):boolean{
 if(!obj(v))return false;
 if(v.state==='unknown')return keys(v,['state']);
 if(v.state!=='reference'||!keys(v,['state','label'],['documentRef','recordedOn'])||!text(v.label)
  ||(v.documentRef!==undefined&&!text(v.documentRef)))return false;
 if(v.recordedOn===undefined)return true;
 if(typeof v.recordedOn!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v.recordedOn))return false;
 const d=new Date(v.recordedOn+'T00:00:00Z');
 return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===v.recordedOn;
}
function validRect(v:unknown,frame:TenantFrontageFrame):v is Obj&TenantFrontageRectMm{
 if(!obj(v)||!keys(v,['startStationMm','endStationMm','bottomFlMm','topFlMm']))return false;
 const station=(r:unknown):r is number=>grid(r)||r===frame.lengthMmExact;
 return station(v.startStationMm)&&station(v.endStationMm)&&grid(v.bottomFlMm)&&grid(v.topFlMm)
  &&v.endStationMm-v.startStationMm>EPS&&v.topFlMm-v.bottomFlMm>EPS;
}
function sameRect(a:TenantFrontageRectMm,b:TenantFrontageRectMm):boolean{
 return a.startStationMm===b.startStationMm&&a.endStationMm===b.endStationMm&&a.bottomFlMm===b.bottomFlMm&&a.topFlMm===b.topFlMm;
}
function overlap(a:TenantFrontageRectMm,b:TenantFrontageRectMm):boolean{
 return Math.min(a.endStationMm,b.endStationMm)-Math.max(a.startStationMm,b.startStationMm)>EPS
  &&Math.min(a.topFlMm,b.topFlMm)-Math.max(a.bottomFlMm,b.bottomFlMm)>EPS;
}
const fail=(issue:TenantFrontageLayoutIssue,elementIds?:string[],frameIssue?:TenantFrontageFrameIssue):TenantFrontageLayoutResult=>
 ({ok:false,issue,...(elementIds?{elementIds}:{}),...(frameIssue?{frameIssue}:{})});

/** Validates a single explicit edge, independent of project facade/footprint.
 * All geometry is conceptual; no owner permission, load, fire, shutter motion, or lease admission. */
export function deriveTenantFrontageLayout(
 rawContext:unknown,level:Pick<Level,'id'|'elevation'|'height'>,raw:unknown,
):TenantFrontageLayoutResult{
 if(!obj(raw)||!keys(raw,['schemaVersion','coordinateUnit','id','tenantId','levelId','edgeId','heightMm','evidence','elements'])
  ||raw.schemaVersion!==1||raw.coordinateUnit!=='mm'||!id(raw.id)||!id(raw.tenantId)||!id(raw.levelId)||!id(raw.edgeId)
  ||!evidence(raw.evidence)||!Array.isArray(raw.elements)||raw.elements.length>256)return fail('invalid-layout');
 const frameResult=deriveTenantFrontageFrame(rawContext,level,raw.edgeId);
 if(!frameResult.ok)return fail('frontage-frame-hold',undefined,frameResult.issue);
 const frame=frameResult.frame;
 if(raw.tenantId!==frame.tenantId||raw.levelId!==frame.levelId||raw.edgeId!==frame.edgeId
  ||[frame.tenantId,frame.levelId,frame.edgeId].includes(raw.id))return fail('identity-mismatch');
 const levelHeightMm=frame.levelHeightM*1000;
 if(raw.heightMm!==null&&(!grid(raw.heightMm)||raw.heightMm<=0||raw.heightMm>levelHeightMm+EPS))return fail('invalid-height');
 const cap=raw.heightMm===null?levelHeightMm:raw.heightMm;
 const ids=new Set<string>([raw.id,frame.tenantId,frame.levelId,frame.edgeId,frame.startVertexId,frame.endVertexId]);
 const elements:TenantFrontageElementV1[]=[];
 for(const v of raw.elements){
  if(!obj(v)||!id(v.id)||!evidence(v.evidence))return fail('invalid-element');
  if(ids.has(v.id))return fail('duplicate-id',[v.id]);
  ids.add(v.id);
  const common=['id','kind','rect','evidence'];
  switch(v.kind){
   case 'panel':
    if(!keys(v,[...common,'panelKind'])||(v.panelKind!=='glass'&&v.panelKind!=='opaque'))return fail('invalid-element',[v.id]);
    break;
   case 'entrance':case 'sign':case 'unknown':
    if(!keys(v,common))return fail('invalid-element',[v.id]);break;
   case 'security-shutter':
    if(!keys(v,[...common,'pose','entranceId'])||v.pose!=='closed-reference'||!id(v.entranceId))return fail('invalid-element',[v.id]);break;
   default:return fail('invalid-element',[v.id]);
  }
  if(v.kind==='unknown'&&v.rect===null){
   elements.push(v as unknown as TenantFrontageElementV1);continue;
  }
  if(!validRect(v.rect,frame))return fail('invalid-element',[v.id]);
  const r=v.rect;
  if(!isWithinTenantFrontageStation(frame,r.startStationMm)||!isWithinTenantFrontageStation(frame,r.endStationMm))return fail('outside-station',[v.id]);
  if(r.bottomFlMm< -EPS||r.topFlMm>cap+EPS)return fail('outside-height',[v.id]);
  elements.push(v as unknown as TenantFrontageElementV1);
 }
 const partition=elements.filter((e):e is Extract<TenantFrontageElementV1,{kind:'panel'|'entrance'}>=>e.kind==='panel'||e.kind==='entrance');
 const entrances=partition.filter((e):e is Extract<TenantFrontageElementV1,{kind:'entrance'}>=>e.kind==='entrance');
 const signs=elements.filter((e):e is Extract<TenantFrontageElementV1,{kind:'sign'}>=>e.kind==='sign');
 const shutters=elements.filter((e):e is Extract<TenantFrontageElementV1,{kind:'security-shutter'}>=>e.kind==='security-shutter');
 for(let i=0;i<partition.length;i++)for(let j=i+1;j<partition.length;j++)
  if(overlap(partition[i].rect,partition[j].rect))return fail('partition-overlap',[partition[i].id,partition[j].id]);
 for(let i=0;i<signs.length;i++){
  for(let j=i+1;j<signs.length;j++)if(overlap(signs[i].rect,signs[j].rect))return fail('sign-overlap',[signs[i].id,signs[j].id]);
  for(const e of entrances)if(overlap(signs[i].rect,e.rect))return fail('sign-over-entrance',[signs[i].id,e.id]);
 }
 const shutterLinks=new Set<string>();
 for(const shutter of shutters){
  const entry=entrances.find(e=>e.id===shutter.entranceId);
  if(!entry)return fail('shutter-link-invalid',[shutter.id,shutter.entranceId]);
  if(shutterLinks.has(entry.id))return fail('duplicate-shutter',[shutter.id,entry.id]);
  if(!sameRect(shutter.rect,entry.rect))return fail('shutter-opening-mismatch',[shutter.id,entry.id]);
  shutterLinks.add(entry.id);
 }
 const reviewIssues:string[]=[];
 if(raw.heightMm===null)reviewIssues.push('frontage-height-unknown');
 if((raw.evidence as TenantEvidenceV1).state==='unknown')reviewIssues.push('layout-source-unknown');
 for(const e of elements){
  if(e.kind==='unknown')reviewIssues.push('element-type-unknown:'+e.id);
  if(e.evidence.state==='unknown')reviewIssues.push('element-source-unknown:'+e.id);
  if(e.kind==='security-shutter')reviewIssues.push('shutter-operation-fire-rating-unverified:'+e.id);
 }
 const area=(r:TenantFrontageRectMm)=>(r.endStationMm-r.startStationMm)*(r.topFlMm-r.bottomFlMm);
 const panelAreaMm2=partition.filter(e=>e.kind==='panel').reduce((a,e)=>a+area(e.rect),0);
 const entranceAreaMm2=entrances.reduce((a,e)=>a+area(e.rect),0);
 const partitionAreaMm2=panelAreaMm2+entranceAreaMm2;
 const geom=elements.map((e):TenantFrontageElementGeometry=>{
  const layer:TenantFrontageElementLayer=e.kind==='panel'||e.kind==='entrance'?'partition':e.kind==='unknown'?'reference-only':'overlay';
  const r=e.rect;
  if(!r)return {id:e.id,kind:e.kind,layer,rect:null,widthMm:null,heightMm:null,areaMm2:null,viewRect:null,planEndpoints:null};
  const x0=tenantFrontageViewStation(frame,r.startStationMm)!,x1=tenantFrontageViewStation(frame,r.endStationMm)!;
  return {id:e.id,kind:e.kind,layer,rect:{...r},widthMm:r.endStationMm-r.startStationMm,heightMm:r.topFlMm-r.bottomFlMm,
   areaMm2:e.kind==='unknown'?null:area(r),viewRect:{leftMm:Math.min(x0,x1),rightMm:Math.max(x0,x1),bottomFlMm:r.bottomFlMm,topFlMm:r.topFlMm},
   planEndpoints:{start:unprojectTenantFrontagePlan(frame,{stationMm:r.startStationMm,normalMm:0})!,end:unprojectTenantFrontagePlan(frame,{stationMm:r.endStationMm,normalMm:0})!}};
 });
 const layout=JSON.parse(JSON.stringify(raw)) as TenantFrontageLayoutV1;
 return {ok:true,master:{layout,frame,status:reviewIssues.length?'needs-review':'concept-reference-only',reviewIssues,elements:geom,
  partitionAreaMm2,panelAreaMm2,entranceAreaMm2,
  unallocatedAreaMm2:raw.heightMm===null?null:Math.max(0,frame.lengthMmExact*raw.heightMm-partitionAreaMm2)}};
}
