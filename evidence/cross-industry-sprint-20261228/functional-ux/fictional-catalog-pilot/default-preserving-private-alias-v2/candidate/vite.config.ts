import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { fileURLToPath } from 'node:url';

// Isolated source pilot only; the ordinary module graph is untouched when unset/nonliteral 1.
const fictionalCatalogPilot=process.env.VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE==='1';

export default defineConfig({
  assetsInclude: ['**/*.glb'],
  ...(fictionalCatalogPilot?{resolve:{alias:[{find:/^\.\/components\/ExportPanel$/,replacement:fileURLToPath(new URL('./src/components/ExportPanelFictionalCatalogPilot.tsx',import.meta.url))}]}}:{}),
  plugins: [react(), viteSingleFile()],
  build: {
    chunkSizeWarningLimit: 4096,
  },
});
