{
  "scope": "Separate view lifecycle diagnostic only, not W5 and no causal conclusion",
  "evidence": "Both pointer and actual Alt+1 input actions timeout after valid target, in 3D→plan; complete positive route worked on other fresh contexts. The visible fast canvas yielded aria-busy=false but input command did not return. Cannot infer universal defect or exact culprit.",
  "source": [
    "App.tsx:463 deriveThreePreviewMountPolicy visible=false and pendingExports=0 unmounts ThreePreview on switching plan.",
    "App.tsx:3638 mount conditional means React cleanup runs; ThreePreview.tsx:4581–4635 synchronous cleanup includes sceneReadiness cancel, pending swap rollback, camera snapshot, controls dispose, restore level presentation, lighting dispose, disposeObject(scene), glTF cache/environment/architectural texture dispose, CPU cache and shader lease, renderer.dispose, forceContextLoss, DOM removal.",
    "Pointer and keyboard both eventually call setViewMode; the cleanup path is a candidate for measurement, not proven cause. Software WebGL context driver/compositor or main-thread long task may be involved."
  ],
  "proposed": "Predeclare independent minimal diagnostic source instrumentation only, no changing cleanup ordering/cache/lease. Exact current source A0/B instrumentation and A1 baseline (ordinary raw unaffected); record monotonic marks for mode input, mode state commit, cleanup entry/exit and six grouped cleanup segments, renderer/context return, plan painted; existing public user pointer and keyboard separate cold/warm actual sessions. CDP performance tracing or LongTask observer only if accessible, record raw browser/host metrics, exact renderer class, scene/fixture count and locks. If no mark after last stage, distinguish browser timeout vs JS cleanup incomplete. No repeated retries to pass W5. A future fix only after bottleneck measured, with full lifecycle/memory/context cleanup and no retained stale renderer/export lease."
}
