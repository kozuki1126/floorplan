/** Exact private generated-but-unregistered archive route; normal App unchanged. */
export const ARCHIVE_GENERATED_PRIVATE_FLAG_V1='VITE_ARCHIVE_GENERATED_REFERENCE_PANEL_V1';
export const ARCHIVE_GENERATED_PRIVATE_APP_SHA_V1='cd8da255c69ba9b52154ab36572d6972724e5e61ba2eac42a0bface2bcc37601';
export const ARCHIVE_GENERATED_PRIVATE_OTHER_FLAGS_V1=['VITE_FLOOR_POINT_PLACEMENT_PILOT','VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE','VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE','VITE_OPENING_LOCATION_PAIRED_DRAWING_V2_PRIVATE','VITE_GENERIC_OPENING_DETAIL_REFERENCE_V1_PRIVATE','VITE_ATELIER_DRAWING_REFERENCE_CHAIN_V1_PRIVATE','VITE_CONTINUATION_SCHEDULE_REFERENCE_PACKAGE_V1_PRIVATE','VITE_CONTINUATION_SCHEDULE_REFERENCE_PACKAGE_V2_PRIVATE','VITE_HIBIKI_LINKED_PRIMARY_REFERENCE_PACKAGE_V3_PRIVATE','VITE_FOS_DOUBLE_PRIVATE_REFERENCE_V1'] as const;
export function resolveArchiveGeneratedPrivateBuildV1(env:Readonly<Record<string,string|undefined>>){
 const enabled=env[ARCHIVE_GENERATED_PRIVATE_FLAG_V1]==='1';
 if(enabled&&ARCHIVE_GENERATED_PRIVATE_OTHER_FLAGS_V1.some(k=>env[k]==='1'))throw Error('Private generated archive reference cannot be combined with another private pilot.');
 return enabled;
}
export const ARCHIVE_GENERATED_PRIVATE_APP_EDITS_V1=[
 {
  "before": "import { ExportPanel } from './components/ExportPanel';",
  "after": "import { ExportPanel } from './components/ExportPanel';\r\nimport {ArchiveGeneratedReferencePanelV1} from './components/ArchiveGeneratedReferencePanelV1';\r\nimport type {ArchiveReadScope} from './lib/archiveGeneratedReferenceSourceV1';"
 },
 {
  "before": "  const walkthroughSidecar=useWalkthroughSidecarAppSession(documentValue,walkthroughReplacementEpoch,walkthroughReplacementRef,{",
  "after": "  const archivePrivateReferenceScope:ArchiveReadScope={owner:history,present:history.present,replacementEpoch:walkthroughReplacementEpoch,levelGeneration:levelSelectionGenerationRef.current,modeGeneration:interactionModeTransitionGenerationRef.current,levelId:resolvedActiveLevelId,mode:interactionMode,enabled:viewMode==='plan'&&rightTab==='view'&&rightPanelOpen&&!focusMode&&activeDrawer!=='left'&&!topologyPending&&!appDialog.open&&!dimensionReferenceSession&&!tenantConceptActive&&!tenantConceptIntent&&pendingThreeExports===0&&!gestureBaseRef.current};\r\n  const archivePrivateReferenceScopeRef=useRef(archivePrivateReferenceScope);archivePrivateReferenceScopeRef.current=archivePrivateReferenceScope;\r\n  const readArchivePrivateReferenceScope=useCallback(()=>{const s=archivePrivateReferenceScopeRef.current;const live=frontageAuthoringLiveRef.current;return appMountedRef.current&&s.enabled&&presentRef.current===s.present&&walkthroughReplacementRef.current===s.replacementEpoch&&activeLevelIdRef.current===s.levelId&&levelSelectionGenerationRef.current===s.levelGeneration&&interactionModeTransitionGenerationRef.current===s.modeGeneration&&interactionModeRef.current===s.mode&&live.viewMode==='plan'&&live.rightTab==='view'&&!live.topologyPending&&!gestureBaseRef.current&&!tenantConceptActiveRef.current?s:null;},[]);\r\n  const walkthroughSidecar=useWalkthroughSidecarAppSession(documentValue,walkthroughReplacementEpoch,walkthroughReplacementRef,{"
 },
 {
  "before": "          <div id=\"right-tabpanel\" className=\"tab-body\" role=\"tabpanel\" aria-labelledby={`right-tab-${rightTab}`}>",
  "after": "          <div id=\"right-tabpanel\" className=\"tab-body\" role=\"tabpanel\" aria-labelledby={`right-tab-${rightTab}`}>\r\n            {archivePrivateReferenceScope.enabled&&<ArchiveGeneratedReferencePanelV1 scope={archivePrivateReferenceScope} readScope={readArchivePrivateReferenceScope}/>}"
 }
] as const;
export function transformArchiveGeneratedPrivateAppV1(source:string,sha:string){
 if(sha!==ARCHIVE_GENERATED_PRIVATE_APP_SHA_V1)throw Error('Private generated archive App source differs; requalification required.');
 let s=source;
 for(const e of ARCHIVE_GENERATED_PRIVATE_APP_EDITS_V1){const i=s.indexOf(e.before);if(i<0||i!==s.lastIndexOf(e.before)||s.includes(e.after))throw Error('Private generated archive App anchor mismatch.');s=s.replace(e.before,()=>e.after);}
 let inverse=s;
 for(const e of [...ARCHIVE_GENERATED_PRIVATE_APP_EDITS_V1].reverse()){const i=inverse.indexOf(e.after);if(i<0||i!==inverse.lastIndexOf(e.after))throw Error('Private generated archive App inverse anchor mismatch.');inverse=inverse.replace(e.after,()=>e.before);}
 if(inverse!==source)throw Error('Private generated archive App inverse mismatch.');
 return s;
}
