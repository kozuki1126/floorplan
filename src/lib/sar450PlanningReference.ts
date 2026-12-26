import {BL008_STOCK,type bl008ChilledReservationComparison} from './bl008ChilledReservationComparison';
export type Bl008Readout=NonNullable<ReturnType<typeof bl008ChilledReservationComparison>>;
export const SAR450_PROOF=Object.freeze({
 sku:'SAR-450TVC',nominalMm:Object.freeze([1190,600,1500] as const),requiredInstallationHeightSourceMm:1520,actualInstalledEnvelopeMm:null,actualClearanceMm:null,
 sourceUrl:'https://panasonic.co.jp/hvac-cc/biz/products/cold-chain/item/details.php?no=SAR-450TVC',sourceDrawing:'https://www.epoch88.com/wp-content/item_spec/SAR-450TVC.pdf',sourcePriceExTaxYen:1497000,effectiveLitres:342,
 nearSHA256:'21733c0b727fe42299dc1bb5791cbb91bae67b5cad261ca869b194b78c913031',nearBytes:286424,nearTriangles:3608,nearDraws:5,
 rawArchiveBlob:'18080cb3c56360d546b8c8a8c55b601474f2b520',studioArchiveBlob:'8ef05793b7fb8d324873ff65537d26f1afc22bc7',imageSHA256:'9490817cda3f94b00fa4c7e1d18d4664391c6ae53bb96b86ca034ec162de4154',
 pose:'open-front-static-reference',visual:'HOLD',registration:'not-registered',live3D:false,normalPlacement:false,fulfillsDemand:false,contributesToBudget:false,physicalCertification:false
} as const);
export function sar450PlanningReference(r:Bl008Readout|null){
 // Caller must obtain r from exact live-source BL008 oracle. No new source routes or source fixture.
 if(!r||r.state!=='source-arithmetic-only'||r.scope!=='open-front-multistage-reference')return null;
 const [w,d]=r.comparisonRunDepthMm;
 if(!((w===8400&&d===850)||(w===8500&&d===950)))return null;
 if(r.originalRectMm[2]!==w||r.originalRectMm[3]!==d)return null;
 // Existing BL008 oracle admits one original 8400×850 convenience wall frame.
 // Keep 450 out of the normally registered BL008_STOCK and compare only
 // independent nominal bodies; the 20mm spacing is not a manufacturer value.
 const mixed=r.originalRectMm[0]===3300&&r.originalRectMm[1]===250&&w===8400&&d===850&&
  r.comparisonOrientation==='original-x-width-y-depth-arithmetic-only'&&r.stocks===BL008_STOCK
  ?(()=>{const wide=SAR450_PROOF,narrow=BL008_STOCK['350'],wideCount=6,narrowCount=1,spacingCount=6,spacingMm=20;
   const widthSumMm=wideCount*wide.nominalMm[0]+narrowCount*narrow.referenceMm[0],depthMm=Math.max(wide.nominalMm[1],narrow.referenceMm[1]),widthWithHypotheticalSpacingMm=widthSumMm+spacingCount*spacingMm;
   const effectiveLitresArithmetic=wideCount*wide.effectiveLitres+narrowCount*narrow.capacityL;
   return Object.freeze({wideSku:wide.sku,narrowSku:narrow.sku,wideCountHypothetical:wideCount,narrowCountHypothetical:narrowCount,spacingCount,spacingMm,widthSumMm,depthMm,widthWithHypotheticalSpacingMm,
    nominalDifferenceMm:Object.freeze([w-widthSumMm,d-depthMm] as const),hypotheticalDifferenceMm:Object.freeze([w-widthWithHypotheticalSpacingMm,d-depthMm] as const),
    effectiveLitresArithmetic,effectiveLitresDifferenceVsNine350:effectiveLitresArithmetic-9*narrow.capacityL,
    separateSourcePriceSumExTaxYen:wideCount*wide.sourcePriceExTaxYen+narrow.sourcePriceExTaxYen,physicalFit:null,quantity:null,placement:null,
    fulfillsDemand:false as const,admitsFixture:false as const,contributesToBudget:false as const});
  })():null;
 return Object.freeze({mixed,proof:SAR450_PROOF,countHypothetical:7,widthSumMm:8330,nominalDifferenceMm:Object.freeze([w-8330,d-600]as const),hypothetical20mmDifferenceMm:Object.freeze([w-8450,d-600]as const),separateSourcePriceSumExTaxYen:10479000,effectiveLitresArithmetic:2394,physicalFit:null,quantity:null,placement:null});
}
