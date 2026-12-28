/** Pure staging-image planning only. Deliberately not imported by the ordinary exporter.
 * No THREE private APIs, canvas access, image decode, GLB write, global cache, or runtime wiring.
 * Callers must verify actual Canvas/readback and preserve each texture wrapper independently.
 */
export type OpaqueExportImageRole = 'albedo' | 'packed-mr' | 'normal' | 'emissive' | 'occlusion' | 'other';
export type OpaqueExportImage = Readonly<{
  sourceKind: 'rgba-data' | 'canvas-rgba';
  format: 'rgba8';
  mime: 'image/png';
  colorSpace: 'none' | 'srgb';
  role: OpaqueExportImageRole;
  width: number;
  height: number;
  flipY: boolean;
  pixels: Uint8Array | Uint8ClampedArray;
}>;
export const EXACT_OPAQUE_EXPORT_CAPS = Object.freeze({
  maxDimension: 2048,
  maxEntries: 128,
  maxCacheBytes: 16 * 1024 * 1024,
  maxScannedBytes: 128 * 1024 * 1024,
  maxComparedBytes: 128 * 1024 * 1024,
  maxCalls: 1024,
});
type Caps = { [K in keyof typeof EXACT_OPAQUE_EXPORT_CAPS]: number };
type Status = 'unsupported' | 'budget' | 'disposed';
type ImageResult = Readonly<{ ok: false; reason: Status } | { ok: true; id: number; reused: boolean }>;
type Entry = { id: number; pixels: Uint8Array };
const fail = (reason: Status): ImageResult => ({ ok: false, reason });
const ROLES = new Set<OpaqueExportImageRole>(['albedo','packed-mr','normal','emissive','occlusion','other']);
function pixelLength(image: OpaqueExportImage, maxDimension: number): number | null {
  if (!image || !Number.isSafeInteger(image.width) || !Number.isSafeInteger(image.height)
    || image.width < 1 || image.height < 1 || image.width > maxDimension || image.height > maxDimension
    || !['rgba-data','canvas-rgba'].includes(image.sourceKind)
    || image.format !== 'rgba8' || image.mime !== 'image/png'
    || !['none','srgb'].includes(image.colorSpace) || !ROLES.has(image.role) || typeof image.flipY !== 'boolean'
    || !(image.pixels instanceof Uint8Array || image.pixels instanceof Uint8ClampedArray)
    || image.pixels.byteLength !== image.width * image.height * 4) return null;
  return image.pixels.byteLength;
}
function opaque(bytes: Uint8Array | Uint8ClampedArray): boolean {
  for (let i=3;i<bytes.length;i+=4) if (bytes[i]!==255) return false;
  return true;
}
function equal(a: Uint8Array, b: Uint8Array | Uint8ClampedArray): boolean {
  if(a.length!==b.length) return false;
  for(let i=0;i<a.length;i++)if(a[i]!==b[i])return false;
  return true;
}
function sample(bytes: Uint8Array | Uint8ClampedArray): string {
  let k=String(bytes.length);
  for(let i=0;i<12;i++)k+=':'+bytes[Math.floor(i*(bytes.length-1)/11)];
  return k; // bucket selection only; full-byte comparison is mandatory
}
function exactKey(i: OpaqueExportImage): string {
  return [i.sourceKind,i.format,i.mime,i.colorSpace,i.role,i.width,i.height,i.flipY,sample(i.pixels)].join('|');
}
/** One private export lease. Return IDs, never a mutable canonical byte array.
 * Exhaustion is an explicit HOLD in an opt-in path, not permission for unsafe aliasing.
 * No global/shared renderer ownership. Incoming source snapshots are caller-owned.
 */
