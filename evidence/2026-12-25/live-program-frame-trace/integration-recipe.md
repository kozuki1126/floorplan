# ThreePreview.tsx exact source edit recipe (r185) 
# base Git blob dc615382c2f034d113377c11e83e4c2b0e353337; SHA256 ca948dd86cde939051decba53cf1d248e94507df048dbbc95dfbfbdfff092537
# use strict single occurrence replacements, preserve CRLF/LF existing file, no source write by this agent.
# New helper src/lib/liveProgramFrameTrace.ts blob 03872c4c1ad6f34ba40ccca0eaccde58ca75bc7e
## 1 — Append import after guardedShaderCompile import
FROM
import { guardedShaderCompile } from '../lib/guardedShaderCompile';
TO
import { guardedShaderCompile } from '../lib/guardedShaderCompile';
import { liveProgramTraceEnabled, startLiveProgramFrameTrace, snapshotLiveCutawayState, type LiveProgramFrameTrace, type LiveCutawaySnapshot } from '../lib/liveProgramFrameTrace';

## 2 — Insert diagnostic-only closure immediately before renderFrame
FROM
    const renderFrame = () => {
TO
    const liveProgramTraceOptIn = typeof window !== 'undefined' && liveProgramTraceEnabled(window.location.search);
    let liveProgramTraceSwap: PendingQualityFrameSwap | null = null;
    const liveProgramTraceFrames: LiveProgramFrameTrace[] = [];
    let liveProgramTraceStarted = false;
    const renderFrame = () => {

## 3 — Capture pre/post camera cutaway only when first selected fast swap frames, preserve scheduler and original update calls/order
FROM
      publishLiveCameraFraming(renderer.domElement, activeCamera);
      updateArchitecturalCutaway(cutawayTargetsRef.current, activeCamera, cameraPresetRef.current, controls.target, frontWallCutawayRef.current);
      updateFixtureSelectionOverlayForCamera(selectionRoot, activeCamera, modelRootRef.current ?? modelRoot, renderer.domElement.clientHeight);
      const pending = pendingQualityFrameRef.current;
TO
      publishLiveCameraFraming(renderer.domElement, activeCamera);
      const traceCandidate = liveProgramTraceOptIn ? pendingQualityFrameRef.current : null;
      const traceFrame: 1 | 2 | null = traceCandidate?.stage === 'fast'
        ? !liveProgramTraceStarted && traceCandidate.liveProofPending ? 1
          : traceCandidate === liveProgramTraceSwap && liveProgramTraceFrames.length === 1
            && traceCandidate.liveProofFrameCount === 1 ? 2 : null
        : null;
      let traceCutawayBefore: LiveCutawaySnapshot | null = null;
      let traceCutawayAfter: LiveCutawaySnapshot | null = null;
      if (traceFrame) try { traceCutawayBefore = snapshotLiveCutawayState(cutawayTargetsRef.current); } catch { /* observation unavailable */ }
      updateArchitecturalCutaway(cutawayTargetsRef.current, activeCamera, cameraPresetRef.current, controls.target, frontWallCutawayRef.current);
      if (traceFrame) try { traceCutawayAfter = snapshotLiveCutawayState(cutawayTargetsRef.current); } catch { /* observation unavailable */ }
      updateFixtureSelectionOverlayForCamera(selectionRoot, activeCamera, modelRootRef.current ?? modelRoot, renderer.domElement.clientHeight);
      const pending = pendingQualityFrameRef.current;

## 4 — wrap existing render (only same fast swap; default branch unchanged). No added render/compile.
FROM
        try{renderer.render(scene,activeCamera);}finally{if(isolation)for(const item of isolation)item.visible=true;}
TO
        let trace: ReturnType<typeof startLiveProgramFrameTrace> | undefined;
        if (traceFrame && pending && pending === traceCandidate) {
          liveProgramTraceStarted = true;
          liveProgramTraceSwap = pending;
          try { trace = startLiveProgramFrameTrace(renderer, scene, pending.key, traceFrame, traceCutawayBefore, traceCutawayAfter); }
          catch { renderer.domElement.dataset.candidateProgramAttributionStatus = 'observation-unavailable'; }
        }
        let traceRenderSucceeded = false;
        try {
          renderer.render(scene,activeCamera);
          traceRenderSucceeded = true;
        } finally {
          if (trace) {
            try {
              liveProgramTraceFrames.push(trace.stop(traceRenderSucceeded));
              renderer.domElement.dataset.candidateProgramAttribution = JSON.stringify(liveProgramTraceFrames);
              renderer.domElement.dataset.candidateProgramAttributionStatus = 'diagnostic-only';
            } catch { renderer.domElement.dataset.candidateProgramAttributionStatus = 'observation-unavailable'; }
          }
          if(isolation)for(const item of isolation)item.visible=true;
        }
 
## invariants
No change to production compile, render, pending audit gate, fallback, stage, shader retention, request invalidation, normal strict metrics. Query ?diagnoseLivePrograms=1 selects at most the first normal fast swap's first two exact live frames per renderer closure, no later selected/hot or concept/rollback frames. Debug telemetry values are in-memory canvas dataset only. This is an isolated diagnosis, not an admissible strict performance or hardware PASS. Callback overhead is intentionally measured honestly; no threshold/timing adjustment. Store raw before/after, per-draw additions, unknowns, material feature/role/pass and cutaway snapshots; cache key fingerprints are non-security and do not establish semantic cross-process identity. No shader source, no synchronous GL queries. Do not include query flag in production links or actual baseline receipts.
