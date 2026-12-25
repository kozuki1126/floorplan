# Native direct import diagnostic — source integration recipe (query opt-in only)
Current base ThreePreview.tsx Git blob 2d0d02b63b70f9331f2990ddef594e7b0202ce41 SHA256 49c65e110753ae5830d77cdaac7a1489fedb4f3f48a326b48918a76257de8341, uuid-a3-cold-shadow-sync-current. Prefer separate clone from actual approved V3; preserve exact shader mitigation code if using B. No source applied by this author.
New src/lib/nativeDirectImportTrace.ts blob 467234081e308e6f8cb197146abb4d23d90fcdd1
New src/lib/nativeDirectImportTrace.test.ts blob f01aa03714e548f033feee3c780d81ae3844e5b1
Strict single-occurrence edits; changes 2–8 ONLY inside loadImport block from 'const loadImport = async' to its closing brace. Verify preimage before editing; if rebase changes, pause and review. No other render, batch or gate changes.
## 1 import
FROM
import { guardedShaderCompile } from '../lib/guardedShaderCompile';
TO
import { guardedShaderCompile } from '../lib/guardedShaderCompile';
import { createNativeDirectImportTrace, nativeImportTraceEnabled } from '../lib/nativeDirectImportTrace';

## 2 declaration + decode
FROM
    const loadImport = async ({ fixture, type, asset }: FixtureImportRequest, stageOnly=false):Promise<THREE.Group|undefined> => {
      if (!asset) throw new Error(`GLB asset is unavailable for fixture type: ${type.id}`);
      const source = await getCachedGltfScene(gltfCacheRef.current, asset);
      if (cancelled) return;
TO
    let nativeDirectTrace: ReturnType<typeof createNativeDirectImportTrace> = null;
    const loadImport = async ({ fixture, type, asset }: FixtureImportRequest, stageOnly=false):Promise<THREE.Group|undefined> => {
      if (!asset) throw new Error(`GLB asset is unavailable for fixture type: ${type.id}`);
      nativeDirectTrace?.mark(fixture.id,'decode-start');
      const source = await getCachedGltfScene(gltfCacheRef.current, asset);
      nativeDirectTrace?.mark(fixture.id,'decoded');
      if (cancelled) { nativeDirectTrace?.mark(fixture.id,'stale'); return; }

## 3 construction boundary
FROM
      const currentProject = projectRef.current;
      const importedRoot = createImportedFixtureRoot(
TO
      const currentProject = projectRef.current;
      nativeDirectTrace?.mark(fixture.id,'construct-start');
      const importedRoot = createImportedFixtureRoot(

FROM
      if (cancelled || modelRootRef.current !== root) {
        disposeObject(importedRoot);
        return;
      }
      if (fastBuiltinReady) {
TO
      nativeDirectTrace?.mark(fixture.id,'constructed');
      if (cancelled || modelRootRef.current !== root) {
        nativeDirectTrace?.mark(fixture.id,'stale');
        disposeObject(importedRoot);
        return;
      }
      if (fastBuiltinReady) {

## 4 fast native prepare + shader compile
FROM
          prepareFastBuiltinPreview(importedRoot);
          // Compile the isolated lightweight lit preview against the already committed scene before changing
          // any visible proxy. The high-quality pipeline and its milestones are not modified.
          await guardedShaderCompile(renderer, importedRoot, camera, scene, () => !cancelled
            && rendererRef.current === renderer && sceneRef.current === scene && modelRootRef.current === root
            && !pendingQualityFrameRef.current && qualityStateKeyRef.current === qualityStateKey);
          if (cancelled || modelRootRef.current !== root || pendingQualityFrameRef.current || qualityStateKeyRef.current !== qualityStateKey) {
            disposeObject(importedRoot); return;
          }
TO
          nativeDirectTrace?.mark(fixture.id,'prepare-start');
          prepareFastBuiltinPreview(importedRoot);
          nativeDirectTrace?.mark(fixture.id,'prepared');
          // Compile the isolated lightweight lit preview against the already committed scene before changing
          // any visible proxy. The high-quality pipeline and its milestones are not modified.
          nativeDirectTrace?.mark(fixture.id,'compile-start');
          await guardedShaderCompile(renderer, importedRoot, camera, scene, () => !cancelled
            && rendererRef.current === renderer && sceneRef.current === scene && modelRootRef.current === root
            && !pendingQualityFrameRef.current && qualityStateKeyRef.current === qualityStateKey);
          nativeDirectTrace?.mark(fixture.id,'compiled');
          if (cancelled || modelRootRef.current !== root || pendingQualityFrameRef.current || qualityStateKeyRef.current !== qualityStateKey) {
            nativeDirectTrace?.mark(fixture.id,'stale');
            disposeObject(importedRoot); return;
          }

## 5 attach boundary
FROM
          if(tenantConceptRunRef.current)tenantConceptStopRef.current('通常ネイティブ描画再開');
          attachImportedFixtureRootDeterministically(root, importedRoot);
TO
          nativeDirectTrace?.mark(fixture.id,'attach-start');
          if(tenantConceptRunRef.current)tenantConceptStopRef.current('通常ネイティブ描画再開');
          attachImportedFixtureRootDeterministically(root, importedRoot);

FROM
          refreshLevelPresentation();
          // One successful exact live frame is required. A throw restores the proxy before paint.
TO
          refreshLevelPresentation();
          nativeDirectTrace?.mark(fixture.id,'attached');
          // One successful exact live frame is required. A throw restores the proxy before paint.

## 6 existing draw and GL check instrumentation (no extra query)
FROM
          if (context.isContextLost()) throw new Error('Fast built-in WebGL context lost');
          renderer.render(scene, camera);
          // WebGL can report an invalid draw without throwing a JavaScript exception. Treat that
          // as a failed optional preview (not a GPU/pixel certification), restoring the proxy.
          const glError = context.getError();
          const lost = context.isContextLost();
TO
          if (context.isContextLost()) throw new Error('Fast built-in WebGL context lost');
          nativeDirectTrace?.mark(fixture.id,'context-checked');
          nativeDirectTrace?.mark(fixture.id,'render-start');
          renderer.render(scene, camera);
          if(nativeDirectTrace)nativeDirectTrace.mark(fixture.id,'render-returned',{drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles});
          // WebGL can report an invalid draw without throwing a JavaScript exception. Treat that
          // as a failed optional preview (not a GPU/pixel certification), restoring the proxy.
          nativeDirectTrace?.mark(fixture.id,'gl-check-start');
          const glError = context.getError();
          const lost = context.isContextLost();
          if(nativeDirectTrace)nativeDirectTrace.mark(fixture.id,'gl-check-returned',{glError,contextLost:lost});

## 7 publish/cleanup
FROM
          loadedImportedRoots.push(importedRoot);
          publishFastNativeRoots(renderer);
        } catch (error) {
TO
          nativeDirectTrace?.mark(fixture.id,'publish-start');
          loadedImportedRoots.push(importedRoot);
          publishFastNativeRoots(renderer);
          if(nativeDirectTrace)nativeDirectTrace.mark(fixture.id,'published',{readyCount:loadedImportedRoots.length});
        } catch (error) {
          nativeDirectTrace?.mark(fixture.id,'cleanup');

## 8 decision metadata exact branch after original batchEligible expression, outside loadImport
FROM
    const runFastBatch=async()=>{
TO
    if(fastBuiltinReady&&webglRendererClass==='software'&&qualityStateKey==='viewing:fast:work'&&canvas
      &&typeof window!=='undefined'&&nativeImportTraceEnabled(window.location.search)){
      nativeDirectTrace=createNativeDirectImportTrace(canvas,{
        path:batchEligible?'batch-not-traced':'direct',key:qualityStateKey,rendererClass:webglRendererClass,
        requested:requestedImports.length,accepted:importRequests.length,budgetModels:FAST_BUILTIN_PREVIEW_BUDGET.models,
        budgetSkipped:fastPlan?.budgetSkippedFixtureIds.length??0,
        fullBudgetModelCount:importRequests.length===FAST_BUILTIN_PREVIEW_BUDGET.models,
        oneLevel:levels.length===1,noValidationFocus:!validationFocus,sectionDisabled:!sectionBoxRef.current.enabled,
        isolationDisabled:!viewIsolationRef.current,iso:cameraPresetRef.current==='iso',cameraUnadjusted:!cameraUserAdjustedRef.current,
        cameraFrameSafe:canvas.dataset.cameraFrameSafe==='true',rendererReady:!!batchRenderer&&!!batchCamera&&!!batchScene,
        allActiveLevel:importRequests.every(({fixture})=>fixture.levelId===activeLevelIdRef.current),
      });
    }
    const runFastBatch=async()=>{

## 9 wrapper preserves same original sequential routine and exact exception outcome
FROM
      ? (batchEligible?runFastBatch():settleFastBuiltinPreviews(importRequests, async request=>{await loadImport(request)}, () => cancelled))
      : Promise.allSettled(importRequests.map(request=>loadImport(request)))).then((results) => {
      if (cancelled) return;
TO
      ? (batchEligible?runFastBatch():settleFastBuiltinPreviews(importRequests, async request=>{
        if(!nativeDirectTrace){await loadImport(request);return;}
        const id=request.fixture.id;
        nativeDirectTrace.begin({fixtureId:id,presetId:request.fixture.assetPresetId,assetId:request.asset?.id,assetBytes:request.asset?.byteLength});
        try{await loadImport(request);nativeDirectTrace.finish(id,'fulfilled');}
        catch(error){nativeDirectTrace.finish(id,'rejected',String(error));throw error;}
      }, () => cancelled))
      : Promise.allSettled(importRequests.map(request=>loadImport(request)))).then((results) => {
      nativeDirectTrace?.close();
      if (cancelled) return;

## 10 original effect disposal (outside loadImport)
FROM
      clearFocus();if(focusNearRef.current===focusController)focusNearRef.current=null;
      cancelled = true;
      cancelReadiness();
TO
      clearFocus();if(focusNearRef.current===focusController)focusNearRef.current=null;
      cancelled = true;
      nativeDirectTrace?.close();
      cancelReadiness();

## QA/interpretation
Query diagnoseNativeImports=1 only, first explicit direct native effect per new renderer, no subsequent effect overwrite. Known batch path is recorded not instrumented. NativeDirectImportTrace stores completed/coordinator record; nativeDirectImportActive stores current per-fixture phase timestamps before long operations. 12 rows/24 marks per row max, diagnostic only. Calls to renderer.render, context.getError and context.isContextLost remain exactly existing count/order; no new GL inspection, import reordering/parallelism, budget, gate, proxy change, batch eligibility, cancellation, rendering, source material, shader mitigation, score or output change. Existing fastBuiltinProofRenderMs includes instrumentation overhead when enabled, so timing in this lane is diagnostic only, never actual strict acceptance. Default off null path calls existing loadImport, no trace timestamps/DOM writes. Keep first failure (partial active trace) with current published rows; fulfilled without published is not ready. Unit tests bounded mocked time/active stage/cancel/reject/replay. Then one root-coordinated diagnostic actual using NKB11 exact reference in isolated query with native direct path expected (not a repeat of B1 strict lane). Collect active/completed and raw gate dataset, no extra renders or forced completion; if CDP blocked, record last stage/time, timeout HOLD and no retry. New batch policy or source correction only after causal attribution; current exact12 batch gate untouched.
