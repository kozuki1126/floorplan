import type {SamplePlanningReferenceV1,SamplePlanningGap,StoreProject} from '../types';
import type {PlanningReferenceStatus} from './planningReservationReference';
import {mbco5eReservationComparison} from './mbco5eReservationComparison';
import {mbcoCatalogPairReservationReadout,MBCO_CATALOG_PAIRS} from './mbcoCatalogPairComparison';
import {prooferReservationComparison} from './prooferReservationComparison';

const pair=(a:number,b:number)=>Object.freeze([a,b] as const);
const triple=(a:number,b:number,c:number)=>Object.freeze([a,b,c] as const);
const HOLD=Object.freeze({state:'hold',reason:'source-or-layout-unverified'} as const);
/** M series has a different tray system and electrical source. No new native
 * asset or actual installed envelope is inferred from the published catalog. */
export const MBCO_M_SERIES_SOURCE=Object.freeze({
 maker:'マルゼン',edition:'2026-07',observedJst:'2026-12-27',
 productUrl:'https://maruzen-kitchen.co.jp/product/bakery-machine/bakery-oven/item-bakery_090/',
 ovenCatalogUrl:'https://www.maruzen-kitchen.co.jp/catalog/pdf/46001.pdf#page=28',
 prooferCatalogUrl:'https://www.maruzen-kitchen.co.jp/catalog/pdf/46001.pdf#page=29',
 pairCatalogUrl:'https://www.maruzen-kitchen.co.jp/catalog/pdf/46001.pdf#page=30',
 accessoryCatalogUrl:'https://www.maruzen-kitchen.co.jp/catalog/pdf/46001.pdf#page=32',
 sourceDossierBlob:'8031b3d6b4d97623a2dcea68ce6eeeb7f8d01977',
 sourceModelPlanBlob:'88473829ed23a045e782ce8d8297da36b7579aa4',
 standardVariantOnly:true,largeIndividualDrawingVerified:false,
 priceBasis:'manufacturer-listed-tax-exclusive-reference-not-estimate' as const,
 oven:Object.freeze({sku:'MBCO-4ME',nominalMm:triple(700,700,580),insideMm:triple(450,330,350),
  trayMm:pair(400,300),trayCount:4,sourcePower:'1φ200V・3.1kW',sourceMassKg:70,priceExTaxYen:734000,
  includedHandShower:false,actualFixedEnvelopeMm:null,actualDoorOpenEnvelopeMm:null,actualMaintenanceMm:null,registration:'source-only-not-modelled' as const}),
 proofer:Object.freeze({sku:'MBKH-5ME',nominalMm:triple(700,800,880),insideMm:triple(490,715,550),
  trayOptions:Object.freeze([Object.freeze({trayMm:pair(400,300),count:16}),Object.freeze({trayMm:pair(400,600),count:8}),Object.freeze({trayMm:null,count:8,trayLabel:'六取り'})] as const),
  sourcePower:'1φ200V・0.45kW',sourceMassKg:95,priceExTaxYen:568000,
  sourceBreakerA:Object.freeze({productPage:5,catalogJuly2026:15,actualRequirement:null}),
  actualFixedEnvelopeMm:null,actualDoorOpenEnvelopeMm:null,actualMaintenanceMm:null,registration:'source-only-not-modelled' as const}),
 pair:Object.freeze({oven:'MBCO-4ME',proofer:'MBKH-5ME',catalogNominalExteriorMm:triple(700,800,1410),
  catalogDiagramLowerHeightMm:880,catalogDiagramUpperHeightMm:530,standaloneHeightSumMm:1460,catalogMinusStandaloneMm:-50,
  catalogPriceExTaxYen:1302000,actualFixedEnvelopeMm:null,actualSupport:null,actualPartsRemoval:null,registration:'source-only-not-modelled' as const}),
});
const restrictions=Object.freeze({requiredTraySystem:null,requiredThroughput:null,requiredElectrical:null,actualElectrical:null,actualWater:null,actualHeat:null,
 actualFixedEnvelopeMm:null,actualInstalledEnvelopeMm:null,actualSafeClearance:null,actualSupport:null,actualHygiene:null,placement:null,quantity:null,
 physicalCertification:false as const,fulfillsDemand:false as const,admitsFixture:false as const,contributesToBudget:false as const});
