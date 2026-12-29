import config from '/tmp/floorplan-combined1504-initial-actual/candidate/vite.config.ts';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('.',import.meta.url));
const source='/tmp/floorplan-combined1504-initial-actual/candidate';
export default {...config,root,cacheDir:root+'cache/vite',server:{...config.server,fs:{allow:[root,source,'/workspace/scratch/ccdb7c42ce26/floorplan-restored/node_modules']}},test:{include:['src/lib/openingPresentationMetadataCompatibilityV1.test.ts'],cache:false,maxWorkers:1,environment:'node',watch:false,coverage:{enabled:false}}};
