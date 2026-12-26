import type {SamplePlanningReferenceV1,SamplePlanningGap,StoreProject} from '../types';
import {drawablePlanningGap,type PlanningReferenceStatus} from './planningReservationReference';

type Scope='cvs-rotated-long-axis'|'mini-super-long-axis';
const cvs='cvs-rotated-long-axis' as const,mini='mini-super-long-axis' as const;
export const MRS_HIGH_ORIGINS=Object.freeze({
 'convenience':{scope:cvs,version:'manifest-v1-fnv32-216d5a91-8477',gaps:5,fixtures:30},
 'convenience-open-chilled-trial':{scope:cvs,version:'manifest-v1-fnv32-541cc0b7-11275',gaps:4,fixtures:39},
 'convenience-board-gondola-trial':{scope:cvs,version:'manifest-v1-fnv32-865d7740-10883',gaps:4,fixtures:33},
 'convenience-mrs060-closed-freezer-trial':{scope:cvs,version:'manifest-v1-fnv32-4ddd69f1-11961',gaps:4,fixtures:34},
 'mini-super':{scope:mini,version:'manifest-v1-fnv32-fd562651-16065',gaps:9,fixtures:60},
 'mini-super-mpr3-receiving-trial':{scope:mini,version:'manifest-v1-fnv32-dc4acaab-17037',gaps:9,fixtures:61},
 'mini-super-rcs612n-bagging-trial':{scope:mini,version:'manifest-v1-fnv32-20d2fe7c-18169',gaps:9,fixtures:63},
 'mini-super-sar-es90fu-island-trial':{scope:mini,version:'manifest-v1-fnv32-990182d5-19351',gaps:9,fixtures:65},
} as const);
type StockKey='060'|'120'|'180';
const tuple=(a:number,b:number,c:number)=>Object.freeze([a,b,c] as const);
const pair=(a:number,b:number)=>Object.freeze([a,b] as const);
function stock(key:StockKey,sku:string,w:number,inside:number,capacity:number,doors:number,price:number,pageId:number,state:'source-only'|'raw-visual-hold'){
 return Object.freeze({key,sku,nominalMm:tuple(w,650,1900),closedDrawingMm:tuple(w,743.5,1900),innerDrawingMm:tuple(inside,525,1382),catalogCapacityL:capacity,doorCount:doors,shelfCount:doors*6,sourcePriceExTaxYen:price,
  productUrl:'https://www.galilei.co.jp/products/syosai/?daibunrui_id=2&seihin_id='+pageId+'&syobunrui_id=50&tyubunrui_id=5',drawingUrl:'https://www.galilei.co.jp/Files/siyozu/'+sku+'.pdf',
  modelState:state,visualState:state==='raw-visual-hold'?'HOLD':'not-modelled',registered:false as const});
}
export const MRS_HIGH_STOCK=Object.freeze({
 '060':stock('060','MRS-060FWSR2',600,500,276,1,1044000,12651,'source-only'),
 '120':stock('120','MRS-120FWTR2',1200,1100,616,2,1755000,12653,'raw-visual-hold'),
 '180':stock('180','MRS-180FWTR2',1800,1700,955,3,2314000,12654,'raw-visual-hold'),
});
/** Source drawings dated 2025.03.28 R2. Closed and open are distinct
 * illustrated drawing envelopes, not measured installations or sweep geometry. */
