/** Exact-build-only App/ExportPanel transform. Ordinary source is never edited.
 * This small module remains independent from all drawing/asset imports. */
export const YORU_HIERARCHY_PRIVATE_APP_SOURCE_SHA='cd8da255c69ba9b52154ab36572d6972724e5e61ba2eac42a0bface2bcc37601';
export const YORU_HIERARCHY_PRIVATE_PANEL_SOURCE_SHA='19de773c9aad4946147498a586233bb33485f872dcd792f3942c41748af7aecd';
const FLAG='VITE_YORU_HIERARCHY_REFERENCE_V1_PRIVATE';
export const YORU_HIERARCHY_OTHER_PRIVATE_FLAGS_V1=['VITE_ARCHIVE_GENERATED_REFERENCE_PANEL_V1', 'VITE_ARCHIVE_GENERATED_REFERENCE_PANEL_V2', 'VITE_ATELIER_DRAWING_REFERENCE_CHAIN_V1_PRIVATE', 'VITE_BUILTIN_EXTERNAL_DELIVERY_V1', 'VITE_CONTINUATION_SCHEDULE_REFERENCE_PACKAGE_V1_PRIVATE', 'VITE_CONTINUATION_SCHEDULE_REFERENCE_PACKAGE_V2_PRIVATE', 'VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE', 'VITE_FLOOR_POINT_COMPACT_TOUCH_V1', 'VITE_FLOOR_POINT_EXTENDED_PRESETS_V2', 'VITE_FLOOR_POINT_IME_BOUNDARY_V1', 'VITE_FLOOR_POINT_KEYBOARD_ANCHOR_V1', 'VITE_FLOOR_POINT_PLACEMENT_PILOT', 'VITE_FOS_DOUBLE_PRIVATE_REFERENCE_V1', 'VITE_GENERIC_OPENING_DETAIL_REFERENCE_V1_PRIVATE', 'VITE_HIBIKI_FULL_NATIVE_PDF_V2', 'VITE_HIBIKI_LINKED_PRIMARY_REFERENCE_PACKAGE_V3_PRIVATE', 'VITE_HIBIKI_LINKED_PRIMARY_REFERENCE_PACKAGE_V4_PRIVATE', 'VITE_HIBIKI_NATIVE_CONTINUATION_PDF_V1', 'VITE_OPENING_LOCATION_PAIRED_DRAWING_V2_PRIVATE', 'VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE'] as const;
export function resolveYoruHierarchyReferencePrivateBuildV1(env:Readonly<Record<string,string|undefined>>){
 const enabled=env[FLAG]==='1';
 if(enabled&&YORU_HIERARCHY_OTHER_PRIVATE_FLAGS_V1.some(k=>env[k]==='1'))throw Error('Private YORU drawing reference cannot be combined with another private UI pilot.');
 return enabled;
}
export const YORU_HIERARCHY_PRIVATE_APP_EDITS=[
 {
  "before": "import { ExportPanel } from './components/ExportPanel';",
  "after": "import { ExportPanel } from './components/ExportPanel';\r\nimport {useYoruHierarchyReferenceAppActionV1} from './components/useYoruHierarchyReferenceAppActionV1';\r\nimport {captureYoruHierarchyReferenceNativeSourceV1,type YoruHierarchyReferenceNativeSourceV1,type YoruHierarchyReferenceScopeV1} from './lib/yoruHierarchyReferenceSessionV1';"
 },
 {
  "before": "  const [history, dispatch] = useReducer(historyReducer, undefined, () => {",
  "after": "  const yoruHierarchyNativeReferenceRef=useRef<YoruHierarchyReferenceNativeSourceV1|null>(null);\r\n  const [history, dispatch] = useReducer(historyReducer, undefined, () => {"
 },
 {
  "before": "    const doc = createInitialDocument();",
  "after": "    const doc = createInitialDocument();\r\n    yoruHierarchyNativeReferenceRef.current=captureYoruHierarchyReferenceNativeSourceV1(doc,'initial-restoration',0);"
 },
 {
  "before": "  const invalidateWalkthroughReplacement=useCallback(()=>{setWalkthroughReplacementEpoch(++walkthroughReplacementRef.current);},[]);",
  "after": "  const invalidateWalkthroughReplacement=useCallback(()=>{yoruHierarchyNativeReferenceRef.current=null;setWalkthroughReplacementEpoch(++walkthroughReplacementRef.current);},[]);"
 },
 {
  "before": "    invalidateWalkthroughReplacement();\r\n    dispatch({ type: 'reset', next: historyStateFromDocument(doc), reason: 'confirmed-document-import' });",
  "after": "    invalidateWalkthroughReplacement();\r\n    yoruHierarchyNativeReferenceRef.current=captureYoruHierarchyReferenceNativeSourceV1(doc,'confirmed-import',walkthroughReplacementRef.current,raw);\r\n    dispatch({ type: 'reset', next: historyStateFromDocument(doc), reason: 'confirmed-document-import' });"
 },
 {
  "before": "    invalidateWalkthroughReplacement();\r\n    dispatch({ type: 'restoreSnapshot', next: historyStateFromDocument(doc), reason: 'confirmed-snapshot-restore' });",
  "after": "    invalidateWalkthroughReplacement();\r\n    yoruHierarchyNativeReferenceRef.current=captureYoruHierarchyReferenceNativeSourceV1(doc,'confirmed-snapshot-restore',walkthroughReplacementRef.current);\r\n    dispatch({ type: 'restoreSnapshot', next: historyStateFromDocument(doc), reason: 'confirmed-snapshot-restore' });"
 },
 {
  "before": "  const walkthroughSidecar=useWalkthroughSidecarAppSession(documentValue,walkthroughReplacementEpoch,walkthroughReplacementRef,{",
  "after": "  const yoruHierarchyHistoryRef=useRef(history);yoruHierarchyHistoryRef.current=history;\r\n  const yoruHierarchyScopeAllowed=viewMode==='plan'&&rightTab==='export'&&rightPanelOpen&&!focusMode&&activeDrawer!=='left'&&!topologyPending&&!dimensionReferenceSession&&!tenantConceptActive&&!tenantConceptIntent&&pendingThreeExports===0&&!gestureBaseRef.current;\r\n  const yoruHierarchyScopeLiveRef=useRef(yoruHierarchyScopeAllowed);yoruHierarchyScopeLiveRef.current=yoruHierarchyScopeAllowed;\r\n  const yoruHierarchyReferenceScope:YoruHierarchyReferenceScopeV1={source:yoruHierarchyNativeReferenceRef.current,liveDocument:documentValue,owner:history,presentOwner:history.present,replacementEpoch:walkthroughReplacementEpoch,levelId:resolvedActiveLevelId,levelGeneration:levelSelectionGenerationRef.current,modeGeneration:interactionModeTransitionGenerationRef.current,interactionMode,viewMode,scopeAllowed:yoruHierarchyScopeAllowed,startAllowed:yoruHierarchyScopeAllowed&&!appDialog.open};\r\n  const yoruHierarchyReferenceAction=useYoruHierarchyReferenceAppActionV1(yoruHierarchyReferenceScope,expected=>appMountedRef.current&&yoruHierarchyNativeReferenceRef.current===expected.source&&yoruHierarchyHistoryRef.current===expected.owner&&presentRef.current===expected.presentOwner&&walkthroughReplacementRef.current===expected.replacementEpoch&&activeLevelIdRef.current===expected.levelId&&levelSelectionGenerationRef.current===expected.levelGeneration&&interactionModeTransitionGenerationRef.current===expected.modeGeneration&&interactionModeRef.current===expected.interactionMode&&frontageAuthoringLiveRef.current.viewMode==='plan'&&frontageAuthoringLiveRef.current.rightTab==='export'&&!frontageAuthoringLiveRef.current.topologyPending&&!gestureBaseRef.current&&!tenantConceptActiveRef.current&&yoruHierarchyScopeLiveRef.current,showConfirm);\r\n  const walkthroughSidecar=useWalkthroughSidecarAppSession(documentValue,walkthroughReplacementEpoch,walkthroughReplacementRef,{"
 },
 {
  "before": "<ExportPanel readOnly={interactionMode === 'viewing'} document={documentValue}",
  "after": "<ExportPanel yoruHierarchyReferenceAction={yoruHierarchyReferenceAction} readOnly={interactionMode === 'viewing'} document={documentValue}"
 }
] as const;
export const YORU_HIERARCHY_PRIVATE_PANEL_EDITS=[
 {
  "before": "import { useEffect, useRef, useState, type ReactNode } from 'react';",
  "after": "import { useEffect, useRef, useState, type ReactNode } from 'react';\nimport {YoruHierarchyReferenceExportControlV1,type YoruHierarchyReferenceActionV1} from './useYoruHierarchyReferenceAppActionV1';"
 },
 {
  "before": "interface ExportPanelProps {",
  "after": "interface ExportPanelProps {\n  yoruHierarchyReferenceAction?: YoruHierarchyReferenceActionV1;"
 },
 {
  "before": "onImport, walkthroughPackage }: ExportPanelProps)",
  "after": "onImport, walkthroughPackage, yoruHierarchyReferenceAction }: ExportPanelProps)"
 },
 {
  "before": "  const privateWalkthrough=PRIVATE_W5_ENABLED_V4&&walkthroughPackage!==undefined;",
  "after": "  const privateWalkthrough=PRIVATE_W5_ENABLED_V4&&walkthroughPackage!==undefined;\n  const privateYoruHierarchy=yoruHierarchyReferenceAction!==undefined;"
 },
 {
  "before": "  const walkthroughBusyRef=useRef(false),ordinaryOutputRef=useRef(0);",
  "after": "  const walkthroughBusyRef=useRef(false),ordinaryOutputRef=useRef(0);\n  const yoruHierarchyBusyRef=useRef(false);"
 },
 {
  "before": "    if (busy||(privateWalkthrough&&walkthroughBusyRef.current)) return;",
  "after": "    if (busy||(privateWalkthrough&&walkthroughBusyRef.current)||(privateYoruHierarchy&&(yoruHierarchyBusyRef.current||ordinaryOutputRef.current!==0))) return;"
 },
 {
  "before": "    if(privateWalkthrough)ordinaryOutputRef.current++;",
  "after": "    if(privateWalkthrough||privateYoruHierarchy)ordinaryOutputRef.current++;"
 },
 {
  "before": "      if(privateWalkthrough)ordinaryOutputRef.current=Math.max(0,ordinaryOutputRef.current-1);",
  "after": "      if(privateWalkthrough||privateYoruHierarchy)ordinaryOutputRef.current=Math.max(0,ordinaryOutputRef.current-1);"
 },
 {
  "before": "  const items: { label: string; icon: React.ReactNode; handler: () => void; note: string }[] = [",
  "after": "  const requestYoruHierarchyReference=async()=>{\n    if(!privateYoruHierarchy||!yoruHierarchyReferenceAction?.ready||busy||sampleBusyRef.current||yoruHierarchyBusyRef.current||ordinaryOutputRef.current!==0)return;\n    yoruHierarchyBusyRef.current=true;setBusy('整理参考図ZIP');setMessage(null);\n    try{recovery.invalidate();const result=await yoruHierarchyReferenceAction.request();setMessage({text:result.message,tone:result.state==='saved'?'success':result.state==='cancelled'?'neutral':'warning'});}\n    catch{setMessage({text:'参考ZIPを書き出せませんでした',tone:'error'});}\n    finally{yoruHierarchyBusyRef.current=false;setBusy(null);}\n  };\n  const items: { label: string; icon: React.ReactNode; handler: () => void; note: string }[] = ["
 },
 {
  "before": "        if(busy)return;\n        const pending=recovery.begin();",
  "after": "        if(busy||(privateYoruHierarchy&&(yoruHierarchyBusyRef.current||ordinaryOutputRef.current!==0)))return;\n        const pending=recovery.begin();"
 },
 {
  "before": "onClick:()=>{const task=recovery.claim();if(task)void run('A3別経路（試作）',task,true)();}",
  "after": "onClick:()=>{if(privateYoruHierarchy&&(yoruHierarchyBusyRef.current||ordinaryOutputRef.current!==0))return;const task=recovery.claim();if(task)void run('A3別経路（試作）',task,true)();}"
 },
 {
  "before": "        <ArchitecturalOpeningNativePdfDownload document={doc} activeLevelId={activeLevelId} filenameStem={drawingStem()} busy={busy} run={run}/>",
  "after": "        <YoruHierarchyReferenceExportControlV1 action={yoruHierarchyReferenceAction} busy={busy==='整理参考図ZIP'} disabled={busy!==null} onClick={requestYoruHierarchyReference}/>\n        <ArchitecturalOpeningNativePdfDownload document={doc} activeLevelId={activeLevelId} filenameStem={drawingStem()} busy={busy} run={run}/>"
 },
 {
  "before": "busy={busy!==null} readOnly={readOnly} onOutputStart={recovery.invalidate}/>",
  "after": "busy={busy!==null} readOnly={readOnly} onOutputStart={()=>{yoruHierarchyReferenceAction?.invalidate();recovery.invalidate();}}/>"
 }
] as const;

