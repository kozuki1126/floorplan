import {defineConfig,mergeConfig} from 'vitest/config';
import base from '../../vite.config';
export default mergeConfig(base,defineConfig({test:{include:['scripts/offline-cg/hibikiMemoV2NativeRawMutationDiagnostic.worker.ts'],exclude:['evidence/**'],pool:'forks',maxWorkers:1}}));