export const MRS_HIGH_SOURCE=Object.freeze({
 manufacturer:'フクシマガリレイ',drawingDate:'2025-03-28',priceObservedOn:'2026-12-26',
 priceBasis:'manufacturer-listed-tax-exclusive-reference-not-estimate' as const,
 listUrl:'https://www.galilei.co.jp/products/search/?daibunrui_id=2&syobunrui_id=50&tyubunrui_id=5',
 sourceDossierBlob:'4b704c8d889549f23a4e88eaefe42d807f4cb62d',
 model120Proof:Object.freeze({revision:'0.1.2',rawScope:'raw-geometry-pass-only',localGrilleVisual:'front-oblique-local-pass',wholeVisual:'HOLD',
  nativeOldBaseline:'v0.1.0-resource-hold',nativeCandidate:'not-attempted',registered:false,
  rawArchiveBlob:'2f02d5f357a102428c6209084e3a5f89e54e83aa',nearSha256:'8a834e932726e158c498090cd5f57c2cbd05d0f9bed6a211a0a8f9b3ca7fe2e0',
  frontLocalProofBlob:'bb89821bab3ea3f805e9109a2394aeb948fa658f',obliqueLocalProofBlob:'43315229d3b44d33055f1fde609b41326f464204',
  oldHandleWholeHoldBlob:'5e36497e4c6fe62e68759da3f625c740ac237267',oldNativeHoldBlob:'5a2bd7581fd66ad33da1ffb83c0bba1d160637c9',
  associatedPhotoUrl:'https://www.galilei.co.jp/Files/seihinsyasin/MRS-120FWTR1.jpg',associatedPhotoScope:'R1-filename-associated-with-R2-page-not-confirmed-exact-R2'} as const),
 model180RawScope:'raw-geometry-pass-only' as const,model180WholeVisual:'HOLD' as const,
 model180FrontImageSha256:'c16f5f08202749dc18862c455ca933ea8f6aa3bcbadb6737bd5b1d13ba30e36d',model180ObliqueImageSha256:'a6174ed4bbd01301f7abd849a56864b8927e84d953997d70ed78d410e0a7a27e',
 bodyDepthMm:600,rearDrawingProjectionMm:50,frontDrawingProjectionMm:93.5,
 nominalDepthMm:650,closedDrawingDepthMm:743.5,illustratedOpenRightDoorDepthMm:1262,
 illustratedOpenSideProjectionMm:227,illustratedOpenAngleDeg:110,adjustableHeightRangeMm:pair(1895,1910),
 supplyCableLengthMm:3000,flexibleCableNotInClosedEnvelope:true,
 associated180PhotoUrl:'https://www.galilei.co.jp/Files/seihinsyasin/MRS-180FWTR1.jpg',
 associated180PhotoScope:'R1-filename-associated-with-R2-page-not-confirmed-exact-R2',
 relatedRegisteredLowModel:Object.freeze({sku:'MRS-060FWSR2-15',closedReferenceMm:tuple(602,743.5,1500),substitution:'not-assessed' as const}),
 hypotheticalBetweenCabinetMm:20,
});
const CVS_RECT=Object.freeze([10900,2550,850,3400] as const);
const MINI_RECT=Object.freeze([13800,4050,3800,1000] as const);
const HOLD=Object.freeze({state:'hold',reason:'source-or-layout-unverified'} as const);
const same=(a:readonly unknown[]|undefined,b:readonly unknown[])=>Array.isArray(a)&&a.length===b.length&&b.every((v,i)=>a[i]===v);
export interface MrsHighArithmeticRow {
 readonly keys:readonly StockKey[];readonly sumWidthMm:number;
 readonly maxNominalDepthMm:number;readonly maxClosedDrawingDepthMm:number;readonly maxNominalHeightMm:number;
 readonly nominalWidthDepthDifferenceMm:readonly [number,number];readonly closedWidthDepthDifferenceMm:readonly [number,number];
 readonly hypotheticalBetweenCabinetCount:number;readonly hypotheticalTotalMm:number;readonly hypotheticalWidthDifferenceMm:number;
 readonly illustratedOpenDepthDifferenceMm:number;readonly separateSourcePricesExTaxYen:number;
 readonly placement:null;readonly actualFit:'not-assessed';readonly actualDoorSweep:'not-assessed';
 readonly fulfillsDemand:false;readonly admitsFixture:false;readonly contributesToBudget:false;
}
function arithmetic(scope:Scope):readonly MrsHighArithmeticRow[]{
 const isCvs=scope===cvs,run=isCvs?3400:3800,d=isCvs?850:1000;
 const keys:readonly (readonly StockKey[])[]=[isCvs?['180','120']:['180','180'],['060'],['120'],['180']];
 return Object.freeze(keys.map(parts=>{
  const stocks=parts.map(k=>MRS_HIGH_STOCK[k]);const w=stocks.reduce((n,p)=>n+p.nominalMm[0],0),count=parts.length-1,assumed=count*MRS_HIGH_SOURCE.hypotheticalBetweenCabinetMm;
  return Object.freeze({keys:Object.freeze([...parts]),sumWidthMm:w,maxNominalDepthMm:650,maxClosedDrawingDepthMm:743.5,maxNominalHeightMm:1900,
   nominalWidthDepthDifferenceMm:pair(run-w,d-650),closedWidthDepthDifferenceMm:pair(run-w,d-743.5),
   hypotheticalBetweenCabinetCount:count,hypotheticalTotalMm:assumed,hypotheticalWidthDifferenceMm:run-w-assumed,
   illustratedOpenDepthDifferenceMm:d-1262,separateSourcePricesExTaxYen:stocks.reduce((n,p)=>n+p.sourcePriceExTaxYen,0),
   placement:null,actualFit:'not-assessed' as const,actualDoorSweep:'not-assessed' as const,fulfillsDemand:false as const,admitsFixture:false as const,contributesToBudget:false as const});
 }));
}
export type MrsHighReservationReadout=typeof HOLD|{
 readonly state:'source-arithmetic-only';readonly scope:Scope;readonly originalRectMm:typeof CVS_RECT|typeof MINI_RECT;
 readonly comparisonRunDepthMm:readonly [number,number];readonly comparisonOrientation:'rotated-axis-arithmetic-only'|'original-axis-arithmetic-only';
 readonly source:typeof MRS_HIGH_SOURCE;readonly stocks:typeof MRS_HIGH_STOCK;readonly rows:readonly MrsHighArithmeticRow[];
 readonly actualRequirements:{readonly installation:null;readonly doorSweep:null;readonly endAllowanceMm:null;readonly operatingClearanceMm:null;readonly heatRejection:null;readonly electrical:null;readonly requiredCapacityL:null;readonly requiredTemperatureC:null};
 readonly fulfillsDemand:false;readonly admitsFixture:false;readonly contributesToBudget:false;readonly physicalCertification:false;
};
export function mrsHighReservationComparison(r:SamplePlanningReferenceV1,g:SamplePlanningGap,project:StoreProject,status:PlanningReferenceStatus,activeLevelId:string):MrsHighReservationReadout|null{
 const id=r.origin.sampleId;if(!Object.prototype.hasOwnProperty.call(MRS_HIGH_ORIGINS,id))return null;
 const known=MRS_HIGH_ORIGINS[id as keyof typeof MRS_HIGH_ORIGINS],isCvs=known.scope===cvs,rect=isCvs?CVS_RECT:MINI_RECT;
 if(g.key!==(isCvs?'freezer':'frozen'))return null;
 if(r.schemaVersion!==1||r.origin.sourceKind!=='builtin-business-sample'||r.origin.sourceVersion!==known.version||r.origin.sourceLevelId!=='level_ground'||
  activeLevelId!=='level_ground'||status!=='original-layout'||project.id!=='business-sample-'+id||project.planningReference!==r||
  project.frontage!==(isCvs?12:18)||project.depth!==(isCvs?10:20)||project.ceilingHeight!==(isCvs?2.6:3.5)||
  !same(r.origin.originalFootprintMm,isCvs?[12000,10000]:[18000,20000])||r.gaps.length!==known.gaps||r.gaps.filter(x=>x.key===g.key).length!==1||!r.gaps.includes(g)||
  g.label!==(isCvs?'リーチイン冷凍':'冷凍リーチイン')||g.priority!=='P1'||g.state!=='unplaced-reference'||g.reason!=='業態の必要設備。原寸型番・設置条件を確認して制作/実装'||
  g.sizeBasis!=='設計仮予約寸法（製品寸法ではない）'||g.candidateReference!==undefined||!same(g.backlogIds,['BL-040'])||!same(g.rectMm,rect)||
  !drawablePlanningGap(g,r,project,activeLevelId,status))return HOLD;
 return {state:'source-arithmetic-only',scope:known.scope,originalRectMm:rect,comparisonRunDepthMm:isCvs?pair(3400,850):pair(3800,1000),
  comparisonOrientation:isCvs?'rotated-axis-arithmetic-only':'original-axis-arithmetic-only',source:MRS_HIGH_SOURCE,stocks:MRS_HIGH_STOCK,rows:arithmetic(known.scope),
  actualRequirements:{installation:null,doorSweep:null,endAllowanceMm:null,operatingClearanceMm:null,heatRejection:null,electrical:null,requiredCapacityL:null,requiredTemperatureC:null},
  fulfillsDemand:false,admitsFixture:false,contributesToBudget:false,physicalCertification:false};
}
