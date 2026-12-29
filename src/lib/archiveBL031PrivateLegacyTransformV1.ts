/** Existing V3 private build only. Imported by Vite config, never by ordinary App.
 * Exact source/inverse gates, no duplicated controller/viewer or new flag. */
export const ARCHIVE_BL031_LEGACY_PANEL_SHA_V1='b2e9061422d922345fca5499a6fb1c9106e39cd0124eb79c4e6371f15dd9a147';
export const ARCHIVE_BL031_LEGACY_PANEL_EDITS_V1=[
 {before:"import {loadPrivateGeneratedArchiveReference} from '../lib/archiveGeneratedPrivateLoaderV1';",after:"import {loadPrivateGeneratedArchiveReference} from '../lib/archiveGeneratedPrivateLoaderV1';\nimport {ArchiveBL031PlanComparisonCardV1} from './ArchiveBL031PlanComparisonCardV1';"},
 {before:'    <span style={{fontSize:12}}>{v.receipt.support}</span>',after:"    <span style={{fontSize:12}}>{v.receipt.support}</span>\n    {v.lease&&v.receipt.reservation==='BL031'&&<ArchiveBL031PlanComparisonCardV1 scope={scope} readScope={readScope} lease={v.lease}/>}"}
]as const;
export function transformArchiveBL031PrivateLegacyV1(source:string,sha:string){
 if(sha!==ARCHIVE_BL031_LEGACY_PANEL_SHA_V1)throw Error('Private BL031 legacy source differs; requalification required.');
 let s=source;
 for(const e of ARCHIVE_BL031_LEGACY_PANEL_EDITS_V1){const i=s.indexOf(e.before);if(i<0||i!==s.lastIndexOf(e.before)||s.includes(e.after))throw Error('Private BL031 legacy anchor mismatch.');s=s.replace(e.before,()=>e.after);}
 let inverse=s;
 for(const e of [...ARCHIVE_BL031_LEGACY_PANEL_EDITS_V1].reverse()){const i=inverse.indexOf(e.after);if(i<0||i!==inverse.lastIndexOf(e.after))throw Error('Private BL031 legacy inverse anchor mismatch.');inverse=inverse.replace(e.after,()=>e.before);}
 if(inverse!==source)throw Error('Private BL031 legacy inverse differs.');
 return s;
}
