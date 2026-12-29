/** Modifier-only exact extension of already isolated V4 App/Panel graph. */
import {transformHibikiLinkedPrimaryPrivateAppV4,transformHibikiLinkedPrimaryPrivatePanelV4,HIBIKI_LINKED_PRIMARY_PRIVATE_FLAG_V4,HIBIKI_LINKED_PRIMARY_PRIVATE_OTHER_FLAGS_V4} from './hibikiLinkedPrimaryPrivateAppTransformV4';
import {ARCHIVE_GENERATED_PRIVATE_FLAG_V2} from './archiveGeneratedPrivateBuildTransformV2';
export const HIBIKI_NATIVE_CONTINUATION_PDF_FLAG_V1='VITE_HIBIKI_NATIVE_CONTINUATION_PDF_V1';
export function resolveHibikiNativeContinuationPdfBuildV1(env:Readonly<Record<string,string|undefined>>){const enabled=env[HIBIKI_NATIVE_CONTINUATION_PDF_FLAG_V1]==='1';if(enabled&&env[HIBIKI_LINKED_PRIMARY_PRIVATE_FLAG_V4]!=='1')throw Error('Private native continuation PDF modifier requires HIBIKI V4 flag.');if(enabled&&[...HIBIKI_LINKED_PRIMARY_PRIVATE_OTHER_FLAGS_V4,ARCHIVE_GENERATED_PRIVATE_FLAG_V2].some(k=>env[k]==='1'))throw Error('Private native continuation PDF modifier cannot be combined with another private pilot.');return enabled;}
export const HIBIKI_NATIVE_PDF_APP_SHA_V1='92fbabffa77dcb02cfc33954ace78f2a444905f56e2a1504d22896fcefcaf178';
export const HIBIKI_NATIVE_PDF_APP_EDITS_V1=[
  {
    "before": "useHibikiLinkedPrimaryReferenceAppActionV4",
    "after": "useHibikiNativeContinuationPdfAppActionV1",
    "count": 3
  }
] as const;
export const HIBIKI_NATIVE_PDF_PANEL_SHA_V1='f61b82db866422fbc43738ec50b8427c9974da614ec69036e14ba9b778d729a3';
export const HIBIKI_NATIVE_PDF_PANEL_EDITS_V1=[
  {
    "before": "useHibikiLinkedPrimaryReferenceAppActionV4",
    "after": "useHibikiNativeContinuationPdfAppActionV1",
    "count": 1
  },
  {
    "before": "HibikiLinkedPrimaryReferenceActionV4",
    "after": "HibikiNativeContinuationPdfActionV1",
    "count": 2
  },
  {
    "before": "HibikiLinkedPrimaryReferenceExportControlV4",
    "after": "HibikiNativeContinuationPdfExportControlV1",
    "count": 2
  }
] as const;
function apply(source:string,edits:readonly{before:string;after:string;count:number}[]){let next=source;for(const e of edits){if(next.split(e.before).length-1!==e.count||next.includes(e.after))throw Error('native PDF private anchor differs');next=next.split(e.before).join(e.after);}let inverse=next;for(const e of [...edits].reverse()){if(inverse.split(e.after).length-1!==e.count)throw Error('native PDF inverse anchor differs');inverse=inverse.split(e.after).join(e.before);}if(inverse!==source)throw Error('native PDF inverse differs');return next;}
export const transformHibikiNativeContinuationPdfAppV1=(source:string,sha:string)=>apply(transformHibikiLinkedPrimaryPrivateAppV4(source,sha),HIBIKI_NATIVE_PDF_APP_EDITS_V1);
export const transformHibikiNativeContinuationPdfPanelV1=(source:string,sha:string)=>apply(transformHibikiLinkedPrimaryPrivatePanelV4(source,sha),HIBIKI_NATIVE_PDF_PANEL_EDITS_V1);
