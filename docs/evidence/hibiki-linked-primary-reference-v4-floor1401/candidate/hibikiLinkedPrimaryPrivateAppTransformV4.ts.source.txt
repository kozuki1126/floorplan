/** V4-only exact composition over historical V3 private transform. Existing V3 mode remains byte-identical. */
import {transformHibikiLinkedPrimaryPrivateAppV3,transformHibikiLinkedPrimaryPrivatePanelV3} from './hibikiLinkedPrimaryPrivateAppTransformV3';
export const HIBIKI_LINKED_PRIMARY_PRIVATE_FLAG_V4='VITE_HIBIKI_LINKED_PRIMARY_REFERENCE_PACKAGE_V4_PRIVATE';
export const HIBIKI_LINKED_PRIMARY_PRIVATE_OTHER_FLAGS_V4=['VITE_FLOOR_POINT_PLACEMENT_PILOT','VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE','VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE','VITE_OPENING_LOCATION_PAIRED_DRAWING_V2_PRIVATE','VITE_GENERIC_OPENING_DETAIL_REFERENCE_V1_PRIVATE','VITE_ATELIER_DRAWING_REFERENCE_CHAIN_V1_PRIVATE','VITE_CONTINUATION_SCHEDULE_REFERENCE_PACKAGE_V1_PRIVATE','VITE_CONTINUATION_SCHEDULE_REFERENCE_PACKAGE_V2_PRIVATE','VITE_HIBIKI_LINKED_PRIMARY_REFERENCE_PACKAGE_V3_PRIVATE','VITE_FOS_DOUBLE_PRIVATE_REFERENCE_V1','VITE_ARCHIVE_GENERATED_REFERENCE_PANEL_V1','VITE_FLOOR_POINT_EXTENDED_PRESETS_V2'] as const;
export function resolveHibikiLinkedPrimaryPrivateBuildV4(env:Readonly<Record<string,string|undefined>>){const enabled=env[HIBIKI_LINKED_PRIMARY_PRIVATE_FLAG_V4]==='1';if(enabled&&HIBIKI_LINKED_PRIMARY_PRIVATE_OTHER_FLAGS_V4.some(k=>env[k]==='1'))throw Error('Private HIBIKI linked primary V4 reference cannot be combined with another private UI pilot.');return enabled;}
export const HIBIKI_LINKED_APP_TRANSFORMED_SHA_V4='9f5e28e3b4a55e24da66cb6c2d9b26229c3d9e8da2f7b3ea0074bbf675614c61';
export const HIBIKI_LINKED_APP_EDITS_V4=[
  {
    "before": "useHibikiLinkedPrimaryReferenceAppActionV3",
    "after": "useHibikiLinkedPrimaryReferenceAppActionV4",
    "count": 3
  }
] as const;
export const HIBIKI_LINKED_PANEL_TRANSFORMED_SHA_V4='a357c9f7bb68cdc96da5671868aa66acb561194b47173cdc96b869664fc9c4aa';
export const HIBIKI_LINKED_PANEL_EDITS_V4=[
  {
    "before": "useHibikiLinkedPrimaryReferenceAppActionV3",
    "after": "useHibikiLinkedPrimaryReferenceAppActionV4",
    "count": 1
  },
  {
    "before": "HibikiLinkedPrimaryReferenceActionV3",
    "after": "HibikiLinkedPrimaryReferenceActionV4",
    "count": 2
  },
  {
    "before": "HibikiLinkedPrimaryReferenceExportControlV3",
    "after": "HibikiLinkedPrimaryReferenceExportControlV4",
    "count": 2
  }
] as const;
function applyV4(source:string,edits:ReadonlyArray<{before:string;after:string;count:number}>){let next=source;for(const e of edits){if(next.split(e.before).length-1!==e.count||next.includes(e.after))throw Error('HIBIKI V4 private anchor differs; requalification required.');next=next.split(e.before).join(e.after);}let inverse=next;for(const e of [...edits].reverse()){if(inverse.split(e.after).length-1!==e.count)throw Error('HIBIKI V4 inverse anchor differs.');inverse=inverse.split(e.after).join(e.before);}if(inverse!==source)throw Error('HIBIKI V4 inverse differs.');return next;}
export const transformHibikiLinkedPrimaryPrivateAppV4=(source:string,sha:string)=>applyV4(transformHibikiLinkedPrimaryPrivateAppV3(source,sha),HIBIKI_LINKED_APP_EDITS_V4);
export const transformHibikiLinkedPrimaryPrivatePanelV4=(source:string,sha:string)=>applyV4(transformHibikiLinkedPrimaryPrivatePanelV3(source,sha),HIBIKI_LINKED_PANEL_EDITS_V4);
