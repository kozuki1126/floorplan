import type {SamplePlanningReferenceV1,SamplePlanningGap,StoreProject} from '../types';
import {drawablePlanningGap,type PlanningReferenceStatus} from './planningReservationReference';
import {MBCO4E_REFERENCE_SOURCE} from './mbco4ePlanningReference';

/** Exact original bakery reservation scope, not registration or authority to install.
 * Four distinct BL025 proofer gaps are explicitly outside this upper oven comparison. */
export const MBCO5E_ORIGINS=Object.freeze({
 'bakery':{version:'manifest-v1-fnv32-28bd9cd3-3935',gaps:8,fixtures:8,assembly:false},
 'bakery-workline-width-variants':{version:'manifest-v1-fnv32-5ae6e35a-4709',gaps:8,fixtures:10,assembly:false},
 'bakery-tre-nb-width-trial':{version:'manifest-v1-fnv32-374b4e90-4992',gaps:8,fixtures:9,assembly:false},
 'bakery-nkb120-display-trial':{version:'manifest-v1-fnv32-08f85599-6026',gaps:8,fixtures:11,assembly:false},
 'bakery-equipment-line':{version:'manifest-v1-fnv32-fc568d88-5606',gaps:8,fixtures:13,assembly:true},
 'bakery-mixer-line':{version:'manifest-v1-fnv32-742880af-5929',gaps:7,fixtures:14,assembly:true},
 'bakery-mbk4-stand-trial':{version:'manifest-v1-fnv32-7e559eb5-6608',gaps:7,fixtures:15,assembly:true},
} as const);
const pair=(a:number,b:number)=>Object.freeze([a,b] as const);
const triple=(a:number,b:number,c:number)=>Object.freeze([a,b,c] as const);
const OVEN_RECT=Object.freeze([3150,250,1200,1200] as const);
export const MBCO5E_SOURCE=Object.freeze({
 maker:'マルゼン',model:'MBCO-5E',doorVariant:'standard-not-L' as const,
 productUrl:'https://www.maruzen-kitchen.co.jp/product/bakery-machine/bakery-oven/item-bakery_050/',
 catalogUrl:'https://www.maruzen-kitchen.co.jp/catalog/pdf/46001.pdf#page=21',
 oldDrawingUrl:'https://config.artoss.jp/photo/event/user/coolland/zumen/MBCO5E.pdf#page=1',
 oldDrawingNumber:'06918',oldDrawingDate:'2017-02',
 sourceDossierBlob:'04781b26d831d6bf7f0b4886202119517eb0ef30',
 observedDate:'2026-12-26',priceBasis:'manufacturer-listed-tax-exclusive-reference-not-estimate' as const,priceExTaxYen:990000,
 nominalMm:triple(900,800,705),insideMm:triple(440,670,476),traySourceMm:pair(600,400),shelfRails:5,railPitchMm:88,
 productMassKg:125,electricalSource:'三相200V・9.5kW' as const,footPitchMm:pair(736,630),
 // Derived from the older manufacturer-branded drawing as a conservative
 // fixed-projection sum, not an authenticated current installed envelope.
 oldDrawingFixedProjectionMm:Object.freeze({right:25,frontBracket:65,rearMaximum:35,rearUpper:30}),
 oldDrawingClosedProjectionMm:triple(925,900,705),actualClosedEnvelopeMm:null,
 oldDrawingMaintenanceMm:Object.freeze({left:200,right:300,rear:50}),
 oldDrawingFrontOpenProjectionMm:600,
 modelState:'source-only-not-registered' as const,
 relatedProofer:Object.freeze({model:'MBKH-5E',nominalMm:triple(900,800,1000),priceExTaxYen:598000,productUrl:'https://www.maruzen-kitchen.co.jp/product/bakery-machine/bakery-oven/item-bakery_070/',registration:'source-only' as const,verifiedCombinationMm:null}),
});
export const MBCO4E_COMPARISON_SOURCE=Object.freeze({
 source:MBCO4E_REFERENCE_SOURCE,traySourceMm:pair(450,350),modelState:'raw-reference-unregistered' as const,
});
interface Bounds {
 readonly model:'MBCO-4E'|'MBCO-5E';readonly nominalMm:readonly [number,number,number];
 readonly closedReferenceProjectionMm:readonly [number,number,number];
 readonly closedProjectionBasis:'existing-raw-reference'|'older-source-drawing-arithmetic';
 readonly nominalResidualMm:readonly [number,number];readonly closedReferenceResidualMm:readonly [number,number];
 readonly sourceMaintenanceMm:Readonly<{left:number;right:number;rear:number}>;
 readonly nominalMaintenanceWidthMm:number;readonly nominalMaintenanceWidthResidualMm:number;
 readonly nominalRearOnlyDepthMm:number;readonly nominalRearOnlyDepthResidualMm:number;
 readonly sourceFrontOpenProjectionMm:number;readonly nominalOpenDrawingDepthMm:number;readonly nominalOpenDrawingDepthResidualMm:number;
 readonly priceExTaxYen:number;readonly actualInstalledEnvelope:null;readonly physicalFit:'not-assessed';
}
const HOLD=Object.freeze({state:'hold',reason:'source-or-layout-unverified'} as const);
const restrictions=Object.freeze({actualSupport:null,actualCurrentProjections:null,actualDoorSweep:null,actualMaintenanceClearance:null,actualInstallation:null,
 requiredTrays:null,requiredThroughput:null,actualElectrical:null,actualVentilation:null,actualHygiene:null,actualWater:null});
