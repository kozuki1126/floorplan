import type {SamplePlanningReferenceV1,SamplePlanningGap,StoreProject} from '../types';
import {drawablePlanningGap,type PlanningReferenceStatus} from './planningReservationReference';
/** Source-only original bakery residual frame. Candidate is not a registered
 * fixture nor a quote, layout change, fulfilled gap or installed device. */
const ORIGINS=Object.freeze({
 'bakery-mixer-line':{version:'manifest-v1-fnv32-742880af-5929',gaps:7},
 'bakery-mbk4-stand-trial':{version:'manifest-v1-fnv32-7e559eb5-6608',gaps:7},
 'bakery-equipment-line':{version:'manifest-v1-fnv32-fc568d88-5606',gaps:8},
} as const);
export const BAKERY_NARROW_CHECKOUT_SOURCE=Object.freeze({
 sku:'61-838-5-1',url:'https://www.store-express.com/shop/g/g61-838-5-1/',
 nominalMm:Object.freeze([900,600,900] as const),closedReferenceMm:Object.freeze([900,600,900] as const),
 priceExTaxYen:72000,priceDate:'2026-12-26',
 originalSku:'61-838-6-1',originalUrl:'https://www.store-express.com/shop/g/g61-838-6-1/',
 originalNominalMm:Object.freeze([1200,600,900] as const),originalModelMm:Object.freeze([1200,600,910] as const),
 originalPriceExTaxYen:80000,rawNearSha256:'a37bb5aff39b5695f2dcc9626f99ef96710a357823700fe83c203d12eb953588',
 sourcePhoto:'https://www.store-express.com/img/goods/L/61-838-5-1_0.jpg',
 sourceDrawing:'https://www.store-express.com/img/goods/1/61-838-5-1_1_web.jpg',
 visual:'HOLD' as const,adoption:'not-registered' as const,
});
const RECT=[2850,5200,1000,650] as const;
const same=(a:readonly unknown[]|undefined,b:readonly unknown[])=>Array.isArray(a)&&a.length===b.length&&b.every((v,i)=>v===a[i]);
const HOLD=Object.freeze({state:'hold',reason:'source-or-layout-unverified'} as const);
export type BakeryNarrowCheckoutReadout=typeof HOLD|{
 readonly state:'source-arithmetic-only';readonly gapMm:typeof RECT;readonly residualMm:readonly [number,number];readonly registeredWidthShortfallMm:200;
 readonly hypotheticalIntervalMm:10;readonly hypotheticalRemainingWidthMm:90;readonly nominalHeightDeltaMm:0;readonly sourceModelHeightDeltaMm:-10;
 readonly candidatePriceExTaxYen:72000;readonly priceDifferenceYen:-8000;readonly visual:'HOLD';readonly adoption:'not-registered';readonly position:null;
 readonly fulfillsDemand:false;readonly physicalCertification:false;readonly contributesToBudget:false;readonly admitsFixture:false;
};
export function bakeryNarrowCheckoutComparison(reference:SamplePlanningReferenceV1,gap:SamplePlanningGap,project:StoreProject,status:PlanningReferenceStatus,activeLevelId:string):BakeryNarrowCheckoutReadout|null{
 const id=reference.origin.sampleId;if(!Object.prototype.hasOwnProperty.call(ORIGINS,id)||gap.key!=='counter')return null;
 const known=ORIGINS[id as keyof typeof ORIGINS];
 if(reference.schemaVersion!==1||reference.origin.sourceKind!=='builtin-business-sample'||reference.origin.sourceVersion!==known.version||
   reference.origin.sourceLevelId!=='level_ground'||activeLevelId!=='level_ground'||status!=='original-layout'||
   project.id!=='business-sample-'+id||reference.gaps.length!==known.gaps||reference.gaps.filter(g=>g.key===gap.key).length!==1||!reference.gaps.includes(gap)||
   !same(reference.origin.originalFootprintMm,[8000,12000])||!same(gap.backlogIds,['BL-005','BL-006'])||
   gap.priority!=='P0'||gap.state!=='unplaced-reference'||!same(gap.rectMm,RECT)||!drawablePlanningGap(gap,reference,project,activeLevelId,status))return HOLD;
 return {state:'source-arithmetic-only',gapMm:RECT,residualMm:[100,50],registeredWidthShortfallMm:200,hypotheticalIntervalMm:10,hypotheticalRemainingWidthMm:90,
 nominalHeightDeltaMm:0,sourceModelHeightDeltaMm:-10,candidatePriceExTaxYen:72000,priceDifferenceYen:-8000,visual:'HOLD',adoption:'not-registered',position:null,
 fulfillsDemand:false,physicalCertification:false,contributesToBudget:false,admitsFixture:false};
}
