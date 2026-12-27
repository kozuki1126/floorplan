import type {FloorplanDocument,SamplePlanningGap} from '../types';
import {drawablePlanningGap,planningReferenceStatus} from './planningReservationReference';

/** Read-only source comparison. No asset preset, fixture, support or price admission. */
const POLICY=Object.freeze({visual:'HOLD',adoption:'not-registered',placement:null,physicalCertification:false,fulfillsDemand:false,admitsFixture:false,contributesToBudget:false} as const);
const ORIGINS=Object.freeze({
 'cafe-compact':{version:'manifest-v1-fnv32-1b53ee6e-7531',gaps:6,footprint:[8000,11000],rect:[300,2600,3600,650]},
 'cafe-espresso':{version:'manifest-v1-fnv32-7514dca2-7708',gaps:4,footprint:[8000,11000],rect:[300,2600,3600,650]},
 'fictional-cafe-morning-light':{version:'manifest-v1-fnv32-8602cdf4-9344',gaps:4,footprint:[9000,11500],rect:[300,3400,3600,650]},
} as const);
export const DELUXE900_REFERENCE=Object.freeze({
 seller:'ビューティガレージ',sku:'119889',model:'DELUXE-900',finishOption:'JC-682K',productUrl:'https://www.beautygarage.jp/p/119889',drawingUrl:'https://www.beautygarage.jp/medias/sys_master/images/h32/h5e/9996819857438.pdf',drawing:'10000001 v01 2019.10.23',
 nominalMm:Object.freeze([900,550,1100] as const),staffTopMm:900,staffBoardMm:Object.freeze([850,525] as const),customerTopMm:1100,customerDepthMm:175,boardThicknessMm:25,cableHoleCount:2,cableHoleDiameterMm:50,inspectionHoleMm:Object.freeze([170,170] as const),standardOptionalShelfCount:0,standardBagShelfCount:0,optionalBagShelfDepthMm:700,
 price:Object.freeze({yen:84500,tax:'exclusive',scope:'listed-reference-not-estimate',observedJst:'2026-12-28'} as const),
 nearSha256:'ba9c937743e762f4a531e38557692407b3b2dce7b096b23697e2b4f0f74b7e42',nearBytes:221104,nearTriangles:752,sourceRawArchive:'a1c425f6b0f14d26e8b97c672dcbaf8e232b6bae',visualHoldArchive:'22210e7b2c431f60a564999128a6be75b89674c1',
 ...POLICY,
} as const);
export const BL005_ORIGINAL_COMPARISON=Object.freeze({
 manufacturer:'ストア・エキスプレス',model:'61-830-18-1',url:'https://www.store-express.com/shop/g/g61-830-18-1/',
 nominalMm:Object.freeze([1200,600,1100] as const),staffTopMm:900,customerTopMm:1100,customerDepthMm:200,
 price:Object.freeze({yen:93000,tax:'exclusive',scope:'listed-reference-not-estimate',observedJst:'2026-12-26'} as const),
} as const);
export const S145_REFERENCE=Object.freeze({
 maker:'Square',model:'S145',specificVersion:'日本向け 第1世代v2',specUrl:'https://squareup.com/jp/ja/hardware/terminal/specs',modelUrl:'https://squareup.com/help/jp/ja/article/8384-identify-your-square-hardware',productUrl:'https://squareup.com/jp/ja/hardware/terminal',
 nominalMm:Object.freeze([86.4,142.2,63.5] as const),massG:417,price:Object.freeze({yen:39980,tax:'inclusive',scope:'listed-reference-not-estimate',observedJst:'2026-12-28'} as const),
 nearSha256:'25a6558d244e7c319eb17414ab02312547dd8750b98a8ebcd68e4d8af3f85959',nearBytes:53856,nearTriangles:636,sourceRawArchive:'652bf3e9178cf6f6474ddfd93f6abc53c8faa666',visualHoldArchive:'79c13a644cbca7ad7f57ae8cfc772d7c3ad9ada6',...POLICY,
} as const);
/** A prior authored private geometry experiment, not live geometry or reusable clearances. No candidate fixture coordinates returned for insertion. */
export const DELUXE_AUTHORED_GEOMETRY_HOLD=Object.freeze({
 scope:'private-cafe-historic-static-comparison-not-current-plan',
 sourceNativeSha256:'e95789f17a4b1c99762decba0dc460683cb89130fa88758569343e4a370fd2b7',sourceGlbSha256:'b24f5a736fa99691cc914ab06ec4eec784a7ad4e293b0f47da8daf4ab42e260a',
 receiptSha256:'eff835379ed7d8a77d6e6993398fb48bb18026ee98cdf6b3106590b32a503448',
 originalReservedMm2:2340000,authoredBodyOverlapMm2:495000,originalReservationResidualMm2:1845000,
 authoredPortalLeftMarginMm:65,authoredRightEdgeToGuestMainMm:350,oldOrderStandingOverlapMm2:675000,requiresAuthoredRouteRevision:true,authoredWestSeatGroupShiftMm:100,originalFixtureCount:30,originalUnplacedCount:4,
 actualPlacement:null,actualOperation:null,clearanceApproved:false,...POLICY,
} as const);
/** Separate device-reference arithmetic. Caller must select the exact archived, unadopted host bytes. No generic support relation or mounting/operation claim. */
export function s145OnDeluxeNominalReference(archivedHostNearSha256:string){
 if(archivedHostNearSha256!==DELUXE900_REFERENCE.nearSha256)return null;
 const d=S145_REFERENCE.nominalMm[1],w=S145_REFERENCE.nominalMm[0],lip=DELUXE900_REFERENCE.customerDepthMm;
 return Object.freeze({state:'source-arithmetic-only',host:DELUXE900_REFERENCE.model,device:S145_REFERENCE.model,
  lipDepthMm:lip,depthResidualMm:Number((lip-d).toFixed(1)),centeredDepthMarginEachMm:Number(((lip-d)/2).toFixed(1)),
  centeredSweepDiameterMm:Math.hypot(w,d),centeredSweepDepthMarginEachMm:(lip-Math.hypot(w,d))/2,
  fitReceiptSha256:'6150c4dc5fa265bd3341d21d04d45882f32dc8edde5709320cf7d6ede5fe58d9',
  support:null,operation:null,cableClearance:null,actualHostFixtureId:null,...POLICY,
 } as const);
}
const same=(a:readonly unknown[]|undefined,b:readonly unknown[])=>Array.isArray(a)&&a.length===b.length&&b.every((v,i)=>a[i]===v);
const HOLD=Object.freeze({state:'hold',reason:'source-or-layout-unverified'} as const);
/** Recompute the document's source-layout status; no caller-supplied status or independent reference can bypass it. */
export function deluxe900ReservationComparison(doc:FloorplanDocument,gap:SamplePlanningGap,activeLevelId:string){
 const r=doc.project.planningReference;if(!r||gap.key!=='counter')return null;
 const id=r.origin.sampleId;if(!Object.prototype.hasOwnProperty.call(ORIGINS,id))return null;
 const k=ORIGINS[id as keyof typeof ORIGINS],status=planningReferenceStatus(doc);
 if(r.schemaVersion!==1||r.origin.sourceKind!=='builtin-business-sample'||r.origin.sourceVersion!==k.version||
  doc.project.id!=='business-sample-'+id||r.origin.sourceLevelId!=='level_ground'||activeLevelId!=='level_ground'||
  status!=='original-layout'||r.gaps.length!==k.gaps||r.gaps.filter(g=>g.key===gap.key).length!==1||!r.gaps.includes(gap)||
  !same(r.origin.originalFootprintMm,k.footprint)||!same(gap.rectMm,k.rect)||!same(gap.backlogIds,['BL-005','BL-006'])||
  gap.label!=='提供・会計カウンター'||gap.priority!=='P0'||gap.state!=='unplaced-reference'||gap.candidateReference!==undefined||
  !drawablePlanningGap(gap,r,doc.project,activeLevelId,status))return HOLD;
 const w=k.rect[2],d=k.rect[3],s=DELUXE900_REFERENCE,o=BL005_ORIGINAL_COMPARISON;
 return Object.freeze({state:'source-arithmetic-only',sampleId:id,sourceVersion:k.version,originalGapMm:Object.freeze([...k.rect]),
  referenceResidualMm:Object.freeze([w-s.nominalMm[0],d-s.nominalMm[1]] as const),
  originalResidualMm:Object.freeze([w-o.nominalMm[0],d-o.nominalMm[1]] as const),
  nominalDifferenceMm:Object.freeze([s.nominalMm[0]-o.nominalMm[0],s.nominalMm[1]-o.nominalMm[1],s.nominalMm[2]-o.nominalMm[2]] as const),
  staffTopDeltaMm:s.staffTopMm-o.staffTopMm,customerTopDeltaMm:s.customerTopMm-o.customerTopMm,customerDepthDeltaMm:s.customerDepthMm-o.customerDepthMm,
  optionalBagShelfDepthResidualMm:d-s.optionalBagShelfDepthMm,listedPriceDeltaExTaxYen:s.price.yen-o.price.yen,
  deviceComparison:null,authoredGeometry:null,...POLICY,
 } as const);
}