type Common={
 readonly source5:typeof MBCO5E_SOURCE;readonly source4:typeof MBCO4E_COMPARISON_SOURCE;
 readonly actualRequirements:typeof restrictions;readonly fulfillsDemand:false;readonly admitsFixture:false;readonly contributesToBudget:false;readonly physicalCertification:false;
};
export type Mbco5eReservationReadout=typeof HOLD|Common&(
 {readonly state:'source-arithmetic-only';readonly scope:'oven-only';readonly originalRectMm:typeof OVEN_RECT;readonly rows:readonly Bounds[];readonly actualCombinationMm:null;readonly placement:null}
 |{readonly state:'source-no-assembly-frame';readonly scope:'assembly-unplaced';readonly originalRectMm:null;readonly rows:readonly [];readonly old4eCombinationHeightMm:1560;readonly old4eConstituentHeightSumMm:1610;readonly old4eUnresolvedDifferenceMm:50;readonly actualCombinationMm:null;readonly placement:null}
);
function bounds(model:Bounds['model'],nominalMm:Bounds['nominalMm'],closedReferenceProjectionMm:Bounds['closedReferenceProjectionMm'],closedProjectionBasis:Bounds['closedProjectionBasis'],sourceMaintenanceMm:Bounds['sourceMaintenanceMm'],sourceFrontOpenProjectionMm:number,priceExTaxYen:number):Bounds {
 const w=nominalMm[0]+sourceMaintenanceMm.left+sourceMaintenanceMm.right,dRear=nominalMm[1]+sourceMaintenanceMm.rear,dOpen=nominalMm[1]+sourceFrontOpenProjectionMm;
 return Object.freeze({model,nominalMm,closedReferenceProjectionMm,closedProjectionBasis,nominalResidualMm:pair(1200-nominalMm[0],1200-nominalMm[1]),
  closedReferenceResidualMm:pair(1200-closedReferenceProjectionMm[0],1200-closedReferenceProjectionMm[1]),sourceMaintenanceMm,
  nominalMaintenanceWidthMm:w,nominalMaintenanceWidthResidualMm:1200-w,nominalRearOnlyDepthMm:dRear,nominalRearOnlyDepthResidualMm:1200-dRear,
  sourceFrontOpenProjectionMm,nominalOpenDrawingDepthMm:dOpen,nominalOpenDrawingDepthResidualMm:1200-dOpen,
  priceExTaxYen,actualInstalledEnvelope:null,physicalFit:'not-assessed'});
}
const same=(a:readonly unknown[]|undefined,b:readonly unknown[])=>Array.isArray(a)&&a.length===b.length&&b.every((v,i)=>a[i]===v);
export function mbco5eReservationComparison(r:SamplePlanningReferenceV1,g:SamplePlanningGap,project:StoreProject,status:PlanningReferenceStatus,activeLevelId:string):Mbco5eReservationReadout|null {
 const id=r.origin.sampleId;if(!Object.prototype.hasOwnProperty.call(MBCO5E_ORIGINS,id))return null;
 const known=MBCO5E_ORIGINS[id as keyof typeof MBCO5E_ORIGINS],oven=g.key==='oven',assembly=g.key==='oven-proofer-assembly'&&known.assembly;
 if(!oven&&!assembly)return null;
 if(r.schemaVersion!==1||r.origin.sourceKind!=='builtin-business-sample'||r.origin.sourceVersion!==known.version||r.origin.sourceLevelId!=='level_ground'||
  activeLevelId!=='level_ground'||status!=='original-layout'||project.id!=='business-sample-'+id||project.planningReference!==r||
  project.frontage!==8||project.depth!==12||project.ceilingHeight!==2.8||!same(r.origin.originalFootprintMm,[8000,12000])||
  r.gaps.length!==known.gaps||r.gaps.filter(x=>x.key===g.key).length!==1||!r.gaps.includes(g)||g.priority!=='P0'||g.state!=='unplaced-reference'||g.candidateReference!==undefined)return HOLD;
 const common={source5:MBCO5E_SOURCE,source4:MBCO4E_COMPARISON_SOURCE,actualRequirements:restrictions,fulfillsDemand:false as const,admitsFixture:false as const,contributesToBudget:false as const,physicalCertification:false as const,actualCombinationMm:null,placement:null};
 if(assembly){
  if(g.label!=='オーブン・ホイロH1560組合せ（未認証）'||g.reason!=='メーカー組合せ公称1560と単体和1610差50。上段脚処理/取付/支持/給排水未確認。'||g.rectMm!==undefined||g.sizeBasis!==undefined||!same(g.backlogIds,['BL-024','BL-025']))return HOLD;
  // The original no-frame requirement belongs to the old 4E documentation.
  // Do not apply the oven rectangle, infer a 5E+5E stack height, or price it.
  return {...common,state:'source-no-assembly-frame',scope:'assembly-unplaced',originalRectMm:null,rows:Object.freeze([] as const),old4eCombinationHeightMm:1560,old4eConstituentHeightSumMm:1610,old4eUnresolvedDifferenceMm:50};
 }
 if(g.label!=='焼成オーブン'||g.reason!=='業態の必要設備。原寸型番・設置条件を確認して制作/実装'||g.sizeBasis!=='設計仮予約寸法（製品寸法ではない）'||
  !same(g.backlogIds,['BL-024'])||!same(g.rectMm,OVEN_RECT)||!drawablePlanningGap(g,r,project,activeLevelId,status))return HOLD;
 const a=MBCO4E_REFERENCE_SOURCE,b=MBCO5E_SOURCE;
 return {...common,state:'source-arithmetic-only',scope:'oven-only',originalRectMm:OVEN_RECT,rows:Object.freeze([
  bounds('MBCO-4E',a.nominalMm,a.visualFixedReferenceMm,'existing-raw-reference',Object.freeze({left:a.leftMaintenanceMm,right:a.rightMaintenanceMm,rear:a.rearMaintenanceMm}),a.frontDoorDrawingMm,a.priceExTaxYen),
  bounds('MBCO-5E',b.nominalMm,b.oldDrawingClosedProjectionMm,'older-source-drawing-arithmetic',b.oldDrawingMaintenanceMm,b.oldDrawingFrontOpenProjectionMm,b.priceExTaxYen),
 ])};
}
