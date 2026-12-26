import type { SamplePlanningGap,SamplePlanningReferenceV1,StoreProject } from '../types';
import type { PlanningReferenceStatus } from './planningReservationReference';
import {SPF120_REFERENCE} from './spf120HoodReference';

/** Source reference only. Exact built-in sample revision scopes the optional
 * readout; it is not a signature of trust or a placement/admission decision. */
export const SPF120_RAMEN_SOURCE_VERSIONS=Object.freeze({
 'ramen-quick':'manifest-v1-fnv32-e07a92d1-6258',
 'ramen-bs096-width-trial':'manifest-v1-fnv32-13877d85-7893',
 'ramen-fryer-extension':'manifest-v1-fnv32-67a38de0-6947',
 'ramen-hr120bt-cold-access-trial':'manifest-v1-fnv32-c1fb556d-7864',
 'ramen-mihl10-reference-trial':'manifest-v1-fnv32-f38ee6fe-9520',
 'ramen-mrycl06-fixed-trial':'manifest-v1-fnv32-9cbbdac5-8532',
 'ramen-vtb20-estimated-ticket-trial':'manifest-v1-fnv32-d92f4d38-10800',
} as const);
export const SPF120_SOURCE_EXAMPLE=Object.freeze({
 sourceProduct:'https://no1-santa.com/products/chubo.html',
 mountExample:'https://no1-santa.com/pdf/santa-hood.pdf#page=2',
 modelTable:'https://no1-santa.com/pdf/santa-hood.pdf#page=3',
 optionsTable:'https://no1-santa.com/pdf/santa-hood.pdf#page=4',
 sourceEdition:'2023.7',
 catalogueExampleMm:Object.freeze({ceiling:2300,frontUndersideFl:2000,rearLowestFlH850:1450,conditionalChangedFilterCeiling:2150,filterHeatSourceDistance:1000}),
 fieldMachiningChoicesMm:Object.freeze([[500,250],[500,400]] as const),
 upperApron:'SPF-120M',
 optionalSupply:Object.freeze([
  Object.freeze({sku:'FO-150',sourceEnvelopeMm:Object.freeze([500,150,8] as const),sourceOpeningMm:Object.freeze([440,110] as const)}),
  Object.freeze({sku:'FO-250',sourceEnvelopeMm:Object.freeze([500,250,8] as const),sourceOpeningMm:Object.freeze([440,210] as const)}),
 ]),
 alternateState:'raw-candidate-visual-hold-not-integrated' as const,
 researchDossierBlob:'5413eff4dc07ad8bd327fd12d633caf98b2dad87',
});
const HOLD=Object.freeze({state:'hold',reason:'source-or-layout-unverified'} as const);
export type Spf120PlanningReadout=typeof HOLD|{
 readonly state:'source-reference-only';
 readonly body:typeof SPF120_REFERENCE;
 readonly sourceExample:typeof SPF120_SOURCE_EXAMPLE;
 readonly actual:{readonly position:null;readonly mountFlMm:null;readonly host:null;readonly fieldOpening:null;readonly operationalAirflowM3h:null;readonly actualClearance:null};
 readonly fulfillsDemand:false;readonly admitsFixture:false;readonly contributesToBudget:false;readonly installationVerified:false;
};
const candidateLabel='SPF-120 D700/H850 未加工単体参考・未登録（取付/風量未確認）';
const exact=(a:readonly unknown[]|undefined,b:readonly unknown[])=>Array.isArray(a)&&a.length===b.length&&b.every((v,i)=>v===a[i]);
export function spf120PlanningReadout(reference:SamplePlanningReferenceV1,gap:SamplePlanningGap,project:StoreProject,status:PlanningReferenceStatus,activeLevelId:string):Spf120PlanningReadout|null {
 const id=reference.origin.sampleId;
 if(!Object.prototype.hasOwnProperty.call(SPF120_RAMEN_SOURCE_VERSIONS,id)||gap.key!=='hood')return null;
 const version=SPF120_RAMEN_SOURCE_VERSIONS[id as keyof typeof SPF120_RAMEN_SOURCE_VERSIONS];
 if(reference.schemaVersion!==1||reference.origin.sourceKind!=='builtin-business-sample'||reference.origin.sourceVersion!==version||
  reference.origin.sourceLevelId!=='level_ground'||activeLevelId!=='level_ground'||status!=='original-layout'||
  project.id!=='business-sample-'+id||project.frontage!==7||project.depth!==11||project.ceilingHeight!==2.7||
  !exact(reference.origin.originalFootprintMm,[7000,11000])||reference.gaps.length!==5||!reference.gaps.includes(gap)||
  gap.label!=='排気・給気'||gap.priority!=='P0'||gap.state!=='unplaced-reference'||gap.rectMm!==undefined||
  !exact(gap.backlogIds,['BL-026'])||gap.candidateReference?.state!=='unregistered-reference'||gap.candidateReference.label!==candidateLabel)return HOLD;
 return {state:'source-reference-only',body:SPF120_REFERENCE,sourceExample:SPF120_SOURCE_EXAMPLE,
  actual:{position:null,mountFlMm:null,host:null,fieldOpening:null,operationalAirflowM3h:null,actualClearance:null},
  fulfillsDemand:false,admitsFixture:false,contributesToBudget:false,installationVerified:false};
}
