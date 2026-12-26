import {OPENING_FONT_PACK_BYTES} from './architecturalOpeningFontIntegrity';
import {verifyFont} from './architecturalOpeningFontPack';
export const ARCHITECTURAL_OPENING_FONT_PACK_PATH='opening-schedule-pdf-fonts/v2.floorplan-opening-schedule-fontpack.json';
/** Explicit optional pack only, no prefetch; bounded same-origin raw bytes. */
export async function loadHostedOpeningFont(pageUrl:string,baseUrl:string,signal:AbortSignal,fetcher:typeof fetch=globalThis.fetch):Promise<ArrayBuffer>{
 const page=new URL(pageUrl),url=new URL(ARCHITECTURAL_OPENING_FONT_PACK_PATH,baseUrl);
 if(!['http:','https:'].includes(page.protocol)||page.origin!==url.origin||page.protocol!==url.protocol||url.username||url.password||signal.aborted)throw Error('pack-origin');
 const response=await fetcher(url.href,{credentials:'same-origin',cache:'no-cache',redirect:'error',signal});
 if(!response.ok||!response.body||response.redirected||response.url&&new URL(response.url).origin!==page.origin)throw Error('pack-unavailable');
 const len=response.headers.get('content-length');if(len!==null&&(!response.headers.get('content-encoding')||response.headers.get('content-encoding')==='identity')&&Number(len)!==OPENING_FONT_PACK_BYTES)throw Error('pack-size');
 const raw=new ArrayBuffer(OPENING_FONT_PACK_BYTES),bytes=new Uint8Array(raw),reader=response.body.getReader();let total=0;
 try{for(;;){const n=await reader.read();if(n.done)break;if(total+n.value.length>bytes.length){await reader.cancel();throw Error('pack-size')}bytes.set(n.value,total);total+=n.value.length;}}finally{reader.releaseLock();}
 if(total!==bytes.length||signal.aborted)throw Error('pack-size');
 await verifyFont(raw);return raw;
}
export async function loadSelectedOpeningFont(file:Pick<File,'size'|'arrayBuffer'>,signal:AbortSignal):Promise<ArrayBuffer>{
 if(file.size!==OPENING_FONT_PACK_BYTES||signal.aborted)throw Error('pack-size');
 const raw=await file.arrayBuffer();if(signal.aborted)throw Error('pack-cancelled');await verifyFont(raw);return raw;
}
