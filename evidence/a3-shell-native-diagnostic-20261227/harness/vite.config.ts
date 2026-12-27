import {defineConfig} from 'vite';
export default defineConfig({publicDir:false,assetsInclude:['**/*.glb'],build:{sourcemap:false,chunkSizeWarningLimit:4096},server:{fs:{allow:['..']}}});
