import {describe,it,expect} from 'vitest';
import {deflateSync} from 'node:zlib';
import {createDefaultProject} from '../data/templates';
import {makeDocument} from './storage';
import {buildPlanSvg,PLAN_SVG_FONT_FAMILY} from './planSvg';
import {buildA3DrawingPdfBuffer} from './planPdfWorker';
import type {DrawingPdfWorkerRequest} from './planSvgWorkerProtocol';
import {A3_REPEAT_CACHE_MAX_BYTES,A3_REPEAT_CACHE_TTL_MS,ExactA3RepeatCache,makeExactA3RepeatKey} from './exactA3RepeatCache';
const baseDoc=makeDocument(createDefaultProject('retail'),[],[],[]);
const request:DrawingPdfWorkerRequest={
 id:3,kind:'a3-pdf',document:{...baseDoc,updatedAt:'2026-12-26T00:00:00.000Z'},options:{drawingScaleMode:'jis',levelId:baseDoc.levels[0].id},creationDate:"D:20261226000000+00'00'",
 metadata:{fileId:'0123456789abcdef0123456789abcdef',title:'A3 normal',subject:'reference',keywords:'floorplan',creator:'floorplan v3.0'}
};
const svg='<svg width="420mm" height="297mm"><rect width="1" height="1"/></svg>';
const input={request,svg,imageCount:0,width:3360,height:2376,physicalWidthMm:420,physicalHeightMm:297,scale:2.4,background:'#fcfbf7',fontFamily:PLAN_SVG_FONT_FAMILY,fontReady:true};
const key=makeExactA3RepeatKey(input)!;
const sample=()=>new Uint8Array([37,80,68,70,45,1,2,3]).buffer;
const byteArray=(b:ArrayBuffer)=>Array.from(new Uint8Array(b));
function seed(cache:ExactA3RepeatCache,k=key,now=1){
 const t=cache.begin(k,now);expect(t.state).toBe('miss');const result=cache.finish(t,sample(),now+1);expect(result.retainedBytes).toBeGreaterThan(0);return result;
}
describe('exact one-entry normal A3 completed PDF cache',()=>{
 it('same exact actual key hits, independent copies survive transfer and mutation',()=>{
  expect(key).not.toBeNull();
  const c=new ExactA3RepeatCache();const first=c.begin(key,1);const b=sample();
  expect(c.finish(first,b,2)).toMatchObject({state:'miss'});const original=byteArray(b);
  structuredClone(b,{transfer:[b]});expect(b.byteLength).toBe(0);
  const h=c.begin(makeExactA3RepeatKey({...input,request:{...request,id:5}}),3);
  expect(h.state).toBe('hit');expect(byteArray(h.hit!)).toEqual(original);new Uint8Array(h.hit!)[0]=0;structuredClone(h.hit!,{transfer:[h.hit!]});expect(h.hit!.byteLength).toBe(0);c.finish(h,null,4);
  const next=c.begin(key,5);expect(byteArray(next.hit!)).toEqual(original);c.finish(next,null,6);expect(c.retainedBytes).toBeLessThan(A3_REPEAT_CACHE_MAX_BYTES);
 });
 it('different actual SVG and metadata/creation timestamp/option key always miss, not approximate hash',()=>{
  for(const change of [
   {...input,svg:svg+' '},
   {...input,fontFamily:'another exact font list'},
   {...input,request:{...request,creationDate:"D:20261226000001+00'00'"}},
   ...Object.keys(request.metadata).map(k=>({...input,request:{...request,metadata:{...request.metadata,[k]:'different'}}})),
   {...input,request:{...request,document:{...request.document,levels:[...request.document.levels,{...request.document.levels[0],id:'second-level'}]},options:{...request.options,levelId:'second-level'}}},
   {...input,request:{...request,options:{...request.options,respectLayerVisibility:false}}},
   {...input,request:{...request,options:{...request.options,respectLayerVisibility:undefined}}},
   {...input,request:{...request,options:{...request.options,underlayDataUrls:{}}}},
   {...input,request:{...request,vectorDimensionsPreview:false}}
  ]){
   const c=new ExactA3RepeatCache();seed(c);
   const changed=makeExactA3RepeatKey(change);expect(changed).not.toBeNull();
   const t=c.begin(changed,3);expect(t.state).toBe('miss');expect(t.hit).toBeNull();expect(c.retainedBytes).toBe(0);c.finish(t,sample(),4);
  }
 });
 it('actual generated SVG from changed project and revision misses exact content',()=>{
  const s1=buildPlanSvg(request.document,request.options);
  const changed={...request,document:{...request.document,project:{...request.document.project,name:'違う設計・原寸'}}};
  const s2=buildPlanSvg(changed.document,request.options);expect(s2).not.toBe(s1);
  const c=new ExactA3RepeatCache();const first=makeExactA3RepeatKey({...input,svg:s1})!;expect(first).not.toBeNull();seed(c,first);
  expect(c.begin(makeExactA3RepeatKey({...input,request:changed,svg:s2}),3).state).toBe('miss');
 });
 it('image/underlay/fit/preview/unready fonts/dpi/unknown options/oversize key are ineligible',()=>{
  const changes=[
   {...input,imageCount:1},{...input,svg:'<svg><image href="data:image/png;base64,x"/></svg>'},
   {...input,fontReady:false},{...input,width:3361},{...input,height:2375},{...input,physicalWidthMm:419},{...input,physicalHeightMm:296},{...input,scale:2.3},{...input,background:'#ffffff'},
   {...input,request:{...request,options:{...request.options,drawingScaleMode:'fit' as const}}},
   {...input,request:{...request,options:{...request.options,underlayDataUrls:{x:'data:image/png;base64,x'}}}},
   {...input,request:{...request,document:{...request.document,underlays:[{id:'u1',name:'reference',levelId:request.document.levels[0].id,assetModelId:'a1',x:0,y:0,scale:1,rotation:0,opacity:1,visible:false,locked:true}]}}},
   {...input,request:{...request,options:{...request.options,unknown:true}}},
   {...input,request:{...request,options:{...request.options,levelId:'different'}}},
   {...input,request:{...request,grayZoningPreview:true}},
   {...input,request:{...request,vectorDimensionsPreview:true}},
   {...input,svg:'X'.repeat(140_000)},
  ];
  for(const x of changes){expect(makeExactA3RepeatKey(x)).toBeNull();const c=new ExactA3RepeatCache();seed(c);const ticket=c.begin(null,3);expect(ticket.state).toBe('ineligible');expect(c.finish(ticket,sample(),4).retainedBytes).toBe(0);}
 });
 it('actual rectangle and oblique vector preview source always bypass, preserving prior nonrect admission path',()=>{
  const shapes=[[{x:0,y:0},{x:8,y:0},{x:8,y:12},{x:0,y:12}],[{x:1,y:1},{x:7,y:1},{x:9,y:6},{x:6,y:12},{x:1,y:9}]];
  for(const [index,points]of shapes.entries()){
   const document=makeDocument({...createDefaultProject('retail'),frontage:10,depth:14,footprint:undefined,shellPolygon:points},[],[],[]);
   const r={...request,document,options:{...request.options,levelId:document.levels[0].id},vectorDimensionsPreview:true};
   const actualSvg=buildPlanSvg(document,r.options);
   expect(makeExactA3RepeatKey({...input,request:r,svg:actualSvg})).toBeNull();
   const normal=makeExactA3RepeatKey({...input,request:{...r,vectorDimensionsPreview:false},svg:actualSvg});
   expect(normal!==null).toBe(index===0);
   const c=new ExactA3RepeatCache();seed(c);const t=c.begin(null,3);expect(t.state).toBe('ineligible');expect(c.finish(t,sample(),4).retainedBytes).toBe(0);
  }
 });
 it('oversized completed output stays normal and is never retained',()=>{
  const c=new ExactA3RepeatCache();const t=c.begin(key,1);const b=new ArrayBuffer(A3_REPEAT_CACHE_MAX_BYTES);
  expect(c.finish(t,b,2)).toEqual({state:'miss',retainedBytes:0});expect(b.byteLength).toBe(A3_REPEAT_CACHE_MAX_BYTES);expect(c.begin(key,3).hit).toBeNull();
 });
 it('TTL / backwards clock / font invalidation / failure / new worker all miss and clear',()=>{
  for(const scenario of ['expire','clock','font','fail','new']){
   let c=new ExactA3RepeatCache();seed(c);let now=3;
   if(scenario==='expire')now=2+A3_REPEAT_CACHE_TTL_MS+1;
   if(scenario==='clock')now=0;
   if(scenario==='font')c.clear();
   if(scenario==='fail')c.fail();
   if(scenario==='new')c=new ExactA3RepeatCache();
   const t=c.begin(key,now);expect(t.state).toBe('miss');expect(t.hit).toBeNull();expect(c.retainedBytes).toBe(0);
  }
 });
 it('overlapping requests cannot publish a stale completion; next independent request can cache',()=>{
  const c=new ExactA3RepeatCache();const first=c.begin(key,1),second=c.begin(key,2);
  expect(second.state).toBe('ineligible');expect(c.finish(first,sample(),3).retainedBytes).toBe(0);expect(c.finish(second,sample(),4).retainedBytes).toBe(0);
  seed(c,key,5);const hit=c.begin(key,7);expect(hit.state).toBe('hit');c.fail(hit);expect(c.retainedBytes).toBe(0);
  const pending=c.begin(key,8);c.clear(); // same worker font epoch invalidation while PDF in flight
  expect(c.finish(pending,sample(),9).retainedBytes).toBe(0);
  const p1=c.begin(key,10),p2=c.begin(key,11);c.fail(p1);
  expect(c.finish(p2,sample(),12).retainedBytes).toBe(0);
  expect(new ExactA3RepeatCache().begin(key,13).state).toBe('miss'); // worker recreation, no global store

 });
 it('actual deterministic A3 PDF writer result is byte-exact after cache copy and transfer',()=>{
  const b=buildA3DrawingPdfBuffer({width:1,height:1,flateRgb:new Uint8Array(deflateSync(new Uint8Array([10,20,30])))},request.creationDate,request.metadata);
  const expected=byteArray(b);expect(new TextDecoder().decode(b.slice(0,4))).toBe('%PDF');
  const c=new ExactA3RepeatCache();const t=c.begin(key,1);c.finish(t,b,2);structuredClone(b,{transfer:[b]});
  const h=c.begin(key,3);expect(h.state).toBe('hit');expect(byteArray(h.hit!)).toEqual(expected);c.finish(h,null,4);
 });
});
