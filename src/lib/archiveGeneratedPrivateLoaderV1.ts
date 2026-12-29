/** Private graph only: exact existing ZIP emitted separately, no eager model data
 * or external source fetch. Descriptor copies are tiny and exact-pinned.
 */
import bl031Archive from '../../assets/pilots/sdrs-tsr-b090xb-rear-slide-closed-reference-v0.1.0-visual-HOLD.zip?url&no-inline';
import bl032Archive from '../../assets/pilots/cleansui-mp02-2-external-reference-v0.1.2-visual-HOLD.zip?url&no-inline';
import bl031Descriptor from './__fixtures__/archive-reference-bl031-descriptor.json?raw';
import bl032Descriptor from './__fixtures__/archive-reference-bl032-descriptor.json?raw';
import {ARCHIVE_GENERATED_PRIVATE_PINS_V1,type ArchiveInput} from './archiveGeneratedReferenceSourceV1';
import type {ArchiveReservation} from './generatedArchiveReferenceCatalogV1.mjs';
const SOURCE=Object.freeze({BL031:Object.freeze({archive:bl031Archive,descriptor:bl031Descriptor}),BL032:Object.freeze({archive:bl032Archive,descriptor:bl032Descriptor})});
/** Only HTTP(S) same-origin local private build assets. No redirects, query,
 * private credential URLs, data/blob/file schemes, or arbitrary source sites. */
export function resolvePrivateArchiveAssetUrl(asset:string,locationHref:string):URL|null{
 try{
  const base=new URL(locationHref),url=new URL(asset,base);
  if(!['http:','https:'].includes(base.protocol)||url.origin!==base.origin||url.protocol!==base.protocol||url.username||url.password||url.hash||url.search||!url.pathname.endsWith('.zip'))return null;
  return url;
 }catch{return null;}
}
type Fetcher=typeof fetch;
/** Bounded stream copies only the pinned byte count; wrong path/redirect or
 * oversized transfer cannot be parsed as an archive. */
export async function fetchPrivateArchiveBytes(asset:string,locationHref:string,expectedBytes:number,signal:AbortSignal,fetcher:Fetcher=fetch):Promise<Uint8Array>{
 const url=resolvePrivateArchiveAssetUrl(asset,locationHref);
 if(!url||!Number.isSafeInteger(expectedBytes)||expectedBytes<=0||expectedBytes>1_000_000||signal.aborted)throw Error('private archive source unavailable');
 const response=await fetcher(url.href,{method:'GET',mode:'same-origin',credentials:'same-origin',redirect:'error',cache:'no-store',signal});
 const reject=async(reason:string)=>{try{await response.body?.cancel();}catch{/* aborted */}throw Error(reason);};
 if(!response.ok||response.redirected||response.url!==url.href||!response.body||signal.aborted)return reject('private archive retrieval failed');
 const length=response.headers.get('content-length');if(length!==null&&(!/^\d+$/.test(length)||Number(length)!==expectedBytes))return reject('private archive length');
 const bytes=new Uint8Array(expectedBytes);const reader=response.body.getReader();let offset=0;
 try{
  while(true){const q=await reader.read();if(signal.aborted)throw Error('private archive cancelled');if(q.done)break;const b=q.value;if(!(b instanceof Uint8Array)||offset+b.length>expectedBytes)throw Error('private archive length');bytes.set(b,offset);offset+=b.length;}
  if(offset!==expectedBytes)throw Error('private archive length');return bytes;
 }catch(e){try{await reader.cancel();}catch{/* cancelled */}throw e;}finally{reader.releaseLock();}
}
export async function loadPrivateGeneratedArchiveReference(id:ArchiveReservation,signal:AbortSignal):Promise<ArchiveInput>{
 const source=SOURCE[id],spec=ARCHIVE_GENERATED_PRIVATE_PINS_V1[id];if(!source||!spec)throw Error('private reference ID');
 const descriptor=new TextEncoder().encode(source.descriptor);
 if(descriptor.byteLength!==spec.descriptor.bytes)throw Error('private descriptor bytes');
 const archive=await fetchPrivateArchiveBytes(source.archive,window.location.href,spec.archive.bytes,signal);
 return{descriptor,archive};
}
