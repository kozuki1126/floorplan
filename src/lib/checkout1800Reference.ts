// These exact built-in manifest source identities are immutable comparisons, not approvals.
const GROUPS = {
 "conveyor": {
  "scope": "secondary",
  "footprint": [
   18000,
   20000
  ],
  "ceiling": 3500,
  "rect": [
   500,
   14000,
   2800,
   800
  ],
  "backlog": [
   "BL-005",
   "BL-029"
  ],
  "key": "checkout",
  "label": "コンベヤーレジ",
  "reason": "業態の必要設備。原寸型番・設置条件を確認して制作/実装",
  "sizeBasis": "設計仮予約寸法（製品寸法ではない）"
 },
 "apparelResidual": {
  "scope": "negative",
  "footprint": [
   10000,
   12000
  ],
  "ceiling": 2800,
  "rect": [
   5400,
   500,
   600,
   600
  ],
  "backlog": [
   "BL-005",
   "BL-007"
  ],
  "key": "cash",
  "label": "会計カウンター残余／BL005未配置・BL007機能条件未確認",
  "reason": "BL007原寸参考配置のみ。BL005は未配置、BL007機能・施工・支持・開閉条件は未確認。残余不足に対し別候補を検討、元需要の充足判定ではない。",
  "sizeBasis": "元仮予約1800×600の原寸配置後残余600×600（製品寸法ではない）"
 },
 "bakery": {
  "scope": "direct",
  "footprint": [
   8000,
   12000
  ],
  "ceiling": 2800,
  "rect": [
   350,
   5200,
   3500,
   650
  ],
  "backlog": [
   "BL-005"
  ],
  "key": "counter",
  "label": "販売カウンター",
  "reason": "業態の必要設備。原寸型番・設置条件を確認して制作/実装",
  "sizeBasis": "設計仮予約寸法（製品寸法ではない）"
 },
 "ramen": {
  "scope": "direct",
  "footprint": [
   7000,
   11000
  ],
  "ceiling": 2700,
  "rect": [
   300,
   3000,
   3300,
   600
  ],
  "backlog": [
   "BL-005",
   "BL-006"
  ],
  "key": "counter",
  "label": "提供カウンター",
  "reason": "業態の必要設備。原寸型番・設置条件を確認して制作/実装",
  "sizeBasis": "設計仮予約寸法（製品寸法ではない）"
 },
 "cafe": {
  "scope": "direct",
  "footprint": [
   8000,
   11000
  ],
  "ceiling": 2600,
  "rect": [
   300,
   2600,
   3600,
   650
  ],
  "backlog": [
   "BL-005",
   "BL-006"
  ],
  "key": "counter",
  "label": "提供・会計カウンター",
  "reason": "業態の必要設備。原寸型番・設置条件を確認して制作/実装",
  "sizeBasis": "設計仮予約寸法（製品寸法ではない）"
 },
 "convenience": {
  "scope": "negative",
  "footprint": [
   12000,
   10000
  ],
  "ceiling": 2600,
  "rect": [
   300,
   7750,
   1700,
   650
  ],
  "backlog": [
   "BL-005",
   "BL-006"
  ],
  "key": "cash",
  "label": "レジカウンター",
  "reason": "業態の必要設備。原寸型番・設置条件を確認して制作/実装",
  "sizeBasis": "設計仮予約寸法（製品寸法ではない）"
 },
 "apparel": {
  "scope": "direct",
  "footprint": [
   10000,
   12000
  ],
  "ceiling": 2800,
  "rect": [
   4200,
   500,
   1800,
   600
  ],
  "backlog": [
   "BL-005",
   "BL-007"
  ],
  "key": "cash",
  "label": "会計カウンター",
  "reason": "業態の必要設備。原寸型番・設置条件を確認して制作/実装",
  "sizeBasis": "設計仮予約寸法（製品寸法ではない）"
 },
 "bakeryResidual": {
  "scope": "negative",
  "footprint": [
   8000,
   12000
  ],
  "ceiling": 2800,
  "rect": [
   2850,
   5200,
   1000,
   650
  ],
  "backlog": [
   "BL-005",
   "BL-006"
  ],
  "key": "counter",
  "label": "販売カウンター残余幅1000mm・隙間100mm",
  "reason": "元幅3500に既製品1200×2配置、100mm隙間と残余1000mm。特注調整は別設計。",
  "sizeBasis": "設計仮予約寸法（製品寸法ではない）"
 }
} as const;
export const CHECKOUT_1800_ORIGINS = {
 "mini-super-sar-es90fu-island-trial": {
  "revision": "manifest-v1-fnv32-990182d5-19351",
  "group": "conveyor",
  "gapCount": 9
 },
 "mini-super-rcs612n-bagging-trial": {
  "revision": "manifest-v1-fnv32-20d2fe7c-18169",
  "group": "conveyor",
  "gapCount": 9
 },
 "apparel-cutaway-checkout": {
  "revision": "manifest-v1-fnv32-b35c193b-6388",
  "group": "apparelResidual",
  "gapCount": 4
 },
 "bakery-nkb120-display-trial": {
  "revision": "manifest-v1-fnv32-08f85599-6026",
  "group": "bakery",
  "gapCount": 8
 },
 "ramen-vtb20-estimated-ticket-trial": {
  "revision": "manifest-v1-fnv32-d92f4d38-10800",
  "group": "ramen",
  "gapCount": 5
 },
 "mini-super-mpr3-receiving-trial": {
  "revision": "manifest-v1-fnv32-dc4acaab-17037",
  "group": "conveyor",
  "gapCount": 9
 },
 "cafe-compact": {
  "revision": "manifest-v1-fnv32-1b53ee6e-7531",
  "group": "cafe",
  "gapCount": 6
 },
 "ramen-quick": {
  "revision": "manifest-v1-fnv32-e07a92d1-6258",
  "group": "ramen",
  "gapCount": 5
 },
 "bakery": {
  "revision": "manifest-v1-fnv32-28bd9cd3-3935",
  "group": "bakery",
  "gapCount": 8
 },
 "convenience": {
  "revision": "manifest-v1-fnv32-216d5a91-8477",
  "group": "convenience",
  "gapCount": 5
 },
 "apparel": {
  "revision": "manifest-v1-fnv32-e10785dc-5197",
  "group": "apparel",
  "gapCount": 4
 },
 "mini-super": {
  "revision": "manifest-v1-fnv32-fd562651-16065",
  "group": "conveyor",
  "gapCount": 9
 },
 "cafe-espresso": {
  "revision": "manifest-v1-fnv32-7514dca2-7708",
  "group": "cafe",
  "gapCount": 4
 },
 "bakery-workline-width-variants": {
  "revision": "manifest-v1-fnv32-5ae6e35a-4709",
  "group": "bakery",
  "gapCount": 8
 },
 "bakery-mixer-line": {
  "revision": "manifest-v1-fnv32-742880af-5929",
  "group": "bakeryResidual",
  "gapCount": 7
 },
 "ramen-fryer-extension": {
  "revision": "manifest-v1-fnv32-67a38de0-6947",
  "group": "ramen",
  "gapCount": 5
 },
 "ramen-bs096-width-trial": {
  "revision": "manifest-v1-fnv32-13877d85-7893",
  "group": "ramen",
  "gapCount": 5
 },
 "convenience-open-chilled-trial": {
  "revision": "manifest-v1-fnv32-541cc0b7-11275",
  "group": "convenience",
  "gapCount": 4
 },
 "convenience-board-gondola-trial": {
  "revision": "manifest-v1-fnv32-865d7740-10883",
  "group": "convenience",
  "gapCount": 4
 },
 "bakery-tre-nb-width-trial": {
  "revision": "manifest-v1-fnv32-374b4e90-4992",
  "group": "bakery",
  "gapCount": 8
 },
 "ramen-hr120bt-cold-access-trial": {
  "revision": "manifest-v1-fnv32-c1fb556d-7864",
  "group": "ramen",
  "gapCount": 5
 },
 "ramen-mrycl06-fixed-trial": {
  "revision": "manifest-v1-fnv32-9cbbdac5-8532",
  "group": "ramen",
  "gapCount": 5
 },
 "convenience-mrs060-closed-freezer-trial": {
  "revision": "manifest-v1-fnv32-4ddd69f1-11961",
  "group": "convenience",
  "gapCount": 4
 },
 "ramen-mihl10-reference-trial": {
  "revision": "manifest-v1-fnv32-f38ee6fe-9520",
  "group": "ramen",
  "gapCount": 5
 },
 "bakery-mbk4-stand-trial": {
  "revision": "manifest-v1-fnv32-7e559eb5-6608",
  "group": "bakeryResidual",
  "gapCount": 7
 },
 "bakery-equipment-line": {
  "revision": "manifest-v1-fnv32-fc568d88-5606",
  "group": "bakeryResidual",
  "gapCount": 8
 }
} as const;
import type {FloorplanDocument} from '../types';
import {drawablePlanningGap,planningReferenceStatus} from './planningReservationReference';

