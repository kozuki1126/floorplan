import type {ThumbnailAdapters,ThumbnailFetchRequest,ThumbnailByteResult} from './catalogThumbnailAcquisition';
/** Module-wide transfer serialization, including prior aborted/remounted controllers.
 * No browser APIs accessed until an eligible row invokes the adapter. */
let tail:Promise<unknown>=Promise.resolve();
function serialize<T>(signal:AbortSignal,fn:()=>Promise<T>):Promise<T>{
 const work=tail.then(()=>{if(signal.aborted)throw new DOMException('aborted','AbortError');return fn();});
 tail=work.catch(()=>undefined);return work;
}
async function readVerifiedTransfer(q:ThumbnailFetchRequest):Promise<ThumbnailByteResult>{
 const page=new URL(window.location.href),url=new URL(q.url);
 if(!['http:','https:'].includes(page.protocol)||url.origin!==page.origin||url.username||url.password||url.hash||url.search||q.maxBytes!==q.expectedBytes||q.maxBytes>24*1024||q.maxBytes<16)throw Error('thumbnail transfer scope');
 const r=await fetch(url.href,{mode:'same-origin',credentials:'same-origin',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal:q.signal});
 const mime=r.headers.get('content-type')??'',length=r.headers.get('content-length');
 const contentLength=length===null?null:/^\d+$/.test(length)?Number(length):NaN;
 if(r.status!==200||r.redirected||r.url!==q.url||mime!==q.mime||(contentLength!==null&&contentLength!==q.expectedBytes)||!r.body){await r.body?.cancel();throw Error('thumbnail response header');}
 const reader=r.body.getReader();const bytes=new Uint8Array(q.expectedBytes);let n=0;
 try{
  for(;;){const x=await reader.read();if(x.done)break;if(q.signal.aborted||n+x.value.byteLength>q.maxBytes)throw Error('thumbnail transfer limit');bytes.set(x.value,n);n+=x.value.byteLength;}
  if(q.signal.aborted||n!==q.expectedBytes)throw Error('thumbnail transfer bytes');
 }catch(e){await reader.cancel().catch(()=>undefined);throw e;}finally{reader.releaseLock();}
 return {finalURL:r.url,redirected:r.redirected,status:r.status,mime,contentLength,bytes};
}
const blob=(bytes:Uint8Array,mime:string)=>new Blob([new Uint8Array(bytes)],{type:mime});
export function browserThumbnailAdapters(publishRow:ThumbnailAdapters['publishRow']):ThumbnailAdapters{
 return {
  fetchBytes:q=>serialize(q.signal,()=>readVerifiedTransfer(q)),
  sha256Hex:async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new Uint8Array(bytes)))).map(x=>x.toString(16).padStart(2,'0')).join(''),
  decodeDimensions:async(bytes,mime)=>{const b=await createImageBitmap(blob(bytes,mime));try{return {width:b.width,height:b.height};}finally{b.close();}},
  createObjectURL:(bytes,mime)=>URL.createObjectURL(blob(bytes,mime)),
  revokeObjectURL:url=>URL.revokeObjectURL(url),
  publishRow,
 };
}
