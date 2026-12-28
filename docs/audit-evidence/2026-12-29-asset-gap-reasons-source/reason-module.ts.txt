import type {FloorplanDocument,SamplePlanningReferenceV1} from '../types';
import {FIXTURE_ASSET_PRESETS,findAssetPreset} from '../data/fixtureAssets';
import {inspectCatalogPresetPlacementPresence} from './floorPointPlacementIntentV1';
import {sanitizePlanningReference} from './planningReservationReference';

/** Small audited backlog snapshot; never infer status for missing IDs or similar SKUs.
 * Source CSV unchanged. This is a read-only reference, not live production inventory. */
export const PLANNING_ASSET_CAUSE_SOURCE_SHA='06bf447fdd420629d9db9b0798da4c5fe2843cedb20a3cb805d6a9ba39fd0da0';
type SourceRow={model:string;kind:'registered';presetId:string;archiveSha:string;priorVisual?:'hold'|'front-occluded'}
 |{model:string;kind:'candidate';archiveSha:string;visualHold:boolean}
 |{model:null;kind:'source-pending'|'support-review'};
export const PLANNING_ASSET_CAUSE_ROWS:Readonly<Record<string,SourceRow>>=Object.freeze({
 'BL-005':{model:'61-830-18-1',kind:'registered',presetId:'storeexpress-61-830-18-1-white-smalltop-open-h1100',archiveSha:'f1989fe8eb5f317e4bb6fd021affed9735d1858c0b5d365f1e66d0c6cd2d312f'},
 'BL-006':{model:'61-838-6-1',kind:'registered',presetId:'storeexpress-61-838-6-1-black-flat-open-h910-reference',archiveSha:'e09ba0ea80fae5a06b912280b1d8270cc849e8f0ab9509d53a969e7df98c072c',priorVisual:'hold'},
 'BL-010':{model:'RTS-90STD',kind:'registered',presetId:'hoshizaki-rts90std-front459',archiveSha:'58f1e6603ff0625d09b79ac7b14e46e8fa44629ee24b52ceef2def20dc47141f',priorVisual:'hold'},
 'BL-014':{model:'RT-150MNCJ',kind:'registered',presetId:'hoshizaki-rt150mncj-handle626',archiveSha:'b0d2af6e1fbdd7b1ceed889e458409265f43d2faea1df43574dbac664d8dc4c8',priorVisual:'hold'},
 'BL-022':{model:'MRY-CL06',kind:'registered',presetId:'maruzen-mrycl06-fixed-lift1190',archiveSha:'134c8e9e36e0bfc594b57fc0df657e853959f86ef512c02bc7cbffc1a10d69d7',priorVisual:'hold'},
 'BL-026':{model:'SPF-120',kind:'candidate',visualHold:false,archiveSha:'5bb9b345dfc5e178f14b1001f71e92e10b23eaa130970e7b5e9df22e8e3004f0'},
 'BL-031':{model:'TSR-B090XB',kind:'candidate',visualHold:true,archiveSha:'8a389a16f900e5b46675635758cbd36aab58067df2c584e5dd5e0d0bf0e50379'},
 'BL-032':{model:'MP02-2',kind:'candidate',visualHold:true,archiveSha:'827e7b128cf6fdae6ca94b7944d10b0944f2456f039743fca621815f13d299de'},
 'BL-033':{model:null,kind:'support-review'},
 'BL-035':{model:'VT-B20',kind:'registered',presetId:'glory-vtb20-closed-ticket-reference-d360-estimated',archiveSha:'3ca9c5ddf4f77172316c3c1957aa9fdf0979398a738748345a91937b0582ae69',priorVisual:'front-occluded'},
 'BL-036':{model:'MIHL-10',kind:'registered',presetId:'maruzen-mihl10-back1325-reference',archiveSha:'23f4deda9d7e2d524faa9101361ea268e666f4c854a16ae6d4514d3db6b849a3',priorVisual:'hold'},
 'BL-042':{model:null,kind:'source-pending'}
});
type Cause='registered-not-placed'|'placed-records'|'generated-unregistered-reference'|'source-pending'|'support-review'|'unconfirmed';
export type PlanningAssetCauseRow={backlogId:string;model:string|null;cause:Cause;placementCount:number|null;linkedCount:number|null;otherLevelCount:number|null;visualHold:boolean;historicalOcclusion:boolean};
export type PlanningAssetCauseReadout={rows:PlanningAssetCauseRow[];sourceScope:'matched-original-reference';fixtureLayer:'hidden-setting'|'enabled-not-render-proof';display:'not-observed';requirementFulfilled:false};
function readRow(doc:FloorplanDocument,backlogId:string,levelId:string):PlanningAssetCauseRow {
 const row=Object.prototype.hasOwnProperty.call(PLANNING_ASSET_CAUSE_ROWS,backlogId)?PLANNING_ASSET_CAUSE_ROWS[backlogId]:undefined;
 const base:PlanningAssetCauseRow={backlogId,model:row?.model??null,cause:'unconfirmed',placementCount:null,linkedCount:null,otherLevelCount:null,visualHold:false,historicalOcclusion:false};
 if(!row)return base;
 if(row.kind==='source-pending'||row.kind==='support-review')return {...base,cause:row.kind};
 if(row.kind==='candidate'){
  // Future catalog additions invalidate this narrow ledger-only "not registered" reference.
  // Exact model token only; no similar manufacturer or name inference.
  return {...base,cause:FIXTURE_ASSET_PRESETS.some(p=>p.model===row.model)?'unconfirmed':'generated-unregistered-reference',visualHold:row.visualHold};
 }
 if(row.kind!=='registered')return base;
 const preset=findAssetPreset(row.presetId);
 if(!preset||preset.model!==row.model)return base;
 const status=inspectCatalogPresetPlacementPresence(doc,row.presetId,levelId);
 if(status.catalogState!=='registered-metadata-candidate'||status.placed===null||status.otherLevelRecords===null)return base;
 return {...base,cause:status.placed===0?'registered-not-placed':'placed-records',placementCount:status.placed,linkedCount:status.counts.linkedMetadata,otherLevelCount:status.otherLevelRecords,visualHold:row.priorVisual==='hold',historicalOcclusion:row.priorVisual==='front-occluded'};
}
/** Original reservation is immutable. It never proves a current absence, feasibility, or fulfillment.
 * Only the same source document and original level may supply exact preset instance counts. */
export function readPlanningAssetCause(doc:FloorplanDocument,reference:SamplePlanningReferenceV1,selectedKey:string,activeLevelId:string):PlanningAssetCauseReadout|null{
 const ref=sanitizePlanningReference(reference),own=sanitizePlanningReference(doc.project.planningReference);
 if(!ref||!own||JSON.stringify(ref)!==JSON.stringify(own)||activeLevelId!==ref.origin.sourceLevelId||doc.levels.filter(l=>l.id===activeLevelId).length!==1)return null;
 const gap=ref.gaps.find(g=>g.key===selectedKey);
 if(!gap||!gap.backlogIds.length)return null;
 return {rows:gap.backlogIds.map(id=>readRow(doc,id,activeLevelId)),sourceScope:'matched-original-reference',fixtureLayer:doc.viewSettings.layers.fixtures?'enabled-not-render-proof':'hidden-setting',display:'not-observed',requirementFulfilled:false};
}
