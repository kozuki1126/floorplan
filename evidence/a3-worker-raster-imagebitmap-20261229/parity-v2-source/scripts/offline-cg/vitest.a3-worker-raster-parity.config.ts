// Private actual worker uses the same Vite asset handling as the app and existing offline worker.
import { defineConfig, mergeConfig } from 'vitest/config';
import base from '../../vite.config';
export default mergeConfig(base,defineConfig({test:{environment:'node',include:['scripts/offline-cg/a3WorkerRasterParity.worker.ts'],pool:'forks',maxWorkers:1,testTimeout:120000}}));
