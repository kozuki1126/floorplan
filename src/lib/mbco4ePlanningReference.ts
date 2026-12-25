import type { SamplePlanningGap, SamplePlanningReferenceV1 } from '../types';

/** Source dossier only: no AssetPreset, Fixture, native registry, support plane,
 * installed-envelope or budget admission. The existing source reservation remains
 * an unplaced planning requirement, independent of any display of this dossier. */
const bakerySamples=new Set(['bakery','bakery-workline-width-variants','bakery-tre-nb-width-trial','bakery-equipment-line','bakery-mixer-line','bakery-mbk4-stand-trial','bakery-nkb120-display-trial']);
const assemblySamples=new Set(['bakery-equipment-line','bakery-mixer-line','bakery-mbk4-stand-trial']);
export const MBCO4E_REFERENCE_SOURCE=Object.freeze({
 maker:'マルゼン',
 model:'MBCO-4E',
 nominalMm:Object.freeze([770,645,610] as const),
 visualFixedReferenceMm:Object.freeze([805,740,610] as const),
 leftMaintenanceMm:200,rightMaintenanceMm:300,rearMaintenanceMm:150,
 frontDoorDrawingMm:505,
 frontProjectionBracketMm:65,rightProjectionMm:35,rearProjectionMm:30,
 productMassKg:88,priceExTaxYen:874000,
 observedDate:'2026-12-25',
 officialProduct:'https://www.maruzen-kitchen.co.jp/product/bakery-machine/bakery-oven/item-bakery_050/',
 drawing:'https://www.epoch88.com/wp-content/item_spec/MBCO-4E%28L%29.pdf#page=1',
 combinationCatalog:'https://www.maruzen-kitchen.co.jp/catalog/pdf/46001.pdf#page=26',
 candidateArchiveGitBlob:'3e6fb9d031f8f76dd92620697b0d6b5d1f763042',
 candidateNearSha256:'f6c2554f0e4b13884839260d5812bee614f2b2343a3df119ca2eba4dbac441d5',
 placementAdmission:'reference-only-support-unverified',
});
const exactRect=[3150,250,1200,1200] as const;
const equal=(a:readonly unknown[]|undefined,b:readonly unknown[])=>Array.isArray(a)&&a.length===b.length&&b.every((v,i)=>v===a[i]);
type Scope='oven'|'assembly';
export interface Mbco4ePlanningReference {
 readonly scope:Scope;
 readonly source:typeof MBCO4E_REFERENCE_SOURCE;
 readonly originalReservationMm:readonly [number,number,number,number]|null;
 readonly staticResidualMm:readonly [number,number]|null;
 readonly maintenanceAndDoorArithmeticMm:readonly [number,number];
 readonly arithmeticShortfallMm:readonly [number,number]|null;
 readonly standAlternatives:readonly {
  readonly model:'MBK-4'|'MBKH-4E';
  readonly constituentHeightMm:850|1000;
  readonly constituentHeightSumMm:1460|1610;
  readonly catalogCombinationMm:readonly [770,645,1410|1560];
  readonly unresolvedDifferenceMm:50;
  readonly catalogCombinationPriceExTaxYen:957000|1422000;
 }[];
 readonly fulfillsDemand:false;
 readonly admitsFixture:false;
 readonly contributesToBudget:false;
}
/** Limit the dossier to the exact original seven built-in bakery scenarios and
 * their existing BL024 keys. This check is a display-scope gate, not a trust
 * signature, and never authorizes support/installation or asset registration. */
export function mbco4ePlanningReference(reference:SamplePlanningReferenceV1,gap:SamplePlanningGap):Mbco4ePlanningReference|null {
 if(reference.origin.sourceKind!=='builtin-business-sample'||!bakerySamples.has(reference.origin.sampleId)||gap.state!=='unplaced-reference'||gap.priority!=='P0'||!reference.gaps.includes(gap))return null;
 // NKB seventh source only after real current-origin 11-fixture/8-gap actual evidence.
 if(reference.origin.sampleId==='bakery-nkb120-display-trial'&&(reference.origin.sourceVersion!=='manifest-v1-fnv32-08f85599-6026'||reference.origin.sourceLevelId!=='level_ground'||reference.gaps.length!==8))return null;
 const oven=gap.key==='oven'&&equal(gap.backlogIds,['BL-024'])&&equal(gap.rectMm,exactRect);
 const assembly=gap.key==='oven-proofer-assembly'&&assemblySamples.has(reference.origin.sampleId)&&equal(gap.backlogIds,['BL-024','BL-025'])&&gap.rectMm===undefined;
 if(!oven&&!assembly)return null;
 const s=MBCO4E_REFERENCE_SOURCE;
 // Deliberately a source-rectangle arithmetic comparison only. Separate
 // maintenance and door diagrams do not define an authenticated combined
 // opening sweep, safe working aisle, equipment support or installation.
 const span=[s.nominalMm[0]+s.leftMaintenanceMm+s.rightMaintenanceMm,s.nominalMm[1]+s.rearMaintenanceMm+s.frontDoorDrawingMm] as const;
 return {
  scope:oven?'oven':'assembly',source:s,originalReservationMm:oven?exactRect:null,
  staticResidualMm:oven?[exactRect[2]-s.visualFixedReferenceMm[0],exactRect[3]-s.visualFixedReferenceMm[1]]:null,
  maintenanceAndDoorArithmeticMm:span,
  arithmeticShortfallMm:oven?[Math.max(0,span[0]-exactRect[2]),Math.max(0,span[1]-exactRect[3])]:null,
  standAlternatives:[
   {model:'MBK-4',constituentHeightMm:850,constituentHeightSumMm:1460,catalogCombinationMm:[770,645,1410],unresolvedDifferenceMm:50,catalogCombinationPriceExTaxYen:957000},
   {model:'MBKH-4E',constituentHeightMm:1000,constituentHeightSumMm:1610,catalogCombinationMm:[770,645,1560],unresolvedDifferenceMm:50,catalogCombinationPriceExTaxYen:1422000},
  ],
  fulfillsDemand:false,admitsFixture:false,contributesToBudget:false,
 };
}
