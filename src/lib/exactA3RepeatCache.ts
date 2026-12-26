import type {DrawingPdfWorkerRequest} from './planSvgWorkerProtocol';
import {normalizeProjectFootprintV4,resolveFootprintSetV4} from './projectFootprintV4';

/** Completed, deterministic normal A3 PDF only. No shared ArrayBuffer ownership, no persist. */
export const A3_REPEAT_CACHE_MAX_BYTES=1024*1024;
export const A3_REPEAT_CACHE_TTL_MS=60_000;
const KEY_MAX_BYTES=256*1024;
const OVERHEAD_BYTES=1024; // conservative fixed accounting for small key tuple/object
type Atom=string|number|boolean|undefined;
export type A3RepeatKey=Readonly<{atoms:readonly Atom[];bytes:number}>;
export type A3RepeatCacheTelemetry=Readonly<{state:'hit'|'miss'|'ineligible';retainedBytes:number}>;
const own=(o:object,k:string)=>Object.prototype.hasOwnProperty.call(o,k);
function plain(o:unknown):o is Record<string,unknown>{
 if(!o||typeof o!=='object')return false;
 const proto=Object.getPrototypeOf(o);
 return (proto===Object.prototype||proto===null)&&Reflect.ownKeys(o).every(k=>typeof k==='string'&&Object.prototype.propertyIsEnumerable.call(o,k));
}
const atomBytes=(v:Atom)=>typeof v==='string'?v.length*2:16;
const equal=(a:A3RepeatKey,b:A3RepeatKey)=>a.atoms.length===b.atoms.length&&a.atoms.every((v,i)=>Object.is(v,b.atoms[i]));
/** Only simple exact orthogonal rectangle source; all nonrectangular/ambiguous footprints bypass. */
function rectangleSource(request:DrawingPdfWorkerRequest):boolean{
 const doc=request.document,levelId=request.options.levelId??doc.levels[0]?.id;
 if(!levelId||doc.levels.filter(l=>l.id===levelId).length!==1)return false;
 const normalized=normalizeProjectFootprintV4(doc.project,{knownLevelIds:doc.levels.map(l=>l.id)});
 if(!normalized.ok)return false;
 const set=resolveFootprintSetV4(normalized.model,levelId);
 if(!set||set.regions.length!==1||set.regions[0].holes.length!==0)return false;
 const p=set.regions[0].outer.points;
 if(p.length!==4||p.some(v=>!Number.isFinite(v.x)||!Number.isFinite(v.y)))return false;
 const xs=new Set(p.map(v=>v.x)),ys=new Set(p.map(v=>v.y)),pairs=new Set(p.map(v=>v.x+','+v.y));
 return xs.size===2&&ys.size===2&&pairs.size===4&&p.every((v,i)=>{
  const n=p[(i+1)%4];return ((v.x===n.x)!==(v.y===n.y));
 });
}

