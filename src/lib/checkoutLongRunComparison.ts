import type {SamplePlanningReferenceV1,SamplePlanningGap,StoreProject} from '../types';
import {drawablePlanningGap,type PlanningReferenceStatus} from './planningReservationReference';

/** Exact original long-run reservation references. Source revision comparison
 * is a scope guard, never a fit, interconnection, price or admission decision. */
export const CHECKOUT_LONG_ORIGINS=Object.freeze({
 'ramen-quick':{version:'manifest-v1-fnv32-e07a92d1-6258',scope:'ramen-3300'},
 'ramen-bs096-width-trial':{version:'manifest-v1-fnv32-13877d85-7893',scope:'ramen-3300'},
 'ramen-fryer-extension':{version:'manifest-v1-fnv32-67a38de0-6947',scope:'ramen-3300'},
 'ramen-hr120bt-cold-access-trial':{version:'manifest-v1-fnv32-c1fb556d-7864',scope:'ramen-3300'},
 'ramen-mihl10-reference-trial':{version:'manifest-v1-fnv32-f38ee6fe-9520',scope:'ramen-3300'},
 'ramen-mrycl06-fixed-trial':{version:'manifest-v1-fnv32-9cbbdac5-8532',scope:'ramen-3300'},
 'ramen-vtb20-estimated-ticket-trial':{version:'manifest-v1-fnv32-d92f4d38-10800',scope:'ramen-3300'},
 'bakery':{version:'manifest-v1-fnv32-28bd9cd3-3935',scope:'bakery-3500'},
 'bakery-workline-width-variants':{version:'manifest-v1-fnv32-5ae6e35a-4709',scope:'bakery-3500'},
 'bakery-tre-nb-width-trial':{version:'manifest-v1-fnv32-374b4e90-4992',scope:'bakery-3500'},
 'bakery-nkb120-display-trial':{version:'manifest-v1-fnv32-08f85599-6026',scope:'bakery-3500'},
} as const);
type Scope='ramen-3300'|'bakery-3500';
type StockKey='A'|'B'|'C'|'D'|'E'|'F';
interface SourceStock {
 readonly key:StockKey;readonly sku:string;readonly finish:'white'|'black';readonly productType:'smalltop-open'|'flat-open'|'flat-stand';
 readonly nominalMm:readonly [number,number,number];readonly sourceWorktopHeightMm:number|null;readonly sourceSmalltopDepthMm:number|null;
 readonly modelReferenceMm:readonly [number,number,number]|null;readonly modelState:'registered-reference'|'raw-visual-hold'|'source-only';
 readonly visualState:'reference-restrictions'|'HOLD'|'not-modelled';
 readonly sourcePriceExTaxYen:number;readonly productUrl:string;readonly drawingUrl:string|null;readonly sourceRawNearSha256?:string;
}
const row=(r:SourceStock):Readonly<SourceStock>=>Object.freeze({...r,nominalMm:Object.freeze([...r.nominalMm] as [number,number,number]),modelReferenceMm:r.modelReferenceMm===null?null:Object.freeze([...r.modelReferenceMm] as [number,number,number])});
const product=(sku:string)=>'https://www.store-express.com/shop/g/g'+sku+'/';
/** Manufacturer source observations 2026-12-26, never standard model price.
 * A/B source and registered closed reference dimensions distinct. */
