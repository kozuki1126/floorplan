import type {SamplePlanningReferenceV1,SamplePlanningGap,StoreProject} from '../types';
import {drawablePlanningGap,type PlanningReferenceStatus} from './planningReservationReference';
const ORIGINS=Object.freeze({
 'apparel-smalltop-checkout':{version:'manifest-v1-fnv32-17ffd8cb-5887',scope:'smalltop-existing',ids:['BL-007']},
 'apparel-cutaway-checkout':{version:'manifest-v1-fnv32-b35c193b-6388',scope:'cutaway-existing',ids:['BL-005','BL-007']},
} as const);
const RECT=[5400,500,600,600] as const;
export const APPAREL_LG90_SOURCE=Object.freeze({
 maker:'石山製作所',sku:'LG90-60RA',url:'https://displayshowcase.net/kauntaa/tlg90counter/',
 drawing:'https://displayshowcase.net/coun038.jpg',nominalMm:Object.freeze([600,600,900] as const),
 workingDeckMm:750,deckThicknessMm:28,upperEdgeMm:900,upperEdgeIsWorktop:false,
 priceExTaxYen:125800,priceDate:'2026-12-26',
 smalltopSku:'61-830-18-1',smalltopUrl:'https://www.store-express.com/shop/g/g61-830-18-1/',
 cutawaySku:'61-830-2-1',cutawayUrl:'https://www.store-express.com/shop/g/g61-830-2-1/',
 rawNearSha256:'5af632dd93d5f24901454aa2f76b71e8a1e0080d0a6993723dbbfeba4cac6c58',
 visual:'HOLD' as const,adoption:'not-registered' as const,
});
const same=(a:readonly unknown[]|undefined,b:readonly unknown[])=>Array.isArray(a)&&a.length===b.length&&b.every((v,i)=>v===a[i]);
const HOLD=Object.freeze({state:'hold',reason:'source-or-layout-unverified'} as const);
export type ApparelLg90CheckoutReadout=typeof HOLD|{
 readonly state:'source-arithmetic-only';readonly scope:'smalltop-existing'|'cutaway-existing';readonly gapMm:typeof RECT;
 readonly residualMm:readonly [0,0];readonly widthShortfallOfOriginal1200Mm:600;
 readonly workingDeckMm:750;readonly deckThicknessMm:28;readonly upperEdgeMm:900;readonly upperEdgeIsWorktop:false;
 readonly workingDeckHeightDeltaMm:-150|0;readonly upperEdgeHeightDeltaMm:-200|0;
 readonly referencePriceExTaxYen:125800;readonly visual:'HOLD';readonly adoption:'not-registered';
 readonly position:null;readonly fulfillsDemand:false;readonly physicalCertification:false;readonly contributesToBudget:false;readonly admitsFixture:false;
};
/** Exact historic source readout; no current physical fit or fixture equivalence. */
export function apparelLg90CheckoutComparison(r:SamplePlanningReferenceV1,g:SamplePlanningGap,project:StoreProject,status:PlanningReferenceStatus,activeLevelId:string):ApparelLg90CheckoutReadout|null{
 const id=r.origin.sampleId;if(!Object.prototype.hasOwnProperty.call(ORIGINS,id)||g.key!=='cash')return null;
 const s=ORIGINS[id as keyof typeof ORIGINS];
 if(r.schemaVersion!==1||r.origin.sourceKind!=='builtin-business-sample'||r.origin.sourceVersion!==s.version||r.origin.sourceLevelId!=='level_ground'||
  activeLevelId!=='level_ground'||status!=='original-layout'||project.id!=='business-sample-'+id||r.gaps.length!==4||
  r.gaps.filter(x=>x.key===g.key).length!==1||!r.gaps.includes(g)||!same(r.origin.originalFootprintMm,[10000,12000])||
  !same(g.backlogIds,s.ids)||g.priority!=='P0'||g.state!=='unplaced-reference'||!same(g.rectMm,RECT)||!drawablePlanningGap(g,r,project,activeLevelId,status))return HOLD;
 const small=s.scope==='smalltop-existing';
 return {state:'source-arithmetic-only',scope:s.scope,gapMm:RECT,residualMm:[0,0],widthShortfallOfOriginal1200Mm:600,
 workingDeckMm:750,deckThicknessMm:28,upperEdgeMm:900,upperEdgeIsWorktop:false,workingDeckHeightDeltaMm:small?-150:0,upperEdgeHeightDeltaMm:small?-200:0,
 referencePriceExTaxYen:125800,visual:'HOLD',adoption:'not-registered',position:null,fulfillsDemand:false,physicalCertification:false,contributesToBudget:false,admitsFixture:false};
}