export function makeExactA3RepeatKey(input:{
 request:DrawingPdfWorkerRequest; svg:string; imageCount:number; width:number;height:number; physicalWidthMm:number;physicalHeightMm:number;scale:number;background:string;fontFamily:string;fontReady:boolean;
}):A3RepeatKey|null{
 const {request,svg}=input; // actual render input already built by the normal pipeline
 const options=request.options,metadata=request.metadata;
 if(!input.fontReady||input.imageCount!==0||!Array.isArray(request.document.underlays)||request.document.underlays.length!==0
 ||(request.vectorDimensionsPreview!==undefined&&request.vectorDimensionsPreview!==false)||(request.grayZoningPreview!==undefined&&request.grayZoningPreview!==false)
 ||input.width!==3360||input.height!==2376||input.physicalWidthMm!==420||input.physicalHeightMm!==297||input.scale!==2.4||input.background!=='#fcfbf7'
 ||typeof svg!=='string'||svg.length*2>KEY_MAX_BYTES||/<(?:[^\s<>:]+:)?image(?:\s|\/?>)/i.test(svg))return null;
 if(!plain(options)||!plain(metadata)||typeof request.creationDate!=='string')return null;
 const optionNames=['levelId','respectLayerVisibility','drawingScaleMode','underlayDataUrls'] as const;
 const metadataNames=['fileId','title','subject','keywords','creator'] as const;
 if(Object.keys(options).some(k=>!(optionNames as readonly string[]).includes(k))||Object.keys(metadata).length!==metadataNames.length||metadataNames.some(k=>!own(metadata,k)||typeof metadata[k]!=='string'))return null;
 if(options.drawingScaleMode!=='jis'||(options.levelId!==undefined&&typeof options.levelId!=='string')
 ||(options.respectLayerVisibility!==undefined&&typeof options.respectLayerVisibility!=='boolean')
 ||(options.underlayDataUrls!==undefined&&(!plain(options.underlayDataUrls)||Reflect.ownKeys(options.underlayDataUrls).length!==0)))return null;
 if(!rectangleSource(request))return null;
 const atoms:Atom[]=['A3-normal-v1',svg,input.width,input.height,input.physicalWidthMm,input.physicalHeightMm,input.scale,input.background,input.fontFamily,request.creationDate,request.vectorDimensionsPreview,request.grayZoningPreview,
  own(options,'levelId'),options.levelId,own(options,'respectLayerVisibility'),options.respectLayerVisibility,own(options,'drawingScaleMode'),options.drawingScaleMode,
  own(options,'underlayDataUrls'),options.underlayDataUrls!==undefined,...metadataNames.map(k=>metadata[k])];
 const bytes=atoms.reduce<number>((sum,v)=>sum+atomBytes(v),OVERHEAD_BYTES);
 if(bytes>KEY_MAX_BYTES)return null;
 return Object.freeze({atoms:Object.freeze(atoms),bytes});
}
type Ticket=Readonly<{id:number;key:A3RepeatKey|null;eligible:boolean;hit:ArrayBuffer|null;state:A3RepeatCacheTelemetry['state']}>;
export class ExactA3RepeatCache{
 private entry:{key:A3RepeatKey;bytes:ArrayBuffer;completedAt:number}|null=null;
 private version=0;
 private active=new Set<number>();
 get retainedBytes(){return this.entry?this.entry.key.bytes+this.entry.bytes.byteLength:0;}
 clear(){this.entry=null;this.version+=1;}
 begin(key:A3RepeatKey|null,now:number):Ticket{
  const overlap=this.active.size>0;
  const id=++this.version;
  this.active.add(id);
  const eligible=key!==null&&!overlap&&Number.isFinite(now);
  if(!eligible){this.entry=null;return {id,key,eligible:false,hit:null,state:'ineligible'};}
  if(this.entry&&key!==null&&equal(this.entry.key,key)&&now>=this.entry.completedAt&&now-this.entry.completedAt<=A3_REPEAT_CACHE_TTL_MS){
   try{return {id,key,eligible:true,hit:this.entry.bytes.slice(0),state:'hit'};}catch{this.entry=null;} // best effort; normal render on copy failure
  }
  this.entry=null;
  return {id,key,eligible:true,hit:null,state:'miss'};
 }
 /** Copy before caller transfers its independently owned result; never publish a partial or failed PDF. */
 finish(ticket:Ticket,completed:ArrayBuffer|null,now:number):A3RepeatCacheTelemetry{
  const valid=this.active.has(ticket.id)&&ticket.id===this.version&&this.active.size===1;
  this.active.delete(ticket.id);
  if(valid&&ticket.eligible&&ticket.key!==null&&ticket.state==='miss'&&completed&&completed.byteLength>0&&Number.isFinite(now)&&ticket.key.bytes+completed.byteLength<=A3_REPEAT_CACHE_MAX_BYTES){
   try{this.entry={key:ticket.key,bytes:completed.slice(0),completedAt:now};}catch{this.entry=null;} // do not fail a completed export
  }
  return {state:ticket.state,retainedBytes:this.retainedBytes};
 }
 /** A failed transfer/render cannot leave an entry eligible, even if previously cached. */
 fail(ticket?:Ticket){if(ticket)this.active.delete(ticket.id);this.clear();}
}
