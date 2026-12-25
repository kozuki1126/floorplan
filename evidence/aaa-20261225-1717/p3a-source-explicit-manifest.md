# P3a source-only candidate manifest
Base: floorplan-m25-mihl-cjk-gvfr-compact-mrs-footer-authoring-v2-p2b-current (latest adopted source when drafted). Two new src files; no edits to any existing path.
- src/lib/tenantServiceReferenceCoordinationV1.ts: Git blob 204fb3c378c622e6491dd134439b316bcc4c3218
- src/lib/tenantServiceReferenceCoordinationV1.test.ts: Git blob 17968b9eae902bb930c75a82a1b1266b0603771d
- docs/P3_FACILITY_SERVICE_REFERENCE_COORDINATION.md: Git blob e01882bc5b3e276263123edbb77e4e62d45f5582
Direct/transitive observed SHA256 dependencies:
- src/types.ts 700f034248d67d76a5048e10fdb3f35f26a704ba3ea80569528631b1d187baab
- src/lib/tenantContextV1.ts cd43ac1ae727a9eaab76003d813ec5a235d5516c47fde2611adb37fc74550814
- src/lib/gvfrMountReferenceV1.ts dcc26017e131c78e0de5b24974291a99b9b538f7460fa50b98d9dfeec06b09a8
- src/lib/ventilationMountReferencesV1.ts a67e1805cfcfb1ea791e581403756974a8ae47f637601eb7bb7f28465f930f95
- src/lib/geometry.ts 2b0874297ad6ae5859498393ee31dfb15fd45afb3d1862bc37dc3468e8123653
One exact source candidate is a type-only import of types and sanitizer/inspector imports. No fixture schema/admission/placement/price, ThreePreview, App, storage or normal exports. If latest adopted asset integration changes types.ts, inspect existing Level/Opening/Wall/TenantContext/UtilityKind contracts, do not roll back unrelated changes. GVFR product/host fingerprint must match existing source, not a new model.
After quiet: use actual repo's test command targeted tenantServiceReferenceCoordinationV1.test.ts (7 tests), app tsc, existing tenantContextV1, gvfrMountReferenceV1 and ventilationMountReferencesV1 targeted regressions. Record stdout/exit status and exact source hashes. Candidate test artifact is SOURCE ONLY; no actual run by child, no build/Vite. No capacity/airflow/install/regulatory certification. 
