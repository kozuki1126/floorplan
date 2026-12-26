import {describe,expect,it} from 'vitest';
import {loadBusinessSample} from './businessSampleLibrary';
import {parseDocument} from './storage';
import {planningReferenceStatus} from './planningReservationReference';
import {BL008_ORIGINS,BL008_STOCK,bl008ChilledReservationComparison as compare} from './bl008ChilledReservationComparison';
import type {FloorplanDocument,SamplePlanningGap} from '../types';
async function load(id:string):Promise<FloorplanDocument>{
 let doc:FloorplanDocument|null=null;expect(await loadBusinessSample(id,false,raw=>{doc=parseDocument(raw);return doc!==null})).toBe(true);
 if(!doc)throw Error('sample failed');return doc;
}
const cases=Object.keys(BL008_ORIGINS).flatMap(id=>id==='convenience'?[[id,'chilled']]:[[id,'chilled'],[id,'deli']]);
describe('BL008 existing registered SKU arithmetic only',()=>{
 it.each(cases)('exact original %s %s',async(id,key)=>{
  const d=await load(id),r=d.project.planningReference!,g=r.gaps.find(x=>x.key===key)!;
  expect(planningReferenceStatus(d)).toBe('original-layout');expect(r.origin.sourceVersion).toBe(BL008_ORIGINS[id as keyof typeof BL008_ORIGINS].version);
  expect(g.backlogIds).toEqual(['BL-008']);expect(g.state).toBe('unplaced-reference');const before=JSON.stringify(d);
  const got=compare(r,g,d.project,'original-layout','level_ground');
  if(!got||got.state!=='source-arithmetic-only')throw Error('source admission failed');
  const deli=key==='deli',cvs=id==='convenience';
  expect(got.originalRectMm).toEqual(cvs?[3300,250,8400,850]:deli?[400,4050,4200,1000]:[4900,4050,8500,950]);
  expect(got.comparisonOrientation).toBe('original-x-width-y-depth-arithmetic-only');
  expect(got.rows.map(x=>[x.sumWidthMm,x.nominalDifferenceMm,x.hypotheticalDifferenceMm,x.separateSourcePricesExTaxYen])).toEqual(deli?[
   [4080,[120,130],[60,130],3864000],[3510,[690,130],[650,130],3045000],[3480,[720,130],[660,130],3668000],
  ]:cvs?[[8010,[390,250],[230,250],12357000],[890,[7510,250],[7510,250],1373000]]:
  [[8010,[490,350],[330,350],12357000],[890,[7610,350],[7610,350],1373000]]);
  for(const x of got.rows)expect([x.placement,x.actualFit,x.fulfillsDemand,x.admitsFixture,x.contributesToBudget]).toEqual([null,'not-assessed',false,false,false]);
  expect(Object.values(got.actualRequirements)).toEqual(Array(8).fill(null));expect([got.fulfillsDemand,got.admitsFixture,got.contributesToBudget,got.physicalCertification]).toEqual([false,false,false,false]);
  expect(JSON.stringify(d)).toBe(before);
  expect(compare(r,g,d.project,'edited-layout','level_ground')).toEqual({state:'hold',reason:'source-or-layout-unverified'});
  expect(compare(r,g,d.project,'original-layout','level_other')).toEqual({state:'hold',reason:'source-or-layout-unverified'});
  expect(compare(r,{...g},d.project,'original-layout','level_ground')).toEqual({state:'hold',reason:'source-or-layout-unverified'});
  const changes:SamplePlanningGap[]=[{...g,label:'別製品'},{...g,rectMm:[0,0,1,1]},{...g,backlogIds:['BL-040']},{...g,priority:'P1'}];
  for(const altered of changes){const a={...r,gaps:r.gaps.map(x=>x===g?altered:x)};expect(compare(a,altered,{...d.project,planningReference:a},'original-layout','level_ground')).toEqual({state:'hold',reason:'source-or-layout-unverified'});}
  const bad={...r,origin:{...r.origin,sourceVersion:'changed'}};expect(compare(bad,g,{...d.project,planningReference:bad},'original-layout','level_ground')).toEqual({state:'hold',reason:'source-or-layout-unverified'});
 });
 it('no duplicate trial coverage, exact distinct SKU and independent sum',async()=>{
  expect(cases).toHaveLength(9);expect(new Set(cases.map(x=>x.join(':'))).size).toBe(9);
  expect(Object.values(BL008_STOCK).map(x=>[x.sku,x.referenceMm,x.temperatureCatalogC,x.shelves,x.sourcePriceExTaxYen]).sort()).toEqual([
   ['SAR-350TVC',[890,600,1500],[5,20],3,1373000],['SAR-ES120FU',[1170,870,830],[5,20],0,1015000],['SAR-ES90FU',[870,870,830],[5,20],0,917000],
  ]);
  for(const id of ['convenience-open-chilled-trial','convenience-board-gondola-trial','convenience-mrs060-closed-freezer-trial','ramen-quick']){
   const d=await load(id),r=d.project.planningReference!;for(const g of r.gaps)expect(compare(r,g,d.project,'original-layout','level_ground')).toBeNull();
  }
 });
});
