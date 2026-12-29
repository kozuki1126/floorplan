/** Exact-build-only App/ExportPanel transform. Ordinary source is never edited.
 * This small module remains independent from all drawing/asset imports. */
export const ATELIER_PRIVATE_APP_SOURCE_SHA='cd8da255c69ba9b52154ab36572d6972724e5e61ba2eac42a0bface2bcc37601';
export const ATELIER_PRIVATE_PANEL_SOURCE_SHA='19de773c9aad4946147498a586233bb33485f872dcd792f3942c41748af7aecd';
const FLAG='VITE_ATELIER_DRAWING_REFERENCE_CHAIN_V1_PRIVATE';
const OTHER=['VITE_FLOOR_POINT_PLACEMENT_PILOT','VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE','VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE','VITE_OPENING_LOCATION_PAIRED_DRAWING_V2_PRIVATE','VITE_GENERIC_OPENING_DETAIL_REFERENCE_V1_PRIVATE'] as const;
export function resolveAtelierDrawingReferencePrivateBuildV1(env:Readonly<Record<string,string|undefined>>){
 const enabled=env[FLAG]==='1';
 if(enabled&&OTHER.some(k=>env[k]==='1'))throw Error('Private ATELIER drawing reference cannot be combined with another private UI pilot.');
 return enabled;
}
export const ATELIER_PRIVATE_APP_EDITS=[
 {
  "before": "import { ExportPanel } from './components/ExportPanel';",
  "after": "import { ExportPanel } from './components/ExportPanel';\r\nimport {useAtelierDrawingReferenceAppActionV1} from './components/useAtelierDrawingReferenceAppActionV1';\r\nimport {captureAtelierReferenceNativeSourceV1,type AtelierReferenceNativeSourceV1,type AtelierReferenceScopeV1} from './lib/atelierDrawingReferenceSessionV1';"
 },
 {
  "before": "  const [history, dispatch] = useReducer(historyReducer, undefined, () => {",
  "after": "  const atelierNativeReferenceRef=useRef<AtelierReferenceNativeSourceV1|null>(null);\r\n  const [history, dispatch] = useReducer(historyReducer, undefined, () => {"
 },
 {
  "before": "    const doc = createInitialDocument();",
  "after": "    const doc = createInitialDocument();\r\n    atelierNativeReferenceRef.current=captureAtelierReferenceNativeSourceV1(doc,'initial-restoration',0);"
 },
 {
  "before": "  const invalidateWalkthroughReplacement=useCallback(()=>{setWalkthroughReplacementEpoch(++walkthroughReplacementRef.current);},[]);",
  "after": "  const invalidateWalkthroughReplacement=useCallback(()=>{atelierNativeReferenceRef.current=null;setWalkthroughReplacementEpoch(++walkthroughReplacementRef.current);},[]);"
 },
 {
  "before": "    invalidateWalkthroughReplacement();\r\n    dispatch({ type: 'reset', next: historyStateFromDocument(doc), reason: 'confirmed-document-import' });",
  "after": "    invalidateWalkthroughReplacement();\r\n    atelierNativeReferenceRef.current=captureAtelierReferenceNativeSourceV1(doc,'confirmed-import',walkthroughReplacementRef.current,raw);\r\n    dispatch({ type: 'reset', next: historyStateFromDocument(doc), reason: 'confirmed-document-import' });"
 },
 {
  "before": "    invalidateWalkthroughReplacement();\r\n    dispatch({ type: 'restoreSnapshot', next: historyStateFromDocument(doc), reason: 'confirmed-snapshot-restore' });",
  "after": "    invalidateWalkthroughReplacement();\r\n    atelierNativeReferenceRef.current=captureAtelierReferenceNativeSourceV1(doc,'confirmed-snapshot-restore',walkthroughReplacementRef.current);\r\n    dispatch({ type: 'restoreSnapshot', next: historyStateFromDocument(doc), reason: 'confirmed-snapshot-restore' });"
 },
 {
  "before": "  const walkthroughSidecar=useWalkthroughSidecarAppSession(documentValue,walkthroughReplacementEpoch,walkthroughReplacementRef,{",
  "after": "  const atelierHistoryRef=useRef(history);atelierHistoryRef.current=history;\r\n  const atelierScopeAllowed=viewMode==='plan'&&rightTab==='export'&&rightPanelOpen&&!focusMode&&activeDrawer!=='left'&&!topologyPending&&!dimensionReferenceSession&&!tenantConceptActive&&!tenantConceptIntent&&pendingThreeExports===0&&!gestureBaseRef.current;\r\n  const atelierScopeLiveRef=useRef(atelierScopeAllowed);atelierScopeLiveRef.current=atelierScopeAllowed;\r\n  const atelierReferenceScope:AtelierReferenceScopeV1={source:atelierNativeReferenceRef.current,liveDocument:documentValue,owner:history,presentOwner:history.present,replacementEpoch:walkthroughReplacementEpoch,levelId:resolvedActiveLevelId,levelGeneration:levelSelectionGenerationRef.current,modeGeneration:interactionModeTransitionGenerationRef.current,interactionMode,viewMode,scopeAllowed:atelierScopeAllowed,startAllowed:atelierScopeAllowed&&!appDialog.open};\r\n  const atelierReferenceAction=useAtelierDrawingReferenceAppActionV1(atelierReferenceScope,expected=>appMountedRef.current&&atelierNativeReferenceRef.current===expected.source&&atelierHistoryRef.current===expected.owner&&presentRef.current===expected.presentOwner&&walkthroughReplacementRef.current===expected.replacementEpoch&&activeLevelIdRef.current===expected.levelId&&levelSelectionGenerationRef.current===expected.levelGeneration&&interactionModeTransitionGenerationRef.current===expected.modeGeneration&&interactionModeRef.current===expected.interactionMode&&frontageAuthoringLiveRef.current.viewMode==='plan'&&frontageAuthoringLiveRef.current.rightTab==='export'&&!frontageAuthoringLiveRef.current.topologyPending&&!gestureBaseRef.current&&!tenantConceptActiveRef.current&&atelierScopeLiveRef.current,showConfirm);\r\n  const walkthroughSidecar=useWalkthroughSidecarAppSession(documentValue,walkthroughReplacementEpoch,walkthroughReplacementRef,{"
 },
 {
  "before": "<ExportPanel readOnly={interactionMode === 'viewing'} document={documentValue}",
  "after": "<ExportPanel atelierReferenceAction={atelierReferenceAction} readOnly={interactionMode === 'viewing'} document={documentValue}"
 }
] as const;
export const ATELIER_PRIVATE_PANEL_EDITS=[
 {
  "before": "import { useEffect, useRef, useState, type ReactNode } from 'react';",
  "after": "import { useEffect, useRef, useState, type ReactNode } from 'react';\nimport {AtelierReferenceExportControlV1,type AtelierDrawingReferenceActionV1} from './useAtelierDrawingReferenceAppActionV1';"
 },
 {
  "before": "interface ExportPanelProps {",
  "after": "interface ExportPanelProps {\n  atelierReferenceAction?: AtelierDrawingReferenceActionV1;"
 },
 {
  "before": "onImport, walkthroughPackage }: ExportPanelProps)",
  "after": "onImport, walkthroughPackage, atelierReferenceAction }: ExportPanelProps)"
 },
 {
  "before": "  const privateWalkthrough=PRIVATE_W5_ENABLED_V4&&walkthroughPackage!==undefined;",
  "after": "  const privateWalkthrough=PRIVATE_W5_ENABLED_V4&&walkthroughPackage!==undefined;\n  const privateAtelier=atelierReferenceAction!==undefined;"
 },
 {
  "before": "  const walkthroughBusyRef=useRef(false),ordinaryOutputRef=useRef(0);",
  "after": "  const walkthroughBusyRef=useRef(false),ordinaryOutputRef=useRef(0);\n  const atelierBusyRef=useRef(false);"
 },
 {
  "before": "    if (busy||(privateWalkthrough&&walkthroughBusyRef.current)) return;",
  "after": "    if (busy||(privateWalkthrough&&walkthroughBusyRef.current)||(privateAtelier&&(atelierBusyRef.current||ordinaryOutputRef.current!==0))) return;"
 },
 {
  "before": "    if(privateWalkthrough)ordinaryOutputRef.current++;",
  "after": "    if(privateWalkthrough||privateAtelier)ordinaryOutputRef.current++;"
 },
 {
  "before": "      if(privateWalkthrough)ordinaryOutputRef.current=Math.max(0,ordinaryOutputRef.current-1);",
  "after": "      if(privateWalkthrough||privateAtelier)ordinaryOutputRef.current=Math.max(0,ordinaryOutputRef.current-1);"
 },
 {
  "before": "  const items: { label: string; icon: React.ReactNode; handler: () => void; note: string }[] = [",
  "after": "  const requestAtelierReference=async()=>{\n    if(!privateAtelier||!atelierReferenceAction?.ready||busy||sampleBusyRef.current||atelierBusyRef.current||ordinaryOutputRef.current!==0)return;\n    atelierBusyRef.current=true;setBusy('日本語参考SVG');setMessage(null);\n    try{recovery.invalidate();const result=await atelierReferenceAction.request();setMessage({text:result.message,tone:result.state==='saved'?'success':result.state==='cancelled'?'neutral':'warning'});}\n    catch{setMessage({text:'参考SVGを書き出せませんでした',tone:'error'});}\n    finally{atelierBusyRef.current=false;setBusy(null);}\n  };\n  const items: { label: string; icon: React.ReactNode; handler: () => void; note: string }[] = ["
 },
 {
  "before": "        if(busy)return;\n        const pending=recovery.begin();",
  "after": "        if(busy||(privateAtelier&&(atelierBusyRef.current||ordinaryOutputRef.current!==0)))return;\n        const pending=recovery.begin();"
 },
 {
  "before": "onClick:()=>{const task=recovery.claim();if(task)void run('A3別経路（試作）',task,true)();}",
  "after": "onClick:()=>{if(privateAtelier&&(atelierBusyRef.current||ordinaryOutputRef.current!==0))return;const task=recovery.claim();if(task)void run('A3別経路（試作）',task,true)();}"
 },
 {
  "before": "        <ArchitecturalOpeningNativePdfDownload document={doc} activeLevelId={activeLevelId} filenameStem={drawingStem()} busy={busy} run={run}/>",
  "after": "        <AtelierReferenceExportControlV1 action={atelierReferenceAction} busy={busy==='日本語参考SVG'} disabled={busy!==null} onClick={requestAtelierReference}/>\n        <ArchitecturalOpeningNativePdfDownload document={doc} activeLevelId={activeLevelId} filenameStem={drawingStem()} busy={busy} run={run}/>"
 },
 {
  "before": "busy={busy!==null} readOnly={readOnly} onOutputStart={recovery.invalidate}/>",
  "after": "busy={busy!==null} readOnly={readOnly} onOutputStart={()=>{atelierReferenceAction?.invalidate();recovery.invalidate();}}/>"
 }
] as const;

