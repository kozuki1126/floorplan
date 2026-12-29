/** Exact private FOS route transform. No ordinary App source mutation or
 * native write path. All other private pilots are mutually exclusive. */
export const FOS_PRIVATE_REFERENCE_FLAG_V1='VITE_FOS_DOUBLE_PRIVATE_REFERENCE_V1';
export const FOS_PRIVATE_REFERENCE_APP_SHA_V1='cd8da255c69ba9b52154ab36572d6972724e5e61ba2eac42a0bface2bcc37601';
export const FOS_PRIVATE_REFERENCE_OTHER_FLAGS_V1=['VITE_FLOOR_POINT_PLACEMENT_PILOT','VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE','VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE','VITE_OPENING_LOCATION_PAIRED_DRAWING_V2_PRIVATE','VITE_GENERIC_OPENING_DETAIL_REFERENCE_V1_PRIVATE','VITE_ATELIER_DRAWING_REFERENCE_CHAIN_V1_PRIVATE','VITE_CONTINUATION_SCHEDULE_REFERENCE_PACKAGE_V1_PRIVATE','VITE_CONTINUATION_SCHEDULE_REFERENCE_PACKAGE_V2_PRIVATE','VITE_HIBIKI_LINKED_PRIMARY_REFERENCE_PACKAGE_V3_PRIVATE'] as const;
export function resolveFosPrivateReferenceBuildV1(env:Readonly<Record<string,string|undefined>>){
 const enabled=env[FOS_PRIVATE_REFERENCE_FLAG_V1]==='1';
 if(enabled&&FOS_PRIVATE_REFERENCE_OTHER_FLAGS_V1.some(k=>env[k]==='1'))throw Error('Private FOS reference cannot be combined with another private pilot.');
 return enabled;
}
export const FOS_PRIVATE_REFERENCE_APP_EDITS_V1=[
 {
  "before": "import { ExportPanel } from './components/ExportPanel';",
  "after": "import { ExportPanel } from './components/ExportPanel';\r\nimport {FosDoublePrivateReferenceAppPanel} from './components/FosDoublePrivateReferenceAppPanel';\r\nimport type {FosReferenceScope} from './lib/fosDoublePrivateReferencePlacementIntentV1';"
 },
 {
  "before": "  const walkthroughSidecar=useWalkthroughSidecarAppSession(documentValue,walkthroughReplacementEpoch,walkthroughReplacementRef,{",
  "after": "  const fosPrivateReferenceScope:FosReferenceScope={document:documentValue,owner:history,present:history.present,replacementEpoch:walkthroughReplacementEpoch,levelGeneration:levelSelectionGenerationRef.current,modeGeneration:interactionModeTransitionGenerationRef.current,levelId:resolvedActiveLevelId,enabled:viewMode==='plan'&&rightTab==='view'&&rightPanelOpen&&!focusMode&&activeDrawer!=='left'&&!topologyPending&&!appDialog.open&&!dimensionReferenceSession&&!tenantConceptActive&&!tenantConceptIntent&&pendingThreeExports===0&&!gestureBaseRef.current,readOnly:workspaceReadOnly};\r\n  const fosPrivateReferenceScopeRef=useRef(fosPrivateReferenceScope);fosPrivateReferenceScopeRef.current=fosPrivateReferenceScope;\r\n  const readFosPrivateReferenceScope=useCallback(()=>{const s=fosPrivateReferenceScopeRef.current;const live=frontageAuthoringLiveRef.current;return appMountedRef.current&&s.enabled&&!s.readOnly&&presentRef.current===s.present&&walkthroughReplacementRef.current===s.replacementEpoch&&activeLevelIdRef.current===s.levelId&&levelSelectionGenerationRef.current===s.levelGeneration&&interactionModeTransitionGenerationRef.current===s.modeGeneration&&interactionModeRef.current==='editing'&&live.viewMode==='plan'&&live.rightTab==='view'&&!live.topologyPending&&!gestureBaseRef.current&&!tenantConceptActiveRef.current?s:null;},[]);\r\n  const walkthroughSidecar=useWalkthroughSidecarAppSession(documentValue,walkthroughReplacementEpoch,walkthroughReplacementRef,{"
 },
 {
  "before": "          <div id=\"right-tabpanel\" className=\"tab-body\" role=\"tabpanel\" aria-labelledby={`right-tab-${rightTab}`}>",
  "after": "          <div id=\"right-tabpanel\" className=\"tab-body\" role=\"tabpanel\" aria-labelledby={`right-tab-${rightTab}`}>\r\n            {fosPrivateReferenceScope.enabled&&!fosPrivateReferenceScope.readOnly&&<FosDoublePrivateReferenceAppPanel scope={fosPrivateReferenceScope} readScope={readFosPrivateReferenceScope}/>}"
 }
] as const;
export function transformFosPrivateReferenceAppV1(source:string,sha:string){
 if(sha!==FOS_PRIVATE_REFERENCE_APP_SHA_V1)throw Error('Private FOS App source differs; requalification required.');
 let s=source;
 for(const e of FOS_PRIVATE_REFERENCE_APP_EDITS_V1){const i=s.indexOf(e.before);if(i<0||i!==s.lastIndexOf(e.before)||s.includes(e.after))throw Error('Private FOS App anchor mismatch.');s=s.replace(e.before,()=>e.after);}
 let inverse=s;
 for(const e of [...FOS_PRIVATE_REFERENCE_APP_EDITS_V1].reverse()){const i=inverse.indexOf(e.after);if(i<0||i!==inverse.lastIndexOf(e.after))throw Error('Private FOS App inverse anchor mismatch.');inverse=inverse.replace(e.after,()=>e.before);}
 if(inverse!==source)throw Error('Private FOS App inverse mismatch.');
 return s;
}
