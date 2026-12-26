import {OPENING_FONT_PACK_SHA256,OPENING_FONT_PACK_BYTES} from './architecturalOpeningFontIntegrity';
import {SUPPORTED} from './architecturalOpeningFontCoverage';
const brand=Symbol('opening-general-verified');
export type VerifiedOpeningFont=Readonly<{[brand]:true;regularBase64:string;boldBase64:string}>;
export async function sha(raw:ArrayBuffer|Uint8Array){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',raw as BufferSource)),b=>b.toString(16).padStart(2,'0')).join('')}
const valid=(v:unknown):v is string=>typeof v==='string'&&v.length>100&&v.length<150000&&/^[A-Za-z0-9+/]+={0,2}$/.test(v);
export async function verifyFont(raw:ArrayBuffer):Promise<VerifiedOpeningFont>{
 if(!/^[a-f0-9]{64}$/.test(OPENING_FONT_PACK_SHA256)||raw.byteLength!==OPENING_FONT_PACK_BYTES||raw.byteLength>200000||await sha(raw)!==OPENING_FONT_PACK_SHA256)throw Error('font integrity HOLD');
 const p=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(raw));
 if(p.schemaVersion!==1||p.profile!=='floorplan-opening-general-jp-bounded-v2-slash'||p.license!=='SIL OFL-1.1'||typeof p.licenseText!=='string'||!p.licenseText.includes('SIL OPEN FONT LICENSE Version 1.1')||!valid(p.regularBase64)||!valid(p.boldBase64))throw Error('font profile HOLD');
 return Object.freeze({[brand]:true as const,regularBase64:p.regularBase64,boldBase64:p.boldBase64});
}
export function assertFont(f:VerifiedOpeningFont,texts:readonly string[]){if(!f||f[brand]!==true||!texts.every(t=>[...t].every(c=>SUPPORTED.has(c.codePointAt(0)!))))throw Error('font glyph/source HOLD')}
