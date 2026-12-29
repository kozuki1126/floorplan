import { defineConfig, type Plugin } from 'vite';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { fileURLToPath } from 'node:url';
import { resolvePrivateWalkthroughBuildV4 } from './src/lib/walkthroughPrivateFlagV4';
import {resolveOpeningPairPrivateBuild,transformOpeningPairPrivateExportPanel,transformOpeningPairPrivateApp} from './src/lib/openingPairPrivateBuildTransformV1';
import {resolveAtelierDrawingReferencePrivateBuildV1,transformAtelierReferencePrivateAppV1,transformAtelierReferencePrivatePanelV1} from './src/lib/atelierDrawingReferencePrivateBuildTransformV1';
import {resolveYoruHierarchyReferencePrivateBuildV1,transformYoruHierarchyReferencePrivateAppV1,transformYoruHierarchyReferencePrivatePanelV1} from './src/lib/yoruHierarchyReferencePrivateBuildV1';
import {resolveHibikiContinuationDrawingReferencePrivateBuildV2,transformHibikiContinuationReferencePrivateAppV2,transformHibikiContinuationReferencePrivatePanelV2} from './src/lib/hibikiContinuationReferencePrivateBuildTransformV2';
import {resolveHibikiLinkedPrimaryPrivateBuildV3,transformHibikiLinkedPrimaryPrivateAppV3,transformHibikiLinkedPrimaryPrivatePanelV3} from './src/lib/hibikiLinkedPrimaryPrivateAppTransformV3';
import {transformHibikiLinkedPrimaryPlanSvgV3} from './src/lib/hibikiLinkedPrimaryPrivatePlanTransformV3';
import {resolveFosPrivateReferenceBuildV1,transformFosPrivateReferenceAppV1} from './src/lib/fosPrivateReferenceBuildTransformV1';
import {resolveHibikiLinkedPrimaryPrivateBuildV4,transformHibikiLinkedPrimaryPrivateAppV4,transformHibikiLinkedPrimaryPrivatePanelV4} from './src/lib/hibikiLinkedPrimaryPrivateAppTransformV4';
import {resolveTenantHandoffCoveragePrivateBuildV1,transformTenantHandoffCoveragePrivateAppV1} from './src/lib/tenantHandoffCoveragePrivateBuildV1';
import {resolveHibikiHierarchyReferenceBuildV1,transformHibikiHierarchyReferenceAppV1,transformHibikiHierarchyReferencePanelV1} from './src/lib/hibikiHierarchyReferencePrivateBuildV1';
import {resolveHibikiNativeContinuationPdfBuildV1,transformHibikiNativeContinuationPdfAppV1,transformHibikiNativeContinuationPdfPanelV1} from './src/lib/hibikiNativeContinuationPdfPrivateBuildV1';
import {resolveHibikiFullNativePdfBuildV2,transformHibikiFullNativePdfAppV2,transformHibikiFullNativePdfPanelV2} from './src/lib/hibikiFullNativePdfPrivateBuildV2';
import {A3_NATIVE_VECTOR_FONT_SPEC_V1} from './src/lib/a3NativeVectorFontSpecV1';
import {resolveArchiveGeneratedPrivateBuildV1,transformArchiveGeneratedPrivateAppV1} from './src/lib/archiveGeneratedPrivateBuildTransformV1';
import {resolveArchiveGeneratedPrivateBuildV2,transformArchiveGeneratedPrivateAppV2,BAGGING_PRIVATE_TRANSPORTS_V2,baggingPrivateTransportFileV2} from './src/lib/archiveGeneratedPrivateBuildTransformV2';
import {resolveArchiveGeneratedPrivateBuildV3,transformArchiveGeneratedPrivateAppV3,EQUIPMENT_PRIVATE_TRANSPORTS_V3,equipmentPrivateTransportFileV3} from './src/lib/archiveGeneratedPrivateBuildTransformV3';
import {transformArchiveBL031PrivateLegacyV1} from './src/lib/archiveBL031PrivateLegacyTransformV1';
import {resolveExternalBuiltinDeliveryPrivateV1,transformExternalBuiltinDeliveryV1,EXTERNAL_BUILTIN_DELIVERY_PINS_V1,EXTERNAL_BUILTIN_TRANSFORM_SHA_V1,externalBuiltinFileV1} from './src/lib/externalBuiltinDeliveryBuildV1';
import {resolveFloorPointExtendedPrivateBuildV2,transformFloorPointExtendedIntentV2,transformFloorPointExtendedInspectorV2} from './src/lib/floorPointExtendedPrivateBuildV2';
import {resolveFloorPointKeyboardAnchorBuildV1,transformFloorPointKeyboardEditorV1,transformFloorPointKeyboardControlsV1} from './src/lib/floorPointKeyboardAnchorPrivateBuildV1';
import {resolveFloorPointImeBuildV1,transformFloorPointImeAppV1,transformFloorPointImeEditorV1,transformFloorPointImeControlsV1} from './src/lib/floorPointImePrivateBuildV1';
import {resolveFloorPointCompactTouchBuildV1,transformFloorPointCompactEditorV1,transformFloorPointCompactControlsV1} from './src/lib/floorPointCompactTouchPrivateBuildV1';
import {transformInspectorCompactWallGapV1} from './src/lib/inspectorCompactWallGapBuildV1';

