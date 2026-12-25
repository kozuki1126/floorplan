import {TENANT_PDF_FONT_PACK_BYTES,TENANT_PDF_FONT_PACK_PATH,TENANT_PDF_FONT_PACK_SHA256} from './tenantFrontagePdfFontCoverage';

const PROFILE='floorplan-tenant-draft-jp-bounded-582-v1';
const verifiedBrand:unique symbol=Symbol('verified-tenant-pdf-font-pack');
export type VerifiedTenantPdfFontPack=Readonly<{[verifiedBrand]:true;regularBase64:string;boldBase64:string}>;
export type TenantPdfFontPackResult={ok:true;fonts:VerifiedTenantPdfFontPack}|{ok:false;issue:'font-unavailable'|'font-integrity-hold'|'font-origin-hold'|'font-crypto-hold'};
const fail=(issue:Extract<TenantPdfFontPackResult,{ok:false}>['issue']):TenantPdfFontPackResult=>({ok:false,issue});
const isBase64=(v:unknown):v is string=>typeof v==='string'&&v.length>100000&&v.length<180000&&/^[A-Za-z0-9+/]+={0,2}$/.test(v);

/** Validate exact licensed companion payload before parsing/using any font.
 * No network, filesystem, or font decode occurs until explicitly called. */
export async function verifyTenantPdfFontPack(raw:ArrayBuffer,subtle:SubtleCrypto|undefined=globalThis.crypto?.subtle):Promise<TenantPdfFontPackResult>{
 if(raw.byteLength!==TENANT_PDF_FONT_PACK_BYTES)return fail('font-integrity-hold');
 if(!subtle)return fail('font-crypto-hold');
 try{
  const digest=Array.from(new Uint8Array(await subtle.digest('SHA-256',raw)),n=>n.toString(16).padStart(2,'0')).join('');
  if(digest!==TENANT_PDF_FONT_PACK_SHA256)return fail('font-integrity-hold');
  const pack:unknown=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(raw));
  if(!pack||typeof pack!=='object'||Array.isArray(pack))return fail('font-integrity-hold');
  const x=pack as Record<string,unknown>;
  if(x.schemaVersion!==1||x.profile!==PROFILE||x.license!=='SIL OFL-1.1'||typeof x.licenseText!=='string'||!x.licenseText.includes('SIL OPEN FONT LICENSE Version 1.1')||!isBase64(x.regularBase64)||!isBase64(x.boldBase64))return fail('font-integrity-hold');
  return {ok:true,fonts:Object.freeze({[verifiedBrand]:true as const,regularBase64:x.regularBase64,boldBase64:x.boldBase64})};
 }catch{return fail('font-integrity-hold');}
}
export function isVerifiedTenantPdfFontPack(fonts:unknown):fonts is VerifiedTenantPdfFontPack{
 return !!fonts&&typeof fonts==='object'&&(fonts as Partial<VerifiedTenantPdfFontPack>)[verifiedBrand]===true;
}
/** Hosted optional asset only. No remote provider/CDN, no service worker,
 * no automatic prefetch. The caller must be an explicit user PDF action. */
export async function loadHostedTenantPdfFontPack(pageUrl:string,baseUrl:string,signal?:AbortSignal,fetcher:typeof fetch=globalThis.fetch):Promise<TenantPdfFontPackResult>{
 let url:URL,page:URL;
 try{page=new URL(pageUrl);url=new URL(TENANT_PDF_FONT_PACK_PATH,baseUrl);}catch{return fail('font-origin-hold');}
 if(!['https:','http:'].includes(page.protocol)||url.origin!==page.origin||url.protocol!==page.protocol||url.username||url.password)return fail('font-origin-hold');
 if(!globalThis.crypto?.subtle)return fail('font-crypto-hold');
 if(typeof fetcher!=='function')return fail('font-unavailable');
 try{
  const response=await fetcher(url.href,{credentials:'same-origin',cache:'no-cache',redirect:'error',signal});
  if(!response.ok||!response.body||response.redirected)return fail('font-unavailable');
  if(response.url&&new URL(response.url).origin!==page.origin)return fail('font-origin-hold');
  const contentLength=response.headers.get('content-length');
  if(contentLength!==null&&(!response.headers.get('content-encoding')||response.headers.get('content-encoding')==='identity')&&Number(contentLength)!==TENANT_PDF_FONT_PACK_BYTES)return fail('font-integrity-hold');
  // Read only the expected size even for a malicious broken hosted response.
  const buffer=new ArrayBuffer(TENANT_PDF_FONT_PACK_BYTES),bytes=new Uint8Array(buffer);
  const reader=response.body.getReader();let length=0;
  try{
   for(;;){
    const item=await reader.read();if(item.done)break;
    if(length+item.value.length>bytes.length){await reader.cancel();return fail('font-integrity-hold');}
    bytes.set(item.value,length);length+=item.value.length;
   }
  }finally{reader.releaseLock();}
  if(length!==bytes.length)return fail('font-integrity-hold');
  return verifyTenantPdfFontPack(buffer);
 }catch{return fail('font-unavailable');}
}
/** Offline package is never searched or read implicitly. A File object selected
 * by the user is the sole authorized input. Same exact digest as hosted asset. */
export async function loadSelectedTenantPdfFontPack(file:Pick<File,'size'|'arrayBuffer'>):Promise<TenantPdfFontPackResult>{
 if(file.size!==TENANT_PDF_FONT_PACK_BYTES)return fail('font-integrity-hold');
 try{return verifyTenantPdfFontPack(await file.arrayBuffer());}catch{return fail('font-unavailable');}
}
