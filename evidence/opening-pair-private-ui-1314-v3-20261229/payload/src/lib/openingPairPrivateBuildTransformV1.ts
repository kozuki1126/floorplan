/** Developer-only exact source transform. Default graph never imports the
 * paired opening UI. The selected ExportPanel stays a single implementation.
 * Any future incompatible source drift fails the private build closed. */
export const OPENING_PAIR_PANEL_SOURCE_SHA='19de773c9aad4946147498a586233bb33485f872dcd792f3942c41748af7aecd';
export function resolveOpeningPairPrivateBuild(env:Readonly<Record<string,string|undefined>>){
 const enabled=env.VITE_OPENING_LOCATION_PAIRED_DRAWING_V2_PRIVATE==='1';
 if(enabled&&(env.VITE_FLOOR_POINT_PLACEMENT_PILOT==='1'||env.VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE==='1'||env.VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE==='1'))throw Error('Private opening pair cannot be combined with other private UI pilots.');
 return enabled;
}
export const OPENING_PAIR_APP_SOURCE_SHA='cd8da255c69ba9b52154ab36572d6972724e5e61ba2eac42a0bface2bcc37601';
export const openingPairPrivateAppEdit={before:'<ExportPanel readOnly={interactionMode',after:'<ExportPanel openingPairRequestConsent={showConfirm} readOnly={interactionMode'} as const;
export function transformOpeningPairPrivateApp(source:string,sourceSHA256:string){
 if(sourceSHA256!==OPENING_PAIR_APP_SOURCE_SHA||!once(source,openingPairPrivateAppEdit.before)||source.includes(openingPairPrivateAppEdit.after))throw Error('Opening pair private App source differs; requalification required.');
 const out=source.replace(openingPairPrivateAppEdit.before,()=>openingPairPrivateAppEdit.after);
 if(!once(out,openingPairPrivateAppEdit.after)||out.replace(openingPairPrivateAppEdit.after,()=>openingPairPrivateAppEdit.before)!==source)throw Error('Opening pair private App inverse mismatch.');
 return out;
}
const IMPORT="import { useEffect, useRef, useState, type ReactNode } from 'react';";
const PROPS='interface ExportPanelProps {';
const SIGNATURE='onImport, walkthroughPackage }: ExportPanelProps)';
const LOCK='  const walkthroughBusyRef=useRef(false),ordinaryOutputRef=useRef(0);';
const GUARD='    if (busy||(privateWalkthrough&&walkthroughBusyRef.current)) return;';
const START='    try {\n      // Give React one completed paint opportunity to expose aria-busy / "書き出し中".';
const FINISH='      if(privateWalkthrough)ordinaryOutputRef.current=Math.max(0,ordinaryOutputRef.current-1);\n      setBusy(null);';
const SLOT='        <ArchitecturalOpeningNativePdfDownload document={doc} activeLevelId={activeLevelId} filenameStem={drawingStem()} busy={busy} run={run}/>';
export const openingPairPrivatePanelEdits:ReadonlyArray<Readonly<{before:string;after:string}>>=[
 {before:IMPORT,after:IMPORT+"\nimport {OpeningPairPrivateDownload} from './OpeningPairPrivateDownload';"},
 {before:PROPS,after:PROPS+"\n  openingPairRequestConsent: import('./AppDialog').AppDialogController['confirm'];"},
 {before:SIGNATURE,after:'onImport, walkthroughPackage, openingPairRequestConsent }: ExportPanelProps)'},
 {before:LOCK,after:LOCK+'\n  const privateOpeningPairRunRef=useRef(false);'},
 {before:GUARD,after:'    if (busy||privateOpeningPairRunRef.current||(privateWalkthrough&&walkthroughBusyRef.current)) return;'},
 {before:START,after:'    try {\n      privateOpeningPairRunRef.current=true;\n      // Give React one completed paint opportunity to expose aria-busy / "書き出し中".'},
 {before:FINISH,after:'      privateOpeningPairRunRef.current=false;\n'+FINISH},
 {before:SLOT,after:'        <OpeningPairPrivateDownload document={doc} activeLevelId={activeLevelId} filenameStem={drawingStem()} busy={busy} run={run} requestConsent={openingPairRequestConsent} canStart={()=>busy===null&&!privateOpeningPairRunRef.current}/>\n'+SLOT},
];
const once=(s:string,x:string)=>x.length>0&&s.indexOf(x)>=0&&s.indexOf(x)===s.lastIndexOf(x);
export function transformOpeningPairPrivateExportPanel(source:string,sourceSHA256:string){
 if(sourceSHA256!==OPENING_PAIR_PANEL_SOURCE_SHA)throw Error('Opening pair private ExportPanel source differs; requalification required.');
 let out=source;
 for(const e of openingPairPrivatePanelEdits){
  if(!once(out,e.before)||out.includes(e.after))throw Error('Opening pair private injection anchor changed.');
  out=out.replace(e.before,()=>e.after);
 }
 let inverse=out;
 for(const e of [...openingPairPrivatePanelEdits].reverse()){
  if(!once(inverse,e.after))throw Error('Opening pair private injection inverse ambiguous.');
  inverse=inverse.replace(e.after,()=>e.before);
 }
 if(inverse!==source)throw Error('Opening pair private injection inverse mismatch.');
 return out;
}
