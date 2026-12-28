import {describe,it,expect} from 'vitest';
import {createDefaultProject} from '../data/templates';
import {makeDocument} from './storage';
import {fixtureBounds} from './geometry';
import {dxfBlob} from './exporters';
import {buildPlanSvg} from './planSvg';
import {sourceAabbMetadataEnabled,sourceAabbMetadataV2,sourceAabbDxfMetadataV2,sourceAabbXdataFieldFits,SOURCE_AABB_METADATA_V2_KEYS} from './fixtureProjectionMetadataV2';
import type {Fixture} from '../types';
const options={fixtureProjectionMetadata:'source-aabb-decimal-v2' as const};
const dxfStrip=(s:string)=>s.replace(/1000\r\nSOURCE_AABB_[A-Z_]+=[^\r\n]*\r\n/g,'');
const svgStrip=(s:string)=>s.replace(/ data-source-aabb-[a-z-]+="[^"]*"/g,'');
const make=(patch:Partial<Fixture>={})=>{
 const d=makeDocument(createDefaultProject('retail'),[],[],[]);
 const f:Fixture={id:'fixture-precision-v2',name:'参考',kind:'counter',levelId:d.levels[0]!.id,color:'#888',locked:false,placementMode:'floor',x:4.4001,y:1.8587,width:1.2,depth:.683,height:1.91,rotation:0,...patch};
 d.fixtures=[f];return {d,f};
};
describe('explicit optional native analytic AABB metadata v2',()=>{
 it('undefined legacy, exact literal opt-in and unknown profile rejects',()=>{
  expect(sourceAabbMetadataEnabled(undefined)).toBe(false);expect(sourceAabbMetadataEnabled('source-aabb-decimal-v2')).toBe(true);
  for(const v of [null,'','legacy-rounded','V2',true])expect(()=>sourceAabbMetadataEnabled(v)).toThrow('未対応');
  const {d}=make();expect(()=>dxfBlob(d,{fixtureProjectionMetadata:'unknown' as never})).toThrow('未対応');expect(()=>buildPlanSvg(d,{fixtureProjectionMetadata:'unknown' as never})).toThrow('未対応');
 });
 it('source 0.1mm, quarter-mm, negative and representation finite bounds; not accuracy',()=>{
  expect(sourceAabbMetadataV2({x:4.4001,y:1.8587,width:1.2,depth:.683})).toMatchObject({SOURCE_AABB_X_MIN_MM:'4400.1',SOURCE_AABB_Y_MIN_MM:'1858.7',SOURCE_AABB_X_WIDTH_MM:'1200',SOURCE_AABB_Y_WIDTH_MM:'683',SOURCE_AABB_MAX_DECIMALS:'3',SOURCE_AABB_AXES:'X_RIGHT_Y_DOWN'});
  expect(sourceAabbMetadataV2({x:11.72075,y:-.00025,width:.7435,depth:.650})).toMatchObject({SOURCE_AABB_X_MIN_MM:'11720.75',SOURCE_AABB_Y_MIN_MM:'-0.25',SOURCE_AABB_X_WIDTH_MM:'743.5'});
  expect(sourceAabbMetadataV2({x:-0,y:-.0000000001,width:0,depth:1}).SOURCE_AABB_Y_MIN_MM).toBe('0');
  for(const v of [{x:NaN,y:0,width:1,depth:1},{x:0,y:Infinity,width:1,depth:1},{x:0,y:0,width:-1,depth:1},{x:1e25,y:0,width:1,depth:1}])expect(()=>sourceAabbMetadataV2(v)).toThrow();
  for(const n of [3,4,6])expect(sourceAabbDxfMetadataV2({x:0,y:0,width:1,depth:1},n).SOURCE_AABB_DXF_LINE_DECIMALS_M).toBe(String(n));
  expect(()=>sourceAabbDxfMetadataV2({x:0,y:0,width:1,depth:1},5)).toThrow();
 });
 it('all established XDATA cap boundaries preserved; every required new field fails closed',()=>{
  expect(sourceAabbXdataFieldFits('NAME',1024,4976)).toBe(true);
  expect(sourceAabbXdataFieldFits('NAME',1025,0)).toBe(false);
  expect(sourceAabbXdataFieldFits('NAME',1,6000)).toBe(false);
  for(const key of SOURCE_AABB_METADATA_V2_KEYS){
   expect(sourceAabbXdataFieldFits(key,1024,4976)).toBe(true);
   expect(()=>sourceAabbXdataFieldFits(key,1025,0)).toThrow('容量不足');
   expect(()=>sourceAabbXdataFieldFits(key,1,6000)).toThrow('容量不足');
  }
 });
 it('actual optional SVG/DXF only append V2 metadata; legacy rounded keys and geometry exact',async()=>{
  const {d}=make(),before=JSON.stringify(d);
  const a0=await dxfBlob(d).text(),b=await dxfBlob(d,options).text(),a1=await dxfBlob(d).text();
  expect(a0).toBe(a1);expect(dxfStrip(b)).toBe(a0);expect(a0).not.toContain('SOURCE_AABB_');
  expect(b).toContain('PLAN_X_MIN_MM=4400');expect(b).toContain('PLAN_Y_MIN_MM=1859');expect(b).toContain('SOURCE_AABB_X_MIN_MM=4400.1');expect(b).toContain('SOURCE_AABB_Y_MIN_MM=1858.7');expect(b).toContain('SOURCE_AABB_DXF_LINE_DECIMALS_M=4');
  const sa=buildPlanSvg(d),sb=buildPlanSvg(d,options);expect(svgStrip(sb)).toBe(sa);expect(buildPlanSvg(d)).toBe(sa);
  expect(sb).toContain('data-plan-x-min-mm="4400"');expect(sb).toContain('data-plan-y-min-mm="1859"');expect(sb).toContain('data-source-aabb-x-min-mm="4400.1"');expect(sb).toContain('data-source-aabb-y-min-mm="1858.7"');
  expect(sb).not.toContain('data-source-aabb-dxf-line-decimals-m');expect(JSON.stringify(d)).toBe(before);
 });
 it('legacy integer, rotated fractional anchor and fractional size LINE precision remain separate',async()=>{
  for(const [patch,decimals] of [[{x:1,y:2,rotation:0},3],[{x:1.0005,y:2,rotation:37.125},4],[{x:1,y:2,width:.7435,rotation:37.125},6]] as const){
   const {d,f}=make(patch),a=await dxfBlob(d).text(),b=await dxfBlob(d,options).text();
   const m=sourceAabbMetadataV2(fixtureBounds(f));expect(b).toContain('SOURCE_AABB_DXF_LINE_DECIMALS_M='+decimals);
   for(const [k,v]of Object.entries(m))expect(b).toContain(k+'='+v);
   expect(dxfStrip(b)).toBe(a);
  }
 });
});
