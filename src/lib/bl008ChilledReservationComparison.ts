import type {SamplePlanningReferenceV1,SamplePlanningGap,StoreProject} from '../types';
import {drawablePlanningGap,type PlanningReferenceStatus} from './planningReservationReference';
import {MRS_HIGH_ORIGINS} from './mrsHighReservationComparison';

export const BL008_ORIGINS=Object.freeze({
 'convenience':MRS_HIGH_ORIGINS.convenience,
 'mini-super':MRS_HIGH_ORIGINS['mini-super'],
 'mini-super-mpr3-receiving-trial':MRS_HIGH_ORIGINS['mini-super-mpr3-receiving-trial'],
 'mini-super-rcs612n-bagging-trial':MRS_HIGH_ORIGINS['mini-super-rcs612n-bagging-trial'],
 'mini-super-sar-es90fu-island-trial':MRS_HIGH_ORIGINS['mini-super-sar-es90fu-island-trial'],
} as const);
const pair=(w:number,d:number)=>Object.freeze([w,d] as const);
const tuple=(w:number,d:number,h:number)=>Object.freeze([w,d,h] as const);
function stock(sku:string,presetId:string,w:number,d:number,h:number,capacityL:number,shelves:number,price:number){
 return Object.freeze({sku,presetId,referenceMm:tuple(w,d,h),capacityL,shelves,sourcePriceExTaxYen:price,temperatureCatalogC:pair(5,20),
  productUrl:'https://panasonic.co.jp/hvac-cc/biz/products/cold-chain/item/details.php?no='+sku,
  registeredReferenceOnly:true as const});
}
export const BL008_STOCK=Object.freeze({
 '350':stock('SAR-350TVC','panasonic-sar350tvc-open-three-shelf-glass-sides',890,600,1500,252,3,1373000),
 '120':stock('SAR-ES120FU','panasonic-sar-es120fu-open-glass',1170,870,830,195,0,1015000),
 '90':stock('SAR-ES90FU','panasonic-sar-es90fu-four-side-open-island-reference',870,870,830,142,0,917000),
});
type Key=keyof typeof BL008_STOCK;
const HOLD=Object.freeze({state:'hold',reason:'source-or-layout-unverified'} as const);
const same=(a:readonly unknown[]|undefined,b:readonly unknown[])=>Array.isArray(a)&&a.length===b.length&&b.every((v,i)=>a[i]===v);
const repeat=(key:Key,n:number)=>Array<Key>(n).fill(key);
function compare(keys:readonly Key[],w:number,d:number){
 const rows=keys.map(k=>BL008_STOCK[k]),sum=rows.reduce((n,p)=>n+p.referenceMm[0],0),depth=Math.max(...rows.map(p=>p.referenceMm[1])),gapCount=keys.length-1;
 return Object.freeze({keys:Object.freeze([...keys]),sumWidthMm:sum,maxDepthMm:depth,maxHeightMm:Math.max(...rows.map(p=>p.referenceMm[2])),
  nominalDifferenceMm:pair(w-sum,d-depth),hypotheticalBetweenUnitsCount:gapCount,hypotheticalSpacingMm:20,
  hypotheticalDifferenceMm:pair(w-sum-20*gapCount,d-depth),separateSourcePricesExTaxYen:rows.reduce((n,p)=>n+p.sourcePriceExTaxYen,0),
  placement:null,actualFit:'not-assessed' as const,fulfillsDemand:false as const,admitsFixture:false as const,contributesToBudget:false as const});
}
export function bl008ChilledReservationComparison(r:SamplePlanningReferenceV1,g:SamplePlanningGap,project:StoreProject,status:PlanningReferenceStatus,activeLevelId:string){
 const id=r.origin.sampleId;if(!Object.prototype.hasOwnProperty.call(BL008_ORIGINS,id))return null;
 const known=BL008_ORIGINS[id as keyof typeof BL008_ORIGINS],cvs=id==='convenience',deli=g.key==='deli';
 if(g.key!=='chilled'&&(!deli||cvs))return null;
 const rect=Object.freeze(cvs?[3300,250,8400,850] as const:deli?[400,4050,4200,1000] as const:[4900,4050,8500,950] as const);
 const label=cvs?'壁面冷蔵多段':deli?'惣菜ケース':'冷蔵多段壁面';
 if(r.schemaVersion!==1||r.origin.sourceKind!=='builtin-business-sample'||r.origin.sourceVersion!==known.version||r.origin.sourceLevelId!=='level_ground'||
  activeLevelId!=='level_ground'||status!=='original-layout'||project.id!=='business-sample-'+id||project.planningReference!==r||
  project.frontage!==(cvs?12:18)||project.depth!==(cvs?10:20)||project.ceilingHeight!==(cvs?2.6:3.5)||
  !same(r.origin.originalFootprintMm,cvs?[12000,10000]:[18000,20000])||r.gaps.length!==known.gaps||r.gaps.filter(x=>x.key===g.key).length!==1||!r.gaps.includes(g)||
  g.label!==label||g.priority!=='P0'||g.state!=='unplaced-reference'||g.reason!=='業態の必要設備。原寸型番・設置条件を確認して制作/実装'||
  g.sizeBasis!=='設計仮予約寸法（製品寸法ではない）'||g.candidateReference!==undefined||!same(g.backlogIds,['BL-008'])||!same(g.rectMm,rect)||
  !drawablePlanningGap(g,r,project,activeLevelId,status))return HOLD;
 const keys:readonly (readonly Key[])[]=deli?[['120','120','90','90'],repeat('120',3),repeat('90',4)]:[repeat('350',9),['350']];
 return Object.freeze({state:'source-arithmetic-only' as const,originalRectMm:rect,comparisonRunDepthMm:pair(rect[2],rect[3]),comparisonOrientation:'original-x-width-y-depth-arithmetic-only' as const,
  scope:deli?'island-reference-not-deli-equivalent' as const:'open-front-multistage-reference' as const,
  stocks:BL008_STOCK,rows:Object.freeze(keys.map(k=>compare(k,rect[2],rect[3]))),
  manufacturerPriceObservedOn:'2026-12-26',priceBasis:'manufacturer-listed-tax-exclusive-reference-not-estimate' as const,
  actualRequirements:{temperature:null,capacity:null,thermalPerformance:null,aisle:null,operation:null,heatRejection:null,installation:null,electrical:null},
  fulfillsDemand:false as const,admitsFixture:false as const,contributesToBudget:false as const,physicalCertification:false as const});
}
