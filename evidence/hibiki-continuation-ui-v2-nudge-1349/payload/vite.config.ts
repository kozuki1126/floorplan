import { defineConfig, type Plugin } from 'vite';
import { createHash } from 'node:crypto';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { fileURLToPath } from 'node:url';
import { resolvePrivateWalkthroughBuildV4 } from './src/lib/walkthroughPrivateFlagV4';
import {resolveOpeningPairPrivateBuild,transformOpeningPairPrivateExportPanel,transformOpeningPairPrivateApp} from './src/lib/openingPairPrivateBuildTransformV1';
import {resolveAtelierDrawingReferencePrivateBuildV1,transformAtelierReferencePrivateAppV1,transformAtelierReferencePrivatePanelV1} from './src/lib/atelierDrawingReferencePrivateBuildTransformV1';
import {resolveHibikiContinuationDrawingReferencePrivateBuildV2,transformHibikiContinuationReferencePrivateAppV2,transformHibikiContinuationReferencePrivatePanelV2} from './src/lib/hibikiContinuationReferencePrivateBuildTransformV2';

// Private source pilots only. Neither alias participates in the ordinary graph
// unless its exact developer flag is explicitly set to the literal value 1.
const floorPointPilot=process.env.VITE_FLOOR_POINT_PLACEMENT_PILOT==='1';
const fictionalCatalogPilot=process.env.VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE==='1';
const privateW5=resolvePrivateWalkthroughBuildV4(process.env);
const openingPairPrivate=resolveOpeningPairPrivateBuild(process.env);
const atelierReferencePrivate=resolveAtelierDrawingReferencePrivateBuildV1(process.env);
const hibikiContinuationPrivate=resolveHibikiContinuationDrawingReferencePrivateBuildV2(process.env);
const openingPairPanelPath=fileURLToPath(new URL('./src/components/ExportPanel.tsx',import.meta.url)).replace(/\\/g,'/');
const openingPairAppPath=fileURLToPath(new URL('./src/App.tsx',import.meta.url)).replace(/\\/g,'/');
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
const hibikiContinuationPlugin:Plugin={name:'floorplan-private-hibiki-continuation-reference-v2',enforce:'pre',transform(code,id){
  const path=id.replace(/\\/g,'/');
  if(path===openingPairAppPath)return {code:transformHibikiContinuationReferencePrivateAppV2(code,createHash('sha256').update(code,'utf8').digest('hex')),map:null};
  if(path!==openingPairPanelPath)return null;
  return {code:transformHibikiContinuationReferencePrivatePanelV2(code,createHash('sha256').update(code,'utf8').digest('hex')),map:null};
}};
const pilotAliases=[
  ...(floorPointPilot?[{find:/^\.\/App$/,replacement:fileURLToPath(new URL('./src/AppFloorPointPilot.tsx',import.meta.url))}]:[]),
  ...(fictionalCatalogPilot?[{find:/^\.\/components\/ExportPanel$/,replacement:fileURLToPath(new URL('./src/components/ExportPanelFictionalCatalogPilot.tsx',import.meta.url))}]:[]),
];
export default defineConfig({
  assetsInclude: ['**/*.glb'],
  define: { __FLOORPLAN_PRIVATE_W5_V4__: JSON.stringify(privateW5), ...(atelierReferencePrivate?{__FLOORPLAN_PRIVATE_ATELIER_DRAWING_CHAIN_V1__:JSON.stringify(true)}:{}), ...(hibikiContinuationPrivate?{__FLOORPLAN_PRIVATE_CONTINUATION_SCHEDULE_ZIP_V2__:JSON.stringify(true)}:{}) },
  ...(pilotAliases.length?{resolve:{alias:pilotAliases}}:{}),
  plugins: [...(openingPairPrivate?[openingPairPlugin]:[]),...(atelierReferencePrivate?[atelierReferencePlugin]:[]),...(hibikiContinuationPrivate?[hibikiContinuationPlugin]:[]), react(), viteSingleFile()],
  build: {
    chunkSizeWarningLimit: 4096,
  },
});
