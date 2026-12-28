import {defineConfig,mergeConfig} from 'vitest/config';
import base from '../../vite.config';
export default mergeConfig(base,defineConfig({test:{include:['scripts/offline-cg/atelierNativeImageImportProbe.worker.ts'],exclude:['evidence/**'],pool:'forks',maxWorkers:1}}));