function transform(source:string,sourceSHA:string,pin:string,edits:ReadonlyArray<Readonly<{before:string;after:string}>>){
 if(sourceSHA!==pin)throw Error('YORU private source differs; requalification required.');
 let s=source;
 for(const e of edits){const i=s.indexOf(e.before);if(i<0||i!==s.lastIndexOf(e.before)||s.includes(e.after))throw Error('YORU private anchor mismatch.');s=s.replace(e.before,()=>e.after);}
 let inverse=s;
 for(const e of [...edits].reverse()){const i=inverse.indexOf(e.after);if(i<0||i!==inverse.lastIndexOf(e.after))throw Error('YORU private inverse anchor mismatch.');inverse=inverse.replace(e.after,()=>e.before);}
 if(inverse!==source)throw Error('YORU private inverse mismatch.');
 return s;
}
export function transformYoruHierarchyReferencePrivateAppV1(source:string,sha:string){return transform(source,sha,YORU_HIERARCHY_PRIVATE_APP_SOURCE_SHA,YORU_HIERARCHY_PRIVATE_APP_EDITS)}
export function transformYoruHierarchyReferencePrivatePanelV1(source:string,sha:string){return transform(source,sha,YORU_HIERARCHY_PRIVATE_PANEL_SOURCE_SHA,YORU_HIERARCHY_PRIVATE_PANEL_EDITS)}
