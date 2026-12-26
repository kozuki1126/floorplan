/** One immutable, externally served optional actual canvas. No startup fetch,
 * no inline data or normal registry. Exact bytes are decoded only on demand. */
export const CHECKOUT1675_PREVIEW=Object.freeze({
 filename:'checkout1675-61-142-6-3-d00a1e1208ef5d37-bb033b1920d0e577.png',
 bytes:21088,width:600,height:600,mime:'image/png',
 sha256:'bb033b1920d0e5777c0da74dc2542ac36e1d7636778218fd088d1f527407796d',
} as const);
export function checkout1675PreviewURL(appHref:string):string|null{
 try{
  const app=new URL(appHref);if(!['http:','https:'].includes(app.protocol)||app.username||app.password)return null;
  const base=new URL('./reference-previews/v1/',app),url=new URL(CHECKOUT1675_PREVIEW.filename,base);
  if(url.origin!==app.origin||url.pathname!==base.pathname+CHECKOUT1675_PREVIEW.filename||url.search||url.hash)return null;
  return url.href;
 }catch{return null;}
}
/** Before decode, exact expected length, PNG signature and first IHDR dimensions. */
export function checkout1675PngHeader(bytes:Uint8Array):boolean{
 if(bytes.length!==CHECKOUT1675_PREVIEW.bytes||![137,80,78,71,13,10,26,10,0,0,0,13,73,72,68,82].every((b,i)=>bytes[i]===b))return false;
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 return view.getUint32(16)===CHECKOUT1675_PREVIEW.width&&view.getUint32(20)===CHECKOUT1675_PREVIEW.height;
}
export async function acquireCheckout1675Preview(url:string,signal:AbortSignal):Promise<string>{
 const expected=checkout1675PreviewURL(window.location.href),e=CHECKOUT1675_PREVIEW;
 if(!expected||url!==expected||!globalThis.crypto?.subtle||typeof createImageBitmap!=='function'||signal.aborted)throw Error('preview unavailable');
 const response=await fetch(url,{mode:'same-origin',credentials:'same-origin',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal});
 const size=response.headers.get('content-length');
 if(response.status!==200||response.redirected||response.url!==url||response.headers.get('content-type')!==e.mime||(size!==null&&size!==String(e.bytes))||!response.body){await response.body?.cancel();throw Error('preview response');}
 const bytes=new Uint8Array(e.bytes),reader=response.body.getReader();let n=0;
 try{
  for(;;){const chunk=await reader.read();if(chunk.done)break;if(signal.aborted||n+chunk.value.byteLength>e.bytes)throw Error('preview transfer limit');bytes.set(chunk.value,n);n+=chunk.value.byteLength;}
  if(signal.aborted||n!==e.bytes||!checkout1675PngHeader(bytes))throw Error('preview image bytes');
 }catch(error){await reader.cancel().catch(()=>undefined);throw error;}finally{reader.releaseLock();}
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).map(x=>x.toString(16).padStart(2,'0')).join('');
 if(signal.aborted||digest!==e.sha256)throw Error('preview SHA');
 const blob=new Blob([bytes],{type:e.mime}),decoded=await createImageBitmap(blob);
 try{if(signal.aborted||decoded.width!==e.width||decoded.height!==e.height)throw Error('preview decoded size');}finally{decoded.close();}
 if(signal.aborted)throw Error('preview cancelled');
 return URL.createObjectURL(blob);
}
