import type { Point, TenantContextV1 } from '../types';

type Obj = Record<string, unknown>;
type GridPoint = { x: number; y: number };
const GRID = 10000; // m -> 0.1 mm; no coordinate rounding during normalization.
const MAX_M = 1000;
const MAX_POINTS = 64;
const MAX_RECORDS = 32;
const MAX_TOTAL_POINTS = 512;
const roles = ['mall-front','service','party-wall','exterior','unknown'];
const owners = ['landlord','tenant','shared','unknown'];
const kinds = ['column','shaft','beam','ceiling','partition','other'];
const utilities = ['power','water','drain','gas','exhaust','refrigerant','data'];
const obj = (v:unknown): v is Obj => !!v && typeof v==='object' && !Array.isArray(v);
const keys = (v:Obj, required:string[], optional:string[]=[]):boolean =>
 required.every(k=>Object.hasOwn(v,k)) && Object.keys(v).every(k=>required.includes(k)||optional.includes(k));
const text = (v:unknown): v is string => typeof v==='string' && v.length>0 && v.length<=256 && v.trim()===v;
const id = (v:unknown):v is string => text(v) && v.length<=128 && /^[a-zA-Z0-9_.:-]+$/.test(v);
const oneOf = (v:unknown,a:string[]):boolean => typeof v==='string' && a.includes(v);
const metric = (v:unknown):v is number => typeof v==='number' && Number.isFinite(v) && Math.abs(v)<=MAX_M
 && Math.abs(v*GRID-Math.round(v*GRID))<=1e-6;
const date = (v:unknown):boolean => {
 if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;
 const d=new Date(v+'T00:00:00Z');
 return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===v;
};
function evidence(v:unknown):boolean {
 if(!obj(v))return false;
 if(v.state==='unknown')return keys(v,['state']);
 return v.state==='reference'&&keys(v,['state','label'],['documentRef','recordedOn'])&&text(v.label)
  &&(v.documentRef===undefined||text(v.documentRef))&&(v.recordedOn===undefined||date(v.recordedOn));
}
function point(v:unknown,vertices=false):v is Obj & Point {
 return obj(v)&&keys(v,vertices?['x','y','id']:['x','y'])&&metric(v.x)&&metric(v.y)&&(!vertices||id(v.id));
}
const g=(p:Point):GridPoint=>({x:Math.round(p.x*GRID),y:Math.round(p.y*GRID)});
const eq=(a:GridPoint,b:GridPoint)=>a.x===b.x&&a.y===b.y;
const cross=(a:GridPoint,b:GridPoint,c:GridPoint)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
const on=(a:GridPoint,b:GridPoint,c:GridPoint)=>cross(a,b,c)===0
 &&c.x>=Math.min(a.x,b.x)&&c.x<=Math.max(a.x,b.x)&&c.y>=Math.min(a.y,b.y)&&c.y<=Math.max(a.y,b.y);
