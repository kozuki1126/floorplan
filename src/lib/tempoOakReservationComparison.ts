import type {SamplePlanningReferenceV1,SamplePlanningGap,StoreProject} from '../types';
import {drawablePlanningGap,type PlanningReferenceStatus} from './planningReservationReference';
/** Frozen imported 19 distinct (sampleId,key) reference rows. FNV is scope, not signature. */
export const TEMPO_ORIGINS=Object.freeze({
  "apparel-cutaway-checkout": {
    "scope": "apparel",
    "version": "manifest-v1-fnv32-b35c193b-6388",
    "gaps": 4,
    "footprint": [
      10000,
      12000
    ],
    "ceiling": 2800,
    "key": "cash",
    "label": "会計カウンター残余／BL005未配置・BL007機能条件未確認",
    "reason": "BL007原寸参考配置のみ。BL005は未配置、BL007機能・施工・支持・開閉条件は未確認。残余不足に対し別候補を検討、元需要の充足判定ではない。",
    "sizeBasis": "元仮予約1800×600の原寸配置後残余600×600（製品寸法ではない）",
    "ids": [
      "BL-005",
      "BL-007"
    ]
  },
  "bakery-nkb120-display-trial": {
    "scope": "bakery",
    "version": "manifest-v1-fnv32-08f85599-6026",
    "gaps": 8,
    "footprint": [
      8000,
      12000
    ],
    "ceiling": 2800,
    "key": "counter",
    "label": "販売カウンター",
    "reason": "業態の必要設備。原寸型番・設置条件を確認して制作/実装",
    "sizeBasis": "設計仮予約寸法（製品寸法ではない）",
    "ids": [
      "BL-005"
    ]
  },
  "ramen-vtb20-estimated-ticket-trial": {
    "scope": "ramen",
    "version": "manifest-v1-fnv32-d92f4d38-10800",
    "gaps": 5,
    "footprint": [
      7000,
      11000
    ],
    "ceiling": 2700,
    "key": "counter",
    "label": "提供カウンター",
    "reason": "業態の必要設備。原寸型番・設置条件を確認して制作/実装",
    "sizeBasis": "設計仮予約寸法（製品寸法ではない）",
    "ids": [
      "BL-005",
      "BL-006"
    ]
  },
  "cafe-compact": {
    "scope": "cafe",
    "version": "manifest-v1-fnv32-1b53ee6e-7531",
    "gaps": 6,
    "footprint": [
      8000,
      11000
    ],
    "ceiling": 2600,
    "key": "counter",
    "label": "提供・会計カウンター",
    "reason": "業態の必要設備。原寸型番・設置条件を確認して制作/実装",
    "sizeBasis": "設計仮予約寸法（製品寸法ではない）",
    "ids": [
      "BL-005",
      "BL-006"
    ]
  },
  "ramen-quick": {
    "scope": "ramen",
    "version": "manifest-v1-fnv32-e07a92d1-6258",
    "gaps": 5,
    "footprint": [
      7000,
      11000
    ],
    "ceiling": 2700,
    "key": "counter",
    "label": "提供カウンター",
    "reason": "業態の必要設備。原寸型番・設置条件を確認して制作/実装",
    "sizeBasis": "設計仮予約寸法（製品寸法ではない）",
    "ids": [
      "BL-005",
      "BL-006"
    ]
  },
  "bakery": {
    "scope": "bakery",
    "version": "manifest-v1-fnv32-28bd9cd3-3935",
    "gaps": 8,
    "footprint": [
      8000,
      12000
    ],
    "ceiling": 2800,
    "key": "counter",
    "label": "販売カウンター",
    "reason": "業態の必要設備。原寸型番・設置条件を確認して制作/実装",
    "sizeBasis": "設計仮予約寸法（製品寸法ではない）",
    "ids": [
      "BL-005"
    ]
  },
  "convenience": {
    "scope": "cvs",
    "version": "manifest-v1-fnv32-216d5a91-8477",
    "gaps": 5,
    "footprint": [
      12000,
      10000
    ],
    "ceiling": 2600,
    "key": "cash",
    "label": "レジカウンター",
    "reason": "業態の必要設備。原寸型番・設置条件を確認して制作/実装",
    "sizeBasis": "設計仮予約寸法（製品寸法ではない）",
    "ids": [
      "BL-005",
      "BL-006"
    ]
  },
  "cafe-espresso": {
    "scope": "cafe",
    "version": "manifest-v1-fnv32-7514dca2-7708",
    "gaps": 4,
    "footprint": [
      8000,
      11000
    ],
    "ceiling": 2600,
    "key": "counter",
    "label": "提供・会計カウンター",
    "reason": "業態の必要設備。原寸型番・設置条件を確認して制作/実装",
    "sizeBasis": "設計仮予約寸法（製品寸法ではない）",
    "ids": [
      "BL-005",
      "BL-006"
    ]
  },
  "bakery-workline-width-variants": {
    "scope": "bakery",
    "version": "manifest-v1-fnv32-5ae6e35a-4709",
    "gaps": 8,
    "footprint": [
      8000,
      12000
    ],
    "ceiling": 2800,
    "key": "counter",
    "label": "販売カウンター",
    "reason": "業態の必要設備。原寸型番・設置条件を確認して制作/実装",
    "sizeBasis": "設計仮予約寸法（製品寸法ではない）",
    "ids": [
      "BL-005"
    ]
  },
  "ramen-fryer-extension": {
    "scope": "ramen",
    "version": "manifest-v1-fnv32-67a38de0-6947",
    "gaps": 5,
    "footprint": [
      7000,
      11000
    ],
    "ceiling": 2700,
    "key": "counter",
    "label": "提供カウンター",
    "reason": "業態の必要設備。原寸型番・設置条件を確認して制作/実装",
    "sizeBasis": "設計仮予約寸法（製品寸法ではない）",
    "ids": [
      "BL-005",
      "BL-006"
    ]
  },
  "apparel-smalltop-checkout": {
    "scope": "apparel",
    "version": "manifest-v1-fnv32-17ffd8cb-5887",
    "gaps": 4,
    "footprint": [
      10000,
      12000
    ],
    "ceiling": 2800,
    "key": "cash",
    "label": "会計カウンター残余／BL007別要件",
    "reason": "BL005参考配置済。BL007独立の製品適合・占有、施工・荷重条件は未確認。残余不足なら別候補必要。",
    "sizeBasis": "元仮予約1800×600の原寸配置後残余600×600（製品寸法ではない）",
    "ids": [
      "BL-007"
    ]
  },
  "ramen-bs096-width-trial": {
    "scope": "ramen",
    "version": "manifest-v1-fnv32-13877d85-7893",
    "gaps": 5,
    "footprint": [
      7000,
      11000
    ],
    "ceiling": 2700,
    "key": "counter",
    "label": "提供カウンター",
    "reason": "業態の必要設備。原寸型番・設置条件を確認して制作/実装",
    "sizeBasis": "設計仮予約寸法（製品寸法ではない）",
    "ids": [
      "BL-005",
      "BL-006"
    ]
  },
  "convenience-open-chilled-trial": {
    "scope": "cvs",
    "version": "manifest-v1-fnv32-541cc0b7-11275",
    "gaps": 4,
    "footprint": [
      12000,
      10000
    ],
    "ceiling": 2600,
    "key": "cash",
    "label": "レジカウンター",
    "reason": "業態の必要設備。原寸型番・設置条件を確認して制作/実装",
    "sizeBasis": "設計仮予約寸法（製品寸法ではない）",
    "ids": [
      "BL-005",
      "BL-006"
    ]
  },
  "convenience-board-gondola-trial": {
    "scope": "cvs",
    "version": "manifest-v1-fnv32-865d7740-10883",
    "gaps": 4,
    "footprint": [
      12000,
      10000
    ],
    "ceiling": 2600,
    "key": "cash",
    "label": "レジカウンター",
    "reason": "業態の必要設備。原寸型番・設置条件を確認して制作/実装",
    "sizeBasis": "設計仮予約寸法（製品寸法ではない）",
    "ids": [
      "BL-005",
      "BL-006"
    ]
  },
  "bakery-tre-nb-width-trial": {
    "scope": "bakery",
    "version": "manifest-v1-fnv32-374b4e90-4992",
    "gaps": 8,
    "footprint": [
      8000,
      12000
    ],
    "ceiling": 2800,
    "key": "counter",
    "label": "販売カウンター",
    "reason": "業態の必要設備。原寸型番・設置条件を確認して制作/実装",
    "sizeBasis": "設計仮予約寸法（製品寸法ではない）",
    "ids": [
      "BL-005"
    ]
  },
  "ramen-hr120bt-cold-access-trial": {
    "scope": "ramen",
    "version": "manifest-v1-fnv32-c1fb556d-7864",
    "gaps": 5,
    "footprint": [
      7000,
      11000
    ],
    "ceiling": 2700,
    "key": "counter",
    "label": "提供カウンター",
    "reason": "業態の必要設備。原寸型番・設置条件を確認して制作/実装",
    "sizeBasis": "設計仮予約寸法（製品寸法ではない）",
    "ids": [
      "BL-005",
      "BL-006"
    ]
  },
  "ramen-mrycl06-fixed-trial": {
    "scope": "ramen",
    "version": "manifest-v1-fnv32-9cbbdac5-8532",
    "gaps": 5,
    "footprint": [
      7000,
      11000
    ],
    "ceiling": 2700,
    "key": "counter",
    "label": "提供カウンター",
    "reason": "業態の必要設備。原寸型番・設置条件を確認して制作/実装",
    "sizeBasis": "設計仮予約寸法（製品寸法ではない）",
    "ids": [
      "BL-005",
      "BL-006"
    ]
  },
  "convenience-mrs060-closed-freezer-trial": {
    "scope": "cvs",
    "version": "manifest-v1-fnv32-4ddd69f1-11961",
    "gaps": 4,
    "footprint": [
      12000,
      10000
    ],
    "ceiling": 2600,
    "key": "cash",
    "label": "レジカウンター",
    "reason": "業態の必要設備。原寸型番・設置条件を確認して制作/実装",
    "sizeBasis": "設計仮予約寸法（製品寸法ではない）",
    "ids": [
      "BL-005",
      "BL-006"
    ]
  },
  "ramen-mihl10-reference-trial": {
    "scope": "ramen",
    "version": "manifest-v1-fnv32-f38ee6fe-9520",
    "gaps": 5,
    "footprint": [
      7000,
      11000
    ],
    "ceiling": 2700,
    "key": "counter",
    "label": "提供カウンター",
    "reason": "業態の必要設備。原寸型番・設置条件を確認して制作/実装",
    "sizeBasis": "設計仮予約寸法（製品寸法ではない）",
    "ids": [
      "BL-005",
      "BL-006"
    ]
  }
} as const);
type Scope=typeof TEMPO_ORIGINS[keyof typeof TEMPO_ORIGINS]['scope'];
type Sku='RFTRC-60OA'|'RFTRC-11OA';
const stock=(sku:Sku,w:600|1100,price:number,drawing:string,rawBlob:string,nearSha256:string,studioBlob:string)=>Object.freeze({
 sku,manufacturer:'アール・エフ・ヤマカワ',finish:'オークB',bodyMm:Object.freeze([w,500,1000] as const),
 occupiedClosedMm:Object.freeze([w,618,1000] as const),staffDeckMm:832,upperSmalltopMm:1000,smalltopDepthMm:150,bagShelfMm:Object.freeze([400,120,720] as const),
 priceIncTaxYen:price,priceBasis:'manufacturer-direct-listed-tax-included-not-estimate' as const,priceObservedOn:'2026-12-26',
 productUrl:'https://www.rf-yamakawa.co.jp/products/'+sku.toLowerCase()+'/',drawingUrl:'https://www.rf-yamakawa.co.jp/Drawings/'+drawing+'.png',
 priceUrl:(sku==='RFTRC-60OA'?'https://www.rf-y-shop.com/c/counter/high-counter/':'https://www.rf-y-shop.com/c/counter/tempo/tempo-high-counter/')+sku.toLowerCase(),
 modelState:'raw-dimensions-pass-only' as const,visualState:'HOLD' as const,registered:false as const,rawBlob,nearSha256,studioBlob,
});
export const TEMPO_STOCK=Object.freeze({
 'RFTRC-60OA':stock('RFTRC-60OA',600,32890,'RFTRC-6061','1585bf85799c1c9dd506204050b9d04a504358c8','849c6fdf006a0237ee16e7045f0e2f7775a5ef435e136e56539c91a95f2d5b19','7b1652f4c9fcf3a6b0795011b73071350e40e541'),
 'RFTRC-11OA':stock('RFTRC-11OA',1100,50490,'RFTRC-1161','daa9c68081ccdc3935ef720bfacfc68fd094a95c','3cbb16c33022a91abdf090ae773d597da3e63b27504e1147d0a2000483968ac7','d5d77e9d34035555f8160bd0d79c976d5946d813'),
});
const RECT=Object.freeze({
 apparel:[5400,500,600,600],cvs:[300,7750,1700,650],cafe:[300,2600,3600,650],ramen:[300,3000,3300,600],bakery:[350,5200,3500,650]
} as const);
const RECIPES=Object.freeze({
 apparel:['RFTRC-60OA'],cvs:['RFTRC-11OA','RFTRC-60OA'],cafe:['RFTRC-11OA','RFTRC-11OA','RFTRC-11OA'],
 ramen:['RFTRC-11OA','RFTRC-11OA','RFTRC-11OA'],bakery:['RFTRC-11OA','RFTRC-11OA','RFTRC-11OA'],
} as const);
const same=(a:readonly unknown[]|undefined,b:readonly unknown[])=>Array.isArray(a)&&a.length===b.length&&b.every((v,i)=>v===a[i]);
const HOLD=Object.freeze({state:'hold',reason:'source-or-layout-unverified'} as const);
function arithmetic(scope:Scope){
 const r=RECT[scope],skus=RECIPES[scope],parts=skus.map(k=>TEMPO_STOCK[k]);
 const w=parts.reduce((sum,p)=>sum+p.bodyMm[0],0),bodyDepth=Math.max(...parts.map(p=>p.bodyMm[1])),closedDepth=Math.max(...parts.map(p=>p.occupiedClosedMm[1]));
 const jointCount=parts.length-1,jointTotal=jointCount*10;
 return Object.freeze({
  scope,gapMm:r,skus,hypotheticalCount:parts.length,bodyMm:[w,bodyDepth,1000] as const,occupiedClosedMm:[w,closedDepth,1000] as const,
  bodyResidualMm:[r[2]-w,r[3]-bodyDepth] as const,occupiedClosedResidualMm:[r[2]-w,r[3]-closedDepth] as const,
  hypotheticalJointEachMm:10 as const,hypotheticalJointCount:jointCount,hypotheticalJointTotalMm:jointTotal,
  residualWidthWithHypotheticalJointMm:r[2]-w-jointTotal,
  separateDirectListedPriceIncTaxYen:parts.reduce((sum,p)=>sum+p.priceIncTaxYen,0),
  priceBasis:'manufacturer-direct-listed-tax-included-not-estimate' as const,staffDeckMm:832 as const,upperSmalltopMm:1000 as const,
  currentPlacement:null,actualQuantity:null,actualJointMm:null,interconnection:'not-assessed' as const,physicalFit:'not-assessed' as const,
  fulfillsDemand:false as const,admitsFixture:false as const,contributesToBudget:false as const,physicalCertification:false as const,
 });
}
export type TempoOakReservationReadout=typeof HOLD|({readonly state:'source-arithmetic-only';readonly visualState:'HOLD';readonly registration:'not-registered'}&ReturnType<typeof arithmetic>);
export function tempoOakReservationComparison(r:SamplePlanningReferenceV1,g:SamplePlanningGap,p:StoreProject,status:PlanningReferenceStatus,activeLevelId:string):TempoOakReservationReadout|null{
 const id=r.origin.sampleId;if(!Object.prototype.hasOwnProperty.call(TEMPO_ORIGINS,id))return null;
 const o=TEMPO_ORIGINS[id as keyof typeof TEMPO_ORIGINS];
 if(g.key!==o.key)return null;
 if(r.schemaVersion!==1||r.origin.sourceKind!=='builtin-business-sample'||r.origin.sourceVersion!==o.version||
  r.origin.sourceLevelId!=='level_ground'||activeLevelId!=='level_ground'||status!=='original-layout'||
  p.id!=='business-sample-'+id||p.frontage!==o.footprint[0]/1000||p.depth!==o.footprint[1]/1000||p.ceilingHeight!==o.ceiling/1000||
  !same(r.origin.originalFootprintMm,o.footprint)||r.gaps.length!==o.gaps||r.gaps.filter(x=>x.key===g.key).length!==1||!r.gaps.includes(g)||
  g.priority!=='P0'||g.state!=='unplaced-reference'||g.label!==o.label||g.reason!==o.reason||g.sizeBasis!==o.sizeBasis||
  g.candidateReference!==undefined||!same(g.backlogIds,o.ids)||!same(g.rectMm,RECT[o.scope])||
  !drawablePlanningGap(g,r,p,activeLevelId,status))return HOLD;
 return {state:'source-arithmetic-only',visualState:'HOLD',registration:'not-registered',...arithmetic(o.scope)};
}
