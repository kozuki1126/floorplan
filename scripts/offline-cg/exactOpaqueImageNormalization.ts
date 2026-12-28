/** Private r185 diagnostic only. Never mount in the ordinary exporter.
 * Exact opaque RGBA input normalization, no resize, no material/UV/source changes.
 * Hook is private writer API; caller MUST pin Three exporter source SHA and native witness. */
import {createHash} from 'node:crypto';
import type {GLTFExporter} from 'three/examples/jsm/exporters/GLTFExporter.js';
import {RGBAFormat} from 'three';
const LIMIT_BYTES=16*1024*1024;
const LIMIT_ENTRIES=128;
const MAX_DIM=2048;
type PixelSource={kind:'canvas'|'data';width:number;height:number;bytes:Uint8Array};
type Cached={image:any;pixels:Uint8Array};
type Stats={calls:number;eligible:number;duplicates:number;passthrough:number;cacheEntries:number;cacheBytes:number;cacheHighWaterBytes:number};
export function attachExactOpaqueImageNormalization(exporter:GLTFExporter,canvasCtor:Function){
 const stats:Stats={calls:0,eligible:0,duplicates:0,passthrough:0,cacheEntries:0,cacheBytes:0,cacheHighWaterBytes:0};
 let registeredWriter=false;
 function read(image:any,maxTextureSize:number):PixelSource|null{
  if(!image||!Number.isSafeInteger(image.width)||!Number.isSafeInteger(image.height)||image.width<1||image.height<1||image.width>MAX_DIM||image.height>MAX_DIM||image.width>maxTextureSize||image.height>maxTextureSize)return null;
  const width=image.width,height=image.height,expected=width*height*4;
  let kind:PixelSource['kind'],raw:Uint8Array|Uint8ClampedArray;
  if(image.data!==undefined){
   if(!(image.data instanceof Uint8Array)&&!(image.data instanceof Uint8ClampedArray))return null;
   kind='data';raw=image.data;
  }else{
   if(!(image instanceof (canvasCtor as any)))return null;
   const c=image.getContext('2d');if(!c)return null;
   const read=c.getImageData(0,0,width,height);
   if(!read||!(read.data instanceof Uint8ClampedArray))return null;
   kind='canvas';raw=read.data;
  }
  if(raw.byteLength!==expected||expected>LIMIT_BYTES)return null;
  for(let i=3;i<expected;i+=4)if(raw[i]!==255)return null; // alpha-dependent conversion deliberately excluded
  return {kind,width,height,bytes:new Uint8Array(raw.buffer,raw.byteOffset,raw.byteLength)};
 }
 const equal=(a:Uint8Array,b:Uint8Array)=>a.byteLength===b.byteLength&&a.every((v,i)=>v===b[i]);
 exporter.register((writer:any)=>{
  if(registeredWriter)throw Error('private normalization writer reuse');
  registeredWriter=true;
  const buckets=new Map<string,Cached[]>();
  let original:Function|undefined;
  const beforeParse=()=>{
   if(original||typeof writer.processImage!=='function'||writer.options?.binary!==true)throw Error('r185 private processImage hook contract unavailable');
   original=writer.processImage;
   writer.processImage=function(this:any,image:any,format:number,flipY:boolean,mimeType='image/png'){
    if(this!==writer||!original)throw Error('private image writer context');
    stats.calls++;
    const pass=()=>{stats.passthrough++;return Reflect.apply(original!,writer,[image,format,flipY,mimeType]);};
    const max=writer.options.maxTextureSize;
    if(format!==RGBAFormat||typeof flipY!=='boolean'||mimeType!=='image/png'||!(max===Infinity||Number.isFinite(max)&&max>=1))return pass();
    let pixels:PixelSource|null;
    try{pixels=read(image,max);}catch{return pass();}
    if(!pixels)return pass();
    stats.eligible++;
    const {kind,width,height,bytes}=pixels;
    const hash=createHash('sha256').update(bytes).digest('hex');
    const key=[kind,width,height,format,mimeType,flipY,String(max),hash].join('|');
    const bucket=buckets.get(key)??[];
    for(const c of bucket){
     if(!equal(c.pixels,bytes))continue; // full equality; hash alone never aliases
     const current=read(c.image,max);
     if(!current||current.kind!==kind||current.width!==width||current.height!==height||!equal(c.pixels,current.bytes))throw Error('canonical source mutated after normalization');
     if(c.image!==image)stats.duplicates++;
     return Reflect.apply(original,writer,[c.image,format,flipY,mimeType]);
    }
    if(stats.cacheEntries>=LIMIT_ENTRIES||stats.cacheBytes+bytes.byteLength>LIMIT_BYTES)return pass();
    bucket.push({image,pixels:bytes.slice()});buckets.set(key,bucket);
    stats.cacheEntries++;stats.cacheBytes+=bytes.byteLength;stats.cacheHighWaterBytes=Math.max(stats.cacheHighWaterBytes,stats.cacheBytes);
    return Reflect.apply(original,writer,[image,format,flipY,mimeType]);
   };
  };
  const afterParse=()=>{
   if(original)writer.processImage=original;
   buckets.clear();stats.cacheBytes=0;
  };
  return {beforeParse,afterParse};
 });
 return {stats,limits:{entries:LIMIT_ENTRIES,bytes:LIMIT_BYTES,maxDimension:MAX_DIM},scope:'private-r185-exact-opaque-source-image-normalization-only' as const};
}
