import type {SamplePlanningReferenceV1,SamplePlanningGap,StoreProject} from '../types';
import type {PlanningReferenceStatus} from './planningReservationReference';

const triple=(a:number,b:number,c:number)=>Object.freeze([a,b,c]as const);
const own=(o:object,k:string)=>Object.prototype.hasOwnProperty.call(o,k);
const same=(a:readonly unknown[]|undefined,b:readonly unknown[])=>Array.isArray(a)&&a.length===b.length&&b.every((v,i)=>a[i]===v);
const cvs='cvs-gondola-no-frame' as const,mini='mini-endcap-no-frame' as const;
export const KZ_LINK_ORIGINS=Object.freeze({
 'convenience':{scope:cvs,version:'manifest-v1-fnv32-216d5a91-8477',gaps:5,fixtures:30},
 'convenience-open-chilled-trial':{scope:cvs,version:'manifest-v1-fnv32-541cc0b7-11275',gaps:4,fixtures:39},
 'convenience-board-gondola-trial':{scope:cvs,version:'manifest-v1-fnv32-865d7740-10883',gaps:4,fixtures:33},
 'convenience-mrs060-closed-freezer-trial':{scope:cvs,version:'manifest-v1-fnv32-4ddd69f1-11961',gaps:4,fixtures:34},
 'mini-super':{scope:mini,version:'manifest-v1-fnv32-fd562651-16065',gaps:9,fixtures:60},
 'mini-super-mpr3-receiving-trial':{scope:mini,version:'manifest-v1-fnv32-dc4acaab-17037',gaps:9,fixtures:61},
 'mini-super-rcs612n-bagging-trial':{scope:mini,version:'manifest-v1-fnv32-20d2fe7c-18169',gaps:9,fixtures:63},
 'mini-super-sar-es90fu-island-trial':{scope:mini,version:'manifest-v1-fnv32-990182d5-19351',gaps:9,fixtures:65},
}as const);
type Role='body'|'linked-component';
function stock<R extends Role>(role:R,sku:string,height:1200|1650,price:number,backlogId:string){
 return Object.freeze({role,sku,backlogId,nominalMm:triple(role==='body'?926:900,876,height),heightMm:height,sourcePriceExTaxYen:price,
  sourceUrl:'https://www.store-express.com/shop/g/g'+sku+'/',standaloneSourceAllowed:role==='body',
  registration:role==='body'?'existing-reference-body':'pending-component-not-registered'});
}
/** Official black KZ double-sided net W90 family, two explicitly scoped heights.
 * W926 body and W900 linked component are catalog nominal values, not proof of
 * assembled envelope, engineering engagement, actual fixture or fit. */
export const KZ_LINK_STOCK=Object.freeze({
 '61-651-3-1':stock('body','61-651-3-1',1200,25970,'BL-001'),
 '61-651-3-4':stock('body','61-651-3-4',1650,27960,'BL-002'),
 '61-651-4-1':stock('linked-component','61-651-4-1',1200,20380,'BL-047'),
 '61-651-4-4':stock('linked-component','61-651-4-4',1650,21900,'BL-048'),
});
export const KZ_LINK_SOURCE=Object.freeze({
 maker:'ストア・エキスプレス',family:'KZ両面ネット 幅90cm ブラック',observedDate:'2026-12-26',
 priceBasis:'official-seller-listed-tax-exclusive-reference-not-estimate' as const,
 dimensionTableUrl:'https://www.store-express.com/img/goods/D2/61-651-4_d2.jpg',
 assemblyManual:'https://www.store-express.com/pdf/KZKS_assembly-instructions.pdf',assemblyManualPages:Object.freeze([3,4]as const),
 sourceDossierBlob:'04781b26d831d6bf7f0b4886202119517eb0ef30',
 netPitchMm:50,stageDepthPerSideMm:400,innerWidthMm:874,innerDepthPerSideMm:423,slitCentrePitchMm:888,
 sourceRequiresBody:true,sourceLinkCountGuideline:5,sourceLinkCountIsOnlyGuideline:true,
 sourceStructuralEvidence:'generic-KZ-double-side-net-legs-pin-upper-lower-rail-and-clip-schematics',
 exactSkuJointDrawing:null,exactClawSlotWidthMm:null,exactSheetThicknessMm:null,actualEngagementDepthMm:null,
 endcapCompatibility:null,boardCompatibility:null,mixedHeightCompatibility:null,
 excludedShelf:Object.freeze({sku:'61-27-11-6',backlogId:'BL-049',sourceMm:triple(899,405,27),priorProxyInterferenceMm:6,qualification:'mount-interference-HOLD' as const}),
});
const restrictions=Object.freeze({actualConnectedEnvelopeMm:null,actualConnectionGeometry:null,actualSeamMm:null,actualJointEngagement:null,actualLoad:null,actualStability:null,actualInstallation:null,
 actualShelfCount:null,actualHost:null,actualPosition:null,requiredUnits:null,requiredHeightMm:null,requiredLengthMm:null,physicalCertification:false as const,fulfillsDemand:false as const,admitsFixture:false as const,contributesToBudget:false as const});