function transform(source:string,sourceSHA:string,pin:string,edits:ReadonlyArray<Readonly<{before:string;after:string}>>){
 if(sourceSHA!==pin)throw Error('ATELIER private source differs; requalification required.');
 let s=source;
 for(const e of edits){const i=s.indexOf(e.before);if(i<0||i!==s.lastIndexOf(e.before)||s.includes(e.after))throw Error('ATELIER private anchor mismatch.');s=s.replace(e.before,()=>e.after);}
 let inverse=s;
 for(const e of [...edits].reverse()){const i=inverse.indexOf(e.after);if(i<0||i!==inverse.lastIndexOf(e.after))throw Error('ATELIER private inverse anchor mismatch.');inverse=inverse.replace(e.after,()=>e.before);}
 if(inverse!==source)throw Error('ATELIER private inverse mismatch.');
 return s;
}
export function transformAtelierReferencePrivateAppV1(source:string,sha:string){return transform(source,sha,ATELIER_PRIVATE_APP_SOURCE_SHA,ATELIER_PRIVATE_APP_EDITS)}
export function transformAtelierReferencePrivatePanelV1(source:string,sha:string){return transform(source,sha,ATELIER_PRIVATE_PANEL_SOURCE_SHA,ATELIER_PRIVATE_PANEL_EDITS)}
