import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { fileURLToPath } from 'node:url';
import { resolvePrivateWalkthroughBuildV4 } from './src/lib/walkthroughPrivateFlagV4';

// Private source pilots only. Neither alias participates in the ordinary graph
// unless its exact developer flag is explicitly set to the literal value 1.
const floorPointPilot=process.env.VITE_FLOOR_POINT_PLACEMENT_PILOT==='1';
const fictionalCatalogPilot=process.env.VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE==='1';
const privateW5=resolvePrivateWalkthroughBuildV4(process.env);
const pilotAliases=[
  ...(floorPointPilot?[{find:/^\.\/App$/,replacement:fileURLToPath(new URL('./src/AppFloorPointPilot.tsx',import.meta.url))}]:[]),
  ...(fictionalCatalogPilot?[{find:/^\.\/components\/ExportPanel$/,replacement:fileURLToPath(new URL('./src/components/ExportPanelFictionalCatalogPilot.tsx',import.meta.url))}]:[]),
];
export default defineConfig({
  assetsInclude: ['**/*.glb'],
  define: { __FLOORPLAN_PRIVATE_W5_V4__: JSON.stringify(privateW5) },
  ...(pilotAliases.length?{resolve:{alias:pilotAliases}}:{}),
  plugins: [react(), viteSingleFile()],
  build: {
    chunkSizeWarningLimit: 4096,
  },
});
