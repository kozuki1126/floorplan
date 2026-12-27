import type {SamplePlanningReferenceV1,SamplePlanningGap,StoreProject} from '../types';
import {drawablePlanningGap,type PlanningReferenceStatus} from './planningReservationReference';
/** Exact named manufacturer variants; source arithmetic only, never a registry
 * preset or a transformed NKB-120 model. NKB-R variants are a different family. */
export const NKB_WIDTH_ORIGINS=Object.freeze({
 'bakery':{version:'manifest-v1-fnv32-28bd9cd3-3935',gaps:8,fixtures:8},
 'bakery-workline-width-variants':{version:'manifest-v1-fnv32-5ae6e35a-4709',gaps:8,fixtures:10},
 'bakery-tre-nb-width-trial':{version:'manifest-v1-fnv32-374b4e90-4992',gaps:8,fixtures:9},
 'bakery-nkb120-display-trial':{version:'manifest-v1-fnv32-08f85599-6026',gaps:8,fixtures:11},
 'bakery-equipment-line':{version:'manifest-v1-fnv32-fc568d88-5606',gaps:8,fixtures:13},
 'bakery-mixer-line':{version:'manifest-v1-fnv32-742880af-5929',gaps:7,fixtures:14},
 'bakery-mbk4-stand-trial':{version:'manifest-v1-fnv32-7e559eb5-6608',gaps:7,fixtures:15},
} as const);
const pair=(a:number,b:number)=>Object.freeze([a,b]as const);
const triple=(a:number,b:number,c:number)=>Object.freeze([a,b,c]as const);
const BREAD_RECTS=Object.freeze({bread1:Object.freeze([350,6500,1400,650]as const),bread2:Object.freeze([350,8700,1400,650]as const)});
type BreadKey=keyof typeof BREAD_RECTS;
export const NKB_WIDTH_SOURCE=Object.freeze({
 maker:'愛知ディスプレイ製作所',observedDate:'2026-12-26',
 url:'https://www.aichi-display.co.jp/item/nkb-mokuseiboxhitosyunou',
 family:'NKB 木製BOX陳列棚・引き戸収納・バックオープン',
 excludesRelatedFamily:'NKB-R ロールイン陳列棚',
 sourceCounterFlMm:600,sourceTrayCount:2,sourceTrayDepthMm:320,sourceTrayLipHeightMm:30,sourceTrayAdjustPitchMm:25,sourceTierLoadKg:30,
 sourceCasters:true,customSizesByConsultation:true,price:null,freight:'別途',
 variants:Object.freeze([
  Object.freeze({model:'NKB-90',nominalMm:triple(900,600,1500),sourceSlidingDoors:2,state:'source-only-not-registered' as const}),
  Object.freeze({model:'NKB-120',nominalMm:triple(1200,600,1500),sourceSlidingDoors:2,state:'existing-registered-static-reference' as const}),
  Object.freeze({model:'NKB-150',nominalMm:triple(1500,600,1500),sourceSlidingDoors:4,state:'source-only-not-registered' as const}),
 ] as const),
});
/** Distinct open, three-tray rack, existing independent candidate raw; no new model. */
export const BK93W_SOURCE=Object.freeze({
 maker:'愛知ディスプレイ製作所',model:'BK-93W',url:'https://www.aichi-display.co.jp/item/bk-93wtoreirakku900',
 nominalMm:triple(940,450,1500),trayCount:3,trayOuterMm:pair(860,400),frontRearLipMm:pair(40,90),adjustPitchMm:100,
 lowerStage:'open',casters:true,sourcePrice:null,sourceObservedDate:'2026-12-26',
 rawStatus:'raw-geometry-pass-only',visualStatus:'whole-visual-hold',registration:'not-registered',
 rawNearSha256:'4b7f6dbf5a80da7450261576f10200faf09da2dbcb6a8c0efe64f546e170d433',
 rawArchiveGit:'2ebdc092ed795981a734d494da8b9b36f9ded531',visualReviewGit:'bf6d2534b6e4e84b9e91dfc7988f85ee95a2f4a2',
 actualTrayAngle:null,actualTrayLevelsMm:null,actualCasterSweep:null,actualOccupiedEnvelope:null,
 actualLoad:null,actualCapacity:null,actualInstallation:null,
} as const);
type Bk93wComparison=Readonly<{source:typeof BK93W_SOURCE;nominalResidualMm:readonly[number,number];differenceVsNkb120Mm:readonly[number,number,number];physicalFit:'not-assessed';placement:null;fulfillsDemand:false;admitsFixture:false;contributesToBudget:false}>;
const HOLD=Object.freeze({state:'hold',reason:'source-or-layout-unverified'} as const);
const restrictions=Object.freeze({actualOccupiedEnvelope:null,actualClearance:null,actualDoorMotion:null,actualLoad:null,actualStability:null,actualInstallation:null,actualCapacity:null,actualStockWidthCustom:null,actualPrice:null});
type Variant=typeof NKB_WIDTH_SOURCE.variants[number];
type WidthRow=Variant&Readonly<{nominalResidualMm:readonly[number,number];widthVsNkb120Mm:number;nominalWidthComparison:'exceeds-frame-width'|'within-frame-width-arithmetic-only';physicalFit:'not-assessed';placement:null;price:null}>;
export type NkbWidthReservationReadout=typeof HOLD|Readonly<{
 state:'source-arithmetic-only';source:typeof NKB_WIDTH_SOURCE;originalRectMm:typeof BREAD_RECTS[BreadKey];rows:readonly WidthRow[];bk93w:Bk93wComparison;
 actualRequirements:typeof restrictions;placement:null;fulfillsDemand:false;admitsFixture:false;contributesToBudget:false;physicalCertification:false;
}>;
const same=(a:readonly unknown[]|undefined,b:readonly unknown[])=>Array.isArray(a)&&a.length===b.length&&b.every((v,i)=>a[i]===v);
const isBread=(k:string):k is BreadKey=>k==='bread1'||k==='bread2';
const authenticGap=(g:SamplePlanningGap,k:BreadKey)=>g.key===k&&g.priority==='P0'&&g.state==='unplaced-reference'&&g.label===(k==='bread1'?'パン陳列台1':'パン陳列台2')&&g.reason==='業態の必要設備。原寸型番・設置条件を確認して制作/実装'&&g.sizeBasis==='設計仮予約寸法（製品寸法ではない）'&&g.candidateReference===undefined&&same(g.backlogIds,['BL-028'])&&same(g.rectMm,BREAD_RECTS[k]);
export function nkbWidthReservationComparison(r:SamplePlanningReferenceV1,g:SamplePlanningGap,project:StoreProject,status:PlanningReferenceStatus,activeLevelId:string):NkbWidthReservationReadout|null{
 const id=r.origin.sampleId;if(!Object.prototype.hasOwnProperty.call(NKB_WIDTH_ORIGINS,id)||!isBread(g.key))return null;
 const known=NKB_WIDTH_ORIGINS[id as keyof typeof NKB_WIDTH_ORIGINS];
 if(r.schemaVersion!==1||r.origin.sourceKind!=='builtin-business-sample'||r.origin.sourceVersion!==known.version||r.origin.sourceLevelId!=='level_ground'||activeLevelId!=='level_ground'||
 status!=='original-layout'||project.id!=='business-sample-'+id||project.planningReference!==r||project.frontage!==8||project.depth!==12||project.ceilingHeight!==2.8||
 !same(r.origin.originalFootprintMm,[8000,12000])||r.gaps.length!==known.gaps||!r.gaps.includes(g)||!authenticGap(g,g.key)||!drawablePlanningGap(g,r,project,activeLevelId,status))return HOLD;
 for(const k of ['bread1','bread2']as const){const m=r.gaps.filter(x=>x.key===k);if(m.length!==1||!authenticGap(m[0]!,k))return HOLD;}
 if(r.gaps.filter(x=>x.backlogIds.includes('BL-028')).length!==2)return HOLD;
 const rect=BREAD_RECTS[g.key];const rows:readonly WidthRow[]=Object.freeze(NKB_WIDTH_SOURCE.variants.map(v=>Object.freeze({...v,
 nominalResidualMm:pair(rect[2]-v.nominalMm[0],rect[3]-v.nominalMm[1]),widthVsNkb120Mm:v.nominalMm[0]-1200,
 nominalWidthComparison:v.nominalMm[0]>rect[2]?'exceeds-frame-width' as const:'within-frame-width-arithmetic-only' as const,
 physicalFit:'not-assessed' as const,placement:null,price:null})));
 const bk93w:Bk93wComparison=Object.freeze({source:BK93W_SOURCE,nominalResidualMm:pair(rect[2]-BK93W_SOURCE.nominalMm[0],rect[3]-BK93W_SOURCE.nominalMm[1]),differenceVsNkb120Mm:triple(BK93W_SOURCE.nominalMm[0]-1200,BK93W_SOURCE.nominalMm[1]-600,BK93W_SOURCE.nominalMm[2]-1500),physicalFit:'not-assessed',placement:null,fulfillsDemand:false,admitsFixture:false,contributesToBudget:false});
 return Object.freeze({state:'source-arithmetic-only',source:NKB_WIDTH_SOURCE,originalRectMm:rect,rows,bk93w,actualRequirements:restrictions,placement:null,
 fulfillsDemand:false,admitsFixture:false,contributesToBudget:false,physicalCertification:false});
}
