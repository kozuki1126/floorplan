import {transformHibikiNativeContinuationPdfAppV1,transformHibikiNativeContinuationPdfPanelV1,HIBIKI_NATIVE_CONTINUATION_PDF_FLAG_V1} from './hibikiNativeContinuationPdfPrivateBuildV1';
import {HIBIKI_LINKED_PRIMARY_PRIVATE_FLAG_V4,HIBIKI_LINKED_PRIMARY_PRIVATE_OTHER_FLAGS_V4} from './hibikiLinkedPrimaryPrivateAppTransformV4';
import {ARCHIVE_GENERATED_PRIVATE_FLAG_V2} from './archiveGeneratedPrivateBuildTransformV2';
import {EXTERNAL_BUILTIN_DELIVERY_FLAG_V1} from './externalBuiltinDeliveryBuildV1';
import {FLOOR_POINT_KEYBOARD_ANCHOR_FLAG_V1} from './floorPointKeyboardAnchorPrivateBuildV1';
export const HIBIKI_FULL_NATIVE_PDF_FLAG_V2='VITE_HIBIKI_FULL_NATIVE_PDF_V2';
export const HIBIKI_FULL_NATIVE_PDF_OTHER_FLAGS_V2=[...HIBIKI_LINKED_PRIMARY_PRIVATE_OTHER_FLAGS_V4,ARCHIVE_GENERATED_PRIVATE_FLAG_V2,EXTERNAL_BUILTIN_DELIVERY_FLAG_V1,FLOOR_POINT_KEYBOARD_ANCHOR_FLAG_V1] as const;
export function resolveHibikiFullNativePdfBuildV2(env:Readonly<Record<string,string|undefined>>){const on=env[HIBIKI_FULL_NATIVE_PDF_FLAG_V2]==='1';if(!on)return false;if(env[HIBIKI_LINKED_PRIMARY_PRIVATE_FLAG_V4]!=='1'||env[HIBIKI_NATIVE_CONTINUATION_PDF_FLAG_V1]!=='1')throw Error('Private full native PDF V2 requires HIBIKI V4 and native continuation V1 flags.');if(HIBIKI_FULL_NATIVE_PDF_OTHER_FLAGS_V2.some(k=>env[k]==='1'))throw Error('Private full native PDF V2 cannot combine with another private pilot.');return true;}
export const HIBIKI_FULL_NATIVE_PDF_APP_SHA_V2='6cb929397a716649916a9ffd5e48b93e83a141b79c64ff9d05cc6ab078951b48';
export const HIBIKI_FULL_NATIVE_PDF_APP_EDITS_V2=[
 {
  "before": "useHibikiNativeContinuationPdfAppActionV1",
  "after": "useHibikiFullNativePdfAppActionV2",
  "count": 3
 }
] as const;
export const HIBIKI_FULL_NATIVE_PDF_PANEL_SHA_V2='8dcfbfab2e04c99677168590df1534a996649bbbe0ddabdab75fc5e7753d17e4';
export const HIBIKI_FULL_NATIVE_PDF_PANEL_EDITS_V2=[
 {
  "before": "useHibikiNativeContinuationPdfAppActionV1",
  "after": "useHibikiFullNativePdfAppActionV2",
  "count": 1
 },
 {
  "before": "HibikiNativeContinuationPdfActionV1",
  "after": "HibikiFullNativePdfActionV2",
  "count": 2
 },
 {
  "before": "HibikiNativeContinuationPdfExportControlV1",
  "after": "HibikiFullNativePdfExportControlV2",
  "count": 2
 }
] as const;
function apply(source:string,edits:readonly{before:string;after:string;count:number}[]){let next=source;for(const e of edits){if(next.split(e.before).length-1!==e.count||next.includes(e.after))throw Error('full native PDF V2 source anchor differs');next=next.split(e.before).join(e.after);}let inverse=next;for(const e of [...edits].reverse()){if(inverse.split(e.after).length-1!==e.count)throw Error('full native PDF V2 inverse anchor differs');inverse=inverse.split(e.after).join(e.before);}if(inverse!==source)throw Error('full native PDF V2 inverse differs');return next;}
export const transformHibikiFullNativePdfAppV2=(source:string,sha:string)=>apply(transformHibikiNativeContinuationPdfAppV1(source,sha),HIBIKI_FULL_NATIVE_PDF_APP_EDITS_V2);
export const transformHibikiFullNativePdfPanelV2=(source:string,sha:string)=>apply(transformHibikiNativeContinuationPdfPanelV1(source,sha),HIBIKI_FULL_NATIVE_PDF_PANEL_EDITS_V2);