export function createOpaqueExportImagePlan(overrides: Partial<Caps> = {}) {
  const limits: Caps = {...EXACT_OPAQUE_EXPORT_CAPS,...overrides};
  for (const key of Object.keys(EXACT_OPAQUE_EXPORT_CAPS) as (keyof Caps)[]) {
    const value=limits[key];
    if (!Number.isSafeInteger(value) || value<1 || value>EXACT_OPAQUE_EXPORT_CAPS[key]) throw new Error('Invalid export image planning limit: '+key);
  }
  const buckets=new Map<string,Entry[]>(), entries=new Map<number,Entry>();
  let disposed=false, exhausted=false, calls=0, scannedBytes=0, comparedBytes=0, cacheBytes=0, highWaterBytes=0, reused=0, unsupported=0;
  function budget(): ImageResult { exhausted=true;return fail('budget'); }
  function intern(image: OpaqueExportImage): ImageResult {
    if(disposed)return fail('disposed');
    if(exhausted||calls>=limits.maxCalls)return budget();
    calls++;
    const bytes=pixelLength(image,limits.maxDimension);
    if(bytes===null){unsupported++;return fail('unsupported');}
    if(scannedBytes+bytes>limits.maxScannedBytes)return budget();
    scannedBytes+=bytes;
    if(!opaque(image.pixels)){unsupported++;return fail('unsupported');}
    const key=exactKey(image), bucket=buckets.get(key)??[];
    for(const e of bucket) {
      if(comparedBytes+bytes>limits.maxComparedBytes)return budget();
      comparedBytes+=bytes;
      if(equal(e.pixels,image.pixels)){reused++;return {ok:true,id:e.id,reused:true};}
    }
    if(entries.size>=limits.maxEntries||cacheBytes+bytes>limits.maxCacheBytes)return budget();
    const e={id:entries.size,pixels:Uint8Array.from(image.pixels)};
    entries.set(e.id,e);bucket.push(e);buckets.set(key,bucket);cacheBytes+=bytes;highWaterBytes=Math.max(cacheBytes,highWaterBytes);
    return {ok:true,id:e.id,reused:false};
  }
  return {
    intern,
    copyPixels(id: number): Uint8Array | null { const e=entries.get(id);return !disposed&&e?e.pixels.slice():null; },
    stats: () => ({calls,scannedBytes,comparedBytes,cacheBytes,highWaterBytes,entries:entries.size,reused,unsupported,exhausted,disposed}),
    dispose: () => { if(disposed)return;disposed=true;entries.clear();buckets.clear();cacheBytes=0; },
  };
}
export type OpaqueMrInput = Readonly<{ image: OpaqueExportImage; uvSamplerToken: string }>;
/** r185 logical image candidate only, not a writer-equivalence claim.
 * Eligible inputs are known opaque, same-sized, linear, byte RGBA snapshots of the
 * actual drawable canvas path; importer colour/resize/alpha must be proven separately.
 * Null maps preserve r185 default G/B=255; R=0 exactly as writer #00ffff fill.
 * Returned packed pixels require a real Canvas equality witness before staging use.
 * Reference wrapper is still cloned privately, with unchanged UV and sampler state.
 */
export function planOpaquePackedMetalRough(metal: OpaqueMrInput | null, rough: OpaqueMrInput | null):
  Readonly<{ pixels: Uint8Array; width: number; height: number; flipY: boolean; reference: 'metal' | 'rough' }> | null {
  const ref=metal??rough;
  if(!ref)return null;
  for(const x of [metal,rough])if(x){
    const i=x.image;
    if(pixelLength(i,EXACT_OPAQUE_EXPORT_CAPS.maxDimension)===null || i.sourceKind!=='canvas-rgba' || i.colorSpace!=='none'
      || !opaque(i.pixels) || !x.uvSamplerToken || x.uvSamplerToken.length>2048
      || i.width!==ref.image.width || i.height!==ref.image.height || i.flipY!==ref.image.flipY
      || x.uvSamplerToken!==ref.uvSamplerToken) return null;
  }
  const pixels=new Uint8Array(ref.image.width*ref.image.height*4);
  for(let i=0;i<pixels.length;i+=4){
    pixels[i]=0;pixels[i+1]=rough?rough.image.pixels[i+1]:255;
    pixels[i+2]=metal?metal.image.pixels[i+2]:255;pixels[i+3]=255;
  }
  return {pixels,width:ref.image.width,height:ref.image.height,flipY:ref.image.flipY,reference:metal?'metal':'rough'};
}
