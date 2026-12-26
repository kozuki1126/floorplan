import {describe,expect,it} from 'vitest';
import {loadBusinessSample} from './businessSampleLibrary';
import {parseDocument} from './storage';
import {planningReferenceStatus} from './planningReservationReference';
import {MBCO5E_ORIGINS,mbco5eReservationComparison} from './mbco5eReservationComparison';
import {MBCO_PAIR_CATALOG_SOURCE,MBCO_CATALOG_PAIRS,mbcoCatalogPairReservationReadout,mbcoCatalogPairSyntheticExample,type MbcoSyntheticFrameKey} from './mbcoCatalogPairComparison';
import type {FloorplanDocument} from '../types';
async function load(id:string):Promise<FloorplanDocument>{
 let result:FloorplanDocument|null=null;
 expect(await loadBusinessSample(id,false,raw=>{result=parseDocument(raw);return result!==null;})).toBe(true);
 if(!result)throw Error('sample failed');return result;
}
const ids=Object.keys(MBCO5E_ORIGINS)as(keyof typeof MBCO5E_ORIGINS)[];
describe('Maruzen July2026 exact pair catalog, synthetic comparison only',()=>{
 it('exact two standard pairs, no 50mm adjustment mechanism or repeated prices',()=>{
  const s=MBCO_PAIR_CATALOG_SOURCE,p=MBCO_CATALOG_PAIRS;
  expect([s.edition,s.observedDate,s.printedPairPage,s.printedOvenPage,s.printedProoferPage,s.currency,s.priceBasis]).toEqual(['2026-07','2026-12-26',25,20,23,'JPY','manufacturer-listed-tax-exclusive-reference-not-estimate']);
  expect(s.pairPage).toBe('https://www.maruzen-kitchen.co.jp/catalog/pdf/46001.pdf#page=26');
  expect([s.photographCaption,s.photograph5ePairConfirmed]).toEqual(['MBCO-4E + MBKH-4E',false]);
  expect(Object.keys(p).sort()).toEqual(['4E','5E']);
  expect((['4E','5E']as const).map(k=>p[k]).map(x=>[x.oven,x.proofer,x.ovenNominalMm,x.prooferNominalMm,x.catalogNominalPairExteriorMm,x.standaloneHeightSumMm,x.catalogHeightMinusStandaloneSumMm,x.ovenTrayFootprintMm,x.ovenTrayCount,x.prooferTrayFootprintMm,x.prooferTrayCount,x.ovenPriceExTaxYen,x.prooferPriceExTaxYen,x.catalogPairPriceExTaxYen,x.separatelyListedPriceSumExTaxYen,x.pairPriceMinusSeparateListSumYen])).toEqual([
   ['MBCO-4E','MBKH-4E',[770,645,610],[770,645,1000],[770,645,1560],1610,-50,[450,350],4,[450,350],10,874000,548000,1422000,1422000,0],
   ['MBCO-5E','MBKH-5E',[900,800,705],[900,800,1000],[900,800,1655],1705,-50,[600,400],5,[600,400],10,990000,598000,1588000,1588000,0],
  ]);
  for(const v of Object.values(p))expect([v.actualInstalledEnvelopeMm,v.actualSupportConnection,v.actualDoorSweep,v.partRemovalOrAdjustmentMm,v.actualThroughput,v.modelAdmission,v.compatibility]).toEqual([null,null,null,null,null,'not-registered-as-pair','catalog-pair-reference-only']);
 });
 it.each(['synthetic-1600','synthetic-1680']as const)('explicit isolated example %s: signed nominal dimensional arithmetic only',key=>{
  const high=key==='synthetic-1680',r=mbcoCatalogPairSyntheticExample(key);
  if(!r)throw Error('known example missing');
  expect([r.scope,r.sourceReservation,r.sourceProjectId,r.frameMm]).toEqual(['synthetic-frame-only',null,null,[950,850,high?1680:1600]]);
  expect(r.rows.map(x=>[x.key,x.catalogNominalResidualMm,x.standaloneHeightSumResidualMm,x.heightDifferenceBasis,x.actualFit,x.physicalCertification])).toEqual([
   ['4E',[180,205,high?120:40],high?70:-10,'catalog-nominal-vs-separate-component-sum','not-assessed',false],
   ['5E',[50,50,high?25:-55],high?-25:-105,'catalog-nominal-vs-separate-component-sum','not-assessed',false],
  ]);
  expect(Object.values(r.restrictions)).toEqual([...Array(8).fill(null),false,false,false,false]);
 });
 it('unknown synthetic key is not silently defaulted',()=>expect(mbcoCatalogPairSyntheticExample('real-plan' as MbcoSyntheticFrameKey)).toBeNull());
 it.each(ids.filter(id=>MBCO5E_ORIGINS[id].assembly))('real assembly %s no frame, catalog references only, existing source preserved',async id=>{
  const doc=await load(id),r=doc.project.planningReference!,g=r.gaps.find(x=>x.key==='oven-proofer-assembly')!,before=JSON.stringify(doc);
  expect(planningReferenceStatus(doc)).toBe('original-layout');expect(g.rectMm).toBeUndefined();expect(g.backlogIds).toEqual(['BL-024','BL-025']);
  const old=mbco5eReservationComparison(r,g,doc.project,'original-layout','level_ground'),v=mbcoCatalogPairReservationReadout(r,g,doc.project,'original-layout','level_ground');
  if(!v||v.state!=='source-catalog-pairs-no-frame')throw Error('known assembly source not admitted');
  expect([v.originalRectMm,v.comparisonFrameMm,v.arithmeticRows]).toEqual([null,null,[]]);expect(v.pairs).toBe(MBCO_CATALOG_PAIRS);
  expect(Object.values(v.restrictions)).toEqual([...Array(8).fill(null),false,false,false,false]);
  expect(mbco5eReservationComparison(r,g,doc.project,'original-layout','level_ground')).toEqual(old);
  expect(mbcoCatalogPairReservationReadout(r,g,doc.project,'edited-layout','level_ground')).toEqual({state:'hold',reason:'source-or-layout-unverified'});
  expect(mbcoCatalogPairReservationReadout(r,g,doc.project,'original-layout','other')).toEqual({state:'hold',reason:'source-or-layout-unverified'});
  const fake={...g,rectMm:[3150,250,1200,1200]as const},modified={...r,gaps:r.gaps.map(x=>x===g?fake:x)};
  expect(mbcoCatalogPairReservationReadout(modified,fake,{...doc.project,planningReference:modified},'original-layout','level_ground')).toEqual({state:'hold',reason:'source-or-layout-unverified'});
  expect(JSON.stringify(doc)).toBe(before);
 });
 it.each(ids)('no catalog pairing automatically offered to other original requirements %s',async id=>{
  const doc=await load(id),r=doc.project.planningReference!;
  for(const g of r.gaps.filter(x=>x.key!=='oven-proofer-assembly'))expect(mbcoCatalogPairReservationReadout(r,g,doc.project,'original-layout','level_ground')).toBeNull();
 });
});
