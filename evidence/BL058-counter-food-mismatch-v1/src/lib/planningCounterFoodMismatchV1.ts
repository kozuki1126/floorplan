import type {FloorplanDocument,SamplePlanningReferenceV1} from '../types';
import {FIXTURE_ASSET_PRESETS} from '../data/fixtureAssets';
import {planningReferenceStatus,sanitizePlanningReference} from './planningReservationReference';

/** Four exact historical built-in manifest revisions only; no inference from
 *  labels alone, no source metadata edit, generated asset registration, viewer,
 *  placement, price, or fulfillment authority. SourceVersion is provenance,
 *  not a security/authentication token. */
const PINS=Object.freeze({
 'convenience':'manifest-v1-fnv32-09411c36-8469',
 'convenience-open-chilled-trial':'manifest-v1-fnv32-541cc0b7-11275',
 'convenience-board-gondola-trial':'manifest-v1-fnv32-865d7740-10883',
 'convenience-mrs060-closed-freezer-trial':'manifest-v1-fnv32-4ddd69f1-11961',
} as const);
const SCMODEL='SC60L-3';
const LEGACY_REASON='業態の必要設備。原寸型番・設置条件を確認して制作/実装';
const LEGACY_SIZE='設計仮予約寸法（製品寸法ではない）';
export const COUNTER_FOOD_MISMATCH_REFERENCE_V1=Object.freeze({
 originalBacklogId:'BL-023',originalModel:'MGF-18K',candidateBacklogId:'BL-058',candidateModel:SCMODEL,
 candidateSourceUrl:'https://heaterkiki.co.jp/foodshowcase/sc/',
 candidateRawArchiveSha256:'2023695822ac24aa7288ef2d27fbfe00dc750045a295dcff1ceaa91cee53c628',
 candidateNearSha256:'871b83f28a355e773923553998c3d05e785f46a781edd097b3301ae146582bd9',
 referenceVerifierManifestBlob:'029976dfc5c07032bb9fd7468ff1c6aba59bf392',
 closedStaticChassisMm:Object.freeze([610,456,622] as const),
 actualInstalledEnvelopeMm:null,host:null,fit:null,placement:null,quantity:null,
 contributesToBudget:false,requirementFulfilled:false,visual:'HOLD',operation:'unverified',installation:'unverified',
} as const);
export function readPlanningCounterFoodMismatchV1(doc:FloorplanDocument,reference:SamplePlanningReferenceV1,selectedKey:string,activeLevelId:string){
 const ref=sanitizePlanningReference(reference),own=sanitizePlanningReference(doc.project.planningReference);
 if(!ref||!own||JSON.stringify(ref)!==JSON.stringify(own)||selectedKey!=='warmer')return null;
 const o=ref.origin,sourceId=o.sampleId;
 if(!Object.prototype.hasOwnProperty.call(PINS,sourceId)||PINS[sourceId as keyof typeof PINS]!==o.sourceVersion||doc.project.id!=='business-sample-'+sourceId||o.sourceKind!=='builtin-business-sample'||o.sourceLevelId!=='level_ground'||activeLevelId!==o.sourceLevelId||doc.levels.filter(l=>l.id===activeLevelId).length!==1||o.originalFootprintMm[0]!==12000||o.originalFootprintMm[1]!==10000)return null;
 const gap=ref.gaps.find(g=>g.key===selectedKey);
 if(!gap||gap.label!=='カウンターフーズ'||gap.priority!=='P0'||gap.state!=='unplaced-reference'||gap.backlogIds.length!==1||gap.backlogIds[0]!=='BL-023'||gap.reason!==LEGACY_REASON||gap.sizeBasis!==LEGACY_SIZE||gap.rectMm!==undefined||gap.candidateReference!==undefined)return null;
 const layoutStatus=planningReferenceStatus(doc);
 if(layoutStatus!=='original-layout'&&layoutStatus!=='edited-layout')return null;
 // A later registered model or an explicit native model record invalidates this
 // historical non-registration classification rather than silently relabel it.
 if(FIXTURE_ASSET_PRESETS.some(p=>p.model===SCMODEL)||doc.fixtures.some(f=>f.model===SCMODEL))return null;
 return Object.freeze({...COUNTER_FOOD_MISMATCH_REFERENCE_V1,
  sourceId,sourceVersion:o.sourceVersion,layoutStatus,
  classification:'historical-function-mismatch-generated-unregistered' as const,
  summary:'機能不一致：温蔵候補は生成済・未登録',
  details:'BL-023 MGF-18K（揚げ物機）と BL-058 SC60L-3（温蔵陳列）は別機能。元予約の位置・寸法は未確定。外形610×456×622 mmは閉静止筐体のみ。',
  qualification:'支持・操作・施工・実最大外形・視覚未確認。元予約・数量・見積は変更しない。',
  sourceScope:'four-version-original-gap-only' as const,
  reservedRectMm:null,renderVisibility:'not-observed' as const,
 });
}
