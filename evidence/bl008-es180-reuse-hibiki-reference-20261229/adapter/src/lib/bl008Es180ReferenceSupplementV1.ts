/** Generated-but-unregistered ES180: historical exact deli-gap supplement.
 * Reuses existing BL008 source gate; no registry, project, placement, estimate
 * or normal output changes. Current HIBIKI native layout is a separate witness. */
import type {SamplePlanningReferenceV1,SamplePlanningGap,StoreProject} from '../types';
import type {PlanningReferenceStatus} from './planningReservationReference';
import {bl008ChilledReservationComparison,BL008_STOCK} from './bl008ChilledReservationComparison';
import {FIXTURE_ASSET_PRESETS} from '../data/fixtureAssets';

export const ES180_REFERENCE=Object.freeze({
 sku:'SAR-ES180FU',
 nominalMm:Object.freeze([1770,870,830] as const),
 capacityCatalogL:303,
 powerCatalogW:Object.freeze([360,365] as const),
 massCatalogKg:120,
 sourcePriceExTaxYen:1378000,
 referencePriceObservedJst:'2026-12-29',
 sourceUrl:'https://panasonic.co.jp/hvac-cc/biz/products/cold-chain/item/details.php?no=SAR-ES180FU',
 drawingUrl:'https://www.epoch88.com/wp-content/item_spec/SAR-ES180FU.pdf',
 drawingId:'SAR-ES180FU-00 / 2022-02-22',
 rawArchiveSha256:'d19a7dc5d47de7ff74475233ca8dfcab7cea9cd1629b8382a59e3f57623ffc88',
 rawArchiveGit:'7972093548ab29687bd4fe203188fe29fc209f0e',
 rawNearSha256:'57ba549052106ce7557837d5a8f1cc6942f03176c88c7dcb6ee33179b35b922f',
 rawGeometry:'PASS_STATIC_ONLY',visual:'HOLD',adoption:'generated-unregistered-reference',
 actualRequirements:Object.freeze({temperature:null,capacity:null,thermalPerformance:null,aisle:null,operation:null,heatRejection:null,installation:null,electrical:null}),
} as const);
export function bl008Es180ReferenceSupplementV1(r:SamplePlanningReferenceV1,g:SamplePlanningGap,project:StoreProject,status:PlanningReferenceStatus,levelId:string){
 if(g.key!=='deli') return null;
 const base=bl008ChilledReservationComparison(r,g,project,status,levelId);
 if(!base||base.state!=='source-arithmetic-only'||base.scope!=='island-reference-not-deli-equivalent')return null;
 if(FIXTURE_ASSET_PRESETS.some(p=>p.model===ES180_REFERENCE.sku))return null;
 const w=base.originalRectMm[2],d=base.originalRectMm[3];
 const smaller=BL008_STOCK['120'],sum=ES180_REFERENCE.nominalMm[0]+smaller.referenceMm[0]*2,depth=ES180_REFERENCE.nominalMm[1];
 return Object.freeze({
  scope:'unregistered-source-arithmetic-supplement' as const,
  originalRectMm:base.originalRectMm,candidate:ES180_REFERENCE,
  candidateModels:Object.freeze([ES180_REFERENCE.sku,smaller.sku,smaller.sku]),
  sumWidthMm:sum,maxDepthMm:depth,
  nominalDifferenceMm:Object.freeze([w-sum,d-depth] as const),
  hypotheticalSpacingMm:20,hypotheticalDifferenceMm:Object.freeze([w-sum-40,d-depth] as const),
  catalogRatedLArithmetic:ES180_REFERENCE.capacityCatalogL+smaller.capacityL*2,
  separateSourcePricesExTaxYen:ES180_REFERENCE.sourcePriceExTaxYen+smaller.sourcePriceExTaxYen*2,
  originalRegisteredRowsPreserved:true,
  placement:null,actualFit:'not-assessed' as const,fulfillsDemand:false,admitsFixture:false,contributesToBudget:false,physicalCertification:false,
  summary:'幅違い候補：生成済・未登録',
  qualification:'1770×870×830 mm。元4200×1000枠内の幅比較のみ。温度帯・容量・通風・実設置・作業動線・視覚未認証。',
 });
}
