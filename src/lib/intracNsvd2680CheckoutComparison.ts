import type {SamplePlanningReferenceV1,SamplePlanningGap,StoreProject} from '../types';
import {drawablePlanningGap,type PlanningReferenceStatus} from './planningReservationReference';
const ORIGINS=Object.freeze({
 'mini-super':'manifest-v1-fnv32-fd562651-16065',
 'mini-super-mpr3-receiving-trial':'manifest-v1-fnv32-dc4acaab-17037',
 'mini-super-rcs612n-bagging-trial':'manifest-v1-fnv32-20d2fe7c-18169',
 'mini-super-sar-es90fu-island-trial':'manifest-v1-fnv32-990182d5-19351',
} as const);
const RECT=[500,14000,2800,800] as const;
const MAIN=[2680,575,870] as const;
const DRAWING=[2680,1150,870] as const;
export const INTRAC_NSVD2680_SOURCE=Object.freeze({
 maker:'INTRAC',sku:'QUADRA NSVD 2680 R',url:'https://www.intrac.it/en/checkout-counters/quadra',
 drawing:'https://www.intrac.it/hubfs/assets/documents_low/brochure/LIN_QUADRA_34905004EN.pdf#page=8',
 features:'https://www.intrac.it/hubfs/assets/documents_low/brochure/LIN_QUADRA_34905004EN.pdf#page=3',
 mainMm:MAIN,drawingReferenceOccupiedMm:DRAWING,additionalShelfDepthMm:575,
 modulesN_S_VMm:Object.freeze([1305,350,1025] as const),
 rawNearSha256:'bd9200e9c29d9bcebfe823e5eff13ffc519088b4f520f53fefc6d989f7cb972f',
 sourceDossierBlob:'90b06a73d5ab22c82e21808919415a84cecf98ea',actualInstalledEnvelope:null,priceExTaxYen:null,
 visual:'HOLD' as const,adoption:'not-registered' as const,
});
const same=(a:readonly unknown[]|undefined,b:readonly unknown[])=>Array.isArray(a)&&a.length===b.length&&b.every((v,i)=>v===a[i]);
const HOLD=Object.freeze({state:'hold',reason:'source-or-layout-unverified'} as const);
export type IntracNsvd2680Readout=typeof HOLD|{
 readonly state:'source-arithmetic-only';readonly gapMm:typeof RECT;readonly mainMm:typeof MAIN;readonly drawingReferenceOccupiedMm:typeof DRAWING;
 readonly mainOnlyResidualMm:readonly [120,225];readonly drawingResidualMm:readonly [120,-350];readonly drawingDepthShortageMm:350;
 readonly additionalShelfDepthMm:575;readonly modulesN_S_VMm:readonly [1305,350,1025];
 readonly visual:'HOLD';readonly adoption:'not-registered';readonly actualInstalledEnvelope:null;readonly referencePriceExTaxYen:null;
 readonly position:null;readonly fulfillsDemand:false;readonly physicalCertification:false;readonly contributesToBudget:false;readonly admitsFixture:false;
};
/** A source-bound dimensional comparison only. Never infer usable clearance or installation. */
export function intracNsvd2680CheckoutComparison(r:SamplePlanningReferenceV1,g:SamplePlanningGap,project:StoreProject,status:PlanningReferenceStatus,activeLevelId:string):IntracNsvd2680Readout|null{
 const id=r.origin.sampleId;if(!Object.prototype.hasOwnProperty.call(ORIGINS,id)||g.key!=='checkout')return null;
 const version=ORIGINS[id as keyof typeof ORIGINS];
 if(r.schemaVersion!==1||r.origin.sourceKind!=='builtin-business-sample'||r.origin.sourceVersion!==version||r.origin.sourceLevelId!=='level_ground'||
  activeLevelId!=='level_ground'||status!=='original-layout'||project.id!=='business-sample-'+id||project.planningReference!==r||r.gaps.length!==9||
  r.gaps.filter(x=>x.key===g.key).length!==1||!r.gaps.includes(g)||!same(r.origin.originalFootprintMm,[18000,20000])||
  !same(g.backlogIds,['BL-005','BL-029'])||g.label!=='コンベヤーレジ'||g.priority!=='P0'||g.state!=='unplaced-reference'||!same(g.rectMm,RECT)||
  g.sizeBasis!=='設計仮予約寸法（製品寸法ではない）'||!drawablePlanningGap(g,r,project,activeLevelId,status))return HOLD;
 return {state:'source-arithmetic-only',gapMm:RECT,mainMm:MAIN,drawingReferenceOccupiedMm:DRAWING,
  mainOnlyResidualMm:[120,225],drawingResidualMm:[120,-350],drawingDepthShortageMm:350,additionalShelfDepthMm:575,
  modulesN_S_VMm:[1305,350,1025],visual:'HOLD',adoption:'not-registered',actualInstalledEnvelope:null,referencePriceExTaxYen:null,
  position:null,fulfillsDemand:false,physicalCertification:false,contributesToBudget:false,admitsFixture:false};
}
