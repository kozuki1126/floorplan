import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

export default defineConfig({
  assetsInclude: ['**/*.glb'],
  plugins: [react(), viteSingleFile()],
  build: {
    chunkSizeWarningLimit: 4096,
  },
});
