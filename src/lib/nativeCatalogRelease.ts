// Candidate on main df08198d... : source-only, no release wiring.
// Catalog entries are public product metadata + independently validated authored GLB identity.
// Missing admission proof is not permission to floor-place; no manufacturer approval is implied.
export type PhysicalMode='floor'|'surface'|'wall'|'ceiling'|'embedded'|'component'|'unknown';
export type AxisTuple=readonly [number,number,number]; // x,y,z (GLB metres converted to mm)
export type Lod='near'|'mid'|'far';
export type PackContent=Readonly<{sha256:string;bytes:number}>;
export type Content=Readonly<{sha256:string;bytes:number;pack?:PackContent}>;
export type CatalogEntry=Readonly<{
 id:string; revision:string; manufacturer:string; model:string; label:string; sourceUrl?:string;
 physicalMode:PhysicalMode;
 admission:'reference-only'|'floor-static-reference';
 modeledMinMm:AxisTuple; modeledMaxMm:AxisTuple; // signed from author datum; never derive from nominal
 nominalWDHMm?: AxisTuple; // width, depth, height, separate from model bounds
 frontAxis:'positive-z'|'negative-z'|'unknown';
 /** Exact source authored GLBs; equal role digests are allowed only as aliases of one stream. */
 lods:Readonly<{near:Content;mid?:Content;far?:Content}>;
 /** Independent exact floor gate; explicit, not inferred from visual or dimension match. */
 floorDatum?:'center-xz-base-y0';
 warning:string;
}>;
const hex=/^[a-f0-9]{64}$/;
const token=/^[a-z0-9][a-z0-9.-]{0,100}$/;
const modes:ReadonlySet<string>=new Set(['floor','surface','wall','ceiling','embedded','component','unknown']);
const finite=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v);
const tuple=(v:unknown):v is AxisTuple=>Array.isArray(v)&&v.length===3&&v.every(finite);
const packContent=(v:PackContent|undefined):boolean=>!!v&&hex.test(v.sha256)&&Number.isSafeInteger(v.bytes)&&v.bytes>=22&&v.bytes<=2*1024*1024;
const content=(v:Content|undefined):v is Content=>!!v&&hex.test(v.sha256)&&Number.isSafeInteger(v.bytes)&&v.bytes>=20&&v.bytes<=16*1024*1024&&(v.pack===undefined||packContent(v.pack));
const freezeContent=(v:Content)=>Object.freeze({sha256:v.sha256,bytes:v.bytes,...(v.pack?{pack:Object.freeze({sha256:v.pack.sha256,bytes:v.pack.bytes})}:{})});
export function releaseContentId(e:CatalogEntry):string{
 // One canonical near identity even when three original role files are byte-identical.
 return 'native-v1:'+e.id+':'+e.revision+':'+e.lods.near.sha256;
}
export function validateReleaseCatalog(input:readonly CatalogEntry[]):readonly CatalogEntry[]{
 const ids=new Set<string>(),sku=new Set<string>(),hashOwners=new Map<string,{id:string;bytes:number;packKey:string}>(),packs=new Map<string,number>();
 return Object.freeze(input.map(e=>{
  const k=e.manufacturer.trim().normalize('NFKC').toLowerCase()+'\u0000'+e.model.trim().normalize('NFKC').toLowerCase();
  if(!token.test(e.id)||!token.test(e.revision)||ids.has(e.id)||sku.has(k)||!e.manufacturer.trim()||!e.model.trim()||!e.label.trim()||!e.warning.trim()||!modes.has(e.physicalMode))throw Error('catalog identity');
  if(e.sourceUrl!==undefined){const source=new URL(e.sourceUrl);if(source.protocol!=='https:'||source.username||source.password)throw Error('source URL');}
  if(!tuple(e.modeledMinMm)||!tuple(e.modeledMaxMm)||!e.modeledMinMm.every((v,i)=>e.modeledMaxMm[i]>v)||![...e.modeledMinMm,...e.modeledMaxMm].every(v=>Number.isSafeInteger(v*10)))throw Error('signed source datum');
  if(e.nominalWDHMm&&(!tuple(e.nominalWDHMm)||!e.nominalWDHMm.every(v=>v>0)))throw Error('nominal dims');
  if(!['reference-only','floor-static-reference'].includes(e.admission)||!['positive-z','negative-z','unknown'].includes(e.frontAxis))throw Error('admission');
  if(e.admission==='floor-static-reference'){
   if(e.physicalMode!=='floor'||e.floorDatum!=='center-xz-base-y0'||e.frontAxis==='unknown'||e.modeledMinMm[1]!==0||e.modeledMinMm[0]!==-e.modeledMaxMm[0]||e.modeledMinMm[2]!==-e.modeledMaxMm[2])throw Error('floor datum hold');
  }else if(e.floorDatum!==undefined)throw Error('reference-only datum must not imply floor approval');
  if(!content(e.lods.near))throw Error('near content');
  for(const c of [e.lods.near,e.lods.mid,e.lods.far]){
   if(c===undefined)continue;if(!content(c))throw Error('LOD content');
   const packKey=c.pack?c.pack.sha256+':'+c.pack.bytes:'';
   const old=hashOwners.get(c.sha256);if(old&&(old.id!==e.id||old.bytes!==c.bytes||old.packKey!==packKey))throw Error('digest ambiguity');
   if(c.pack){const known=packs.get(c.pack.sha256);if(known!==undefined&&known!==c.pack.bytes)throw Error('pack digest ambiguity');packs.set(c.pack.sha256,c.pack.bytes);}
   hashOwners.set(c.sha256,{id:e.id,bytes:c.bytes,packKey});
  }
  ids.add(e.id);sku.add(k);
  const lods=Object.freeze({near:freezeContent(e.lods.near),...(e.lods.mid?{mid:freezeContent(e.lods.mid)}:{}),...(e.lods.far?{far:freezeContent(e.lods.far)}:{})});
  return Object.freeze({...e,lods,modeledMinMm:Object.freeze([...e.modeledMinMm]) as AxisTuple,modeledMaxMm:Object.freeze([...e.modeledMaxMm]) as AxisTuple,...(e.nominalWDHMm?{nominalWDHMm:Object.freeze([...e.nominalWDHMm]) as AxisTuple}:{})});
 }));
}
/** File references are only derived from digest under the owning application path. No supplied remote URLs. */
export function releaseAssetUrl(baseUri:string,digest:string):URL{
 if(!hex.test(digest))throw Error('invalid SHA');
 const base=new URL(baseUri);if(!['https:','http:'].includes(base.protocol)||base.username||base.password)throw Error('offline reference pack required');
 const app=new URL('.',base);const result=new URL('native-assets/v1/'+digest+'.glb',app);
 if(result.origin!==base.origin)throw Error('origin mismatch');return result;
}
export function releasePackUrl(baseUri:string,digest:string):URL{
 const reference=releaseAssetUrl(baseUri,digest);return new URL('packs/'+digest+'.zip',reference);
}
/** Bytes are authentication credentials; metadata or filename never authenticate. GLB must be self-contained. */
export async function verifyReleaseBytes(content:Content,bytes:Uint8Array,digest:(bytes:Uint8Array)=>Promise<string>):Promise<void>{
 if(!content||bytes.byteLength!==content.bytes||!hex.test(content.sha256))throw Error('bytes mismatch');
 if(await digest(bytes)!==content.sha256)throw Error('SHA mismatch');
 const dv=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 if(bytes.byteLength<20||dv.getUint32(0,true)!==0x46546c67||dv.getUint32(4,true)!==2||dv.getUint32(8,true)!==bytes.byteLength)throw Error('GLB header');
 const len=dv.getUint32(12,true);if(dv.getUint32(16,true)!==0x4e4f534a||len>bytes.byteLength-20||len%4!==0)throw Error('GLB JSON');
 const j=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(20,20+len)));
 if(j.asset?.version!=='2.0'||!Array.isArray(j.meshes)||!j.meshes.length)throw Error('GLB visible-geometry parse required');
 for(const list of [j.buffers,j.images])if(list!==undefined){
  if(!Array.isArray(list))throw Error('GLB URI list');
  for(const row of list)if(row.uri!==undefined&&(typeof row.uri!=='string'||!row.uri.startsWith('data:')))throw Error('GLB external URI');
 }
}
/** No new placement support is inferred from catalog appearance; signed raw bounds must be measured separately. */
export function floorNativeEnvelope(e:CatalogEntry):
 Readonly<{width:number;depth:number;height:number;placementMode:'floor';kind:'custom'}>|null{
 if(e.admission!=='floor-static-reference'||e.physicalMode!=='floor'||e.floorDatum!=='center-xz-base-y0'||e.frontAxis==='unknown')return null;
 const [x,y,z]=e.modeledMinMm,[X,Y,Z]=e.modeledMaxMm;
 if(y!==0||x!==-X||z!==-Z||!(X>x&&Y>y&&Z>z))return null;
 return Object.freeze({width:(X-x)/1000,depth:(Z-z)/1000,height:(Y-y)/1000,placementMode:'floor',kind:'custom'});
}

