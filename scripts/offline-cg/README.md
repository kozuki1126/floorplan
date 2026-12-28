# Offline source-bound CG diagnostic (private, opt-in)

This is an **offline diagnostic, not the application export service**. The normal web app, ordinary GLB/ZIP exports, source project and runtime bundles are not changed. A passing result has rendererAdmission, videoAdmission and packageAdmission set to false. No browser-equivalence, production rendering, installation/safety/operation, formal standards or video certification is implied.

## Test isolation
- Normal `npm test` uses the repository's existing Vitest configuration. It must not discover or run this diagnostic.
- The real scene worker is `officialSourceDiagnostic.worker.ts` (not a *.test.ts or *.spec.ts). Only `vitest.offline.config.ts` includes it. The worker additionally validates the private supervisor's pending receipt, exact manifest bytes/SHA, source root and derived environment **before** requiring the external native Canvas backend.
- Opt-in pure contract tests: `node --test scripts/offline-cg/contract.unit.mjs`. This path intentionally has no default Vitest test suffix.
- Do not invoke the worker directly. Use the supervisor, which creates a fresh private work directory, preserves partial HOLD receipts/logs, and atomically finalizes the output directory. An unfinalized .work-* folder is not a passing result.

## Exact prerequisites (no automatic installation)
Use an authorized private copy of the exact adopted source snapshot. The current private candidate is pinned to 1235 files under src and inventory SHA256 `964e079e5fbf4bbb2f33ccf2f495f1b37c388baf1c45ad0cb4b68452fb71db80`. The algorithm is `sorted-src-path-NUL-size-NUL-sha256-LF-v1`: each regular src-relative path, byte length and individual SHA256 joined by NUL separators and LF, sorted by path. All symlinks inside src are rejected. The package lock, base Vite config, explicit worker/config and critical source files are separately pinned.

Normal project dependencies must already be installed from the exact package lock. The diagnostic additionally requires the external, already installed @napi-rs/canvas **0.1.100**, Node **24.24.0**, Three **0.185.1**, Vitest **4.1.10**, and Linux x64 GNU native Skia binary SHA256 `059a0873c1114a8a59195f6c4bc76eab9c4e928251003cd501b59bc8aaaf3fa0`. The tool does not fetch dependencies, spawn a browser or install a replacement renderer. Missing backend, changed binary/ABI or unsupported source is HOLD, not a scalar material/geometry fallback. It uses genuine Canvas2D and actual retained CPU scene/import/staging/GLB functions. An original native Canvas method is hidden only on Canvas instances to avoid Three's incorrect DataTexture discrimination; the actual native renderer/encoder handles every pixel. PNG encodes run one native operation at a time.

**Critical source requalification (1226):** the ordinary transition helper rejected the changed ThreePreview pin as designed. Preserve that HOLD and the original serial predecessor receipt. A separate historical-30-control supervisor ran on the exact new source and produced an unchanged whole GLB plus a worker receipt differing from 1224 only in its ThreePreview source pin. The freshly verified predecessor SHA256 is e2319f2b75ced89e57498d017bd9243ff326b88c21ab9280e378564e5e0d8b6f; only the three serial predecessor control hashes and the admissions tool hash have been updated, with all raw expectations unchanged. That phase 2 source qualified independently (four raw outputs retained; exact receipt source-pin changes and same-layout runtime recorded). The later RSC source inventory re-pin qualified with exact four raw outputs and receipts and same-layout runtime. The search-first/compact placement source inventory re-pin also qualified with exact four raw outputs and receipts and same-layout runtime. The later SAR/header source inventory re-pin retains the exact qualified predecessor, ThreePreview pin and all raw expectations; it still requires all four fresh actual modes and ordinary regression. The ViewPanel source inventory re-pin subsequently qualified with all four raw outputs and worker receipts byte exact and all eight same-layout runtime files byte exact. The KZ optional shelf planning-only source addition changes no critical GLB source pins. Its three new paths include a test-only byte copy of an existing unmounted raw shelf, never registered or mounted; qualification required and passed four fresh controls, regular tests and all eight same-layout runtime file comparisons. The subsequent KZ optional shelf reference UI candidate adds three source paths and modifies App and Inspector; it accepts only explicitly selected local unmounted shelf evidence, never registers, mounts or mutates the design. The candidate still requires fresh four controls and exact same-layout runtime comparison against its independently built native candidate. No automatic approval. The LOCAL MART S1 schedule-only candidate modifies only planSvg.ts, retaining the same 1233 source count. Its direct native A0/B/A1 CAD schedule scope passed, original drawing/leader HOLD remains; critical CG pins and raw expectations unchanged. Qualification still requires all four fresh raw GLB and receipt equalities, regular full regression, and an independently built same-layout runtime pair-only byte comparison. No browser or production admission. The S1 schedule-only source re-pin then qualified with all four raw GLB/receipt pairs and all eight same-layout runtime files byte exact. The next business-sample import disclosure candidate modifies only ExportPanel.tsx and adds scoped CSS/SSR tests. It collapses the alternate sample import, keeps overwrite/Undo loss and legal/installation/measurement cautions, and retains the exact existing sample choice and loading behavior. No critical GLB pins, admissions or expected raw hashes change; fresh regular tests, four actual known controls and strict same-layout pair runtime are required. Browser acceptance remains independently unverified.

