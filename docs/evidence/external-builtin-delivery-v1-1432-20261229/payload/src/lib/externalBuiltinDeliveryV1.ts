/** Opt-in hosted delivery only. Source metadata and SHA registry remain authoritative.
 * No raw persistent/in-memory model cache: existing decoded scene owners are unchanged.
 */
import pinsJson from './externalBuiltinDeliveryPinsV1.json';
import {authenticateVerifiedNativeAsset,type VerifiedNativeAsset} from './verifiedImportRegistry';
export type ExternalBuiltinPin=Readonly<{presetId:string;lod:string;revision:string;var:string;file:string;bytes:number;sha256:string}>;
export const EXTERNAL_BUILTIN_PINS_V1:readonly ExternalBuiltinPin[]=Object.freeze(pinsJson.map(x=>Object.freeze(x)));
const pinsBySha=new Map(EXTERNAL_BUILTIN_PINS_V1.map(p=>[p.sha256,p]));
export const externalBuiltinPathV1=(p:ExternalBuiltinPin)=>'builtin-models/'+p.sha256+'/'+p.file;
export type ExternalBuiltinReadScopeV1=Readonly<{signal?:AbortSignal;current?:()=>boolean}>;
export const EXTERNAL_BUILTIN_READ_LIMIT_V1=Object.freeze({active:2,pending:512,bytes:1_000_000,rawCacheBytes:0});
export const EXTERNAL_BUILTIN_REQUEST_DEADLINE_MS_V1=15_000;
const aborted=()=>new DOMException('組込GLBの読み込みを中止しました','AbortError');
const timedOut=()=>new DOMException('組込GLBの読み込み時間上限を超えました。再試行してください。','TimeoutError');
const cancelReason=(signal?:AbortSignal)=>signal?.reason instanceof DOMException&&signal.reason.name==='TimeoutError'?signal.reason:aborted();
function check(scope:ExternalBuiltinReadScopeV1){if(scope.signal?.aborted)throw cancelReason(scope.signal);try{if(scope.current&&!scope.current())throw aborted();}catch{throw aborted();}}
function pinFor(m:VerifiedNativeAsset){const p=pinsBySha.get(m.sha256);if(!p||p.bytes!==m.byteLength||p.presetId!==m.presetId||p.lod!==m.lod||p.revision!==m.revision||p.bytes<=0||p.bytes>EXTERNAL_BUILTIN_READ_LIMIT_V1.bytes)throw Error('組込GLBの配信参照台帳が一致しません');return p;}
export function resolveExternalBuiltinUrlV1(asset:string,locationHref:string,m:VerifiedNativeAsset):URL|null{
 try{const p=pinFor(m);if(asset!=='./'+externalBuiltinPathV1(p))return null;const base=new URL(locationHref),url=new URL(asset,base);if(!['http:','https:'].includes(base.protocol)||base.username||base.password||url.origin!==base.origin||url.protocol!==base.protocol||url.username||url.password||url.hash||url.search||!url.pathname.endsWith('/'+externalBuiltinPathV1(p)))return null;return url;}catch{return null;}
}
type Job={start:()=>void;cancel:()=>void};
/** Per-module request budget, two live reads, no copied byte payload retained.
 * Each caller owns its own read; do not abort a shared decoded scene/export promise. */
