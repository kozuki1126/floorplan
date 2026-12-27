import {defineConfig} from 'vite';
/** Build this separate Node entry only in a newly allocated output directory.
 * No dev server or application build, no app plugin/global configuration change. */
export default defineConfig({build:{target:'node22',ssr:'scripts/operational-reference-audit-v1.ts',emptyOutDir:false,rolldownOptions:{output:{entryFileNames:'operational-reference-audit-v1.mjs',inlineDynamicImports:true}}}});
