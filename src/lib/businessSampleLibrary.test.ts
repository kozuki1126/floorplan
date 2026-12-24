import {describe,it,expect,vi} from 'vitest';
import {BUSINESS_SAMPLE_CHOICES,resolveBusinessSampleSelection,loadBusinessSample} from './businessSampleLibrary';
import {parseDocument} from './storage';
describe('built-in sample import via existing confirmation',()=>{
 it('six distinct samples, exactly 161 actual fixture rows and 37 unplaced requirements',()=>{
  expect(BUSINESS_SAMPLE_CHOICES).toHaveLength(6);
  expect(BUSINESS_SAMPLE_CHOICES.reduce((n,s)=>n+s.fixtureCount,0)).toBe(161);
  expect(BUSINESS_SAMPLE_CHOICES.reduce((n,s)=>n+s.gapCount,0)).toBe(37);
  expect(resolveBusinessSampleSelection('unknown')).toBeNull();
 });
 it('respects read-only and cancel, passes only ordinary valid v4 documents',async()=>{
  const cb=vi.fn(async()=>false);expect(await loadBusinessSample('cafe-compact',true,cb)).toBe(false);expect(cb).not.toHaveBeenCalled();
  expect(await loadBusinessSample('unknown',false,cb)).toBe(false);expect(cb).not.toHaveBeenCalled();
  expect(await loadBusinessSample('cafe-compact',false,cb)).toBe(false);expect(cb).toHaveBeenCalledTimes(1);
  for(const s of BUSINESS_SAMPLE_CHOICES){const onImport=vi.fn((raw:string)=>{const doc=parseDocument(raw);expect(doc?.fixtures.length).toBe(s.fixtureCount);return true;});expect(await loadBusinessSample(s.id,false,onImport)).toBe(true);expect(onImport).toHaveBeenCalledTimes(1);}
 });
});