export class ExternalBuiltinReadPoolV1{
 private active=0;private pending:Job[]=[];
 snapshot(){return Object.freeze({active:this.active,pending:this.pending.length,rawCacheBytes:0});}
 private pump(){while(this.active<EXTERNAL_BUILTIN_READ_LIMIT_V1.active&&this.pending.length)this.pending.shift()!.start();}
 read<T>(scope:ExternalBuiltinReadScopeV1,task:()=>Promise<T>):Promise<T>{
  try{check(scope);if(this.pending.length>=EXTERNAL_BUILTIN_READ_LIMIT_V1.pending)throw Error('組込GLB配信の待機数上限');}catch(e){return Promise.reject(e);}
  return new Promise<T>((resolve,reject)=>{let started=false;const remove=()=>scope.signal?.removeEventListener('abort',job.cancel);const job:Job={cancel:()=>{reject(cancelReason(scope.signal));if(started)return;const i=this.pending.indexOf(job);if(i>=0)this.pending.splice(i,1);remove();this.pump();},start:()=>{started=true;try{check(scope);}catch(e){remove();reject(e);return;}this.active++;void Promise.resolve().then(()=>{check(scope);return task();}).then(value=>{check(scope);resolve(value);}).catch(reject).finally(()=>{remove();this.active--;this.pump();});}};
   this.pending.push(job);scope.signal?.addEventListener('abort',job.cancel,{once:true});if(scope.signal?.aborted)job.cancel();this.pump();});
 }
}
const pool=new ExternalBuiltinReadPoolV1();
/** Fixed-pinned same-origin fetch. Cache policy refers to browser HTTP cache only;
 * every actual delivered byte buffer is reauthenticated, no app raw-byte cache. */
export async function readExternalBuiltinAssetV1(asset:string,locationHref:string,m:VerifiedNativeAsset,scope:ExternalBuiltinReadScopeV1={},fetcher:typeof fetch=fetch,readerPool:ExternalBuiltinReadPoolV1=pool):Promise<Blob>{
 const url=resolveExternalBuiltinUrlV1(asset,locationHref,m);if(!url)throw Error('組込GLB配信版はHTTP(S)同一配信元が必要です。単一HTML版はオフラインで使用できます。');const p=pinFor(m);check(scope);
 const controller=new AbortController(),callerSignal=scope.signal,relay=()=>controller.abort(aborted());callerSignal?.addEventListener('abort',relay,{once:true});if(callerSignal?.aborted)relay();const clock=setTimeout(()=>controller.abort(timedOut()),EXTERNAL_BUILTIN_REQUEST_DEADLINE_MS_V1);const owned:ExternalBuiltinReadScopeV1={...scope,signal:controller.signal};
 try{return await readerPool.read(owned,async()=>{check(owned);const response=await fetcher(url.href,{method:'GET',mode:'same-origin',credentials:'same-origin',redirect:'error',cache:'force-cache',signal:owned.signal});
  let stream:ReadableStreamDefaultReader<Uint8Array>|undefined;try{check(owned);if(!response.ok||response.redirected||response.url!==url.href||!response.body)throw Error('組込GLB配信元に一致しません');
   const length=response.headers.get('content-length'),encoding=(response.headers.get('content-encoding')??'identity').toLowerCase().trim();if(length!==null&&(!/^\d+$/.test(length)||(encoding==='identity'&&Number(length)!==p.bytes)))throw Error('組込GLB配信容量が一致しません');
   const bytes=new Uint8Array(p.bytes);let offset=0;stream=response.body.getReader();while(true){check(owned);const chunk=await stream.read();check(owned);if(chunk.done)break;if(!(chunk.value instanceof Uint8Array)||offset+chunk.value.length>bytes.length)throw Error('組込GLB配信容量が一致しません');bytes.set(chunk.value,offset);offset+=chunk.value.length;}
   if(offset!==bytes.length)throw Error('組込GLB配信容量が一致しません');check(owned);const verified=await authenticateVerifiedNativeAsset(bytes.buffer);check(owned);
   if(!verified||verified.sha256!==m.sha256||verified.byteLength!==m.byteLength||verified.presetId!==m.presetId||verified.lod!==m.lod||verified.revision!==m.revision)throw Error('組込GLBのSHA256照合に失敗しました');return new Blob([bytes.buffer],{type:'model/gltf-binary'});
  }catch(e){try{if(stream)await stream.cancel();else await response.body?.cancel();}catch{/* aborted transport */}throw e;}finally{stream?.releaseLock();}
 });}finally{clearTimeout(clock);callerSignal?.removeEventListener('abort',relay);}
}
