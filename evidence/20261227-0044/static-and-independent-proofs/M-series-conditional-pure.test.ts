import {describe,it,expect} from 'vitest';
import {loadBusinessSample} from './businessSampleLibrary';
import {parseDocument} from './storage';
import {planningReferenceStatus} from './planningReservationReference';
import {MBCO5E_ORIGINS,mbco5eReservationComparison} from './mbco5eReservationComparison';
import {MBCO_CATALOG_PAIRS,mbcoCatalogPairReservationReadout} from './mbcoCatalogPairComparison';
import {PROOFER_ORIGINS,prooferReservationComparison} from './prooferReservationComparison';
import {MBCO_M_SERIES_SOURCE,mbcoMSeriesSourceComparison,mbcoMSeriesSyntheticExample} from './mbcoMSeriesSourceComparison';
import type {FloorplanDocument,SamplePlanningGap} from '../types';

async function load(id:string):Promise<FloorplanDocument>{
 let result:FloorplanDocument|null=null;
 expect(await loadBusinessSample(id,false,raw=>{result=parseDocument(raw);return result!==null;})).toBe(true);
 if(!result)throw Error('sample failed');return result;
}
const ids=Object.keys(MBCO5E_ORIGINS) as (keyof typeof MBCO5E_ORIGINS)[];
function data(doc:FloorplanDocument,key:string){
 const r=doc.project.planningReference!,g=r.gaps.find(x=>x.key===key)!;
 expect(g).toBeDefined();return {r,g};
}
describe('compact M series source-only comparison, fourteen original contexts scoped separately',()=>{
 it.each(ids)('exact oven %s, different tray, nominal only and prior source preserved',async id=>{
  const doc=await load(id),before=JSON.stringify(doc),{r,g}=data(doc,'oven');
  expect(planningReferenceStatus(doc)).toBe('original-layout');
  const old=mbco5eReservationComparison(r,g,doc.project,'original-layout','level_ground');
  const result=mbcoMSeriesSourceComparison(r,g,doc.project,'original-layout','level_ground');
  expect(result).toMatchObject({state:'source-catalog-only',scope:'oven-only',originalRectMm:[3150,250,1200,1200],nominalResidualMm:[500,500],
   old4NominalDifferenceMm:[-70,55,-30],nominalTrayAreaDifferenceMm2:-150000,trayComparisonIsNotCapacity:true,closedResidualMm:null,maintenanceResidualMm:null,actualFit:'not-assessed',legacy:old,
   restrictions:{fulfillsDemand:false,admitsFixture:false,contributesToBudget:false,physicalCertification:false,requiredTraySystem:null,requiredThroughput:null,actualInstalledEnvelopeMm:null}});
  expect(result?.state==='source-catalog-only'&&result.source.oven.actualFixedEnvelopeMm).toBeNull();
  expect(mbco5eReservationComparison(r,g,doc.project,'original-layout','level_ground')).toEqual(old);expect(JSON.stringify(doc)).toBe(before);
 });
 it.each(PROOFER_ORIGINS)('exact individual proofer %s separately, nominal depth only',async id=>{
  const doc=await load(id),before=JSON.stringify(doc),{r,g}=data(doc,'proofer');
  const old=prooferReservationComparison(r,g,doc.project,'original-layout','level_ground');
  const result=mbcoMSeriesSourceComparison(r,g,doc.project,'original-layout','level_ground');
  expect(result).toMatchObject({state:'source-catalog-only',scope:'independent-proofer-only',originalRectMm:[4500,250,1000,850],nominalResidualMm:[300,50],old4NominalDifferenceMm:[-70,155,-120],closedResidualMm:null,maintenanceResidualMm:null,legacy:old,
   restrictions:{fulfillsDemand:false,admitsFixture:false,contributesToBudget:false,physicalCertification:false,actualElectrical:null}});
  expect(prooferReservationComparison(r,g,doc.project,'original-layout','level_ground')).toEqual(old);expect(JSON.stringify(doc)).toBe(before);
 });
 it.each(ids.filter(id=>MBCO5E_ORIGINS[id].assembly))('exact assembly %s no frame, published pair only',async id=>{
  const doc=await load(id),before=JSON.stringify(doc),{r,g}=data(doc,'oven-proofer-assembly');
  expect(g.rectMm).toBeUndefined();
  const old=mbcoCatalogPairReservationReadout(r,g,doc.project,'original-layout','level_ground');
  const result=mbcoMSeriesSourceComparison(r,g,doc.project,'original-layout','level_ground');
  expect(result).toMatchObject({state:'source-catalog-only',scope:'assembly-unplaced',originalRectMm:null,comparisonFrameMm:null,nominalResidualMm:null,old4NominalDifferenceMm:[-70,155,-150],legacy:old,
   restrictions:{placement:null,quantity:null,actualSupport:null,fulfillsDemand:false,admitsFixture:false,contributesToBudget:false}});
  expect(mbcoCatalogPairReservationReadout(r,g,doc.project,'original-layout','level_ground')).toEqual(old);expect(JSON.stringify(doc)).toBe(before);
 });
 it('exact source identities, dimensions, prices and source discrepancy; no inferred installation',()=>{
  const s=MBCO_M_SERIES_SOURCE;
  expect(s.oven).toMatchObject({sku:'MBCO-4ME',nominalMm:[700,700,580],insideMm:[450,330,350],trayMm:[400,300],trayCount:4,sourcePower:'1φ200V・3.1kW',priceExTaxYen:734000,includedHandShower:false,actualFixedEnvelopeMm:null,actualDoorOpenEnvelopeMm:null,actualMaintenanceMm:null,registration:'source-only-not-modelled'});
  expect(s.proofer).toMatchObject({sku:'MBKH-5ME',nominalMm:[700,800,880],insideMm:[490,715,550],trayOptions:[{trayMm:[400,300],count:16},{trayMm:[400,600],count:8},{trayMm:null,count:8,trayLabel:'六取り'}],sourcePower:'1φ200V・0.45kW',priceExTaxYen:568000,sourceBreakerA:{productPage:5,catalogJuly2026:15,actualRequirement:null}});
  expect(s.pair).toMatchObject({catalogNominalExteriorMm:[700,800,1410],catalogDiagramLowerHeightMm:880,catalogDiagramUpperHeightMm:530,standaloneHeightSumMm:1460,catalogMinusStandaloneMm:-50,catalogPriceExTaxYen:1302000,actualSupport:null,actualPartsRemoval:null});
  expect(s.oven.priceExTaxYen+s.proofer.priceExTaxYen).toBe(s.pair.catalogPriceExTaxYen);
  expect(MBCO_CATALOG_PAIRS['4E'].catalogNominalPairExteriorMm).toEqual([770,645,1560]);
  expect(s.largeIndividualDrawingVerified).toBe(false);
 });
 it('synthetic example only, no actual source frame or clearance/admission',()=>{
  expect(mbcoMSeriesSyntheticExample()).toMatchObject({scope:'synthetic-frame-only',sourceReservation:null,sourceProjectId:null,frameMm:[950,850,1500],mSeriesNominalResidualMm:[250,50,90],old4NominalResidualMm:[180,205,-60],mSeriesStandaloneHeightResidualMm:40,old4StandaloneHeightResidualMm:-110,actualFit:'not-assessed',restrictions:{fulfillsDemand:false,admitsFixture:false}});
 });
 it.each([['bakery','oven'],['bakery','proofer'],['bakery-mixer-line','oven-proofer-assembly']])('source and frame edits fail closed %s %s',async (id,key)=>{
  const doc=await load(id),{r,g}=data(doc,key);
  expect(mbcoMSeriesSourceComparison(r,g,doc.project,'edited-layout','level_ground')).toEqual({state:'hold',reason:'source-or-layout-unverified'});
  expect(mbcoMSeriesSourceComparison(r,g,doc.project,'original-layout','level_upper')).toEqual({state:'hold',reason:'source-or-layout-unverified'});
  expect(mbcoMSeriesSourceComparison(r,{...g},doc.project,'original-layout','level_ground')).toEqual({state:'hold',reason:'source-or-layout-unverified'});
  const changed:SamplePlanningGap={...g,rectMm:[100,100,100,100]};
  const ref={...r,gaps:r.gaps.map(x=>x===g?changed:x)};
  expect(mbcoMSeriesSourceComparison(ref,changed,{...doc.project,planningReference:ref},'original-layout','level_ground')).toEqual({state:'hold',reason:'source-or-layout-unverified'});
  const badRef={...r,origin:{...r.origin,sourceVersion:'manifest-v1-fnv32-00000000-1'}};
  expect(mbcoMSeriesSourceComparison(badRef,g,{...doc.project,planningReference:badRef},'original-layout','level_ground')).toEqual({state:'hold',reason:'source-or-layout-unverified'});
 });
 it.each(['ramen-quick','mini-super','convenience'])('unrelated %s never gains a reference',async id=>{
  const doc=await load(id),r=doc.project.planningReference!;
  for(const g of r.gaps)expect(mbcoMSeriesSourceComparison(r,g,doc.project,'original-layout','level_ground')).toBeNull();
 });
});
