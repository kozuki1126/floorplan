/**
 * Lossless, conservative compaction of a GLTFExporter-created GLB.
 * We preserve each texture, sampler, material, accessor and extension object.
 * Duplicate image-only views are removed and all defined bufferView references
 * remapped to the canonical view ONLY after exact MIME and byte comparison.
 * Unknown chunks/extensions, external buffers or overlapping ranges: return
 * the original artifact, never guess a layout or discard a referenced payload.
 */
type Json = Record<string, unknown>;
type View = { buffer: number; byteOffset?: number; byteLength: number; target?: number; byteStride?: number; extensions?: unknown };
const SAFE_EXTENSIONS = new Set([
  'KHR_texture_transform', 'EXT_materials_bump', 'KHR_materials_specular',
  'KHR_materials_clearcoat', 'KHR_materials_transmission', 'KHR_materials_volume',
  'KHR_materials_anisotropy', 'KHR_materials_ior', 'KHR_materials_emissive_strength',
  'KHR_materials_unlit', 'KHR_materials_sheen', 'KHR_materials_iridescence',
  'KHR_materials_dispersion', 'KHR_materials_diffuse_transmission', 'KHR_lights_punctual',
]);
const align4 = (n: number) => Math.ceil(n / 4) * 4;
const uint = (x: unknown): x is number => typeof x === 'number' && Number.isSafeInteger(x) && x >= 0;

function sameBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}
function sampleKey(bytes: Uint8Array): string {
  // A sample only selects candidate buckets; no hash collision can deduplicate
  // non-identical payloads, since every candidate is compared byte-for-byte.
  let key = String(bytes.length);
  for (let n = 0; n < 12; n++) key += ':' + bytes[Math.floor(n * (bytes.length - 1) / 11)];
  return key;
}
function rootObject(x: unknown): x is Json { return Boolean(x && typeof x === 'object' && !Array.isArray(x)); }

