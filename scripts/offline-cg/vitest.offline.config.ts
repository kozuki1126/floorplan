// Deliberately opt-in. Normal Vitest config never discovers the .worker.ts entry.
import {defineConfig,mergeConfig} from 'vitest/config';
import base from '../../vite.config';
export default mergeConfig(base,defineConfig({
 test:{include:['scripts/offline-cg/officialSourceDiagnostic.worker.ts'],exclude:['evidence/**'],pool:'forks',maxWorkers:1},
}));
