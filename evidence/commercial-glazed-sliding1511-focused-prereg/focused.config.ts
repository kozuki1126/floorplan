// Exact existing project Vite config, all private environment flags unset because the
// source is already physically transformed. Only the isolated test root/cache/discovery changes.
import config from '/tmp/commercial-glazed-sliding-presentation1511-work/physical/vite.config.ts';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('.',import.meta.url));
const source='/tmp/commercial-glazed-sliding-presentation1511-work/physical';
export default {...config,root,cacheDir:root+'cache/vite',server:{...config.server,fs:{allow:[root,source,'/workspace/scratch/ccdb7c42ce26/floorplan-restored/node_modules']}},test:{include:['focused.test.ts'],cache:false,maxWorkers:1,environment:'node',watch:false,coverage:{enabled:false}}};