const opposing=(a:number,b:number)=>(a<0&&b>0)||(a>0&&b<0);
function properCross(a:GridPoint,b:GridPoint,c:GridPoint,d:GridPoint){
 return opposing(cross(a,b,c),cross(a,b,d))&&opposing(cross(c,d,a),cross(c,d,b));
}
function touches(a:GridPoint,b:GridPoint,c:GridPoint,d:GridPoint){
 return properCross(a,b,c,d)||on(a,b,c)||on(a,b,d)||on(c,d,a)||on(c,d,b);
}
function pairs(p:GridPoint[]):[GridPoint,GridPoint][]{return p.map((a,i)=>[a,p[(i+1)%p.length]]);}
function area2(p:GridPoint[]):bigint {
 return pairs(p).reduce((a,[b,c])=>a+BigInt(b.x)*BigInt(c.y)-BigInt(b.y)*BigInt(c.x),0n);
}
/** Bounded exact grid topology: shared perimeter is legal, self-intersections and retraced edges are not. */
function ring(v:unknown,vertices=false):GridPoint[]|null {
 if(!Array.isArray(v)||v.length<3||v.length>MAX_POINTS||!v.every(p=>point(p,vertices)))return null;
 const p=v.map(g), es=pairs(p);
 if(new Set(p.map(a=>a.x+','+a.y)).size!==p.length||area2(p)===0n)return null;
 for(let i=0;i<p.length;i++){
  const [a,b]=es[i],c=es[(i+1)%p.length][1];
  if(cross(a,b,c)===0&&(on(a,b,c)||on(b,c,a)))return null;
  for(let j=i+1;j<p.length;j++){
   if(j===i+1||(i===0&&j===p.length-1))continue;
   if(touches(a,b,...es[j]))return null;
  }
 }
 return p;
}
/** Winding on integer or half-grid points (represented doubled to preserve exact arithmetic). */
function strictInsideDoubled(q:GridPoint,p:GridPoint[]):boolean{
 let winding=0;
 for(const [u,v] of pairs(p)){
  const a={x:u.x*2,y:u.y*2},b={x:v.x*2,y:v.y*2};
  if(on(a,b,q))return false;
  if(a.y<=q.y&&b.y>q.y&&cross(a,b,q)>0)winding++;
  if(a.y>q.y&&b.y<=q.y&&cross(a,b,q)<0)winding--;
 }
 return winding!==0;
}
function boundaryInterior(a:GridPoint[],b:GridPoint[]):boolean{
 for(const [u,v] of pairs(a)){
  const points=[u,v,...b.filter(q=>on(u,v,q))];
  const axis=Math.abs(v.x-u.x)>=Math.abs(v.y-u.y)?'x':'y';
  points.sort((p,q)=>p[axis]-q[axis]);
  for(let i=1;i<points.length;i++){
   const p=points[i-1],q=points[i];
   if(!eq(p,q)&&strictInsideDoubled({x:p.x+q.x,y:p.y+q.y},b))return true;
  }
 }
 return false;
}
function polygonsOverlap(a:GridPoint[],b:GridPoint[]):boolean{
 const as=pairs(a),bs=pairs(b);
 const aw=area2(a)>0n,bw=area2(b)>0n;
 for(const [u,v] of as)for(const [p,q] of bs){
  if(properCross(u,v,p,q))return true;
  if(cross(u,v,p)===0&&cross(u,v,q)===0){
   const axis=Math.abs(v.x-u.x)>=Math.abs(v.y-u.y)?'x':'y';
   const overlap=Math.min(Math.max(u[axis],v[axis]),Math.max(p[axis],q[axis]))-Math.max(Math.min(u[axis],v[axis]),Math.min(p[axis],q[axis]));
   const sameDirection=(v[axis]>u[axis])===(q[axis]>p[axis]);
   if(overlap>0&&((aw===bw)===sameDirection))return true;
  }
 }
 return a.some(p=>strictInsideDoubled({x:p.x*2,y:p.y*2},b))||b.some(p=>strictInsideDoubled({x:p.x*2,y:p.y*2},a))
 ||boundaryInterior(a,b)||boundaryInterior(b,a);
}
const records=(v:unknown):v is Obj[]=>Array.isArray(v)&&v.length<=MAX_RECORDS&&v.every(obj);
const metricOrNull=(v:unknown):boolean=>v===null||metric(v);
const boundedPositive=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=1e12;

