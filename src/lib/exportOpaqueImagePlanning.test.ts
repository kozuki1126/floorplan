import { describe, expect, it } from 'vitest';
import { createOpaqueExportImagePlan, EXACT_OPAQUE_EXPORT_CAPS, planOpaquePackedMetalRough, type OpaqueExportImage } from './exportOpaqueImagePlanning';
function pic(pixels=Uint8Array.from([21,32,43,255,55,66,77,255]), patch:Partial<OpaqueExportImage>={}):OpaqueExportImage{
 return {sourceKind:'canvas-rgba',format:'rgba8',mime:'image/png',colorSpace:'none',role:'packed-mr',width:2,height:1,flipY:false,pixels,...patch};
}
describe('private export opaque source plan (pure, no exporter/browser claim)',()=>{
 it('canonicalizes only byte-exact logical image with independent IDs and copies',()=>{
  const c=createOpaqueExportImagePlan(), a=pic(), b=pic();
  expect(c.intern(a)).toEqual({ok:true,id:0,reused:false});expect(c.intern(b)).toEqual({ok:true,id:0,reused:true});
  a.pixels[0]=9;const copy=c.copyPixels(0)!;expect(copy[0]).toBe(21);copy[0]=4;
  expect(c.copyPixels(0)![0]).toBe(21);expect(c.intern(a)).toEqual({ok:true,id:1,reused:false});c.dispose();expect(c.copyPixels(0)).toBeNull();
 });
 it.each([{sourceKind:'rgba-data'},{colorSpace:'srgb'},{flipY:true},{role:'normal'}] as Partial<OpaqueExportImage>[])('never aliases different path/semantic identity %p',patch=>{
  const c=createOpaqueExportImagePlan();expect(c.intern(pic())).toEqual({ok:true,id:0,reused:false});
  expect(c.intern(pic(undefined,patch))).toEqual({ok:true,id:1,reused:false});
 });
 it('checks full bytes despite a sampled-key collision',()=>{
  const data=new Uint8Array(64).fill(80);for(let i=3;i<data.length;i+=4)data[i]=255;
  const changed=data.slice();const sampled=new Set(Array.from({length:12},(_,i)=>Math.floor(i*(data.length-1)/11)));
  const ix=Array.from({length:64},(_,i)=>i).find(i=>i%4!==3&&!sampled.has(i))!;changed[ix]=81;
  const c=createOpaqueExportImagePlan();expect(c.intern(pic(data,{width:4,height:4}))).toEqual({ok:true,id:0,reused:false});
  expect(c.intern(pic(changed,{width:4,height:4}))).toEqual({ok:true,id:1,reused:false});
 });
 it('rejects alpha, malformed length, unsupported role, over-limit dimension without alias',()=>{
  const c=createOpaqueExportImagePlan(),alpha=pic();alpha.pixels[3]=254;
  expect(c.intern(alpha)).toEqual({ok:false,reason:'unsupported'});
  expect(c.intern(pic(new Uint8Array(3)))).toEqual({ok:false,reason:'unsupported'});
  expect(c.intern(pic(undefined,{width:2049}))).toEqual({ok:false,reason:'unsupported'});
  expect(c.stats().entries).toBe(0);
 });
 it('bounds entries, cache, reads, comparisons and calls, sticky HOLD/dispose',()=>{
  const one=createOpaqueExportImagePlan({maxEntries:1});one.intern(pic());expect(one.intern(pic(undefined,{role:'normal'}))).toEqual({ok:false,reason:'budget'});expect(one.intern(pic())).toEqual({ok:false,reason:'budget'});
  const cache=createOpaqueExportImagePlan({maxCacheBytes:7});expect(cache.intern(pic())).toEqual({ok:false,reason:'budget'});
  const read=createOpaqueExportImagePlan({maxScannedBytes:8});read.intern(pic());expect(read.intern(pic())).toEqual({ok:false,reason:'budget'});
  const cmp=createOpaqueExportImagePlan({maxComparedBytes:7});cmp.intern(pic());expect(cmp.intern(pic())).toEqual({ok:false,reason:'budget'});
  const calls=createOpaqueExportImagePlan({maxCalls:1});calls.intern(pic());expect(calls.intern(pic())).toEqual({ok:false,reason:'budget'});
  one.dispose();one.dispose();expect(one.stats().cacheBytes).toBe(0);expect(one.intern(pic())).toEqual({ok:false,reason:'disposed'});
  expect(()=>createOpaqueExportImagePlan({maxEntries:EXACT_OPAQUE_EXPORT_CAPS.maxEntries+1})).toThrow();
 });
 it('exact linear r185 packed channels and defaults using separate opaque same-size inputs',()=>{
  const a={image:pic(),uvSamplerToken:'same'}, b={image:pic(Uint8Array.from([1,201,2,255,3,202,4,255])),uvSamplerToken:'same'};
  const p=planOpaquePackedMetalRough(a,b)!;expect([...p.pixels]).toEqual([0,201,43,255,0,202,77,255]);expect(p.reference).toBe('metal');
  expect([...planOpaquePackedMetalRough(null,b)!.pixels]).toEqual([0,201,255,255,0,202,255,255]);
  expect([...planOpaquePackedMetalRough(a,null)!.pixels]).toEqual([0,255,43,255,0,255,77,255]);
  expect(planOpaquePackedMetalRough(null,null)).toBeNull();expect([...a.image.pixels]).toEqual([21,32,43,255,55,66,77,255]);
 });
 it('does not pretend alpha/resize/srgb/flip/channel-transform mismatch or raw-data path is equivalent',()=>{
  const a={image:pic(),uvSamplerToken:'same'}, alpha=pic();alpha.pixels[3]=1;
  for(const b of [{image:alpha,uvSamplerToken:'same'},{image:pic(undefined,{colorSpace:'srgb'}),uvSamplerToken:'same'},
   {image:pic(undefined,{flipY:true}),uvSamplerToken:'same'},{image:pic(undefined,{sourceKind:'rgba-data'}),uvSamplerToken:'same'},
   {image:pic(undefined,{width:1,height:2}),uvSamplerToken:'same'},{image:pic(),uvSamplerToken:'different'}])
   expect(planOpaquePackedMetalRough(a,b)).toBeNull();
 });
});