export const CHECKOUT_LONG_STOCK=Object.freeze({
 A:row({key:'A',sku:'61-830-18-1',finish:'white',productType:'smalltop-open',nominalMm:[1200,600,1100],sourceWorktopHeightMm:900,sourceSmalltopDepthMm:200,modelReferenceMm:[1200,600,1100],modelState:'registered-reference',visualState:'reference-restrictions',sourcePriceExTaxYen:93000,productUrl:product('61-830-18-1'),drawingUrl:'https://www.store-express.com/img/goods/D3/61-830-18_d3.jpg'}),
 B:row({key:'B',sku:'61-838-6-1',finish:'black',productType:'flat-open',nominalMm:[1200,600,900],sourceWorktopHeightMm:900,sourceSmalltopDepthMm:null,modelReferenceMm:[1200,600,910],modelState:'registered-reference',visualState:'HOLD',sourcePriceExTaxYen:80000,productUrl:product('61-838-6-1'),drawingUrl:null}),
 C:row({key:'C',sku:'61-838-5-1',finish:'black',productType:'flat-open',nominalMm:[900,600,900],sourceWorktopHeightMm:900,sourceSmalltopDepthMm:null,modelReferenceMm:[900,600,900],modelState:'raw-visual-hold',visualState:'HOLD',sourcePriceExTaxYen:72000,productUrl:product('61-838-5-1'),drawingUrl:'https://www.store-express.com/img/goods/1/61-838-5-1_1_web.jpg',sourceRawNearSha256:'a37bb5aff39b5695f2dcc9626f99ef96710a357823700fe83c203d12eb953588'}),
 D:row({key:'D',sku:'61-830-26-2',finish:'white',productType:'flat-stand',nominalMm:[600,600,900],sourceWorktopHeightMm:900,sourceSmalltopDepthMm:null,modelReferenceMm:null,modelState:'raw-visual-hold',visualState:'HOLD',sourcePriceExTaxYen:67200,productUrl:product('61-830-26-2'),drawingUrl:null}),
 E:row({key:'E',sku:'61-838-12-1',finish:'black',productType:'smalltop-open',nominalMm:[1800,600,1100],sourceWorktopHeightMm:null,sourceSmalltopDepthMm:200,modelReferenceMm:null,modelState:'source-only',visualState:'not-modelled',sourcePriceExTaxYen:133000,productUrl:product('61-838-12-1'),drawingUrl:null}),
 F:row({key:'F',sku:'61-830-26-11',finish:'black',productType:'flat-stand',nominalMm:[600,600,900],sourceWorktopHeightMm:900,sourceSmalltopDepthMm:null,modelReferenceMm:null,modelState:'source-only',visualState:'not-modelled',sourcePriceExTaxYen:67200,productUrl:product('61-830-26-11'),drawingUrl:null}),
});
export const CHECKOUT_LONG_SOURCE=Object.freeze({
 priceObservedOn:'2026-12-26',priceBasis:'manufacturer-listed-tax-exclusive-reference-not-estimate' as const,
 manufacturer:'ストア・エキスプレス',sourceDossierBlob:'928915699f0dc8ac0e1cbfd8fd57280399d32e72',
 variantTableUrl:product('61-830-21-1'),fixedHypotheticalJointMm:10,
 // Same-price or same nominal height does not evidence interchangeable function.
});
const RAMEN_RECT=Object.freeze([300,3000,3300,600] as const);
const BAKERY_RECT=Object.freeze([350,5200,3500,650] as const);
const recipes=Object.freeze([
 Object.freeze(['A','B','C'] as const),Object.freeze(['A','B'] as const),Object.freeze(['A','B','B'] as const),
 Object.freeze(['B','B','C'] as const),Object.freeze(['A','A','C'] as const),Object.freeze(['A','B','D'] as const),Object.freeze(['E','C','F'] as const),
]);
export interface CheckoutLongArithmeticRow {
 readonly sourceStockKeys:readonly StockKey[];
 readonly sumWidthMm:number;readonly maxDepthMm:number;readonly maxNominalOverallHeightMm:number;
 readonly nominalDifferenceMm:readonly [number,number];
 readonly hypotheticalJointCount:number;readonly hypotheticalJointEachMm:10;readonly hypotheticalJointTotalMm:number;
 readonly widthWithHypotheticalJointsMm:number;readonly widthDifferenceWithHypotheticalJointsMm:number;
 readonly separateSourcePricesExTaxYen:number;
 readonly containsSmalltop:boolean;
 readonly physicalFit:'not-assessed';readonly interconnection:'not-assessed';readonly placement:null;
 readonly fulfillsDemand:false;readonly admitsFixture:false;readonly contributesToBudget:false;
}
/** Width/depth arithmetic, no stock resizing, coordinates, actual seam, or created quantity. */
function arithmetic(s:Scope):readonly CheckoutLongArithmeticRow[]{
 const rect=s==='ramen-3300'?RAMEN_RECT:BAKERY_RECT;
 return Object.freeze(recipes.map(keys=>{
  const parts=keys.map(k=>CHECKOUT_LONG_STOCK[k]);
  const w=parts.reduce((n,p)=>n+p.nominalMm[0],0),d=Math.max(...parts.map(p=>p.nominalMm[1])),hh=Math.max(...parts.map(p=>p.nominalMm[2]));
  const count=keys.length-1,j=count*CHECKOUT_LONG_SOURCE.fixedHypotheticalJointMm;
  return Object.freeze({sourceStockKeys:keys,sumWidthMm:w,maxDepthMm:d,maxNominalOverallHeightMm:hh,
   nominalDifferenceMm:Object.freeze([rect[2]-w,rect[3]-d] as [number,number]),hypotheticalJointCount:count,hypotheticalJointEachMm:10 as const,hypotheticalJointTotalMm:j,widthWithHypotheticalJointsMm:w+j,widthDifferenceWithHypotheticalJointsMm:rect[2]-w-j,
   separateSourcePricesExTaxYen:parts.reduce((n,p)=>n+p.sourcePriceExTaxYen,0),containsSmalltop:parts.some(p=>p.productType==='smalltop-open'),
   physicalFit:'not-assessed' as const,interconnection:'not-assessed' as const,placement:null,fulfillsDemand:false as const,admitsFixture:false as const,contributesToBudget:false as const});
 }));
}
const HOLD=Object.freeze({state:'hold',reason:'source-or-layout-unverified'} as const);
export type CheckoutLongRunReadout=typeof HOLD|{
 readonly state:'source-arithmetic-only';readonly scope:Scope;readonly gapMm:typeof RAMEN_RECT|typeof BAKERY_RECT;
 readonly source:typeof CHECKOUT_LONG_SOURCE;readonly stocks:typeof CHECKOUT_LONG_STOCK;readonly rows:readonly CheckoutLongArithmeticRow[];
 readonly flatBModelNominalHeightDifferenceMm:10;
 readonly actualRequirements:{readonly continuousWorktop:null;readonly jointClearanceMm:null;readonly frontWorkingSpace:null;readonly endAllowanceMm:null;readonly installation:null};
 readonly fulfillsDemand:false;readonly admitsFixture:false;readonly contributesToBudget:false;readonly physicalCertification:false;
};
const same=(a:readonly unknown[]|undefined,b:readonly unknown[])=>Array.isArray(a)&&a.length===b.length&&b.every((v,i)=>v===a[i]);
export function checkoutLongRunComparison(reference:SamplePlanningReferenceV1,gap:SamplePlanningGap,project:StoreProject,status:PlanningReferenceStatus,activeLevelId:string):CheckoutLongRunReadout|null{
 const id=reference.origin.sampleId;if(!Object.prototype.hasOwnProperty.call(CHECKOUT_LONG_ORIGINS,id)||gap.key!=='counter')return null;
 const known=CHECKOUT_LONG_ORIGINS[id as keyof typeof CHECKOUT_LONG_ORIGINS];const ramen=known.scope==='ramen-3300';const rect=ramen?RAMEN_RECT:BAKERY_RECT;
 if(reference.schemaVersion!==1||reference.origin.sourceKind!=='builtin-business-sample'||reference.origin.sourceVersion!==known.version||
  reference.origin.sourceLevelId!=='level_ground'||activeLevelId!=='level_ground'||status!=='original-layout'||
  project.id!=='business-sample-'+id||project.frontage!==(ramen?7:8)||project.depth!==(ramen?11:12)||project.ceilingHeight!==(ramen?2.7:2.8)||
  !same(reference.origin.originalFootprintMm,ramen?[7000,11000]:[8000,12000])||reference.gaps.length!==(ramen?5:8)||
  reference.gaps.filter(g=>g.key===gap.key).length!==1||!reference.gaps.includes(gap)||
  gap.label!==(ramen?'提供カウンター':'販売カウンター')||gap.priority!=='P0'||gap.state!=='unplaced-reference'||
  gap.reason!=='業態の必要設備。原寸型番・設置条件を確認して制作/実装'||gap.sizeBasis!=='設計仮予約寸法（製品寸法ではない）'||
  gap.candidateReference!==undefined||!same(gap.backlogIds,ramen?['BL-005','BL-006']:['BL-005'])||!same(gap.rectMm,rect)||
  !drawablePlanningGap(gap,reference,project,activeLevelId,status))return HOLD;
 return {state:'source-arithmetic-only',scope:known.scope,gapMm:rect,source:CHECKOUT_LONG_SOURCE,stocks:CHECKOUT_LONG_STOCK,rows:arithmetic(known.scope),flatBModelNominalHeightDifferenceMm:10,
  actualRequirements:{continuousWorktop:null,jointClearanceMm:null,frontWorkingSpace:null,endAllowanceMm:null,installation:null},fulfillsDemand:false,admitsFixture:false,contributesToBudget:false,physicalCertification:false};
}
