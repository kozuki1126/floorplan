# Independent review — exact atomic roster opt-in, 8/10/11 ordinary cold runs
Read-only review. Same disposable isolated build beb9a45128ff8fe3f1fc6ab39287d464539072406f32c6fe974acc429b265895. Compile flag AND explicit query, default-off, exact complete 3..11 floor-roster admission, old full-12 path and budgets (12/384KiB/5000tri/100draw) unchanged. Existing renderer strict core/program/GL and transaction/rollback checks remain. No source/ref changes. Nine independent cold observations, one direct A0 and two B repeats per roster; not an A/B/A reversal or distribution.

|Roster/lane|Native lifecycle ms|Core ms / frames|Host switch→all-ready bounds ms|Native roots/mesh/draw|Scene calls/tri/program|PNG SHA prefix|
|---|---:|---:|---|---|---|---|
|bakery A0|1300.2|1098.4 / 4|[1136.593,3362.969]|8/46/48|187/66876/33|fbbb53d58a9352a8|
|bakery B1|208.8|1178.3 / 4|[1225.729,2566.354]|8/46/48|187/66876/33|fbbb53d58a9352a8|
|bakery B2|301.7|1195.4 / 4|[1042.728,2530.653]|8/46/48|187/66876/33|fbbb53d58a9352a8|

bakery comparison SHA256 3cf26a43483c1acae0aa8b2dfb0380caae39e7a55b1ba6301f3851a06f0a347b; reduction vs A0 83.94%/76.80%; all pair PNG byte exact, 0 changed pixels, max channel delta0.

|nkb11 A0|12243.0|1229.1 / 4|[6939.299,15897.303]|11/62/64|203/68272/33|0b6b2afa7dc8c659|
|nkb11 B1|365.9|2626.9 / 4|[1767.858,4760.250]|11/62/64|203/68272/33|0b6b2afa7dc8c659|
|nkb11 B2|384.2|1102.7 / 4|[1869.843,3190.456]|11/62/64|203/68272/33|0b6b2afa7dc8c659|

nkb11 comparison SHA256 fee3173e832d77b9f68afce7f732d488176382d67722b3bd926205ef671c2340; reduction vs A0 97.01%/96.86%; all pair PNG byte exact, 0 changed pixels, max channel delta0.

|workline10-v21 A0|12245.3|1669.3 / 4|[4150.279,16105.290]|10/53/55|194/67548/33|10b9a7ee2c775f57|
|workline10-v21 B1|548.2|2494.8 / 4|[1765.293,4860.338]|10/53/55|194/67548/33|10b9a7ee2c775f57|
|workline10-v21 B2|336.2|1565.5 / 4|[1090.490,3013.046]|10/53/55|194/67548/33|10b9a7ee2c775f57|

workline10-v21 comparison SHA256 c00577babf5cedc3b8d5cd5ec7151bbe0decc63009649bfd5c1a386eb2615eb5; reduction vs A0 95.52%/97.25%; all pair PNG byte exact, 0 changed pixels, max channel delta0.

## Verdict
All 9 strict ordinary trials on this isolated software SwiftShader path pass; six B lifecycle observations 208.8–548.2ms satisfy isolated app 5s objective, not production or hardware certification. Native roster source bytes and render triangles: bakery 254016B/source3456/render3460, workline10 281120B/source4056/render4060, NKB11 336412B/source4744/render4748; two transparent meshes each. B per-mesh and draw expectations exact, pre/post GL0 and no context loss. Camera evidence is frame telemetry/draw geometry/DPR and pixel output; not direct matrix equality. All canonical cross-lane source and loaded JSON exact; per-lane saved document bytes unchanged. No source changes. All core tests independently meet <=3000ms, 4 frames, >=2 stable, final delta0, second-frame +5; core timing not improved consistently. Native lifecycle is app monotonic immediately before prepare/settle call through last native publication, separate from core startup and host sampling. Bakery host intervals overlap; Workline B1 overlaps A0, B2 not; NKB B1/B2 upper bounds both below A0 lower bound. These are descriptive observation intervals, not exact total host latency. No general speedup claim. Workline first A0 preflight stopped before browser because source has routes3 not hardcoded2; v2.1 only corrects per-sample route count, old fail retained.
Adoption still HOLD: independent actual Near GLB export/geometry/accessor/material/image identity and transform/FL/rotation/source digest + ordinary exports, cancel/stale/rollback, explicit default-off/unsupported controls and quiet full regression. Do not generalize beyond exact 8/10/11 roster scope or claim native hardware/Windows/production certification. Ordinary screenshot parity does not prove exported geometry or scene replay.
