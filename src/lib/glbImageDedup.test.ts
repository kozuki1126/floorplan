import { describe, expect, it } from 'vitest';
import { deduplicateEmbeddedGlbImages } from './glbImageDedup';

type D = { [key:string]: any };
function glb(doc:D,bin:Uint8Array):ArrayBuffer {
  const raw=new TextEncoder().encode(JSON.stringify(doc)), n=Math.ceil(raw.length/4)*4;
  const b=new ArrayBuffer(28+n+bin.length),u=new Uint8Array(b),d=new DataView(b);
  d.setUint32(0,0x46546c67,true); d.setUint32(4,2,true);d.setUint32(8,b.byteLength,true);
  d.setUint32(12,n,true);d.setUint32(16,0x4e4f534a,true);
  u.fill(32,20,20+n);u.set(raw,20);d.setUint32(20+n,bin.length,true);d.setUint32(24+n,0x004e4942,true);u.set(bin,28+n);return b;
}
function parse(b:ArrayBuffer) {
  const n=new DataView(b).getUint32(12,true);
  const j=JSON.parse(new TextDecoder().decode(new Uint8Array(b,20,n))) as D;
  return {j,bin:new Uint8Array(b,28+n)};
}
function fixture() {
  const big=new Uint8Array(1025).fill(83);const different=big.slice();different[509]=84;
  const bin=new Uint8Array(3100);
  bin.set(big,0);bin.set([4,3,2,1],1028);bin.set(big,1032);bin.set(different,2060);bin.set([9,8,7,6],3088);
  // End at 3092, not including 8 unreferenced bytes.
  const doc:D={asset:{version:'2.0'},buffers:[{byteLength:3092}],
    bufferViews:[
      {buffer:0,byteOffset:0,byteLength:1025},
      {buffer:0,byteOffset:1028,byteLength:4,target:34962},
      {buffer:0,byteOffset:1032,byteLength:1025},
      {buffer:0,byteOffset:2060,byteLength:1025},
      {buffer:0,byteOffset:3088,byteLength:4,target:34962},
    ],images:[{bufferView:0,mimeType:'image/png'},{bufferView:2,mimeType:'image/png'},{bufferView:3,mimeType:'image/png'}],
    accessors:[{bufferView:1,componentType:5121,count:4,type:'SCALAR'},{bufferView:4,componentType:5121,count:4,type:'SCALAR'}],
    textures:[{source:0,sampler:0},{source:1,sampler:1},{source:2,sampler:0}],samplers:[{wrapS:10497},{wrapS:33071}],
    materials:[{pbrMetallicRoughness:{baseColorTexture:{index:0}}},{pbrMetallicRoughness:{baseColorTexture:{index:1,extensions:{KHR_texture_transform:{offset:[.4, .5]}}}}}],
    extensionsUsed:['KHR_texture_transform'],extras:{bufferView:333}
  };
  return {doc,bin:bin.slice(0,3092)};
}
function dataFor(model:ReturnType<typeof parse>, index:number) {
  const v=model.j.bufferViews[index];return model.bin.subarray(v.byteOffset??0,(v.byteOffset??0)+v.byteLength);
}
describe('lossless embedded GLB image compaction',()=>{
  it('deduplicates exact same MIME bytes only and remaps every referenced geometry range',()=>{
    const {doc,bin}=fixture(), source=glb(doc,bin), compact=deduplicateEmbeddedGlbImages(source);
    expect(compact.byteLength).toBeLessThan(source.byteLength);
    const a=parse(source), b=parse(compact);
    expect(b.j.bufferViews).toHaveLength(4);
    expect(b.j.images[0].bufferView).toBe(b.j.images[1].bufferView);
    expect(b.j.images[2].bufferView).not.toBe(b.j.images[0].bufferView);
    a.j.images.forEach((image:D,i:number)=>expect(dataFor(a,image.bufferView)).toEqual(dataFor(b,b.j.images[i].bufferView)));
    a.j.accessors.forEach((ac:D,i:number)=>expect(dataFor(a,ac.bufferView)).toEqual(dataFor(b,b.j.accessors[i].bufferView)));
    for(const key of ['textures','samplers','materials','extras','extensionsUsed'])expect(b.j[key]).toEqual(a.j[key]);
    expect(b.j.bufferViews.every((v:D)=>v.byteOffset%4===0)).toBe(true);
    expect(deduplicateEmbeddedGlbImages(compact)).toBe(compact);
    expect(parse(source).j.bufferViews).toHaveLength(5);
  });
  it('does not merge payloads under different MIME types or when used by geometry',()=>{
    for(const change of [(d:D)=>{d.images[1].mimeType='image/jpeg';},(d:D)=>{d.accessors.push({bufferView:2,count:1,type:'SCALAR',componentType:5121});},(d:D)=>{d.bufferViews[2].name='named';}]){
      const {doc,bin}=fixture();change(doc);const source=glb(doc,bin);expect(deduplicateEmbeddedGlbImages(source)).toBe(source);
    }
  });
  it('does not touch unknown extension, unaligned, overlapping or externally stored data',()=>{
    for(const change of [
      (d:D)=>{d.extensionsUsed.push('EXT_meshopt_compression');},
      (d:D)=>{d.materials[0].extensions={UNDECLARED_thing:{bufferView:2}};},
      (d:D)=>{d.bufferViews[1].byteOffset=1025;},
      (d:D)=>{d.bufferViews[1].byteOffset=0;},
      (d:D)=>{d.buffers[0].uri='other.bin';},
      (d:D)=>{d.accessors[0].bufferView=999;},
    ]){
      const {doc,bin}=fixture();change(doc);const source=glb(doc,bin);expect(deduplicateEmbeddedGlbImages(source)).toBe(source);
    }
    const invalid=new ArrayBuffer(8);expect(deduplicateEmbeddedGlbImages(invalid)).toBe(invalid);
  });
});
