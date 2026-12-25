# Guarded r185 cold shadow live light-state sync — exact integration recipe
Base ThreePreview.tsx Git blob dc615382c2f034d113377c11e83e4c2b0e353337 SHA256 ca948dd86cde939051decba53cf1d248e94507df048dbbc95dfbfbdfff092537 (apparel-room-east-trial-current, NOT diagnostic-wrapped candidate).
New src/lib/coldShadowLightStateSync.ts blob 0db2473d980ff0c5c9bd96cb7e9e079b4034c312
New src/lib/coldShadowLightStateSync.test.ts blob caed96cb92ec4bc80024ec75a10369fa56641954
Apply exact two single-occurrence replacements against independently cloned approved source, preserve line endings. If source diverges, review hunk, don't overwrite. No query/hook instrumentation in this mitigation source.
## 1
FROM
import { guardedShaderCompile } from '../lib/guardedShaderCompile';
TO
import { guardedShaderCompile } from '../lib/guardedShaderCompile';
import { syncColdShadowLightState } from '../lib/coldShadowLightStateSync';

## 2
FROM
      let frameRenderFinishedAt = frameRenderStartedAt;
      try {
        const isolation=!pending&&viewIsolationRef.current?nativeFixtureIsolationTargets(modelRootRef.current??modelRoot,viewIsolationRef.current):null;
TO
      let frameRenderFinishedAt = frameRenderStartedAt;
      try {
        // r185's shadow pass uses the live Scene's prior light counts before
        // setupLights. Only the measured blank-to-fast software work path:
        // synchronize actual live lights through public compile(empty, camera,
        // liveScene). No render/material preparation is allowed here.
        if (THREE.REVISION === '185' && pending?.liveProofPending && pending.stage === 'fast'
          && pending.key === 'viewing:fast:work' && webglRendererInspectionRef.current.classification === 'software'
          && renderer.shadowMap.enabled && !hasRenderableModelContent(pending.previousModelRoot)) {
          const receipt = syncColdShadowLightState(renderer,activeCamera,scene,{
            revision:THREE.REVISION,rendererClass:webglRendererInspectionRef.current.classification,
            stage:pending.stage,key:pending.key,firstLiveProof:pending.liveProofPending === true,
            previousModelEmpty:true,hasProofStart:typeof pending.liveProofStartedAt === 'number' && Number.isFinite(pending.liveProofStartedAt),
            ownsActivatedScene:pendingQualityFrameRef.current === pending && pending.key === qualityStateKeyRef.current
              && rendererRef.current === renderer && sceneRef.current === scene && cameraRef.current === activeCamera
              && modelRootRef.current === pending.candidateModelRoot && pending.candidateModelRoot.parent === scene
              && helperRootRef.current === pending.candidateHelperRoot && pending.candidateHelperRoot.parent === scene
              && lightingRootRef.current === pending.candidateLightingRoot && pending.candidateLightingRoot.parent === scene
              && pending.previousModelRoot.visible === false && pending.previousHelperRoot.visible === false
              && pending.candidateModelRoot !== pending.previousModelRoot && pending.candidateLightingRoot !== pending.previousLightingRoot
              && pending.previousLightingRoot.parent !== scene,
            shadowsEnabled:renderer.shadowMap.enabled,screenTarget:renderer.getRenderTarget() === null,xrPresenting:renderer.xr.isPresenting,
          });
          renderer.domElement.dataset.coldShadowLightStateSync = JSON.stringify({key:pending.key,
            generation:pending.transitionGeneration??null,stage:pending.stage,...receipt});
          if(receipt.state === 'failed')throw Error('3D cold shadow light-state synchronization failed: '+receipt.reason);
        }
        const isolation=!pending&&viewIsolationRef.current?nativeFixtureIsolationTargets(modelRootRef.current??modelRoot,viewIsolationRef.current):null;

## Verification
Location is after existing controls/camera/cutaway/selection updates and existing candidate activation, after firstProofPrograms and frameRenderStartedAt; existing liveProofStartedAt established earlier. The sync duration is honestly counted in both first-live render envelope and original candidate gate time. No call from concept, export, normal hot frame, hardware/unknown, other mode, rollback, or detailed. Missing eligibility/counter data does NOT replace original path, receipt skipped. Actual empty compile is one public function call, synchronous, detached root no lights/materials, actual live target. Verify returned empty Set, exact before/after program ID list and info.render.frame/calls/triangles/lines/points/memory, empty root remains detached. Any unexpected work or exception triggers existing rollback (not new fallback or success). This receipt is not a quality/native/hardware PASS. Existing actual renderer.render(scene,activeCamera) executes exactly as before on success, existing checkpoint logic and all strict 6frame/3000ms/2stable and fallback conditions unchanged. Existing shader/material config, shadows, camera, cutaway, output/GLB data unchanged. No added hidden render or private cache surgery.
Tests: unit 4 mocked compiler/counters, existing ThreePreview regression and TS quiet; source-only clone build; ordinary fresh baseline/candidate A/B/A using same app26 loaded source, identical view/camera/viewport/renderer software, no diagnostic query. Require state synchronized-no-draw, before=after all tracked exact, no existing errors, 11 native and6 intended budget proxies, GL0/context false, actual Near source/JSON/geometry exact; old actual program duplicate5 expected absent from second frame or reduced with evidence, no fake gate relaxation. Existing shadow/geometry visuals compared before/after same view (non-target wall/floor/fixture ROI and all key shadow pixel targets, preserve cold proof scope and old selection interactions). Validate independently that strict checkpoint/2 stable frames actual gate meets unchanged requirements. Record failure and hold if deadline still fails or rendering differs. Existing normal software fallback counts/guard unchanged, no hardware certification.