/** Display rounding only. Signed source geometry and verification tolerances remain unchanged. */
export function formatReferenceWdhMm(values:AxisTuple):string{
 return values.map(v=>String(Math.round(v*10)/10)).join('×')+' mm';
}
export function formatReferenceEnvelopeMm(e:CatalogEntry):string{
 return formatReferenceWdhMm([e.modeledMaxMm[0]-e.modeledMinMm[0],e.modeledMaxMm[2]-e.modeledMinMm[2],e.modeledMaxMm[1]-e.modeledMinMm[1]]);
}

export const NATIVE_CATALOG_IMPORT_DENIED='公開用カタログGLBは参照専用です。通常の床置・割当には読み込めません。';
/** Reject exact catalog GLB bytes in legacy import before IDB and automatic placement.
 * Ordinary files with nonmatching size/digest retain their existing import route.
 * This does not detect edited, re-encoded, or unrelated files. */
export async function assertNotNativeCatalogImport(file:Pick<Blob,'size'|'arrayBuffer'>,catalog:readonly CatalogEntry[],digest:(b:ArrayBuffer)=>Promise<string>):Promise<void>{
 const candidates=new Set<string>();
 for(const row of catalog)for(const c of [row.lods.near,row.lods.mid,row.lods.far])if(c?.bytes===file.size)candidates.add(c.sha256);
 if(!candidates.size)return;
 const bytes=await file.arrayBuffer();if(bytes.byteLength!==file.size)throw Error('GLB読み込みサイズが変化しました');
 if(candidates.has(await digest(bytes)))throw Error(NATIVE_CATALOG_IMPORT_DENIED);
}
export function availableReferenceLods(e:CatalogEntry):readonly Readonly<{lod:Lod;aliasOf:Lod|null}>[]{
 const roles=['near','mid','far'] as const;const first=new Map<string,Lod>();
 return roles.flatMap(lod=>{const c=e.lods[lod];if(!c)return [];const aliasOf=first.get(c.sha256)??null;if(!aliasOf)first.set(c.sha256,lod);return [{lod,aliasOf}];});
}

/** Actual App import boundary: legacy validation/persistence callback is never reached for exact reference bytes. */
export async function validateCatalogAwareImport<T>(file:Pick<Blob,'size'|'arrayBuffer'>,role:'model'|'underlay',catalog:readonly CatalogEntry[],digest:(b:ArrayBuffer)=>Promise<string>,legacy:()=>Promise<T>):Promise<T>{
 if(role==='model')await assertNotNativeCatalogImport(file,catalog,digest);
 return legacy();
}
