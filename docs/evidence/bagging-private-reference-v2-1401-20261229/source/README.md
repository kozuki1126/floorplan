# Private reference transport V2 (source candidate)
Base intention: dormant 1401, existing BL031/032 private V1 untouched. No application import, no default build output/eager loading, no ordinary asset registry or native placement. This isolated source is not a deployed feature.

## Explicit build-time step
Use only the original project-generated archives, not the later cart dark-material experimental candidate. No vendor photos, PDFs, Blend files, logs, or internal paths are copied. Original archive Git manifests and transport pin lengths/hashes are in pins.json. The materializer explicitly requires private-reference-only and a fresh isolated child under its local work area, never application/public/dist/source. Deterministic ZIP_STORED, fixed UTC-like archival timestamp, four files raw.json, near.glb, mid.glb, far.glb, original bytes unchanged. Each transport <1MB and exact preregistration SHA. These are project-generated source model bytes, not additional model generation.

Run command (local exact original archives):
```
python materialize.py --private-reference-only --station-source /tmp/rcs512n-ref/RCS512N-actual-raw-exact.zip --cart-source /tmp/sc-rgin705m-ref/SC-RGIN705M-actual-raw-exact.zip --output /tmp/bagging-private-transport-v2/isolated-actual
node test-v2.mjs
```
The test uses existing installed project jszip and Three r185 via a temporary node_modules symlink. No npm install, browser, renderer, Blender, application build or native mutation.

## Private future UI contract
Source-only reference V2 distinct IDs, preserve V1 frozen code/tests. Keep private route disabled by default and all conflicting feature flags denied. Future private build explicitly generates these two artifacts into a dedicated private build source directory, emits exact names with no query/fragment, does not make them public production assets. Build audits compare ordinary asset/chunk output, no eager fetch until explicit selection. Same-origin fixed asset mapping only (not user-provided URLs), response byte bounds, exact archive SHA before parsing ZIP, exact four names, CRC and SHA of each member. Verify all 3LOD exact GLB metadata and binary position extrema/indexes, root hierarchy, material/primitive counts, source nominal envelope; no external dependencies.
 
Existing controller concept may be reused; V2 lease adds monotonic selectionGeneration and exact owner/present/level/mode/replacement generations. Re-check stale scope through async operations, revoke request and close lease on unmount/replacement/selection change. Metadata immutable and does not include payload; dedicated viewer only receives fresh copied Near bytes after live lease. Before display, reverify Near source and actual GLTFLoader decoded geometry with parser associations, not suffix names. Ensure viewer closes/disposes on stale response or unmount, or failed check. This decoded test uses actual Three parser, not WebGL/browser or screenshot. Browser and UI integration require separate actual keyboard/touch/scroll/selection/cancel, owner stale gate, exact A0/B/A1 default outputs/history, source memory/cleanup audits and enabled/private flag route. No future browser loader should allow unpinned paths.

Labels: 寸法参考／外形のみ・外観HOLD／設置・運用未確認. RCS-512N W1525×D600×H1200 confirmed nominal envelope; FL800 inferred, adjustment/support unknown. SC-RGIN705M W480×D590×H950 official SKU table/p232; detail and component dimensions inferred, material prose conflicts, source paint unknown. Explicit no cart insertion/fit/stock/price/registration/placement/estimate/quantity/fulfillment/operation. Related BL029/BL057 family, not automatically fulfilled. HIBIKI isolated dimensional comparison remains HOLD for current overlap; implementation is reference viewer only. 