export function deduplicateEmbeddedGlbImages(original: ArrayBuffer): ArrayBuffer {
  try {
    const dv = new DataView(original);
    if (original.byteLength < 28 || dv.getUint32(0, true) !== 0x46546c67 || dv.getUint32(4, true) !== 2
        || dv.getUint32(8, true) !== original.byteLength) return original;
    const jlen = dv.getUint32(12, true);
    const binHeader = 20 + jlen;
    if (jlen % 4 || binHeader + 8 > original.byteLength || dv.getUint32(16, true) !== 0x4e4f534a) return original;
    const binLength = dv.getUint32(binHeader, true);
    if (binLength % 4 || dv.getUint32(binHeader + 4, true) !== 0x004e4942
        || binHeader + 8 + binLength !== original.byteLength) return original;
    const doc: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(new Uint8Array(original, 20, jlen)));
    if (!rootObject(doc) || !Array.isArray(doc.buffers) || doc.buffers.length !== 1
        || !rootObject(doc.buffers[0]) || 'uri' in doc.buffers[0]
        || !uint(doc.buffers[0].byteLength)) return original;
    const declaredLength = doc.buffers[0].byteLength;
    if (declaredLength > binLength || binLength - declaredLength > 3) return original;
    for (const field of ['extensionsUsed', 'extensionsRequired']) {
      const v = doc[field];
      if (v !== undefined && (!Array.isArray(v) || v.some(name => typeof name !== 'string' || !SAFE_EXTENSIONS.has(name)))) return original;
    }
    if (!Array.isArray(doc.bufferViews) || !Array.isArray(doc.images) || !Array.isArray(doc.accessors)) return original;
    // Detect undisclosed extensions and protect other bufferView references, e.g.
    // sparse indices/values. Allowed exporter extensions do not use absolute BIN offsets.
    const nonImageViews = new Set<number>();
    let unknownExtension = false;
    const inspect = (value: unknown, isImage = false): void => {
      if (Array.isArray(value)) { for (const child of value) inspect(child, isImage); return; }
      if (!rootObject(value)) return;
      for (const [key, child] of Object.entries(value)) {
        if (key === 'extras') continue; // Opaque app metadata: preserve it unchanged.
        if (key === 'extensions' && (!rootObject(child) || Object.keys(child).some(name => !SAFE_EXTENSIONS.has(name)))) unknownExtension = true;
        if (key === 'bufferView' && !isImage && uint(child)) nonImageViews.add(child);
        if (key !== 'bufferViews' && key !== 'images') inspect(child);
      }
    };
    inspect(doc);
    if (unknownExtension) return original;
    const views = doc.bufferViews as View[];
    const imageViews = new Map<number,string>();
    for (const image of doc.images) {
      if (!rootObject(image)) return original;
      if ('uri' in image) continue;
      if (!uint(image.bufferView) || image.bufferView >= views.length || !['image/png', 'image/jpeg', 'image/webp'].includes(String(image.mimeType))
          || image.extensions !== undefined) return original;
      const mime=String(image.mimeType);
      if (imageViews.has(image.bufferView) && imageViews.get(image.bufferView)!==mime) return original;
      imageViews.set(image.bufferView,mime);
    }
    if (imageViews.size < 2) return original;
    const ordered = views.map((view, index) => ({ view, index, start: view?.byteOffset ?? 0 }));
    if (ordered.some(({view, start}) => !rootObject(view) || view.buffer !== 0 || !uint(start) || start % 4
        || !uint(view.byteLength) || view.byteLength === 0 || start + view.byteLength > declaredLength
        || view.extensions !== undefined
        || Object.keys(view).some(key => !['buffer','byteOffset','byteLength','byteStride','target','name','extras'].includes(key)))) return original;
    ordered.sort((a,b) => a.start - b.start);
    const bin = new Uint8Array(original, binHeader + 8, binLength);
    // Do not remove non-padding gaps or overlapping data; those imply an unexpected writer.
    let sourceEnd = 0;
    for (const {view,start} of ordered) {
      if (start < sourceEnd || start - sourceEnd > 3) return original;
      for (let i=sourceEnd;i<start;i++) if (bin[i] !== 0) return original;
      sourceEnd = start + view.byteLength;
    }
    if (declaredLength-sourceEnd > 3) return original;
    for(let i=sourceEnd;i<binLength;i++) if(bin[i] !== 0) return original;

    const buckets = new Map<string, Array<{bytes:Uint8Array; offset:number; index:number}>>();
    const aliases = new Map<number,number>();
    const copies: Array<{bytes:Uint8Array;offset:number}> = [];
    let cursor=0, duplicates=0;
    for (const {view,index,start} of ordered) {
      const bytes=bin.subarray(start,start+view.byteLength);
      const eligible=imageViews.has(index) && !nonImageViews.has(index) && view.target === undefined && view.byteStride === undefined && !('name' in view) && !('extras' in view);
      const key=eligible ? imageViews.get(index)+':'+sampleKey(bytes) : '';
      const candidates=eligible ? buckets.get(key) ?? [] : [];
      const match=eligible ? candidates.find(c=>sameBytes(c.bytes,bytes)) : undefined;
      if (match) {
        aliases.set(index,match.index); duplicates++;
      } else {
        const offset=align4(cursor);
        view.byteOffset=offset;
        copies.push({bytes,offset});cursor=offset+bytes.length;
        if (eligible) { candidates.push({bytes,offset,index});buckets.set(key,candidates); }
      }
    }
    if (!duplicates) return original;
    const newIndex=new Map<number,number>();
    const nextViews=views.filter((_view,index)=>{
      if(aliases.has(index)) return false;
      newIndex.set(index,newIndex.size);return true;
    });
    // Remap core and allowed extension bufferView references. No referenced
    // range may be lost; opaque extras are intentionally unchanged.
    let invalidReference=false;
    const remap=(value:unknown):void=>{
      if(Array.isArray(value)){for(const child of value)remap(child);return;}
      if(!rootObject(value))return;
      for(const [key,child] of Object.entries(value)){
        if(key==='extras'||key==='bufferViews')continue;
        if(key==='bufferView'){
          if(!uint(child)){invalidReference=true;continue;}
          const index=newIndex.get(aliases.get(child)??child);
          if(index===undefined)invalidReference=true;else value[key]=index;
        }else remap(child);
      }
    };
    remap(doc);
    if(invalidReference)return original;
    doc.bufferViews=nextViews;
    const compactBin=align4(cursor);
    doc.buffers[0].byteLength=compactBin;
    const jsonBytes=new TextEncoder().encode(JSON.stringify(doc));
    const compactJson=align4(jsonBytes.length);
    const total=28+compactJson+compactBin;
    if (total>=original.byteLength || total>0xffffffff) return original;
    const result=new ArrayBuffer(total);
    const output=new Uint8Array(result), out=new DataView(result);
    out.setUint32(0,0x46546c67,true);out.setUint32(4,2,true);out.setUint32(8,total,true);
    out.setUint32(12,compactJson,true);out.setUint32(16,0x4e4f534a,true);
    output.fill(0x20,20,20+compactJson);output.set(jsonBytes,20);
    out.setUint32(20+compactJson,compactBin,true);out.setUint32(24+compactJson,0x004e4942,true);
    for(const copy of copies) output.set(copy.bytes,28+compactJson+copy.offset);
    return result;
  } catch {
    // An optimization must not replace a working export with an invalid artifact.
    return original;
  }
}
