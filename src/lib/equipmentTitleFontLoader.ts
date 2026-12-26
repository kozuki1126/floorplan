import {EQUIPMENT_TITLE_FONT_PACK_PATH} from './equipmentTitleFontCoverage';
import {EQUIPMENT_TITLE_FONT_PACK_BYTES} from './equipmentTitleFontIntegrity';
import {verifyEquipmentTitleFontPack,type EquipmentTitleFontResult} from './equipmentTitleFontPack';
const fail=(reason:string):EquipmentTitleFontResult=>({ok:false,reason});
/** Optional companion only; explicitly invoked by user save action. */
export async function loadHostedEquipmentTitleFontPack(pageUrl:string,baseUrl:string,signal?:AbortSignal,fetcher:typeof fetch=globalThis.fetch):Promise<EquipmentTitleFontResult>{
 let page:URL,url:URL;try{page=new URL(pageUrl);url=new URL(EQUIPMENT_TITLE_FONT_PACK_PATH,baseUrl);}catch{return fail('pack-origin');}
 if(!['http:','https:'].includes(page.protocol)||page.origin!==url.origin||page.protocol!==url.protocol||url.username||url.password)return fail('pack-origin');
 if(!globalThis.crypto?.subtle||typeof fetcher!=='function')return fail('pack-crypto');
 try{
  const response=await fetcher(url.href,{credentials:'same-origin',cache:'no-cache',redirect:'error',signal});
  if(!response.ok||!response.body||response.redirected)return fail('pack-unavailable');
  if(response.url&&new URL(response.url).origin!==page.origin)return fail('pack-origin');
  const lengthHeader=response.headers.get('content-length');
  if(lengthHeader!==null&&(!response.headers.get('content-encoding')||response.headers.get('content-encoding')==='identity')&&Number(lengthHeader)!==EQUIPMENT_TITLE_FONT_PACK_BYTES)return fail('pack-size');
  const raw=new ArrayBuffer(EQUIPMENT_TITLE_FONT_PACK_BYTES),bytes=new Uint8Array(raw),reader=response.body.getReader();let length=0;
  try{for(;;){const next=await reader.read();if(next.done)break;if(length+next.value.length>bytes.length){await reader.cancel();return fail('pack-size');}bytes.set(next.value,length);length+=next.value.length;}}finally{reader.releaseLock();}
  if(length!==bytes.length)return fail('pack-size');return verifyEquipmentTitleFontPack(raw);
 }catch{return fail('pack-unavailable');}
}
/** Offline picker only, never auto-discover files or fetch on file://. */
export async function loadSelectedEquipmentTitleFontPack(file:Pick<File,'size'|'arrayBuffer'>):Promise<EquipmentTitleFontResult>{
 if(file.size!==EQUIPMENT_TITLE_FONT_PACK_BYTES)return fail('pack-size');
 try{return verifyEquipmentTitleFontPack(await file.arrayBuffer());}catch{return fail('pack-read-hold');}
}
