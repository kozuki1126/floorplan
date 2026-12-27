import type {SamplePlanningReferenceV1,SamplePlanningGap,StoreProject} from '../types';
import type {PlanningReferenceStatus} from './planningReservationReference';

export const NOODLE_RAMEN_SOURCE_VERSIONS=Object.freeze({
 'ramen-quick':'manifest-v1-fnv32-e07a92d1-6258',
 'ramen-bs096-width-trial':'manifest-v1-fnv32-13877d85-7893',
 'ramen-fryer-extension':'manifest-v1-fnv32-67a38de0-6947',
 'ramen-hr120bt-cold-access-trial':'manifest-v1-fnv32-c1fb556d-7864',
 'ramen-mihl10-reference-trial':'manifest-v1-fnv32-f38ee6fe-9520',
 'ramen-mrycl06-fixed-trial':'manifest-v1-fnv32-9cbbdac5-8532',
 'ramen-vtb20-estimated-ticket-trial':'manifest-v1-fnv32-d92f4d38-10800',
} as const);
const autoSource='https://www.maruzen-kitchen.co.jp/product/warmer-all/boiled-noodle-machine/item-noodle_ddy_010/';
const manualSource='https://www.maruzen-kitchen.co.jp/product/warmer-all/boiled-noodle-machine/item-noodle_ddy_020/';
interface NoodleSourceRow {
 readonly sku:string;readonly nominalBodyMm:readonly [number,number,number];readonly backGuardTopMm:number;
 readonly baskets:number;readonly tankLitres:number;readonly heatSource:'electric'|'gas';
 readonly lift:'automatic'|'manual';readonly liftArrangement:'side'|'rear-pair'|'none';
 readonly drawnRaisedReferenceTopMm:number|null;readonly fixedExhaustTopReferenceMm:number|null;readonly sourceDoorFrontSwingMm:number|null;
 readonly sourceDrawing:string;readonly sourceProduct:string|null;readonly sourceDrawingNo:string;
 readonly modelState:'raw-pass-visual-hold'|'source-only'|'manual-reference-hold'|'registered-reference-not-equivalent';
}
/** Manufacturer attributes only: no installed envelope, cost, capacity, or product admission. */
const row=(r:NoodleSourceRow):Readonly<NoodleSourceRow>=>Object.freeze({...r,nominalBodyMm:Object.freeze([...r.nominalBodyMm] as [number,number,number])});
export const NOODLE_SOURCE_ROWS=Object.freeze([
 row({sku:'MREY-L06',nominalBodyMm:[600,600,800],backGuardTopMm:950,baskets:6,tankLitres:40,heatSource:'electric',lift:'automatic',liftArrangement:'side',drawnRaisedReferenceTopMm:1215,fixedExhaustTopReferenceMm:null,sourceDoorFrontSwingMm:430,sourceDrawing:'https://www.maruzen-kitchen.co.jp/pdf/syouninzu/MREY-L06.pdf',sourceProduct:autoSource,sourceDrawingNo:'06787',modelState:'raw-pass-visual-hold'}),
 row({sku:'MREY-L04W',nominalBodyMm:[400,600,800],backGuardTopMm:950,baskets:4,tankLitres:28,heatSource:'electric',lift:'automatic',liftArrangement:'rear-pair',drawnRaisedReferenceTopMm:null,fixedExhaustTopReferenceMm:null,sourceDoorFrontSwingMm:380,sourceDrawing:'https://www.maruzen-kitchen.co.jp/pdf/syouninzu/MREY-L04W.pdf',sourceProduct:autoSource,sourceDrawingNo:'06800',modelState:'raw-pass-visual-hold'}),
 row({sku:'MREY-L04',nominalBodyMm:[600,450,800],backGuardTopMm:950,baskets:4,tankLitres:28,heatSource:'electric',lift:'automatic',liftArrangement:'side',drawnRaisedReferenceTopMm:1215,fixedExhaustTopReferenceMm:null,sourceDoorFrontSwingMm:430,sourceDrawing:'https://www.maruzen-kitchen.co.jp/pdf/syouninzu/MREY-L04.pdf',sourceProduct:autoSource,sourceDrawingNo:'06786',modelState:'source-only'}),
 row({sku:'MREY-06',nominalBodyMm:[450,600,800],backGuardTopMm:950,baskets:6,tankLitres:40,heatSource:'electric',lift:'manual',liftArrangement:'none',drawnRaisedReferenceTopMm:null,fixedExhaustTopReferenceMm:null,sourceDoorFrontSwingMm:430,sourceDrawing:'https://www.maruzen-kitchen.co.jp/pdf/syouninzu/MREY-06.pdf',sourceProduct:manualSource,sourceDrawingNo:'06782',modelState:'manual-reference-hold'}),
 row({sku:'MRY-CL06',nominalBodyMm:[600,700,800],backGuardTopMm:950,baskets:6,tankLitres:48,heatSource:'gas',lift:'automatic',liftArrangement:'side',drawnRaisedReferenceTopMm:1190,fixedExhaustTopReferenceMm:1145,sourceDoorFrontSwingMm:null,sourceDrawing:'https://www.maruzen-kitchen.co.jp/pdf/syouninzu/MRY-CL06.pdf',sourceProduct:null,sourceDrawingNo:'06797',modelState:'registered-reference-not-equivalent'}),
 row({sku:'MRY-CL04',nominalBodyMm:[600,600,800],backGuardTopMm:950,baskets:4,tankLitres:36,heatSource:'gas',lift:'automatic',liftArrangement:'side',drawnRaisedReferenceTopMm:1190,fixedExhaustTopReferenceMm:1145,sourceDoorFrontSwingMm:null,sourceDrawing:'https://www.maruzen-kitchen.co.jp/pdf/syouninzu/MRY-CL04.pdf',sourceProduct:'https://www.maruzen-kitchen.co.jp/product/warmer-all/boiled-noodle-machine/item-noodle_rmn_030/',sourceDrawingNo:'06796',modelState:'raw-pass-visual-hold'}),
]);
export const ORIGINAL_NOODLE_RESERVATION_MM=Object.freeze([1550,250,900,650] as const);
export const SYNTHETIC_NOODLE_SCENARIO=Object.freeze({kind:'synthetic-example-not-project' as const,nominalWidthDepthMm:Object.freeze([500,650] as const),minimumBaskets:6,automaticRequired:true});
export const ORIGINAL_NOODLE_SCENARIO=Object.freeze({kind:'original-reservation-reference' as const,nominalWidthDepthMm:Object.freeze([900,650] as const),minimumBaskets:null,automaticRequired:null});
type Scenario=typeof ORIGINAL_NOODLE_SCENARIO|typeof SYNTHETIC_NOODLE_SCENARIO;
export interface NoodleComparisonRow {
 readonly source:Readonly<NoodleSourceRow>;
 /** Signed arithmetic only: reservation W/D minus published body W/D, not a clearance. */
 readonly nominalDifferenceMm:readonly [number,number];
 readonly basketDifference:number|null;readonly automaticRequirement:'not-specified'|'matches-catalogue-class'|'not-automatic';
 readonly occupiedEnvelopeVerified:false;readonly fulfillsDemand:false;readonly admitsFixture:false;readonly contributesToBudget:false;
}
/** fixed two evidence cases only; never modifies plan or picks an equivalent product. */
function comparison(s:Scenario):readonly NoodleComparisonRow[]{
 return Object.freeze(NOODLE_SOURCE_ROWS.map(source=>Object.freeze({
  source,nominalDifferenceMm:Object.freeze([s.nominalWidthDepthMm[0]-source.nominalBodyMm[0],s.nominalWidthDepthMm[1]-source.nominalBodyMm[1]] as [number,number]),
  basketDifference:s.minimumBaskets===null?null:source.baskets-s.minimumBaskets,
  automaticRequirement:s.automaticRequired===null?'not-specified' as const:source.lift==='automatic'?'matches-catalogue-class' as const:'not-automatic' as const,
  occupiedEnvelopeVerified:false as const,fulfillsDemand:false as const,admitsFixture:false as const,contributesToBudget:false as const,
 })));
}
const HOLD=Object.freeze({state:'hold',reason:'source-or-layout-unverified'} as const);
export type NoodlePlanningComparison=typeof HOLD|{
 readonly state:'source-comparison-only';readonly actual:{readonly scenario:typeof ORIGINAL_NOODLE_SCENARIO;readonly rows:readonly NoodleComparisonRow[]};
 readonly synthetic:{readonly scenario:typeof SYNTHETIC_NOODLE_SCENARIO;readonly rows:readonly NoodleComparisonRow[]};
 readonly actualRequirements:{readonly automatic:null;readonly basketCount:null;readonly heatSource:null;readonly facilityServices:null;readonly requiredRaisedHeightMm:null};
 readonly fulfillsDemand:false;readonly installationVerified:false;
};
const exact=(a:readonly unknown[]|undefined,b:readonly unknown[])=>Array.isArray(a)&&a.length===b.length&&b.every((v,i)=>v===a[i]);
/** Source evidence only, same exact original reservation guard as other planning references. */
export function noodlePlanningComparison(reference:SamplePlanningReferenceV1,gap:SamplePlanningGap,project:StoreProject,status:PlanningReferenceStatus,activeLevelId:string):NoodlePlanningComparison|null {
 const id=reference.origin.sampleId;
 if(!Object.prototype.hasOwnProperty.call(NOODLE_RAMEN_SOURCE_VERSIONS,id)||gap.key!=='noodle')return null;
 const version=NOODLE_RAMEN_SOURCE_VERSIONS[id as keyof typeof NOODLE_RAMEN_SOURCE_VERSIONS];
 const candidateExact=id==='ramen-quick'?gap.candidateReference===undefined:gap.candidateReference?.state==='unregistered-reference'&&gap.candidateReference.label==='MREY参考・未登録';
 if(reference.schemaVersion!==1||reference.origin.sourceKind!=='builtin-business-sample'||reference.origin.sourceVersion!==version||
  reference.origin.sourceLevelId!=='level_ground'||activeLevelId!=='level_ground'||status!=='original-layout'||
  project.id!=='business-sample-'+id||project.frontage!==7||project.depth!==11||project.ceilingHeight!==2.7||
  !exact(reference.origin.originalFootprintMm,[7000,11000])||reference.gaps.length!==5||!reference.gaps.includes(gap)||
  gap.label!=='麺ゆで機'||gap.priority!=='P0'||gap.state!=='unplaced-reference'||
  gap.reason!=='業態の必要設備。原寸型番・設置条件を確認して制作/実装'||gap.sizeBasis!=='設計仮予約寸法（製品寸法ではない）'||
  !exact(gap.rectMm,ORIGINAL_NOODLE_RESERVATION_MM)||!exact(gap.backlogIds,['BL-022'])||!candidateExact)return HOLD;
 return {state:'source-comparison-only',actual:{scenario:ORIGINAL_NOODLE_SCENARIO,rows:comparison(ORIGINAL_NOODLE_SCENARIO)},
  synthetic:{scenario:SYNTHETIC_NOODLE_SCENARIO,rows:comparison(SYNTHETIC_NOODLE_SCENARIO)},
  actualRequirements:{automatic:null,basketCount:null,heatSource:null,facilityServices:null,requiredRaisedHeightMm:null},fulfillsDemand:false,installationVerified:false};
}