/** Structural validation only: no legal/landlord approval, utility capacity verification, or geometry admission. */
export function sanitizeTenantContextV1(raw:unknown,knownLevelIds?:ReadonlySet<string>):TenantContextV1|null {
 if(!obj(raw)||!keys(raw,['schemaVersion','coordinateUnit','mode','id','levelId','facilityName','unitName','evidence','vertices','edges','primaryFrontEdgeId','commonAreas','fixedReferences','heightLimits','utilityHandoffs'])
  ||raw.schemaVersion!==1||raw.coordinateUnit!=='m'||raw.mode!=='commercial-tenant'||!id(raw.id)||!id(raw.levelId)
  ||(knownLevelIds&&!knownLevelIds.has(raw.levelId))||!text(raw.facilityName)||!text(raw.unitName)||!evidence(raw.evidence))return null;
 const perimeter=ring(raw.vertices,true);
 if(!perimeter||!Array.isArray(raw.vertices)||!Array.isArray(raw.edges)||raw.edges.length!==raw.vertices.length
  ||!records(raw.commonAreas)||!records(raw.fixedReferences)||!records(raw.heightLimits)||!records(raw.utilityHandoffs))return null;
 const ids=new Set<string>([raw.id]);
 const claim=(v:unknown):boolean=>{
  if(!id(v)||ids.has(v))return false;
  ids.add(v);return true;
 };
 for(const v of raw.vertices)if(!claim(v.id))return null;
 for(let i=0;i<raw.edges.length;i++){
  const e:unknown=raw.edges[i];
  if(!obj(e)||!keys(e,['id','startVertexId','endVertexId','role','owner','evidence'])||!claim(e.id)
   ||e.startVertexId!==raw.vertices[i].id||e.endVertexId!==raw.vertices[(i+1)%raw.vertices.length].id
   ||!oneOf(e.role,roles)||!oneOf(e.owner,owners)||!evidence(e.evidence))return null;
 }
 if(raw.primaryFrontEdgeId!==null&&(!id(raw.primaryFrontEdgeId)||!raw.edges.some(e=>e.id===raw.primaryFrontEdgeId&&e.role==='mall-front')))return null;
 let total=perimeter.length;
 const common:GridPoint[][]=[];
 const checkRing=(v:unknown):GridPoint[]|null=>{
  const p=ring(v);
  if(!p)return null;
  total+=p.length;return total<=MAX_TOTAL_POINTS?p:null;
 };
 for(const a of raw.commonAreas){
  if(!keys(a,['id','name','polygon','evidence'])||!claim(a.id)||!text(a.name)||!evidence(a.evidence))return null;
  const p=checkRing(a.polygon);
  if(!p||polygonsOverlap(perimeter,p)||common.some(q=>polygonsOverlap(p,q)))return null;
  common.push(p);
 }
 for(const a of raw.fixedReferences){
  if(!keys(a,['id','name','kind','owner','polygon','bottomFlM','topFlM','evidence'])||!claim(a.id)||!text(a.name)
   ||!oneOf(a.kind,kinds)||a.owner!=='landlord'||!evidence(a.evidence)||!checkRing(a.polygon)
   ||!metricOrNull(a.bottomFlM)||!metricOrNull(a.topFlM))return null;
  if((a.bottomFlM===null)!==(a.topFlM===null))return null;
  if(metric(a.bottomFlM)&&metric(a.topFlM)&&a.topFlM<=a.bottomFlM)return null;
 }
 for(const a of raw.heightLimits){
  if(!keys(a,['id','name','polygon','maxFlM','evidence'])||!claim(a.id)||!text(a.name)||!evidence(a.evidence)||!checkRing(a.polygon)
   ||!(a.maxFlM===null||(metric(a.maxFlM)&&a.maxFlM>0)))return null;
 }
 for(const a of raw.utilityHandoffs){
  if(!keys(a,['id','name','kind','location','capacity','evidence'])||!claim(a.id)||!text(a.name)
   ||!oneOf(a.kind,utilities)||!evidence(a.evidence))return null;
  if(a.location!==null&&(!obj(a.location)||!keys(a.location,['x','y','flM'])||!metric(a.location.x)||!metric(a.location.y)||!metric(a.location.flM)))return null;
  if(a.capacity!==null&&(!obj(a.capacity)||!keys(a.capacity,['value','unit'])||!boundedPositive(a.capacity.value)||!text(a.capacity.unit)))return null;
 }
 // All retained fields are validated and bounded, no generated defaults or IDs. Return detached input.
 return JSON.parse(JSON.stringify(raw)) as TenantContextV1;
}
