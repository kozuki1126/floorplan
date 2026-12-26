import {EQUIPMENT_TITLE_FONT_PACK_PROFILE,EQUIPMENT_TITLE_CODEPOINTS} from './equipmentTitleFontCoverage';
import {EQUIPMENT_TITLE_FONT_PACK_SHA256,EQUIPMENT_TITLE_FONT_PACK_BYTES} from './equipmentTitleFontIntegrity';
const brand:unique symbol=Symbol('verified-equipment-title-fontpack');
export type VerifiedEquipmentTitleFonts=Readonly<{[brand]:true;regularBase64:string;boldBase64:string}>;
export type EquipmentTitleFontResult={ok:true;fonts:VerifiedEquipmentTitleFonts}|{ok:false;reason:string};
const covered=new Set<number>(EQUIPMENT_TITLE_CODEPOINTS);
export const missingEquipmentTitleGlyphs=(texts:readonly string[])=>[...new Set(texts.flatMap(v=>[...v]).filter(c=>!covered.has(c.codePointAt(0)!)))];
export function isVerifiedEquipmentTitleFonts(x:unknown):x is VerifiedEquipmentTitleFonts{return !!x&&typeof x==='object'&&(x as VerifiedEquipmentTitleFonts)[brand]===true;}
const b64=(s:unknown):s is string=>typeof s==='string'&&s.length>100000&&s.length<190000&&/^[A-Za-z0-9+/]+={0,2}$/.test(s);
/** Raw bytes supplied only by future explicit local/same-origin action. No auto load. */
export async function verifyEquipmentTitleFontPack(raw:ArrayBuffer,subtle:SubtleCrypto|undefined=globalThis.crypto?.subtle):Promise<EquipmentTitleFontResult>{
 try{
  if(!/^[a-f0-9]{64}$/.test(EQUIPMENT_TITLE_FONT_PACK_SHA256)||EQUIPMENT_TITLE_FONT_PACK_BYTES<=0)return {ok:false,reason:'pack-not-generated-or-pinned'};
  if(raw.byteLength!==EQUIPMENT_TITLE_FONT_PACK_BYTES||raw.byteLength>400000||!subtle)return {ok:false,reason:'pack-size-or-crypto'};
  const sha=Array.from(new Uint8Array(await subtle.digest('SHA-256',raw)),x=>x.toString(16).padStart(2,'0')).join('');
  if(sha!==EQUIPMENT_TITLE_FONT_PACK_SHA256)return {ok:false,reason:'pack-digest'};
  const p=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(raw));
  if(!p||p.schemaVersion!==1||p.profile!==EQUIPMENT_TITLE_FONT_PACK_PROFILE||p.license!=='SIL OFL-1.1'||typeof p.licenseText!=='string'||!p.licenseText.includes('SIL OPEN FONT LICENSE Version 1.1')||!b64(p.regularBase64)||!b64(p.boldBase64))return {ok:false,reason:'pack-profile'};
  return {ok:true,fonts:Object.freeze({[brand]:true as const,regularBase64:p.regularBase64,boldBase64:p.boldBase64})};
 }catch{return {ok:false,reason:'pack-read-hold'};}
}
