import {A3_NATIVE_VECTOR_FONT_SPEC_V1 as SPEC} from './a3NativeVectorFontSpecV1';
export const A3_NATIVE_VECTOR_FONT_PATH_V1='a3-vector-fonts/v1.floorplan-a3-native-vector-fontpack.json';
/** Only an explicit accepted private action calls this; same origin, exact
 * delivered size/digest, bounded read, no external font fallback or prefetch.
 */
export async function loadA3NativeVectorFontV1(pageUrl:string,baseUrl:string,signal:AbortSignal,fetcher:typeof fetch=globalThis.fetch):Promise<ArrayBuffer>{
 const page=new URL(pageUrl),url=new URL(A3_NATIVE_VECTOR_FONT_PATH_V1,baseUrl);
 if(!['http:','https:'].includes(page.protocol)||page.origin!==url.origin||page.protocol!==url.protocol||url.username||url.password||signal.aborted||!globalThis.crypto?.subtle)throw Error('font-origin-hold');
 const response=await fetcher(url.href,{credentials:'same-origin',cache:'no-cache',redirect:'error',signal});
 if(!response.ok||!response.body||response.redirected||(response.url&&new URL(response.url).origin!==page.origin)||signal.aborted)throw Error('font-unavailable');
 const len=response.headers.get('content-length');if(len!==null&&(!response.headers.get('content-encoding')||response.headers.get('content-encoding')==='identity')&&Number(len)!==SPEC.bytes)throw Error('font-size-hold');
 const raw=new ArrayBuffer(SPEC.bytes),bytes=new Uint8Array(raw),reader=response.body.getReader();let total=0;
 try{for(;;){const n=await reader.read();if(n.done)break;if(signal.aborted||total+n.value.length>bytes.length){await reader.cancel();throw Error('font-size-or-cancel-hold');}bytes.set(n.value,total);total+=n.value.length;}}finally{reader.releaseLock();}
 if(total!==bytes.length||signal.aborted)throw Error('font-size-or-cancel-hold');
 const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',raw)),x=>x.toString(16).padStart(2,'0')).join('');
 if(sha!==SPEC.sha256||signal.aborted)throw Error('font-digest-or-cancel-hold');
 return raw;
}
