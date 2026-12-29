/** Explicit developer-only pre-transform. Default runtime has no imports or changes. */
export const GENERIC_OPENING_APP_SHA='cd8da255c69ba9b52154ab36572d6972724e5e61ba2eac42a0bface2bcc37601';
export const GENERIC_OPENING_PANEL_SHA='19de773c9aad4946147498a586233bb33485f872dcd792f3942c41748af7aecd';
export const GENERIC_OPENING_PRIVATE_ENV='VITE_GENERIC_OPENING_DETAIL_REFERENCE_V1_PRIVATE';
const CONFLICTS=['VITE_FLOOR_POINT_PLACEMENT_PILOT','VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE','VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE','VITE_OPENING_LOCATION_PAIRED_DRAWING_V2_PRIVATE'];
export function resolveGenericOpeningPrivateBuild(env:Readonly<Record<string,string|undefined>>){
 const enabled=env[GENERIC_OPENING_PRIVATE_ENV]==='1';
 if(enabled&&CONFLICTS.some(k=>env[k]==='1'))throw Error('Private generic opening reference cannot be combined with other private UI pilots.');
 return enabled;
}
const once=(s:string,x:string)=>x.length>0&&s.indexOf(x)>=0&&s.indexOf(x)===s.lastIndexOf(x);
type Edit=Readonly<{before:string;after:string}>;
function exactEdits(source:string,sourceSha:string,expectedSha:string,edits:readonly Edit[]){
 if(sourceSha!==expectedSha)throw Error('Generic opening private source differs; requalification required.');
 let out=source;
 for(const e of edits){
  if(!once(out,e.before)||out.includes(e.after))throw Error('Generic opening private injection anchor changed.');
  out=out.replace(e.before,()=>e.after);
 }
 let inverse=out;
 for(const e of [...edits].reverse()){
  if(!once(inverse,e.after))throw Error('Generic opening private injection inverse ambiguous.');
  inverse=inverse.replace(e.after,()=>e.before);
 }
 if(inverse!==source)throw Error('Generic opening private injection inverse mismatch.');
 return out;
}
export const genericOpeningAppEdits:readonly Edit[]=[{
 before:'<ExportPanel readOnly={interactionMode',
 after:'<ExportPanel genericOpeningRequestConsent={showConfirm} genericOpeningScopeAllowed={!topologyPending&&pendingThreeExports===0&&!dimensionReferenceSession&&!tenantConceptActive&&!tenantConceptIntent} genericOpeningLaunchAllowed={!appDialog.open} genericOpeningCaptureOwner={()=>{const owner=history.present,epoch=walkthroughReplacementEpoch,levelId=resolvedActiveLevelId,levelGeneration=levelSelectionGenerationRef.current,modeGeneration=interactionModeTransitionGenerationRef.current;return ()=>walkthroughPackageLiveGuard(owner,epoch,levelId)&&levelSelectionGenerationRef.current===levelGeneration&&interactionModeTransitionGenerationRef.current===modeGeneration;}} readOnly={interactionMode',
}];
const IMPORT="import { useEffect, useRef, useState, type ReactNode } from 'react';";
const PROPS='interface ExportPanelProps {';
const SIGNATURE='onImport, walkthroughPackage }: ExportPanelProps)';
const LOCK='  const walkthroughBusyRef=useRef(false),ordinaryOutputRef=useRef(0);';
const GUARD='    if (busy||(privateWalkthrough&&walkthroughBusyRef.current)) return;';
const START='    try {\n      // Give React one completed paint opportunity to expose aria-busy / "書き出し中".';
const FINISH='      if(privateWalkthrough)ordinaryOutputRef.current=Math.max(0,ordinaryOutputRef.current-1);\n      setBusy(null);';
const SLOT='        <ArchitecturalOpeningNativePdfDownload document={doc} activeLevelId={activeLevelId} filenameStem={drawingStem()} busy={busy} run={run}/>';
export const genericOpeningPanelEdits:readonly Edit[]=[
 {before:IMPORT,after:IMPORT+"\nimport {GenericOpeningDetailPrivateDownload} from './GenericOpeningDetailPrivateDownload';"},
 {before:PROPS,after:PROPS+"\n  genericOpeningRequestConsent?: import('./AppDialog').AppDialogController['confirm'];\n  genericOpeningScopeAllowed?:boolean;\n  genericOpeningLaunchAllowed?:boolean;\n  genericOpeningCaptureOwner?:()=>()=>boolean;"},
 {before:SIGNATURE,after:'onImport, walkthroughPackage, genericOpeningRequestConsent, genericOpeningScopeAllowed, genericOpeningLaunchAllowed, genericOpeningCaptureOwner }: ExportPanelProps)'},
 {before:LOCK,after:LOCK+'\n  const privateGenericOpeningRunRef=useRef(false);\n  const privateGenericOpeningBound=typeof genericOpeningRequestConsent===\'function\'&&typeof genericOpeningScopeAllowed===\'boolean\'&&typeof genericOpeningLaunchAllowed===\'boolean\'&&typeof genericOpeningCaptureOwner===\'function\';'},
 {before:GUARD,after:'    if (busy||(privateGenericOpeningBound&&privateGenericOpeningRunRef.current)||(privateWalkthrough&&walkthroughBusyRef.current)) return;'},
 {before:START,after:'    try {\n      if(privateGenericOpeningBound)privateGenericOpeningRunRef.current=true;\n      // Give React one completed paint opportunity to expose aria-busy / "書き出し中".'},
 {before:FINISH,after:'      privateGenericOpeningRunRef.current=false;\n'+FINISH},
 {before:SLOT,after:'        {privateGenericOpeningBound&&<GenericOpeningDetailPrivateDownload document={doc} activeLevelId={activeLevelId} filenameStem={drawingStem()} busy={busy} run={run} scopeAllowed={genericOpeningScopeAllowed} launchAllowed={genericOpeningLaunchAllowed} captureOwner={genericOpeningCaptureOwner} requestConsent={genericOpeningRequestConsent} canStart={()=>busy===null&&!privateGenericOpeningRunRef.current}/>}\n'+SLOT},
];
export function transformGenericOpeningPrivateApp(source:string,sha:string){return exactEdits(source,sha,GENERIC_OPENING_APP_SHA,genericOpeningAppEdits);}
export function transformGenericOpeningPrivateExportPanel(source:string,sha:string){return exactEdits(source,sha,GENERIC_OPENING_PANEL_SHA,genericOpeningPanelEdits);}
