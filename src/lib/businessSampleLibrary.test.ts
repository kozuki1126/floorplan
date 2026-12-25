import {describe,it,expect,vi} from 'vitest';
import {BUSINESS_SAMPLE_CHOICES,resolveBusinessSampleSelection,loadBusinessSample} from './businessSampleLibrary';
import {parseDocument} from './storage';
describe('built-in sample import via existing confirmation',()=>{
 it('original twenty-three preserved; NKB-120 new reference 11-row, eight unplaced needs',()=>{
  expect(BUSINESS_SAMPLE_CHOICES).toHaveLength(24);
  expect(BUSINESS_SAMPLE_CHOICES.slice(0,10).map(s=>[s.id,s.fixtureCount,s.gapCount])).toEqual([['cafe-compact',26,6],['ramen-quick',21,5],['bakery',8,8],['convenience',30,5],['apparel',16,4],['mini-super',60,9],['cafe-espresso',28,4],['bakery-workline-width-variants',10,8],['bakery-equipment-line',13,8],['bakery-mixer-line',14,7]]);
  expect(BUSINESS_SAMPLE_CHOICES[10]).toMatchObject({id:'ramen-fryer-extension',fixtureCount:22,gapCount:5});
  expect(BUSINESS_SAMPLE_CHOICES[11]).toMatchObject({id:'apparel-smalltop-checkout',fixtureCount:17,gapCount:4});
  expect(BUSINESS_SAMPLE_CHOICES[12]).toMatchObject({id:'ramen-bs096-width-trial',fixtureCount:23,gapCount:5});
  expect(BUSINESS_SAMPLE_CHOICES[13]).toMatchObject({id:'convenience-open-chilled-trial',fixtureCount:39,gapCount:4});
  expect(BUSINESS_SAMPLE_CHOICES[14]).toMatchObject({id:'convenience-board-gondola-trial',fixtureCount:33,gapCount:4});
  expect(BUSINESS_SAMPLE_CHOICES[15]).toMatchObject({id:'bakery-tre-nb-width-trial',fixtureCount:9,gapCount:8});
  expect(BUSINESS_SAMPLE_CHOICES[16]).toMatchObject({id:'ramen-hr120bt-cold-access-trial',fixtureCount:22,gapCount:5});
  expect(BUSINESS_SAMPLE_CHOICES[17]).toMatchObject({id:'ramen-mrycl06-fixed-trial',fixtureCount:23,gapCount:5});
  expect(BUSINESS_SAMPLE_CHOICES[18]).toMatchObject({id:'bakery-mbk4-stand-trial',fixtureCount:15,gapCount:7});
  expect(BUSINESS_SAMPLE_CHOICES[19]).toMatchObject({id:'ramen-mihl10-reference-trial',fixtureCount:24,gapCount:5});
  expect(BUSINESS_SAMPLE_CHOICES.slice(0,19).reduce((n,s)=>n+s.fixtureCount,0)).toBe(429);
  expect(BUSINESS_SAMPLE_CHOICES[20]).toMatchObject({id:'convenience-mrs060-closed-freezer-trial',fixtureCount:34,gapCount:4});
  expect(BUSINESS_SAMPLE_CHOICES.slice(0,20).reduce((n,s)=>n+s.fixtureCount,0)).toBe(453);
  expect(BUSINESS_SAMPLE_CHOICES.slice(0,21).reduce((n,s)=>n+s.fixtureCount,0)).toBe(487);
  expect(BUSINESS_SAMPLE_CHOICES[21]).toMatchObject({id:"mini-super-mpr3-receiving-trial",fixtureCount:61,gapCount:9});
  expect(BUSINESS_SAMPLE_CHOICES.slice(0,22).reduce((n,s)=>n+s.fixtureCount,0)).toBe(548);
  expect(BUSINESS_SAMPLE_CHOICES[22]).toMatchObject({id:'ramen-vtb20-estimated-ticket-trial',fixtureCount:25,gapCount:5});
  expect(BUSINESS_SAMPLE_CHOICES.slice(0,23).reduce((n,s)=>n+s.fixtureCount,0)).toBe(573);
  expect(BUSINESS_SAMPLE_CHOICES[23]).toMatchObject({id:'bakery-nkb120-display-trial',fixtureCount:11,gapCount:8});
  expect(BUSINESS_SAMPLE_CHOICES.reduce((n,s)=>n+s.fixtureCount,0)).toBe(584);
  expect(BUSINESS_SAMPLE_CHOICES.slice(0,19).reduce((n,s)=>n+s.gapCount,0)).toBe(111);
  expect(BUSINESS_SAMPLE_CHOICES.slice(0,20).reduce((n,s)=>n+s.gapCount,0)).toBe(116);
  expect(BUSINESS_SAMPLE_CHOICES.slice(0,21).reduce((n,s)=>n+s.gapCount,0)).toBe(120);
  expect(BUSINESS_SAMPLE_CHOICES.slice(0,22).reduce((n,s)=>n+s.gapCount,0)).toBe(129);
  expect(BUSINESS_SAMPLE_CHOICES.slice(0,23).reduce((n,s)=>n+s.gapCount,0)).toBe(134);
  expect(BUSINESS_SAMPLE_CHOICES.reduce((n,s)=>n+s.gapCount,0)).toBe(142);
  expect(resolveBusinessSampleSelection('unknown')).toBeNull();
 });
 it('bakery workline retains requirements and registers three independent occupied-envelope SKU models',async()=>{
  const cb=vi.fn((raw:string)=>{const d=parseDocument(raw)!;expect(d.fixtures).toHaveLength(10);const expected=[['maruzen-bw096-bg950',.9,.6,.95],['maruzen-bw156-bg950',1.5,.6,.95],['hoshizaki-rt150mncj-handle626',1.5,.626,.8]];
  for(const [id,w,dep,h] of expected){const f=d.fixtures.find(f=>f.assetPresetId===id)!;expect([f.width,f.depth,f.height,f.rotation]).toEqual([w,dep,h,180]);const type=d.fixtureTypes.find(t=>t.id===f.fixtureTypeId)!;expect(type.assetModelId).toMatch(new RegExp('^builtin-'+id));expect(f.supportFixtureId).toBeUndefined();}
  expect(d.project.notes).toContain('未生成要件');return true;});expect(await loadBusinessSample('bakery-workline-width-variants',false,cb)).toBe(true);
 });
 it('equipment line uses two native checkout counters and one standalone proofer, never an automatic oven stack',async()=>{
  const cb=vi.fn((raw:string)=>{const d=parseDocument(raw)!;expect(d.fixtures).toHaveLength(13);
   const counters=d.fixtures.filter(f=>f.assetPresetId==='storeexpress-61-838-6-1-black-flat-open-h910-reference');expect(counters).toHaveLength(2);
   for(const f of counters){expect([f.width,f.depth,f.height,f.rotation]).toEqual([1.2,.6,.91,0]);expect(d.fixtureTypes.find(t=>t.id===f.fixtureTypeId)?.assetModelId).toMatch(/^builtin-storeexpress-61-838-6-1/);}
   const p=d.fixtures.find(f=>f.assetPresetId==='maruzen-mbkh4e-handle680-closed')!;expect([p.width,p.depth,p.height,p.rotation]).toEqual([.77,.68,1,180]);expect(p.supportFixtureId).toBeUndefined();expect(d.fixtureTypes.find(t=>t.id===p.fixtureTypeId)?.assetModelId).toMatch(/^builtin-maruzen-mbkh4e/);
   expect(d.fixtures.some(f=>f.assetPresetId?.includes('mbco4e'))).toBe(false);expect(d.project.notes).toContain('残余幅1000mm');expect(d.project.notes).toContain('組合せ');return true;});expect(await loadBusinessSample('bakery-equipment-line',false,cb)).toBe(true);
 });
 it('respects read-only and cancel, passes only ordinary valid v4 documents',async()=>{
  const cb=vi.fn(async()=>false);expect(await loadBusinessSample('cafe-compact',true,cb)).toBe(false);expect(cb).not.toHaveBeenCalled();
  expect(await loadBusinessSample('unknown',false,cb)).toBe(false);expect(cb).not.toHaveBeenCalled();
  expect(await loadBusinessSample('cafe-compact',false,cb)).toBe(false);expect(cb).toHaveBeenCalledTimes(1);
  for(const s of BUSINESS_SAMPLE_CHOICES){const onImport=vi.fn((raw:string)=>{const doc=parseDocument(raw);expect(doc?.fixtures.length).toBe(s.fixtureCount);return true;});expect(await loadBusinessSample(s.id,false,onImport)).toBe(true);expect(onImport).toHaveBeenCalledTimes(1);}
 });
});
