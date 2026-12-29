# FOS6 snapshot V3 — minimal camera-data namespace binding
V2 actual materializer imported exact source, completed all 2,040 original support witnesses and all14,400 historical sampled first-hit owner/distance checks (zero mismatch), source/geometry and all 204 props exact, 42 target carton material setup and fixed source camera/15 lights. Actual V2 receipt SHA509d5103acd457146418aba470dbab85269a76eea02937ba4ca1c6f1b97d675d preserved; scope HOLD because helper extracted rig_state referenced cd but namespace had only cam, not cd. No snapshot or render. Independent recursive LOAD_GLOBAL audit of all9 exact extracted functions: only cd missing in rig_state. V3 helper one exact token binding cd=scene.camera.data; no source object, settings, threshold or rig change. Original V2 actual source proof static object and targetMaterialSHA must be reproduced exactly in V3 before save; pin actual V2 receipt above, exact terminal/error/zero mismatch/no frames/variant active. Fresh distinct workspace root fos6-carton-material-snapshot-v3. All prior V2 static owner/support and source/geometry, material closure, reversible two target slots, 100MiB compressed snapshot disk cap, 300MiB reserve, 4.5M KiB memory, snapshot fresh reopen and independent V1 pixel thresholds unchanged. No source/native/stock/price/physical/video/whole quality admission. Source-only compile validated, no Blender invoked in this task.
Root only if safe:
cd /tmp/fos6-inner204-material-v1
ROOT=/workspace/scratch/ccdb7c42ce26/fos6-carton-material-snapshot-v3
FOS6_CARTON_MATERIAL_ARM=static blender -b -t 1 --python-exit-code 23 --python snapshot-materialize-v3.py -- --out "$ROOT/materialized-scene" --root-authorized-preflight > snapshot-materialize-v3-root.log 2>&1
# only after materializer terminal MATERIALIZED and source proof exact:
export FOS6_CARTON_MATERIALIZATION_SHA=$(sha256sum "$ROOT/materialized-scene/receipt.json"|cut -d' ' -f1)
for arm in A0 B A1; do
 [ "$(awk '/MemAvailable/{print $2}' /proc/meminfo)" -ge 4500000 ] || exit 2
 blender -b "$ROOT/materialized-scene/fos6-204-carton-B-reference.blend" -t 1 --python-exit-code 23 --python snapshot-fresh-render-v3.py -- "$arm" > "snapshot-fresh-v3-${arm}.log" 2>&1 || exit 2
done
python snapshot-independent-v3.py
