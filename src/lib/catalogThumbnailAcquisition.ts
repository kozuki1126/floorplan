/** Isolated lazy catalog thumbnail pilot. No component hook, DOM, fetch, image data,
 * manifest file, initial request or registration. Every effect is injected by caller.
 * Three exact existing Near source IDs for independent third candidate; TRE universal alpha HOLD remains; source-conditioned S1 silhouette only. A missing/mismatched manifest fails closed. */
export const THUMBNAIL_EXPECTED_NEAR=Object.freeze({
 'storeexpress-61-830-18-1-white-smalltop-open-h1100':'aa53d4ee19006db63b0d1ab9a1fcb8885e37ad247847f936833ec7d4a878e7f2',
 'hoshizaki-hr120bt-handle683':'53735430e5395689eca6fd531e28046a993c663cec7e5b0b499cde383439bd64',
 'tanico-tre-wt150nb':'3e21cdca239a063934374af34548a76255cd2b9b78f5d02d0e74c90b1d24a8cd',
} as const);
export const THUMBNAIL_EDGE=128,THUMBNAIL_BYTE_LIMIT=24*1024,THUMBNAIL_CACHE_LIMIT=72*1024;
export const THUMBNAIL_MIME='image/webp';
const HEX64=/^[0-9a-f]{64}$/;
const isRecord=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==='object'&&!Array.isArray(x);
const expectedId=(id:string):id is keyof typeof THUMBNAIL_EXPECTED_NEAR=>Object.prototype.hasOwnProperty.call(THUMBNAIL_EXPECTED_NEAR,id);
export interface ThumbnailManifestEntry {readonly presetId:keyof typeof THUMBNAIL_EXPECTED_NEAR;readonly nearSHA:string;readonly imageSHA:string;readonly filename:string;readonly bytes:number;readonly mime:typeof THUMBNAIL_MIME;readonly width:128;readonly height:128;}
/** Trusted build-time manifest is injected only after independent actual image proof. Empty/null returns disabled. */
export type ThumbnailManifest=ReadonlyMap<string,ThumbnailManifestEntry>;
export function validateThumbnailManifest(raw:unknown):ThumbnailManifest|null{
 if(!Array.isArray(raw)||raw.length!==Object.keys(THUMBNAIL_EXPECTED_NEAR).length)return null;
 const map=new Map<string,ThumbnailManifestEntry>();let total=0;
 for(const x of raw){
  if(!isRecord(x)||typeof x.presetId!=='string'||!expectedId(x.presetId)||map.has(x.presetId)||
    typeof x.nearSHA!=='string'||x.nearSHA!==THUMBNAIL_EXPECTED_NEAR[x.presetId]||
    typeof x.imageSHA!=='string'||!HEX64.test(x.imageSHA)||typeof x.filename!=='string'||
    x.filename!==`${x.presetId}-${x.nearSHA.slice(0,16)}-${x.imageSHA.slice(0,16)}.webp`||
    typeof x.bytes!=='number'||!Number.isSafeInteger(x.bytes)||x.bytes<16||x.bytes>THUMBNAIL_BYTE_LIMIT||
    x.mime!==THUMBNAIL_MIME||x.width!==THUMBNAIL_EDGE||x.height!==THUMBNAIL_EDGE)return null;
  total+=x.bytes;if(total>THUMBNAIL_CACHE_LIMIT)return null;
  map.set(x.presetId,Object.freeze({presetId:x.presetId,nearSHA:x.nearSHA,imageSHA:x.imageSHA,filename:x.filename,bytes:x.bytes,mime:THUMBNAIL_MIME,width:128,height:128}));
 }
 return map;
}
/** Same origin and known fixed static public path. file:// and malformed origin are fallback, never fetch. */
export function thumbnailURL(appHref:string,entry:ThumbnailManifestEntry):string|null{
 try{
  const app=new URL(appHref);
  if(!['http:','https:'].includes(app.protocol)||app.username||app.password||!expectedId(entry.presetId)||entry.nearSHA!==THUMBNAIL_EXPECTED_NEAR[entry.presetId]||!HEX64.test(entry.imageSHA)||entry.filename!==`${entry.presetId}-${entry.nearSHA.slice(0,16)}-${entry.imageSHA.slice(0,16)}.webp`)return null;
  // Fixed relative static public destination works under a deployed sub-directory too.
  const base=new URL('./catalog-thumbnails/v1/',app);const u=new URL(entry.filename,base);
  if(u.origin!==app.origin||!u.pathname.startsWith(base.pathname)||u.pathname!==base.pathname+entry.filename||u.search||u.hash||u.username||u.password)return null;
  return u.href;
 }catch{return null;}
}
/** RIFF/WEBP magic and container length check before decoding. SHA from independent render manifest still governs exact bytes. */
export function isWebpContainer(bytes:Uint8Array):boolean{
 if(bytes.length<16||bytes[0]!==82||bytes[1]!==73||bytes[2]!==70||bytes[3]!==70||bytes[8]!==87||bytes[9]!==69||bytes[10]!==66||bytes[11]!==80)return false;
 return new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength).getUint32(4,true)+8===bytes.length;
}
export interface ThumbnailByteResult {readonly finalURL:string;readonly redirected:boolean;readonly status:number;readonly mime:string;readonly contentLength:number|null;readonly bytes:Uint8Array;}
export interface ThumbnailFetchRequest {readonly url:string;readonly maxBytes:number;readonly expectedBytes:number;readonly mime:typeof THUMBNAIL_MIME;readonly signal:AbortSignal;}
export type ThumbnailRowState={readonly kind:'fallback'}|{readonly kind:'ready';readonly url:string;readonly size:128;readonly presetId:string};
export interface ThumbnailAdapters {
 /** Actual adapter must stream and cap before accepting all bytes; use redirect:'error', same origin only, no automatic retry. */
 fetchBytes(request:ThumbnailFetchRequest):Promise<ThumbnailByteResult>;
 sha256Hex(bytes:Uint8Array):Promise<string>;
 /** Decode verified bytes, enforce 128×128, release temporary decode surface immediately. */
 decodeDimensions(bytes:Uint8Array,mime:typeof THUMBNAIL_MIME):Promise<{readonly width:number;readonly height:number}>;
 createObjectURL(bytes:Uint8Array,mime:typeof THUMBNAIL_MIME):string;
 revokeObjectURL(url:string):void;
 /** Optional illustration only; caller retains prior text and accessible parent semantics. */
 publishRow(rowKey:string,state:ThumbnailRowState):void;
}
type Exposure={readonly presetId:string;readonly intersecting:boolean;readonly focused:boolean};
type Cached={readonly url:string;readonly bytes:number};
type Flight={readonly presetId:string;readonly epoch:number;readonly controller:AbortController};
const FALLBACK=Object.freeze({kind:'fallback'} as const);
/** One controller per actual catalog lifetime, NOT one per row. No network in constructor/setOpen(true).
 * Cancellation does not clear active slot before promise settles, even if adapter ignores abort. */