export interface KzLinkArithmetic {
 readonly bodySku:string;readonly linkSku:string;readonly heightMm:1200|1650;
 readonly sourcePairScope:'same-height-exact-sku-arithmetic-only';readonly nominalBodyPlusLinkMm:readonly[number,number,number];
 readonly nominalTwoBodiesMm:readonly[number,number,number];readonly nominalWidthDifferenceMm:number;
 readonly bodySourcePriceExTaxYen:number;readonly linkSourcePriceExTaxYen:number;readonly bodyPlusLinkSourcePriceSumExTaxYen:number;
 readonly twoBodySourcePriceSumExTaxYen:number;readonly sourcePriceDifferenceExTaxYen:number;
 readonly restrictions:typeof restrictions;
}
/** Only the two exact pairs are in scope; a null return means this calculator
 * does not evidence that combination, not a universal incompatibility claim. */
export function kzLinkedPairArithmetic(bodySku:string,linkSku:string):KzLinkArithmetic|null{
 if(!own(KZ_LINK_STOCK,bodySku)||!own(KZ_LINK_STOCK,linkSku))return null;
 const b=KZ_LINK_STOCK[bodySku as keyof typeof KZ_LINK_STOCK],l=KZ_LINK_STOCK[linkSku as keyof typeof KZ_LINK_STOCK];
 if(b.role!=='body'||l.role!=='linked-component'||b.heightMm!==l.heightMm)return null;
 const width=b.nominalMm[0]+l.nominalMm[0],two=b.nominalMm[0]*2,price=b.sourcePriceExTaxYen+l.sourcePriceExTaxYen,twoPrice=b.sourcePriceExTaxYen*2;
 return Object.freeze({bodySku,linkSku,heightMm:b.heightMm,sourcePairScope:'same-height-exact-sku-arithmetic-only',nominalBodyPlusLinkMm:triple(width,876,b.heightMm),
  nominalTwoBodiesMm:triple(two,876,b.heightMm),nominalWidthDifferenceMm:width-two,bodySourcePriceExTaxYen:b.sourcePriceExTaxYen,linkSourcePriceExTaxYen:l.sourcePriceExTaxYen,
  bodyPlusLinkSourcePriceSumExTaxYen:price,twoBodySourcePriceSumExTaxYen:twoPrice,sourcePriceDifferenceExTaxYen:price-twoPrice,restrictions});
}
const HOLD=Object.freeze({state:'hold',reason:'source-or-layout-unverified'}as const);
export type KzLinkedReservationReadout=typeof HOLD|{
 readonly state:'source-arithmetic-no-frame';readonly scope:typeof cvs|typeof mini;readonly originalRectMm:null;readonly source:typeof KZ_LINK_SOURCE;readonly stocks:typeof KZ_LINK_STOCK;
 readonly rows:readonly KzLinkArithmetic[];readonly endcapRequirementResolved:false;readonly restrictions:typeof restrictions;
};
export function kzLinkedReservationComparison(r:SamplePlanningReferenceV1,g:SamplePlanningGap,project:StoreProject,status:PlanningReferenceStatus,activeLevelId:string):KzLinkedReservationReadout|null{
 const id=r.origin.sampleId;if(!own(KZ_LINK_ORIGINS,id))return null;
 const known=KZ_LINK_ORIGINS[id as keyof typeof KZ_LINK_ORIGINS],isCvs=known.scope===cvs;
 if(g.key!==(isCvs?'gondola':'endcap'))return null;
 if(r.schemaVersion!==1||r.origin.sourceKind!=='builtin-business-sample'||r.origin.sourceVersion!==known.version||r.origin.sourceLevelId!=='level_ground'||
  activeLevelId!=='level_ground'||status!=='original-layout'||project.id!=='business-sample-'+id||project.planningReference!==r||
  project.frontage!==(isCvs?12:18)||project.depth!==(isCvs?10:20)||project.ceilingHeight!==(isCvs?2.6:3.5)||
  !same(r.origin.originalFootprintMm,isCvs?[12000,10000]:[18000,20000])||r.gaps.length!==known.gaps||r.gaps.filter(x=>x.key===g.key).length!==1||!r.gaps.includes(g)||
  g.label!==(isCvs?'両面ゴンドラ・連結部材（既存片面組合せは代替参考）':'両面ゴンドラ・エンド部材')||g.priority!=='P0'||g.state!=='unplaced-reference'||
  g.reason!=='業態の必要設備。原寸型番・設置条件を確認して制作/実装'||g.sizeBasis!=='設計仮予約寸法（製品寸法ではない）'||
  g.rectMm!==undefined||g.candidateReference!==undefined||!same(g.backlogIds,['BL-001','BL-002','BL-003','BL-027']))return HOLD;
 const a=kzLinkedPairArithmetic('61-651-3-1','61-651-4-1'),b=kzLinkedPairArithmetic('61-651-3-4','61-651-4-4');
 if(!a||!b)return HOLD;
 // Mini-super endcap is a distinct unmet requirement. Rows are family source
 // arithmetic, NOT a proposed endcap, placement, or inferred reservation size.
 return {state:'source-arithmetic-no-frame',scope:known.scope,originalRectMm:null,source:KZ_LINK_SOURCE,stocks:KZ_LINK_STOCK,rows:Object.freeze([a,b]),endcapRequirementResolved:false,restrictions};
}
