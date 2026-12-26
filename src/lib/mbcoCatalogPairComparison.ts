import type {SamplePlanningReferenceV1,SamplePlanningGap,StoreProject} from '../types';
import type {PlanningReferenceStatus} from './planningReservationReference';
import {mbco5eReservationComparison} from './mbco5eReservationComparison';

const pair=(a:number,b:number)=>Object.freeze([a,b]as const);
const triple=(a:number,b:number,c:number)=>Object.freeze([a,b,c]as const);
/** Manufacturer catalog July 2026, printed p25 (PDF page 26).
 * Catalog pair exterior is NOT a measured closed or installed envelope.
 * The photograph on that page is captioned 4E + 4E proofer, not 5E. */
export const MBCO_PAIR_CATALOG_SOURCE=Object.freeze({
 maker:'マルゼン',edition:'2026-07',observedDate:'2026-12-26',
 pairPage:'https://www.maruzen-kitchen.co.jp/catalog/pdf/46001.pdf#page=26',printedPairPage:25,
 ovenPage:'https://www.maruzen-kitchen.co.jp/catalog/pdf/46001.pdf#page=21',printedOvenPage:20,
 prooferPage:'https://www.maruzen-kitchen.co.jp/catalog/pdf/46001.pdf#page=24',printedProoferPage:23,
 ovenProduct:'https://www.maruzen-kitchen.co.jp/product/bakery-machine/bakery-oven/item-bakery_050/',
 prooferProduct:'https://www.maruzen-kitchen.co.jp/product/bakery-machine/bakery-oven/item-bakery_070/',
 priceBasis:'manufacturer-listed-tax-exclusive-reference-not-estimate' as const,currency:'JPY' as const,
 photographCaption:'MBCO-4E + MBKH-4E' as const,photograph5ePairConfirmed:false,
});
type PairKey='4E'|'5E';
function catalogPair(key:PairKey,oven:string,proofer:string,ovenNominal:readonly[number,number,number],prooferNominal:readonly[number,number,number],
 catalogExteriorMm:readonly[number,number,number],trayFootprintMm:readonly[number,number],ovenTrayCount:number,ovenPrice:number,prooferPrice:number,catalogPairPriceExTaxYen:number){
 const standaloneHeightSumMm=ovenNominal[2]+prooferNominal[2];
 return Object.freeze({key,oven,proofer,ovenNominalMm:ovenNominal,prooferNominalMm:prooferNominal,catalogNominalPairExteriorMm:catalogExteriorMm,
  standaloneHeightSumMm,catalogHeightMinusStandaloneSumMm:catalogExteriorMm[2]-standaloneHeightSumMm,
  ovenTrayFootprintMm:trayFootprintMm,ovenTrayCount,prooferTrayFootprintMm:trayFootprintMm,prooferTrayCount:10,
  ovenPriceExTaxYen:ovenPrice,prooferPriceExTaxYen:prooferPrice,catalogPairPriceExTaxYen,
  separatelyListedPriceSumExTaxYen:ovenPrice+prooferPrice,
  pairPriceMinusSeparateListSumYen:catalogPairPriceExTaxYen-ovenPrice-prooferPrice,
  actualInstalledEnvelopeMm:null,actualSupportConnection:null,actualDoorSweep:null,partRemovalOrAdjustmentMm:null,actualThroughput:null,
  modelAdmission:'not-registered-as-pair' as const,compatibility:'catalog-pair-reference-only' as const});
}
export const MBCO_CATALOG_PAIRS=Object.freeze({
 '4E':catalogPair('4E','MBCO-4E','MBKH-4E',triple(770,645,610),triple(770,645,1000),triple(770,645,1560),pair(450,350),4,874000,548000,1422000),
 '5E':catalogPair('5E','MBCO-5E','MBKH-5E',triple(900,800,705),triple(900,800,1000),triple(900,800,1655),pair(600,400),5,990000,598000,1588000),
});
const safety=Object.freeze({actualHeightAdjustment:null,actualInstalledEnvelope:null,actualSupport:null,actualDoorSweep:null,actualUtilityConnection:null,actualSafeClearance:null,
 actualThroughput:null,placement:null,physicalCertification:false as const,fulfillsDemand:false as const,admitsFixture:false as const,contributesToBudget:false as const});
const HOLD=Object.freeze({state:'hold',reason:'source-or-layout-unverified'}as const);
export type MbcoCatalogPairReservationReadout=typeof HOLD|{
 readonly state:'source-catalog-pairs-no-frame';readonly originalRectMm:null;readonly comparisonFrameMm:null;readonly arithmeticRows:readonly[];
 readonly source:typeof MBCO_PAIR_CATALOG_SOURCE;readonly pairs:typeof MBCO_CATALOG_PAIRS;readonly restrictions:typeof safety;
};
export function mbcoCatalogPairReservationReadout(r:SamplePlanningReferenceV1,g:SamplePlanningGap,project:StoreProject,status:PlanningReferenceStatus,activeLevelId:string):MbcoCatalogPairReservationReadout|null {
 if(g.key!=='oven-proofer-assembly')return null;
 const source=mbco5eReservationComparison(r,g,project,status,activeLevelId);
 if(!source)return null;if(source.state==='hold')return HOLD;
 if(source.state!=='source-no-assembly-frame'||source.originalRectMm!==null)return HOLD;
 // Original three assembly requirements have NO rectangles or authored size.
 // Catalog information only; never infer position or synthetic dimensions.
 return {state:'source-catalog-pairs-no-frame',originalRectMm:null,comparisonFrameMm:null,arithmeticRows:Object.freeze([]as const),source:MBCO_PAIR_CATALOG_SOURCE,pairs:MBCO_CATALOG_PAIRS,restrictions:safety};
}
const FRAMES=Object.freeze({'synthetic-1600':triple(950,850,1600),'synthetic-1680':triple(950,850,1680)});
export type MbcoSyntheticFrameKey=keyof typeof FRAMES;
export interface MbcoSyntheticPairRow {
 readonly key:PairKey;readonly catalogNominalResidualMm:readonly[number,number,number];
 readonly standaloneHeightSumResidualMm:number;readonly heightDifferenceBasis:'catalog-nominal-vs-separate-component-sum';
 readonly actualFit:'not-assessed';readonly physicalCertification:false;
}
/** Fixed illustrative frames, expressly unrelated to any floorplan/tenant/reservation.
 * No installation assumption, height adjustment or admission is calculated. */
export function mbcoCatalogPairSyntheticExample(key:MbcoSyntheticFrameKey){
 if(!Object.prototype.hasOwnProperty.call(FRAMES,key))return null;
 const frame=FRAMES[key];const rows:readonly MbcoSyntheticPairRow[]=Object.freeze((['4E','5E']as const).map(k=>{
  const p=MBCO_CATALOG_PAIRS[k],d=p.catalogNominalPairExteriorMm;
  return Object.freeze({key:k,catalogNominalResidualMm:triple(frame[0]-d[0],frame[1]-d[1],frame[2]-d[2]),standaloneHeightSumResidualMm:frame[2]-p.standaloneHeightSumMm,
   heightDifferenceBasis:'catalog-nominal-vs-separate-component-sum' as const,actualFit:'not-assessed' as const,physicalCertification:false as const});
 }));
 return Object.freeze({scope:'synthetic-frame-only' as const,sourceReservation:null,sourceProjectId:null,exampleKey:key,frameMm:frame,rows,restrictions:safety});
}