export class CatalogThumbnailAcquisition {
 private readonly manifest:ThumbnailManifest|null;
 private readonly href:string;
 private readonly adapters:ThumbnailAdapters;
 private open=false;private disposed=false;private epoch=0;
 private readonly rows=new Map<string,Exposure>();
 private readonly cache=new Map<string,Cached>();
 private readonly readyRows=new Map<string,string>();
 private readonly failed=new Set<string>();
 private active:Flight|null=null;
 constructor(appHref:string,verifiedManifest:unknown,adapters:ThumbnailAdapters){
  this.href=appHref;this.manifest=validateThumbnailManifest(verifiedManifest);this.adapters=adapters;
 }
 /** On open, fresh observer/focus records must arrive. Closing cancels/clears all prior state. */
 setCatalogOpen(open:boolean):void{
  if(this.disposed||open===this.open)return;
  if(!open){this.open=false;this.epoch++;this.active?.controller.abort();this.clearRowsAndCache();this.failed.clear();return;}
  this.open=true;this.epoch++; // deliberately no pump or fetch until current row exposure.
 }
 /** Row identity is UI scope, not product identity. Recycled row cannot consume stale preset URL. */
 updateRow(rowKey:string,presetId:string,intersecting:boolean,focused:boolean):void{
  if(this.disposed||!this.open||!rowKey)return;
  if(!this.manifest?.has(presetId)||!(intersecting||focused)){
   this.releaseRow(rowKey);return;
  }
  const before=this.rows.get(rowKey);
  if(before&&before.presetId!==presetId)this.publishFallback(rowKey);
  this.rows.set(rowKey,{presetId,intersecting,focused});
  this.reconcile();
 }
 releaseRow(rowKey:string):void{
  if(!this.rows.has(rowKey)&&!this.readyRows.has(rowKey))return;
  this.rows.delete(rowKey);this.publishFallback(rowKey);this.reconcile();
 }
 dispose():void{
  if(this.disposed)return;this.disposed=true;this.open=false;this.epoch++;this.active?.controller.abort();this.clearRowsAndCache();this.failed.clear();
 }
 /** Diagnostic state (no raw bytes or product/fixture action). Cached bytes are encoded payload, not browser visible decoded surfaces. */
 snapshot(){return Object.freeze({open:this.open,disposed:this.disposed,activePreset:this.active?.presetId??null,inFlight:this.active?1:0,cachedBytes:[...this.cache.values()].reduce((n,v)=>n+v.bytes,0),cachedCount:this.cache.size,eligibleRows:this.rows.size,failedCount:this.failed.size});}
 private eligible(id:string):boolean{return this.open&&!this.disposed&&[...this.rows.values()].some(r=>r.presetId===id&&(r.intersecting||r.focused));}
 private live(task:Flight):boolean{return this.active===task&&task.epoch===this.epoch&&!task.controller.signal.aborted&&this.eligible(task.presetId);}
 private publishFallback(key:string){if(this.readyRows.delete(key))this.adapters.publishRow(key,FALLBACK);}
 private publishReady(key:string,id:string,cached:Cached){
  if(this.readyRows.get(key)===cached.url)return;this.readyRows.set(key,cached.url);this.adapters.publishRow(key,Object.freeze({kind:'ready',url:cached.url,size:128,presetId:id}));
 }
 private removeCache(id:string,c:Cached){this.cache.delete(id);this.adapters.revokeObjectURL(c.url);}
 private clearRowsAndCache(){
  for(const key of [...this.readyRows.keys()])this.publishFallback(key);
  this.rows.clear();for(const[id,c]of this.cache)this.removeCache(id,c);
 }
 private reconcile(){
  if(!this.open||this.disposed)return;
  for(const[id,c]of this.cache)if(!this.eligible(id))this.removeCache(id,c);
  if(this.active&&!this.eligible(this.active.presetId))this.active.controller.abort();
  for(const[key,r]of this.rows){const c=this.cache.get(r.presetId);if(c)this.publishReady(key,r.presetId,c);else this.publishFallback(key);}
  this.pump();
 }
 private pump(){
  if(!this.open||this.disposed||this.active||!this.manifest)return;
  // Focused rows first, stable row insertion order within each group. No prefetch for unexposed rows.
  const candidates=[...this.rows.values()].sort((a,b)=>Number(b.focused)-Number(a.focused));
  for(const r of candidates){
   const e=this.manifest.get(r.presetId);
   if(!e||this.cache.has(r.presetId)||this.failed.has(r.presetId))continue;
   const url=thumbnailURL(this.href,e);if(!url){this.failed.add(r.presetId);continue;}
   const task:Flight={presetId:r.presetId,epoch:this.epoch,controller:new AbortController()};this.active=task;
   void this.acquire(task,e,url);return;
  }
 }
 private async acquire(task:Flight,e:ThumbnailManifestEntry,url:string){
  try{
   const x=await this.adapters.fetchBytes({url,maxBytes:e.bytes,expectedBytes:e.bytes,mime:e.mime,signal:task.controller.signal});
   if(!this.live(task))return;
   if(x.status!==200||x.redirected||x.finalURL!==url||x.mime!==e.mime||x.bytes.byteLength!==e.bytes||(x.contentLength!==null&&x.contentLength!==e.bytes)||!isWebpContainer(x.bytes))throw Error('invalid thumbnail transfer');
   if(await this.adapters.sha256Hex(x.bytes)!==e.imageSHA)throw Error('thumbnail SHA mismatch');
   if(!this.live(task))return;
   const dim=await this.adapters.decodeDimensions(x.bytes,e.mime);if(dim.width!==128||dim.height!==128)throw Error('thumbnail dimension mismatch');
   if(!this.live(task))return;
   if(this.snapshot().cachedBytes+e.bytes>THUMBNAIL_CACHE_LIMIT)throw Error('thumbnail cache exhausted');
   const objectURL=this.adapters.createObjectURL(x.bytes,e.mime);
   // An acquired URL must be local object data, never a remote HTTP image substitution.
   const duplicate=[...this.cache.values()].some(c=>c.url===objectURL);
   if(duplicate)throw Error('duplicate thumbnail object URL');
   let sameOriginBlob=false;try{const u=new URL(objectURL);sameOriginBlob=u.protocol==='blob:'&&u.origin===new URL(this.href).origin;}catch{/* fail closed */}
   if(!sameOriginBlob){this.adapters.revokeObjectURL(objectURL);throw Error('invalid local object URL');}
   // Synchronous adapter may reenter controller via UI lifecycle; never publish stale URL.
   if(!this.live(task)){this.adapters.revokeObjectURL(objectURL);return;}
   this.cache.set(task.presetId,{url:objectURL,bytes:e.bytes});
  }catch{
   // Failure retains existing text; do not auto-repeat failed requests in same catalog-open epoch.
   if(this.live(task))this.failed.add(task.presetId);
  }finally{
   if(this.active===task){this.active=null;this.reconcile();}
  }
 }
}
