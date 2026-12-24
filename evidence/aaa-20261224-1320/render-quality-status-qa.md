# 独立操作 UX 品質監査：閲覧モードと実描画保証の矛盾

## 判定
P0 UX contract / evidence mismatch. The rendering rollback behavior itself passed; this is a separate status-communication defect. Do not count this QA proposal as an implementation or new runtime regression result.

## Same-scene actual evidence
- Existing saved run: `evidence/aaa-20261224-1305/software-native-batch-actual-compact.zip`, snapshot b1c67df2caef257e10f747282d2208ae12ddc7f99ecceb92c416463ff723bbe2, scene 248d3a7b5f7e3def7a767f7bc0d16714e23d1601eabe394d3bede7b04dbd85cd.
- Normal actual overview.png SHA256 b6614704da82fd2425c7f73d60a55643c687fb2c885ac9b60e5e0bdf855c80f3; visual receipt SHA256 bb9e4c78a59ba30ca80d90556b163c4af934b1f375f16616fe5979aeb55e2c1c. Browser telemetry: viewing, renderLod fast, qualityStage fast, renderedQualityKey viewing:fast:work, qualityFallback software-webgl-fast, ready12 / failed0, atomic committed.
- Deliberate post-GL-error injection actual overview.png SHA256 b9d5e0a1983414ef0e8eb014707036720cb8bfcb4b8729b581f0414e5042b330; receipt SHA256 bc2b4c9c9ebabfed1c2d50e5a56eb93aa08d9c775b4dc0eef1b35093d6886fa0. Browser telemetry same fast stage and fallback; ready0 / failed12; rollback and explicit 12-proxy notice passed. This is a fault-injection test, not spontaneous UI failure.
- `render-quality-status-contradiction-actual.jpg` 1320×1640 (SHA256 6533f9fb7541b98f93c237f6ad7fc4e07cca696353377cdeeaaf90eae59802c2) is a comparison of the two original 1280×720 screenshots; annotation boxes/red and amber and green outside text/labels only, no screen content replaced. JPEG is review evidence, not pixel-equivalence evidence.
- Both actual screens simultaneously display header "閲覧 / 保護・高品質", header active status "編集保護 / 高品質描画", footer "閲覧モード・高品質描画・編集保護", and internal "この描画環境では高品質を安全に準備できないため、軽量表示を継続しています。". The injected screenshot additionally shows 12 fallback proxies. The 3D-view PNG button is visibly labeled only "現在の3D視点画像".
- This creates a material risk of presenting software-fallback or proxy images as high-quality client visualization. It does not establish that a customer actually exported or misunderstood an image. Existing capture code uses actual scene; this QA did not execute new PNG/PDF/ZIP exports.

## Static source trace
- `src/components/Header.tsx` lines ~208,221,234: mode button subtitle and selected mode state derive high-quality text directly from `displayInteractionMode`. Tooltip also promises high quality; `ReadonlyPanels.test.tsx` static string expectations encode this mistaken coupling.
- `src/App.tsx` ~3314: footer fixed text directly from `interactionMode === viewing`. This should describe editing protection, not rendering fidelity.
- `src/components/ThreePreview.tsx`: quality-switch phase from `threeQualitySwitchPhase(committed, released, requested, retainedFailureKey)`; accepted WebGL proof commits `canvas.dataset.qualityStage`, `renderedQualityKey`, and `qualityBuildStage`; fallback dataset and retained notice distinct; fast imported GLB telemetry committed counts and skip/fail domains published separately from initial requested count. Existing `onSceneReady/onSceneDisposed` are about mount/export handle readiness, not quality. No existing dedicated quality-status callback found.
- `src/components/ExportPanel.tsx` ~161 and `src/App.tsx` ~2768: `SceneExportHandle.capturePng: Promise<Blob>` requests scene capture, returns original scene pixels only; PDF and ZIP also call requestThreePng. Capture wait does not imply an enhanced-tier frame. GLB is independent detailed staging and should not inherit 3D screenshot quality label.

## Proposed two-step, non-destructive fix
1. Minimal UI correction: separate interaction and display. Header button "閲覧・編集保護" (or subtitle "保護・閲覧"), tooltip "設計を保護して閲覧。実描画品質は3D内で確認"; header/footer state neutral editing-protection only until actual quality obtained. No static "高品質描画" based on mode. 3D PNG note "現在の実描画（軽量・代理表示の場合あり）" and completion warning must not falsely promise high quality. Keep existing filenames, document JSON, raw PNG bytes, and GLB semantics in first patch.
2. Dedicated status from accepted render transaction if desired: typed `onRenderStatusChange` published only on commit, rollback, import transaction completion, and mount/dispose (never poll DOM each RAF). Maintain a latest generation/level/qualityKey-bound snapshot in App, fail closed against obsolete callbacks. Capture metadata must come from same frame/actual scene owner at end of capture, not merely the mode or click-time label. A future capture contract can pair Blob and quality metadata with suffix/manifest/PDF annotation; do not mutate PNG pixel content or GLB identity to label it. Pending/error status should not fabricate a completed or detailed image.

| Current actual observation | Primary user label | Independent asset coverage label |
|---|---|---|
| 2D or 3D not mounted | 3D未表示 / 未確認 | — |
| switching or mismatched current owner | 切替中（前回表示保持） | last verified snapshot only, not current completeness |
| accepted stage fast | 軽量描画 | imported GLB ready/requested; budget skip separately |
| detailed-core, enhancements not proven | 詳細描画を準備中 | pending/failed/skip separately |
| accepted detailed-enhanced/final, same requested/rendered key, no fallback | 詳細描画 | report pending/failed/skip independently; no AAA certification |
| retained-previous-frame / unknown owner | 前回表示保持（現在の品質未確定） | don't re-label stale asset counts as new completion |
| actual render proof fails for 12 targets | existing verified quality label remains truthful | 12点を実寸プロキシ表示 |

Do not treat `fastBuiltinRequestedCount + skipped` as one universal numerator/denominator in detailed/generic scenes. Requested eligible, budget skipped, pending, failed and verified ready are separate known domains. Unknown remains unknown. "詳細描画" is a rendered stage, not hardware or manufacturer fidelity guarantee.

## Acceptance / fail closed
- Same normal/explicit postGL fault scenarios above, 1280 desktop and 390/320 mobile (including output tab and tooltip/accessibility text). Actual receipt stage/fallback and independently known requested/ready/failed/skipped numbers must match displayed labels exactly. fast normal mode displays lightweight + native ready12/12; same injected case lightweight + proxy12; zero mode-only "高品質描画" claims on all accessible UI text. No label clipping/horizontal overflow; exact proof counts and original renderer disposition unchanged.
- 2D, split, 3D, mode transition/pending, retained failure, camera move, level switch/disposed/offscreen export, stale generation callback, prior high-quality snapshot after mode change. No stale quality promotion, no false high-quality claim without accepted detailed proof, no repetitive aria-live chatter on animation frames. Unit synthetic detailed-final label test separately marked synthetic; hardware actual validation stays pending unless measured.
- Immutable actual captures/plan before→after, selection/placement/mode/Undo behavior, JSON byte comparison and existing GLB raw export SHA unchanged. For PNG metadata stage, 1600×900 actual output pixels and previous source geometry remain invariant; note/suffix/README/PDF references reflect actual capture state only. No claim PDF/ZIP output format changed until separately tested.
- Shared full suite only after source freeze. No code, render pipeline, GPU, or tests changed during this read-only audit.