## Source and policy admission
Only the four independently verified samples in admissions.mjs are supported:
- historical-30-control: 30 fixtures, 12 authenticated built-in assets, explicit include-registered ceiling policy (none registered).
- p0-service-31-active: 31 fixtures, 13 authenticated built-in assets, explicit include-registered ceiling policy (none registered).
- alternate-40-active: 40 fixtures, 14 authenticated built-in assets, one registered ceiling, explicit include-registered with the existing active fill.
- alternate-40-passive: same exact 40-fixture source and registered ceiling, explicit passive-registered-white policy. Only the intended white ceiling emission/material and root passive policy metadata may differ from the active control. All non-target geometry/material/logical images must be exact.

Every entry binds native bytes, parsed canonical source, project/version, asset/fixture IDs, registered ceiling IDs, controls, structural counts and known complete serialized diagnostic GLB SHA256. Arbitrary new native documents, substitute GLBs, different policies, external authored asset/image dependencies or unsupported sources are rejected. Any additional case requires an independent source/asset/geometry/texture audit, an explicit new admission and fresh evidence; do not substitute the nearest known sample or edit a hash just to get PASS.

## Running known cases
Create a **clean** private source root with real regular src files and the exact project configuration/scripts. Use a path such as /tmp/offline-cg-source-v3; do not place the previous experimental *.test.ts worker files in src. Do not edit the adopted root. Restore the exact admitted source and control artifacts from their saved evidence if the VM changed. The path names below are examples of restored private files; the contract checks bytes, not names.

```sh
cd /tmp/offline-cg-source-v3
node --test scripts/offline-cg/contract.unit.mjs
node scripts/offline-cg/make-manifest.mjs historical-30-control \
  /tmp/offline-cg-source-v3 \
  /tmp/W5b-recovered-inputs/cafe.floorplan.json \
  /tmp/offline-cg-result-historical-pack-v1 \
  historicalBrowser=/tmp/W5b-PASSIVE-v3-320-B-mobile-stay-three-v8/B/direct-include-registered.glb \
  sameBackendV2=/tmp/offline-skia-cafe-historical-v2-trace/offline-diagnostic.glb \
  > /tmp/offline-cg-historical-pack-v1.manifest.json
node scripts/offline-cg/supervisor.mjs \
  --manifest /tmp/offline-cg-historical-pack-v1.manifest.json \
  --sha256 "$(sha256sum /tmp/offline-cg-historical-pack-v1.manifest.json | cut -d' ' -f1)"
```

Other modes use the matching known source and a distinct fresh /tmp/offline-cg-result-* directory. The historicalBrowser control remains the exact old historical public direct GLB. Other control roles:
- p0-service-31-active and alternate-40-active: serialHistoricalReceipt=/tmp/offline-cg-result-pack-1226-phase1-historical/worker/receipt.json
- alternate-40-passive: additionally sameSourceActive=/tmp/offline-skia-cafe-alternate-v3-serial/offline-diagnostic.glb and historicalBrowserPassive=/tmp/E-MUGI-kitchen-front-passive-actual/B/cg-passive.glb

The manifest generator emits canonical JSON only. The supervisor requires its external SHA256. Existing output paths, symlinks, non-exact source/inputs, stale controls, budget violations, incomplete worker terminal, timeout or abrupt exit fail closed. The 120-second limit, one active native encode, 512 image encodes, 2048-pixel maximum side, 128MiB total encoded RGBA budget and 32MiB GLB maximum are diagnostic guardrails, not performance or larger-store capacity promises.

## Outputs and source changes
A finalized directory contains manifest.json, supervisor.json, worker.log and worker/receipt.json, worker/trace.jsonl, and offline-diagnostic.glb when generated. Only the explicit passing supervisor terminal plus exact admitted whole GLB SHA permits this private diagnostic result. Interrupted/failing output remains evidence but is not admitted. A PASS never admits the application or renderer, and earlier failed versions remain preserved. Raw historical browser and Skia GLBs are not generally byte- or pixel-equivalent even when every non-image buffer, node, material and texture linkage matches.

When the adopted src inventory changes, freeze old evidence and re-pin a new private copy. Prove the exact source diff, keep affected controls distinct, and rerun the pure contract tests and all four actual modes before asserting the new source's diagnostic evidence. Do not treat an older receipt as a current source result. Re-pin tool hashes if worker/config bytes change. Test normal npm test separately and confirm this worker never ran. No automatic promotion, deployment, native device certification or live storefront rendering follows from this tool.
