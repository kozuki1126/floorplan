import {defineConfig} from 'vitest/config';
import react from '@vitejs/plugin-react';
import {dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=dirname(fileURLToPath(import.meta.url));
export default defineConfig({root,assetsInclude:["**/*.glb"],define:{__FLOORPLAN_PRIVATE_W5_V4__:JSON.stringify(false)},cacheDir:root+'/vite-cache',plugins:[react()],server:{fs:{allow:[root,'/tmp/floorplan-combined1504-initial-actual/candidate','/workspace/scratch/ccdb7c42ce26/floorplan-restored/node_modules']}},resolve:{dedupe:['react','react-dom','three']},test:{environment:'node',include:['orientation.test.ts'],maxWorkers:1,fileParallelism:false,isolate:true,cache:false,testTimeout:120000}});
