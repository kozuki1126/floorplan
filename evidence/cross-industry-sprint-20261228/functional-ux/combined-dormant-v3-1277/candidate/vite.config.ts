import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { fileURLToPath } from 'node:url';

// Private source pilots only. Neither alias participates in the ordinary graph
// unless its exact developer flag is explicitly set to the literal value 1.
const floorPointPilot=process.env.VITE_FLOOR_POINT_PLACEMENT_PILOT==='1';
const fictionalCatalogPilot=process.env.VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE==='1';
const pilotAliases=[
  ...(floorPointPilot?[{find:/^\.\/App$/,replacement:fileURLToPath(new URL('./src/AppFloorPointPilot.tsx',import.meta.url))}]:[]),
  ...(fictionalCatalogPilot?[{find:/^\.\/components\/ExportPanel$/,replacement:fileURLToPath(new URL('./src/components/ExportPanelFictionalCatalogPilot.tsx',import.meta.url))}]:[]),
];
export default defineConfig({
  assetsInclude: ['**/*.glb'],
  ...(pilotAliases.length?{resolve:{alias:pilotAliases}}:{}),
  plugins: [react(), viteSingleFile()],
  build: {
    chunkSizeWarningLimit: 4096,
  },
});
