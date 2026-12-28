// Purpose-built production-mode ES diagnostic, not the application distribution.
import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import {resolve} from 'node:path';
export default defineConfig({
 assetsInclude:['**/*.glb'],
 plugins:[react()],
 publicDir:false,
 build:{
  target:'es2022',
  minify:true,
  sourcemap:false,
  emptyOutDir:false,
  chunkSizeWarningLimit:4096,
  outDir:resolve(process.cwd(),'checkout-adapter-proof-dist'),
  lib:{entry:resolve(process.cwd(),'checkout-adapter-proof-entry.ts'),formats:['es'],fileName:()=> 'adapter-proof.mjs'},
 },
});