// Private source pilots only. Neither alias participates in the ordinary graph
// unless its exact developer flag is explicitly set to the literal value 1.
const tenantHandoffCoveragePrivate=resolveTenantHandoffCoveragePrivateBuildV1(process.env);
const hibikiHierarchyReferencePrivate=resolveHibikiHierarchyReferenceBuildV1(process.env);
const floorPointPilot=process.env.VITE_FLOOR_POINT_PLACEMENT_PILOT==='1';
const fictionalCatalogPilot=process.env.VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE==='1';
const privateW5=resolvePrivateWalkthroughBuildV4(process.env);
const openingPairPrivate=resolveOpeningPairPrivateBuild(process.env);
const atelierReferencePrivate=resolveAtelierDrawingReferencePrivateBuildV1(process.env);
const hibikiContinuationPrivate=resolveHibikiContinuationDrawingReferencePrivateBuildV2(process.env);
const hibikiLinkedPrimaryPrivate=resolveHibikiLinkedPrimaryPrivateBuildV3(process.env);
const hibikiLinkedPrimaryV4Private=resolveHibikiLinkedPrimaryPrivateBuildV4(process.env);
const hibikiNativeContinuationPdf=resolveHibikiNativeContinuationPdfBuildV1(process.env);
const hibikiFullNativePdfV2=resolveHibikiFullNativePdfBuildV2(process.env);
const fosPrivateReference=resolveFosPrivateReferenceBuildV1(process.env);
const archiveGeneratedPrivate=resolveArchiveGeneratedPrivateBuildV1(process.env);
const archiveGeneratedV2Private=resolveArchiveGeneratedPrivateBuildV2(process.env);
const archiveGeneratedV3Private=resolveArchiveGeneratedPrivateBuildV3(process.env);
const externalBuiltinDeliveryV1=resolveExternalBuiltinDeliveryPrivateV1(process.env);
const floorPointExtended=resolveFloorPointExtendedPrivateBuildV2(process.env);
const floorPointKeyboardAnchor=resolveFloorPointKeyboardAnchorBuildV1(process.env);
const floorPointIme=resolveFloorPointImeBuildV1(process.env);
const floorPointCompactTouch=resolveFloorPointCompactTouchBuildV1(process.env);
const yoruHierarchyReferencePrivate=resolveYoruHierarchyReferencePrivateBuildV1(process.env);
const openingPairPanelPath=fileURLToPath(new URL('./src/components/ExportPanel.tsx',import.meta.url)).replace(/\\/g,'/');
const openingPairAppPath=fileURLToPath(new URL('./src/App.tsx',import.meta.url)).replace(/\\/g,'/');
const tenantHandoffCoveragePlugin:Plugin={name:'floorplan-private-tenant-handoff-coverage-v1',enforce:'pre',transform(code,id){
  const path=id.replace(/\\/g,'/');return path===openingPairAppPath?{code:transformTenantHandoffCoveragePrivateAppV1(code,createHash('sha256').update(code,'utf8').digest('hex')),map:null}:null;
}};
const openingPairPlugin:Plugin={name:'floorplan-private-opening-pair-v2',enforce:'pre',transform(code,id){
  const path=id.replace(/\\/g,'/');
  if(path===openingPairAppPath)return {code:transformOpeningPairPrivateApp(code,createHash('sha256').update(code,'utf8').digest('hex')),map:null};
  if(path!==openingPairPanelPath)return null;
  return {code:transformOpeningPairPrivateExportPanel(code,createHash('sha256').update(code,'utf8').digest('hex')),map:null};
}};
const atelierReferencePlugin:Plugin={name:'floorplan-private-atelier-drawing-reference-v1',enforce:'pre',transform(code,id){
  const path=id.replace(/\\/g,'/');
  if(path===openingPairAppPath)return {code:transformAtelierReferencePrivateAppV1(code,createHash('sha256').update(code,'utf8').digest('hex')),map:null};
  if(path!==openingPairPanelPath)return null;
  return {code:transformAtelierReferencePrivatePanelV1(code,createHash('sha256').update(code,'utf8').digest('hex')),map:null};
}};
const yoruHierarchyReferencePlugin:Plugin={name:'floorplan-private-yoru-hierarchy-reference-v1',enforce:'pre',transform(code,id){
  const path=id.replace(/\\/g,'/');
  if(path===openingPairAppPath)return {code:transformYoruHierarchyReferencePrivateAppV1(code,createHash('sha256').update(code,'utf8').digest('hex')),map:null};
  if(path!==openingPairPanelPath)return null;
  return {code:transformYoruHierarchyReferencePrivatePanelV1(code,createHash('sha256').update(code,'utf8').digest('hex')),map:null};
}};
const hibikiContinuationPlugin:Plugin={name:'floorplan-private-hibiki-continuation-reference-v2',enforce:'pre',transform(code,id){
  const path=id.replace(/\\/g,'/');
  if(path===openingPairAppPath)return {code:transformHibikiContinuationReferencePrivateAppV2(code,createHash('sha256').update(code,'utf8').digest('hex')),map:null};
  if(path!==openingPairPanelPath)return null;
  return {code:transformHibikiContinuationReferencePrivatePanelV2(code,createHash('sha256').update(code,'utf8').digest('hex')),map:null};
}};
const hibikiLinkedPrimaryPlanPath=fileURLToPath(new URL('./src/lib/planSvg.ts',import.meta.url)).replace(/\\/g,'/');
const hibikiLinkedPrimaryPlugin:Plugin={name:'floorplan-private-hibiki-linked-primary-v3',enforce:'pre',transform(code,id){
  const path=id.replace(/\\/g,'/');
  if(path===openingPairAppPath)return {code:transformHibikiLinkedPrimaryPrivateAppV3(code,createHash('sha256').update(code,'utf8').digest('hex')),map:null};
  if(path===openingPairPanelPath)return {code:transformHibikiLinkedPrimaryPrivatePanelV3(code,createHash('sha256').update(code,'utf8').digest('hex')),map:null};
  if(path===hibikiLinkedPrimaryPlanPath)return {code:transformHibikiLinkedPrimaryPlanSvgV3(code,createHash('sha256').update(code,'utf8').digest('hex')),map:null};
  return null;
}};
const hibikiLinkedPrimaryV4Plugin:Plugin={name:'floorplan-private-hibiki-linked-primary-v4',enforce:'pre',transform(code,id){
  const path=id.replace(/\\/g,'/');
  if(path===openingPairAppPath)return {code:(hibikiHierarchyReferencePrivate?transformHibikiHierarchyReferenceAppV1:transformHibikiLinkedPrimaryPrivateAppV4)(code,createHash('sha256').update(code,'utf8').digest('hex')),map:null};
  if(path===openingPairPanelPath)return {code:(hibikiHierarchyReferencePrivate?transformHibikiHierarchyReferencePanelV1:transformHibikiLinkedPrimaryPrivatePanelV4)(code,createHash('sha256').update(code,'utf8').digest('hex')),map:null};
  if(path===hibikiLinkedPrimaryPlanPath)return {code:transformHibikiLinkedPrimaryPlanSvgV3(code,createHash('sha256').update(code,'utf8').digest('hex')),map:null};
  return null;
}};
const hibikiNativeContinuationPdfPlugin:Plugin={name:'floorplan-private-hibiki-native-continuation-pdf-v1',enforce:'pre',transform(code,id){
  const path=id.replace(/\\/g,'/');
  if(path===openingPairAppPath)return {code:(hibikiFullNativePdfV2?transformHibikiFullNativePdfAppV2:transformHibikiNativeContinuationPdfAppV1)(code,createHash('sha256').update(code,'utf8').digest('hex')),map:null};
  if(path===openingPairPanelPath)return {code:(hibikiFullNativePdfV2?transformHibikiFullNativePdfPanelV2:transformHibikiNativeContinuationPdfPanelV1)(code,createHash('sha256').update(code,'utf8').digest('hex')),map:null};
  if(path===hibikiLinkedPrimaryPlanPath)return {code:transformHibikiLinkedPrimaryPlanSvgV3(code,createHash('sha256').update(code,'utf8').digest('hex')),map:null};
  return null;
},generateBundle(){
  const bytes=readFileSync(new URL('./src/lib/a3NativeVectorFontPackV1.json',import.meta.url));
  if(bytes.length!==A3_NATIVE_VECTOR_FONT_SPEC_V1.bytes||createHash('sha256').update(bytes).digest('hex')!==A3_NATIVE_VECTOR_FONT_SPEC_V1.sha256)throw Error('Native continuation PDF font pack integrity HOLD.');
  this.emitFile({type:'asset',fileName:'a3-vector-fonts/v1.floorplan-a3-native-vector-fontpack.json',source:bytes});
}};
const fosPrivateReferencePlugin:Plugin={name:'floorplan-private-fos-reference-v1',enforce:'pre',transform(code,id){
  const path=id.replace(/\\/g,'/');
  return path===openingPairAppPath?{code:transformFosPrivateReferenceAppV1(code,createHash('sha256').update(code,'utf8').digest('hex')),map:null}:null;
}};
const archiveBL031LegacyPanelPath=fileURLToPath(new URL('./src/components/ArchiveGeneratedReferencePanelV1.tsx',import.meta.url)).replace(/\\/g,'/');
const archiveGeneratedPrivatePlugin:Plugin={name:'floorplan-private-generated-archive-reference-v1',enforce:'pre',transform(code,id){
  const path=id.replace(/\\/g,'/');
  if(archiveGeneratedV3Private&&path===archiveBL031LegacyPanelPath)return {code:transformArchiveBL031PrivateLegacyV1(code,createHash('sha256').update(code,'utf8').digest('hex')),map:null};
  return path===openingPairAppPath?{code:(archiveGeneratedV3Private?transformArchiveGeneratedPrivateAppV3:archiveGeneratedV2Private?transformArchiveGeneratedPrivateAppV2:transformArchiveGeneratedPrivateAppV1)(code,createHash('sha256').update(code,'utf8').digest('hex')),map:null}:null;
}};
const baggingPrivateTransportPlugin:Plugin={name:'floorplan-private-bagging-transport-v2',apply:'build',buildStart(){for(const p of BAGGING_PRIVATE_TRANSPORTS_V2){const source=readFileSync(new URL('./src/lib/archiveBaggingReferenceV2/transport/'+p.id+'.zip',import.meta.url));if(source.length!==p.bytes||createHash('sha256').update(source).digest('hex')!==p.sha256)throw Error('Private bagging transport mismatch');this.emitFile({type:'asset',fileName:baggingPrivateTransportFileV2(p.id),source});}}};
const equipmentPrivateTransportPlugin:Plugin={name:'floorplan-private-equipment-transport-v3',apply:'build',buildStart(){for(const p of EQUIPMENT_PRIVATE_TRANSPORTS_V3){const source=readFileSync(new URL('./'+p.source,import.meta.url));if(source.length!==p.bytes||createHash('sha256').update(source).digest('hex')!==p.sha256)throw Error('Private equipment transport mismatch');this.emitFile({type:'asset',fileName:equipmentPrivateTransportFileV3(p.id),source});}}};
const externalBuiltinDeliveryPlugin:Plugin={name:'floorplan-private-external-builtin-delivery-v1',apply(_config,{command}){if(command!=='build')throw Error('External builtin delivery V1 is build-only; serve its dist.');return true;},enforce:'pre',buildStart(){for(const p of EXTERNAL_BUILTIN_DELIVERY_PINS_V1){const source=readFileSync(new URL('./src/assets/builtin/'+p.file,import.meta.url));if(source.length!==p.bytes||createHash('sha256').update(source).digest('hex')!==p.sha256)throw Error('External builtin delivery source mismatch');this.emitFile({type:'asset',fileName:externalBuiltinFileV1(p),source});}},transform(code,id){const path=id.replace(/\\/g,'/');for(const key of Object.keys(EXTERNAL_BUILTIN_TRANSFORM_SHA_V1)as Array<keyof typeof EXTERNAL_BUILTIN_TRANSFORM_SHA_V1>){if(path===fileURLToPath(new URL('./src/lib/'+key,import.meta.url)).replace(/\\/g,'/'))return{code:transformExternalBuiltinDeliveryV1(key,code,createHash('sha256').update(code,'utf8').digest('hex')),map:null};}return null;}};
const floorPointIntentPath=fileURLToPath(new URL('./src/lib/floorPointPlacementIntentV1.ts',import.meta.url)).replace(/\\/g,'/');
const floorPointInspectorPath=fileURLToPath(new URL('./src/components/InspectorFloorPointPilot.tsx',import.meta.url)).replace(/\\/g,'/');
const floorPointExtendedPlugin:Plugin={name:'floorplan-private-floor-point-extended-v2',enforce:'pre',transform(code,id){
  const path=id.replace(/\\/g,'/');
  if(path===floorPointIntentPath)return {code:transformFloorPointExtendedIntentV2(code,createHash('sha256').update(code,'utf8').digest('hex')),map:null};
  if(path===floorPointInspectorPath)return {code:transformFloorPointExtendedInspectorV2(code,createHash('sha256').update(code,'utf8').digest('hex')),map:null};
  return null;
}};
const floorPointKeyboardEditorPath=fileURLToPath(new URL('./src/components/Editor2DFloorPointPilot.tsx',import.meta.url)).replace(/\\/g,'/');
const floorPointKeyboardControlsPath=fileURLToPath(new URL('./src/components/FloorPointPlacementPilotControls.tsx',import.meta.url)).replace(/\\/g,'/');
const floorPointKeyboardAnchorPlugin:Plugin={name:'floorplan-private-floor-point-keyboard-anchor-v1',enforce:'pre',transform(code,id){
  const path=id.replace(/\\/g,'/');
  if(path===floorPointKeyboardEditorPath)return {code:transformFloorPointKeyboardEditorV1(code,createHash('sha256').update(code,'utf8').digest('hex')),map:null};
  if(path===floorPointKeyboardControlsPath)return {code:transformFloorPointKeyboardControlsV1(code,createHash('sha256').update(code,'utf8').digest('hex')),map:null};
  return null;
}};
const floorPointImeAppPath=fileURLToPath(new URL('./src/AppFloorPointPilot.tsx',import.meta.url)).replace(/\\/g,'/');
const floorPointImePlugin:Plugin={name:'floorplan-private-floor-point-ime-boundary-v1',enforce:'pre',transform(code,id){
 const path=id.replace(/\\/g,'/');
 if(path===floorPointImeAppPath)return {code:transformFloorPointImeAppV1(code,createHash('sha256').update(code,'utf8').digest('hex')),map:null};
 if(path===floorPointKeyboardEditorPath)return {code:transformFloorPointImeEditorV1(code,createHash('sha256').update(code,'utf8').digest('hex')),map:null};
 if(path===floorPointKeyboardControlsPath)return {code:transformFloorPointImeControlsV1(code,createHash('sha256').update(code,'utf8').digest('hex')),map:null};
 return null;
}};
const floorPointCompactTouchPlugin:Plugin={name:'floorplan-private-floor-point-compact-touch-v1',enforce:'pre',transform(code,id){
 const path=id.replace(/\\/g,'/');
 if(path===floorPointKeyboardEditorPath)return {code:transformFloorPointCompactEditorV1(code,createHash('sha256').update(code,'utf8').digest('hex')),map:null};
 if(path===floorPointKeyboardControlsPath)return {code:transformFloorPointCompactControlsV1(code,createHash('sha256').update(code,'utf8').digest('hex')),map:null};
 if(path===floorPointInspectorPath)return {code:transformInspectorCompactWallGapV1(code,createHash('sha256').update(code,'utf8').digest('hex'),floorPointExtended),map:null};
 return null;
}};
const pilotAliases=[
  ...(floorPointPilot?[{find:/^\.\/App$/,replacement:fileURLToPath(new URL('./src/AppFloorPointPilot.tsx',import.meta.url))}]:[]),
  ...(fictionalCatalogPilot?[{find:/^\.\/components\/ExportPanel$/,replacement:fileURLToPath(new URL('./src/components/ExportPanelFictionalCatalogPilot.tsx',import.meta.url))}]:[]),
];
export default defineConfig({
  assetsInclude: ['**/*.glb'],
  define: { __FLOORPLAN_PRIVATE_W5_V4__: JSON.stringify(privateW5), ...(atelierReferencePrivate?{__FLOORPLAN_PRIVATE_ATELIER_DRAWING_CHAIN_V1__:JSON.stringify(true)}:{}), ...(yoruHierarchyReferencePrivate?{__FLOORPLAN_PRIVATE_YORU_HIERARCHY_REFERENCE_V1__:JSON.stringify(true)}:{}), ...((hibikiContinuationPrivate||hibikiLinkedPrimaryPrivate||hibikiLinkedPrimaryV4Private)?{__FLOORPLAN_PRIVATE_CONTINUATION_SCHEDULE_ZIP_V2__:JSON.stringify(true)}:{}), ...(hibikiLinkedPrimaryPrivate?{__FLOORPLAN_PRIVATE_HIBIKI_LINKED_PRIMARY_V3__:JSON.stringify(true)}:{}), ...(hibikiLinkedPrimaryV4Private?{__FLOORPLAN_PRIVATE_HIBIKI_LINKED_PRIMARY_V4__:JSON.stringify(true)}:{}), ...(hibikiHierarchyReferencePrivate?{__FLOORPLAN_PRIVATE_HIBIKI_HIERARCHY_V1__:JSON.stringify(true)}:{}), ...(hibikiNativeContinuationPdf?{__FLOORPLAN_PRIVATE_HIBIKI_NATIVE_CONTINUATION_PDF_V1__:JSON.stringify(true)}:{}), ...(hibikiFullNativePdfV2?{__FLOORPLAN_PRIVATE_HIBIKI_FULL_NATIVE_PDF_V2__:JSON.stringify(true)}:{}) },
  ...(pilotAliases.length?{resolve:{alias:pilotAliases}}:{}),
  plugins: [...(tenantHandoffCoveragePrivate?[tenantHandoffCoveragePlugin]:[]),...(openingPairPrivate?[openingPairPlugin]:[]),...(atelierReferencePrivate?[atelierReferencePlugin]:[]),...(yoruHierarchyReferencePrivate?[yoruHierarchyReferencePlugin]:[]),...(hibikiContinuationPrivate?[hibikiContinuationPlugin]:[]),...(hibikiLinkedPrimaryPrivate?[hibikiLinkedPrimaryPlugin]:[]),...(hibikiLinkedPrimaryV4Private&&!hibikiNativeContinuationPdf?[hibikiLinkedPrimaryV4Plugin]:[]),...(hibikiNativeContinuationPdf?[hibikiNativeContinuationPdfPlugin]:[]),...(fosPrivateReference?[fosPrivateReferencePlugin]:[]),...(archiveGeneratedPrivate?[archiveGeneratedPrivatePlugin]:[]),...(archiveGeneratedV2Private?[baggingPrivateTransportPlugin]:[]),...(archiveGeneratedV3Private?[equipmentPrivateTransportPlugin]:[]),...(externalBuiltinDeliveryV1?[externalBuiltinDeliveryPlugin]:[]),...(floorPointExtended?[floorPointExtendedPlugin]:[]),...(floorPointKeyboardAnchor?[floorPointKeyboardAnchorPlugin]:[]),...(floorPointIme?[floorPointImePlugin]:[]),...(floorPointCompactTouch?[floorPointCompactTouchPlugin]:[]), react(), viteSingleFile()],
  build: {
    chunkSizeWarningLimit: 4096,
  },
});