const residual=(rect:readonly[number,number,number,number],nominal:readonly[number,number,number])=>pair(rect[2]-nominal[0],rect[3]-nominal[1]);
const delta=(a:readonly[number,number,number],b:readonly[number,number,number])=>triple(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
/** Exactly reuse the adopted upper oven/pair gates and the independently
 * verified individual proofer source gate. This module must land only after
 * prooferReservationComparison has passed its own adoption gates.
 * No new original source requirement is created; no legacy reference modified. */
export function mbcoMSeriesSourceComparison(r:SamplePlanningReferenceV1,g:SamplePlanningGap,project:StoreProject,status:PlanningReferenceStatus,activeLevelId:string){
 const source=MBCO_M_SERIES_SOURCE;
 const common={state:'source-catalog-only' as const,source,restrictions,actualFit:'not-assessed' as const};
 if(g.key==='oven'){
  const old=mbco5eReservationComparison(r,g,project,status,activeLevelId);
  if(!old)return null;if(old.state!=='source-arithmetic-only')return HOLD;
  const old4=MBCO_CATALOG_PAIRS['4E'];
  const deltaTrayAreaMm2=source.oven.trayMm[0]*source.oven.trayMm[1]*source.oven.trayCount-old4.ovenTrayFootprintMm[0]*old4.ovenTrayFootprintMm[1]*old4.ovenTrayCount;
  return Object.freeze({...common,scope:'oven-only' as const,originalRectMm:old.originalRectMm,nominalResidualMm:residual(old.originalRectMm,source.oven.nominalMm),
   old4NominalDifferenceMm:delta(source.oven.nominalMm,old4.ovenNominalMm),nominalTrayAreaDifferenceMm2:deltaTrayAreaMm2,
   trayComparisonIsNotCapacity:true as const,closedResidualMm:null,maintenanceResidualMm:null,legacy:old});
 }
 if(g.key==='proofer'){
  const old=prooferReservationComparison(r,g,project,status,activeLevelId);
  if(!old)return null;if(old.state!=='source-arithmetic-only')return HOLD;
  return Object.freeze({...common,scope:'independent-proofer-only' as const,originalRectMm:old.originalRectMm,nominalResidualMm:residual(old.originalRectMm,source.proofer.nominalMm),
   old4NominalDifferenceMm:delta(source.proofer.nominalMm,MBCO_CATALOG_PAIRS['4E'].prooferNominalMm),
   closedResidualMm:null,maintenanceResidualMm:null,legacy:old});
 }
 if(g.key==='oven-proofer-assembly'){
  const old=mbcoCatalogPairReservationReadout(r,g,project,status,activeLevelId);
  if(!old)return null;if(old.state!=='source-catalog-pairs-no-frame')return HOLD;
  return Object.freeze({...common,scope:'assembly-unplaced' as const,originalRectMm:null,comparisonFrameMm:null,nominalResidualMm:null,
   old4NominalDifferenceMm:delta(source.pair.catalogNominalExteriorMm,MBCO_CATALOG_PAIRS['4E'].catalogNominalPairExteriorMm),
   legacy:old});
 }
 return null;
}
/** One explicitly synthetic frame, never returned as an actual reservation. */
export function mbcoMSeriesSyntheticExample(){
 const frame=triple(950,850,1500),m=MBCO_M_SERIES_SOURCE.pair,o=MBCO_CATALOG_PAIRS['4E'];
 return Object.freeze({scope:'synthetic-frame-only' as const,sourceReservation:null,sourceProjectId:null,frameMm:frame,
  mSeriesNominalResidualMm:delta(frame,m.catalogNominalExteriorMm),old4NominalResidualMm:delta(frame,o.catalogNominalPairExteriorMm),
  mSeriesStandaloneHeightResidualMm:frame[2]-m.standaloneHeightSumMm,old4StandaloneHeightResidualMm:frame[2]-o.standaloneHeightSumMm,
  restrictions,actualFit:'not-assessed' as const});
}
