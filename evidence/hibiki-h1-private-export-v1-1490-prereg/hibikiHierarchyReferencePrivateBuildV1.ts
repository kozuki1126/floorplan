/** Explicit V4-required H1 reference SVG modifier; all old modes remain unchanged. */
import {HIBIKI_LINKED_PRIMARY_PRIVATE_FLAG_V4,transformHibikiLinkedPrimaryPrivateAppV4,transformHibikiLinkedPrimaryPrivatePanelV4} from './hibikiLinkedPrimaryPrivateAppTransformV4';
export const HIBIKI_HIERARCHY_PRIVATE_FLAG_V1='VITE_HIBIKI_HIERARCHY_REFERENCE_V1_PRIVATE';
export const HIBIKI_HIERARCHY_OTHER_PRIVATE_FLAGS_V1=["VITE_ARCHIVE_GENERATED_REFERENCE_PANEL_V1", "VITE_ARCHIVE_GENERATED_REFERENCE_PANEL_V2", "VITE_ARCHIVE_GENERATED_REFERENCE_PANEL_V3", "VITE_ATELIER_DRAWING_REFERENCE_CHAIN_V1_PRIVATE", "VITE_BUILTIN_EXTERNAL_DELIVERY_V1", "VITE_CONTINUATION_SCHEDULE_REFERENCE_PACKAGE_V1_PRIVATE", "VITE_CONTINUATION_SCHEDULE_REFERENCE_PACKAGE_V2_PRIVATE", "VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE", "VITE_FLOOR_POINT_COMPACT_TOUCH_V1", "VITE_FLOOR_POINT_EXTENDED_PRESETS_V2", "VITE_FLOOR_POINT_IME_BOUNDARY_V1", "VITE_FLOOR_POINT_KEYBOARD_ANCHOR_V1", "VITE_FLOOR_POINT_PLACEMENT_PILOT", "VITE_FOS_DOUBLE_PRIVATE_REFERENCE_V1", "VITE_GENERIC_OPENING_DETAIL_REFERENCE_V1_PRIVATE", "VITE_HIBIKI_FULL_NATIVE_PDF_V2", "VITE_HIBIKI_LINKED_PRIMARY_REFERENCE_PACKAGE_V3_PRIVATE", "VITE_HIBIKI_NATIVE_CONTINUATION_PDF_V1", "VITE_OPENING_LOCATION_PAIRED_DRAWING_V2_PRIVATE", "VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE", "VITE_YORU_HIERARCHY_REFERENCE_V1_PRIVATE"] as const;
export function resolveHibikiHierarchyReferenceBuildV1(env:Readonly<Record<string,string|undefined>>){const on=env[HIBIKI_HIERARCHY_PRIVATE_FLAG_V1]==='1';if(!on)return false;if(env[HIBIKI_LINKED_PRIMARY_PRIVATE_FLAG_V4]!=='1')throw Error('Private HIBIKI H1 reference requires HIBIKI V4 flag.');if(HIBIKI_HIERARCHY_OTHER_PRIVATE_FLAGS_V1.some(k=>env[k]==='1'))throw Error('Private HIBIKI H1 reference cannot combine with another private pilot.');return true;}
export const HIBIKI_H1_APP_EDITS=[
  {
    "before": "useHibikiLinkedPrimaryReferenceAppActionV4",
    "after": "useHibikiHierarchyReferenceAppActionV1",
    "count": 3
  }
] as const;
export const HIBIKI_H1_PANEL_EDITS=[
  {
    "before": "useHibikiLinkedPrimaryReferenceAppActionV4",
    "after": "useHibikiHierarchyReferenceAppActionV1",
    "count": 1
  },
  {
    "before": "HibikiLinkedPrimaryReferenceActionV4",
    "after": "HibikiHierarchyReferenceActionV1",
    "count": 2
  },
  {
    "before": "HibikiLinkedPrimaryReferenceExportControlV4",
    "after": "HibikiHierarchyReferenceExportControlV1",
    "count": 2
  }
] as const;
function apply(source:string,edits:readonly{before:string;after:string;count:number}[]){let next=source;for(const e of edits){if(next.split(e.before).length-1!==e.count||next.includes(e.after))throw Error('HIBIKI H1 source anchor differs.');next=next.split(e.before).join(e.after);}let inverse=next;for(const e of [...edits].reverse()){if(inverse.split(e.after).length-1!==e.count)throw Error('HIBIKI H1 inverse anchor differs.');inverse=inverse.split(e.after).join(e.before);}if(inverse!==source)throw Error('HIBIKI H1 inverse differs.');return next;}
export const transformHibikiHierarchyReferenceAppV1=(source:string,sha:string)=>apply(transformHibikiLinkedPrimaryPrivateAppV4(source,sha),HIBIKI_H1_APP_EDITS);
export const transformHibikiHierarchyReferencePanelV1=(source:string,sha:string)=>apply(transformHibikiLinkedPrimaryPrivatePanelV4(source,sha),HIBIKI_H1_PANEL_EDITS);
