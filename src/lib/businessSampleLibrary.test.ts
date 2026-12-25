import {describe,it,expect,vi} from 'vitest';
import {BUSINESS_SAMPLE_CHOICES,resolveBusinessSampleSelection,loadBusinessSample} from './businessSampleLibrary';
import {parseDocument} from './storage';
describe('built-in sample import via existing confirmation',()=>{
 it('eight distinct samples, 199 fixture rows and 49 unplaced requirements',()=>{
  expect(BUSINESS_SAMPLE_CHOICES).toHaveLength(8);
  expect(BUSINESS_SAMPLE_CHOICES.reduce((n,s)=>n+s.fixtureCount,0)).toBe(199);
  expect(BUSINESS_SAMPLE_CHOICES.reduce((n,s)=>n+s.gapCount,0)).toBe(49);
  expect(resolveBusinessSampleSelection('unknown')).toBeNull();
 });
 it('bakery workline retains requirements and registers three independent occupied-envelope SKU models',async()=>{
  const cb=vi.fn((raw:string)=>{const d=parseDocument(raw)!;expect(d.fixtures).toHaveLength(10);const expected=[['maruzen-bw096-bg950',.9,.6,.95],['maruzen-bw156-bg950',1.5,.6,.95],['hoshizaki-rt150mncj-handle626',1.5,.626,.8]];
  for(const [id,w,dep,h] of expected){const f=d.fixtures.find(f=>f.assetPresetId===id)!;expect([f.width,f.depth,f.height,f.rotation]).toEqual([w,dep,h,180]);const type=d.fixtureTypes.find(t=>t.id===f.fixtureTypeId)!;expect(type.assetModelId).toMatch(new RegExp('^builtin-'+id));expect(f.supportFixtureId).toBeUndefined();}
  expect(d.project.notes).toContain('未生成要件');return true;});expect(await loadBusinessSample('bakery-workline-width-variants',false,cb)).toBe(true);
 });
 it('respects read-only and cancel, passes only ordinary valid v4 documents',async()=>{
  const cb=vi.fn(async()=>false);expect(await loadBusinessSample('cafe-compact',true,cb)).toBe(false);expect(cb).not.toHaveBeenCalled();
  expect(await loadBusinessSample('unknown',false,cb)).toBe(false);expect(cb).not.toHaveBeenCalled();
  expect(await loadBusinessSample('cafe-compact',false,cb)).toBe(false);expect(cb).toHaveBeenCalledTimes(1);
  for(const s of BUSINESS_SAMPLE_CHOICES){const onImport=vi.fn((raw:string)=>{const doc=parseDocument(raw);expect(doc?.fixtures.length).toBe(s.fixtureCount);return true;});expect(await loadBusinessSample(s.id,false,onImport)).toBe(true);expect(onImport).toHaveBeenCalledTimes(1);}
 });
});
