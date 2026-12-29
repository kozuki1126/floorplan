import { defineConfig } from 'vitest/config';
export default defineConfig({test:{environment:'node',include:['scripts/offline-cg/a3WorkerRasterParity.worker.ts'],pool:'forks',maxWorkers:1,testTimeout:120000}});
