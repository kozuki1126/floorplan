import { describe,it,expect } from 'vitest';
import { createFixtureFromPreset,findAssetPreset } from '../data/fixtureAssets';
import { createFixture } from '../data/fixtures';
import { createDefaultProject } from '../data/templates';
import { makeDocument,parseDocument } from './storage';
import { fixtureSpecificationAudit,summarizeFixtureSpecificationBudget,fixtureSpecificationAuditCsvBlob } from './fixtureSpecificationAudit';
import type { FixtureTypeDefinition } from '../types';
const make=(id:string)=>createFixtureFromPreset(findAssetPreset(id)!,2,2);
const t=(id:string,price?:number):FixtureTypeDefinition=>({id,name:'参考単価',width:1,depth:.6,height:.85,unitCostYen:price,frontClearance:0,sideClearance:0,utilities:[]});
describe('fixture spec and separate adjustment provenance',()=>{
 it('catalog dims even without GLB and signed differences',()=>{
  const f=make('tanico-tre-wt120');f.width=1.2005;f.height=.9005;
  const r=fixtureSpecificationAudit(f);expect(r.modelRecordStatus).toBe('registry-not-listed');expect(r.dimensions.map(d=>[d.registeredMm,d.authoredMm,d.deltaMm])).toEqual([[1200,1200.5,.5],[600,600,0],[850,900.5,50.5]]);expect(r.dimensionStatus).toBe('changed');
 });
 it('registered model record only, not native admission; no mutation',()=>{
  const f=make('toto-yh650-white-empty-wall');f.width=.3255;const before=JSON.stringify(f);const r=fixtureSpecificationAudit(f);expect(r.modelRecordStatus).toBe('registry-record-only');expect(r.dimensionStatus).toBe('changed');expect(r.dimensions[0].deltaMm).toBe(.5);expect(JSON.stringify(f)).toBe(before);
 });
 it('gap filler separate from exact catalog identity and persists in v4',()=>{
  const f={...createFixture('custom',2,2),width:.075,depth:.6,height:.85,adjustment:{kind:'gap-filler' as const,referencePresetId:'tanico-tre-wt120',reason:'隙間75mm'}};
  const r=fixtureSpecificationAudit(f);expect(r.referencePresetId).toBeNull();expect(r.dimensions[0]).toEqual({axis:'width',registeredMm:null,authoredMm:75,deltaMm:null});expect(r.adjustmentStatus).toBe('authored-adjustment');
  const d=makeDocument(createDefaultProject(),[],[f],[]),parsed=parseDocument(JSON.stringify(d));expect(parsed?.fixtures[0].adjustment).toEqual(f.adjustment);
  expect(fixtureSpecificationAudit({...f,assetPresetId:'tanico-tre-wt120'}).adjustmentStatus).toBe('invalid-filler-product-link');
 });
 it('custom counter height uses comparison only',()=>{
  const f={...createFixture('custom',2,2),width:1.2,depth:.6,height:.9,adjustment:{kind:'countertop-height' as const,referencePresetId:'tanico-tre-wt120',reason:'天板調整'}};
  const r=fixtureSpecificationAudit(f);expect(r.referenceRole).toBe('adjustment-reference');expect(r.claimedPresetId).toBeNull();expect(r.dimensions.map(x=>x.deltaMm)).toEqual([0,0,50]);expect(r.modelRecordStatus).toBe('not-applicable');
 });
 it('zero, unknown and category-estimate price separate; existing excluded',()=>{
  const f=make('tanico-tre-wt120');const z=fixtureSpecificationAudit({...f,unitCostYen:0,fixtureTypeId:'t'},[t('t',123)]);const a=fixtureSpecificationAudit({...f,fixtureTypeId:'t'},[t('t',123)]);const e=fixtureSpecificationAudit(f);const n=fixtureSpecificationAudit({...f,fixtureTypeId:'t'},[t('t',123),t('t',99)]);const ex=fixtureSpecificationAudit({...f,phase:'existing',unitCostYen:5000});expect(z.enteredUnitPriceYen).toBe(0);expect(a.enteredUnitPriceYen).toBe(123);expect(e.priceBasis).toBe('category-estimate');expect(e.enteredUnitPriceYen).toBeNull();expect(n.priceBasis).toBe('ambiguous-type');expect(summarizeFixtureSpecificationBudget([z,a,e,n,ex])).toEqual({newFixtureCount:4,enteredSubtotalYen:123,estimatedSubtotalYen:e.estimateUnitPriceYen,unpricedCount:1,categoryEstimateCount:1,quoteUnverifiedCount:4});
 });
 it('CSV preserves signed numeric delta and marks unknown; spreadsheet-safe',async()=>{
  const f=make('tanico-tre-wt120');f.name='=SUM(1,2)';f.width=1.1995;const d=makeDocument(createDefaultProject(),[],[f],[]);const prior=JSON.stringify(d);const csv=await fixtureSpecificationAuditCsvBlob(d).text();expect(csv).toContain('登録幅(mm),編集幅(mm),幅差(mm)');expect(csv).toContain('1200,1199.5,-0.5');expect(csv).toContain(`"'=SUM(1,2)"`);expect(csv).toContain('category-estimate,,');expect(JSON.stringify(d)).toBe(prior);
 });
});