export const CHECKOUT_1800_STOCK=Object.freeze({
 maker:'ストア・エキスプレス',sku:'61-830-21-2',
 assetId:'storeexpress-61-830-21-2-white-smalltop-three-shelf-h1100-reference',
 nominalMm:Object.freeze([1800,600,1100] as const),
 closedModelMm:Object.freeze([1800,600,1100] as const),
 sourceStaffWorktopFlMm:null,modelStaffWorktopFlMm:900,sourceSmalltopDepthMm:200,
 sourceLeftBayMm:Object.freeze([1156,579,648] as const),
 sourceRightBayMm:Object.freeze([568,579,648] as const),
 shelfCount:Object.freeze([2,1] as const),closedDrawerCount:3,rightLockCount:1,
 sourcePriceExTaxYen:145000,priceObservedOn:'2026-12-26',
 sourceUrl:'https://www.store-express.com/shop/g/g61-830-21-2/',
 sourceDossierGit:'255f97f113a0edb949bc837c608742f2e8830e93',
 rawProofGit:'7f6df12d29cc8dfd9c7680699c690bdcf44dee2b',
 studioProofGit:'7d5842e8457a7510fa4ca890ad03378a3e2a8d76',
 orthographicProofGit:'207051c2cbbd87c549cc2adf8de94ff93494dd1a',
 nearSha256:'744e4c18dcbe837727c37bf06e54f55d1cfdc86b738406922e4c093929f5d7eb',
 visualState:'HOLD',actualMaximumEnvelope:null,physicalFit:'not-assessed',
 installation:'not-assessed',load:'not-assessed',operation:'not-assessed',
 registered:false,fulfillsDemand:false,placement:null,contributesToBudget:false,
} as const);
export const CHECKOUT_1800_HYPOTHETICAL_BOX=Object.freeze({
 boxMm:Object.freeze([900,500,250] as const),
 leftDifferenceMm:Object.freeze([256,79,398] as const),
 rightDifferenceMm:Object.freeze([-332,79,398] as const),
 insertion:'not-assessed',shelfClearance:'not-assessed',placement:null,
} as const);
const HOLD=Object.freeze({state:'hold',reason:'source-or-layout-unverified'} as const);
type OriginId=keyof typeof CHECKOUT_1800_ORIGINS;
export type Checkout1800ReferenceReadout=typeof HOLD|{
 readonly state:'source-arithmetic-only';
 readonly sampleId:OriginId;readonly scope:'direct'|'secondary'|'negative';
 readonly gapLabel:string;readonly reservationMm:readonly [number,number];
 readonly differenceMm:readonly [number,number];readonly hypotheticalCafeTwoWidthDifferenceMm:0|null;
 readonly stock:typeof CHECKOUT_1800_STOCK;readonly box:typeof CHECKOUT_1800_HYPOTHETICAL_BOX;
 readonly placement:null;readonly fulfillsDemand:false;readonly admitsFixture:false;readonly contributesToBudget:false;
};
const same=(a:readonly unknown[]|undefined,b:readonly unknown[])=>Array.isArray(a)&&a.length===b.length&&b.every((v,i)=>a[i]===v);
/** No authored rectangle, placement, SKU registry, quantity or estimate changes. */
export function checkout1800Reference(doc:Readonly<FloorplanDocument>,levelId:string):Checkout1800ReferenceReadout|null{
 const ref=doc.project.planningReference;if(!ref)return null;
 const id=ref.origin.sampleId;if(!Object.prototype.hasOwnProperty.call(CHECKOUT_1800_ORIGINS,id))return null;
 const known=CHECKOUT_1800_ORIGINS[id as OriginId];const g=GROUPS[known.group];const p=doc.project;const status=planningReferenceStatus(doc);
 const matches=ref.gaps.filter(x=>x.key===g.key);const gap=matches[0];
 if(ref.schemaVersion!==1||ref.origin.sourceKind!=='builtin-business-sample'||ref.origin.sourceVersion!==known.revision||
  ref.origin.sourceLevelId!=='level_ground'||levelId!=='level_ground'||status!=='original-layout'||
  p.id!=='business-sample-'+id||p.frontage!==g.footprint[0]/1000||p.depth!==g.footprint[1]/1000||p.ceilingHeight!==g.ceiling/1000||
  !same(ref.origin.originalFootprintMm,g.footprint)||ref.gaps.length!==known.gapCount||matches.length!==1||
  gap.label!==g.label||gap.priority!=='P0'||gap.state!=='unplaced-reference'||gap.reason!==g.reason||gap.sizeBasis!==g.sizeBasis||
  gap.candidateReference!==undefined||!same(gap.backlogIds,g.backlog)||!same(gap.rectMm,g.rect)||
  !drawablePlanningGap(gap,ref,p,levelId,status))return HOLD;
 return {state:'source-arithmetic-only',sampleId:id as OriginId,scope:g.scope,gapLabel:g.label,
  reservationMm:[g.rect[2],g.rect[3]],differenceMm:[g.rect[2]-1800,g.rect[3]-600],
  hypotheticalCafeTwoWidthDifferenceMm:known.group==='cafe'?0:null,
  stock:CHECKOUT_1800_STOCK,box:CHECKOUT_1800_HYPOTHETICAL_BOX,
  placement:null,fulfillsDemand:false,admitsFixture:false,contributesToBudget:false};
}
