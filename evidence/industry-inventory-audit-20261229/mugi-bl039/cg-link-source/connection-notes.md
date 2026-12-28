--- a/src/components/ThreePreview.tsx
+++ b/src/components/ThreePreview.tsx
@@
+import { cgUdsAuthoredSupportMetadata } from '../lib/cgUdsAuthoredSupportV1';
@@
-  if(cgOptions){try{if(outcome.cancelled||failedImports>0)throw new Error('CG用GLBの原本モデル確認が完了していません');assertCgFixtureRoster(root,options.fixtures);}catch(error){disposeObject(root);root.clear();throw error;}}
+  if(cgOptions){try{if(outcome.cancelled||failedImports>0)throw new Error('CG用GLBの原本モデル確認が完了していません');assertCgFixtureRoster(root,options.fixtures);
+    for(const completed of completedImports){const fixture=options.fixtures.find(f=>f.id===completed.fixtureId);if(!fixture)throw Error('CG用GLBの什器識別が一致しません');const metadata=cgUdsAuthoredSupportMetadata(fixture,options.fixtures,completed.root.userData);if(metadata)Object.assign(completed.root.userData,metadata);}
+  }catch(error){disposeObject(root);root.clear();throw error;}}
