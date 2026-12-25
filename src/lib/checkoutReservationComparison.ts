import type {SamplePlanningReferenceV1,SamplePlanningGap,StoreProject} from '../types';
import {drawablePlanningGap,type PlanningReferenceStatus} from './planningReservationReference';

/** Source-only comparison for exactly six currently imported plans. This is not
 * a catalog mutation, model admission, price record, placement, joint, support,
 * checkout functionality or safety calculation. FNV revision is a scope marker,
 * not a signature. The existing original-layout gate still controls visibility. */
const SOURCES=Object.freeze({
 'convenience':{scope:'cvs',version:'manifest-v1-fnv32-216d5a91-8477',gaps:5},
 'convenience-open-chilled-trial':{scope:'cvs',version:'manifest-v1-fnv32-541cc0b7-11275',gaps:4},
 'convenience-board-gondola-trial':{scope:'cvs',version:'manifest-v1-fnv32-865d7740-10883',gaps:4},
 'convenience-mrs060-closed-freezer-trial':{scope:'cvs',version:'manifest-v1-fnv32-4ddd69f1-11961',gaps:4},
 'cafe-compact':{scope:'cafe',version:'manifest-v1-fnv32-1b53ee6e-7531',gaps:6},
 'cafe-espresso':{scope:'cafe',version:'manifest-v1-fnv32-7514dca2-7708',gaps:4},
} as const);
export const CHECKOUT_COMPARISON_SOURCES=Object.freeze({
 smalltop:Object.freeze({
  backlog:'BL-005',sku:'61-830-18-1',label:'小天板・白',presetId:'storeexpress-61-830-18-1-white-smalltop-open-h1100',
  nominalMm:Object.freeze([1200,600,1100] as const),referenceMm:Object.freeze([1200,600,1100] as const),
  staffTopMm:900,smallTopDepthMm:200,smallTopMm:1100,priceExTaxYen:93000,
  storageMm:Object.freeze([1156,579,648] as const),topThicknessMm:30,
  url:'https://www.store-express.com/shop/g/g61-830-18-1/',
 }),
 flat:Object.freeze({
  backlog:'BL-006',sku:'61-838-6-1',label:'平台・黒',presetId:'storeexpress-61-838-6-1-black-flat-open-h910-reference',
  nominalMm:Object.freeze([1200,600,900] as const),referenceMm:Object.freeze([1200,600,910] as const),
  nominalTopMm:900,referenceTopMm:910,priceExTaxYen:80000,
  storageMm:Object.freeze([1155,577,647] as const),topThicknessMm:30,
  url:'https://www.store-express.com/shop/g/g61-838-6-1/',
 }),
 width600Option:Object.freeze({sku:'61-830-26-2',nominalMm:Object.freeze([600,600,900] as const),url:'https://www.store-express.com/shop/g/g61-830-26-2/',adoption:'source-only-visual-hold-reference' as const}),
 priceObservedDate:'2026-12-26',priceScope:'official-listed-product-ex-tax-not-project-budget' as const,
});
const CVS_RECT=[300,7750,1700,650] as const,CAFE_RECT=[300,2600,3600,650] as const;
const same=(a:readonly unknown[]|undefined,b:readonly unknown[])=>Array.isArray(a)&&a.length===b.length&&b.every((v,i)=>v===a[i]);
const HOLD=Object.freeze({state:'hold',reason:'source-or-layout-unverified'} as const);
export type CheckoutReservationReadout=typeof HOLD|{
 readonly state:'source-arithmetic-only';readonly scope:'cvs'|'cafe';
 readonly reservationMm:readonly [number,number,number,number];
 readonly singleUnitResidualMm:readonly [number,number];readonly threeUnitResidualMm:readonly [number,number]|null;
 readonly hypotheticalJointGapMm:10|null;readonly hypotheticalJointWidthShortfallMm:20|null;
 readonly unadopted600WidthShortfallMm:100|null;
 readonly oneSmalltopPriceExTaxYen:93000;readonly oneFlatPriceExTaxYen:80000;readonly onePriceDeltaYen:13000;
 readonly cafeMixedPriceExTaxYen:253000|null;readonly cafeFlatOnlyPriceExTaxYen:240000|null;readonly cafeSmalltopOnlyPriceExTaxYen:279000|null;
 readonly modelHeightDifferenceMm:10;readonly position:null;readonly physicalCertification:false;readonly fulfillsDemand:false;readonly admitsFixture:false;readonly contributesToBudget:false;
};
export function checkoutReservationComparison(reference:SamplePlanningReferenceV1,gap:SamplePlanningGap,project:StoreProject,status:PlanningReferenceStatus,activeLevelId:string):CheckoutReservationReadout|null{
 const id=reference.origin.sampleId;
 if(!Object.prototype.hasOwnProperty.call(SOURCES,id))return null;
 const known=SOURCES[id as keyof typeof SOURCES],cvs=known.scope==='cvs',rect=cvs?CVS_RECT:CAFE_RECT;
 if(gap.key!==(cvs?'cash':'counter'))return null;
 // Do not publish numbers for modified or unverified saved source/level/frame.
 if(reference.schemaVersion!==1||reference.origin.sourceKind!=='builtin-business-sample'||reference.origin.sourceVersion!==known.version||
  reference.origin.sourceLevelId!=='level_ground'||activeLevelId!=='level_ground'||status!=='original-layout'||
  project.id!=='business-sample-'+id||reference.gaps.length!==known.gaps||!reference.gaps.includes(gap)||
  !same(reference.origin.originalFootprintMm,cvs?[12000,10000]:[8000,11000])||
  !same(gap.backlogIds,['BL-005','BL-006'])||gap.priority!=='P0'||gap.state!=='unplaced-reference'||
  !same(gap.rectMm,rect)||!drawablePlanningGap(gap,reference,project,activeLevelId,status))return HOLD;
 const w=rect[2],d=rect[3];
 return {state:'source-arithmetic-only',scope:known.scope,reservationMm:rect,
  singleUnitResidualMm:[w-1200,d-600],threeUnitResidualMm:cvs?null:[w-3*1200,d-600],
  hypotheticalJointGapMm:cvs?null:10,hypotheticalJointWidthShortfallMm:cvs?null:20,
  unadopted600WidthShortfallMm:cvs?100:null,
  oneSmalltopPriceExTaxYen:93000,oneFlatPriceExTaxYen:80000,onePriceDeltaYen:13000,
  cafeMixedPriceExTaxYen:cvs?null:253000,cafeFlatOnlyPriceExTaxYen:cvs?null:240000,cafeSmalltopOnlyPriceExTaxYen:cvs?null:279000,
  modelHeightDifferenceMm:10,position:null,physicalCertification:false,fulfillsDemand:false,admitsFixture:false,contributesToBudget:false};
}
