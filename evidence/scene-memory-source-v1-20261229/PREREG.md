# FOS6 / MUGI scene memory prereg — source-only

No actual new renderer, RSS result, AAA or production claim. Original scene visual HOLD remains. User requested parallel memory/noise, not substitute for noise. A0/B/A1 fresh processes, CPU1 serial, same source/camera/lighting/32spp, strict historical decoded RGB equality. No retry/threshold relaxation. Source data untouched. MemAvailable >=4GiB start, own process stop <2GiB; sample Linux process RSS 250ms + kernel children highwater; distinguish Cycles allocator values (old FOS326.75M / MUGI361.57M, not measured process RSS). Whole peak and render-phase peak separately compare B vs smaller A0/A1; require >=20MiB and >=5%. Report local phase only if whole peak unproven.

FOS6 raw SHA e0e6c771c985589e845892a1890be1322af66cb3f22c5751eedb506c5800232d, 99710 triangles/48 lines/1173 nodes/931 meshes/243 materials/351 textures/345 images, 16 exact bufferView+PNG digest+MIME+roleSet groups. Logical RGBA8 nominal 92553216→6307840B, encoded unique514676B, neither is actual RSS. Source extract exact existing B raw, no geometry/UV/sampler/material/actor/texture pixels change. Candidate private import derivative only image aliases and texture.source remap; original BIN exact. Actual shader-used live image reduction required. A0/A1 use exact original full FOS6 B scene, not old KZ. Strict RGB historic db63661d2a09d2f4677c973aec3c2cecabac8473711355804bb7a7cb6a83804a. Original PNG SHA28bb509d3103163d6f188081b5dfa217b54bbf5bfb0782b78a77d53da3205038. Original plan SHA2f8734e1b9c26804d2156404e9e8e4929d1a0083bf181da486343aa3cfeb7965. 15 source-linked/illustrative lights, same all arms. No added stock.

Restore named blobs under /tmp/scene-memory-source-v1:
alias-build.py ad1e02f7f923fb44989949a9efb406fbaad7973d
alias-verify.py f479908fb235d25c3263f144c4d672b51ffe54d7
memory_probe.py 7eddd68c285c5763e5e4c9831544c1694b3155ed
rss-monitor.py 54e390324df426c3f4a999b1b7e479d6e5f772bd
fos6-memory-render.py 89d499ab4bd6fc10e34861a26e6b34375d57ec08
fos6-private-plan.py ea74d795c6e29939b5ac5aadf982ffbd74f6e7b5
mugi-memory-render.py bba2718e4eb59d54c05fcafcd6fcc86234e84c1e
memory-audit.py 72c83a50e3839a3f8b7835b1047412286fe7ddd7

Root-only after grant:
```bash
set -euo pipefail
S=/tmp/scene-memory-source-v1
G=/tmp/localmart-fos6-raw-v1/B
P=/tmp/localmart-fos6-camera-v1
N=/tmp/localmart-fos6-variant-v1.floorplan.json
D=/tmp/fos6-image-alias-v1
python "$S/alias-build.py" FOS6 "$G/offline-diagnostic.glb" "$D"
python "$S/alias-verify.py" FOS6 "$G/offline-diagnostic.glb" "$D"
python "$S/fos6-private-plan.py" "$D/alias-independent.json" "$D/B-private-import-plan.json"
for arm in A0 B A1; do
  plan="$P/B-plan.json"; extra=()
  if [[ "$arm" == B ]]; then
    plan="$D/B-private-import-plan.json"; extra=(--import-glb "$D/private-import-only-image-alias.glb" --import-receipt "$D/alias-independent.json")
  fi
  python "$S/rss-monitor.py" "/tmp/fos6-memory-proc-$arm" 300 nice -n 12 blender -b -t 1 --python-exit-code 1 --python "$S/fos6-memory-render.py" -- --native "$N" --canonical "$G/canonical-source.json" --glb "$G/offline-diagnostic.glb" --raw-receipt "$G/receipt.json" --independent-raw-receipt "$P/B-independent.json" --camera-receipt "$P/B-camera.json" --plan "$plan" --expected-plan-sha "$(sha256sum "$plan"|cut -d' ' -f1)" --out "/tmp/fos6-memory-render-$arm" "${extra[@]}"
done
python "$S/memory-audit.py" FOS6 /tmp/fos6-memory-audit-v1.json
```
Before actual, inspect all exact file names/CLI, static Python compile and original wrappers' unique replacement marker matching; source assertions fail closed. Stop on first actual HOLD.

MUGI separate candidate: raw SHA8d6ad1d2b52ec053a34c5eaedf9a1449e653539560ec17e8328da1bd8075f69a, 100902tri/72line/1203 nodes/1010 meshes/269 materials/367 textures/365 logical images→16 equivalent groups, nominal RGBA8 98041856→6553600, unique encoded1483332. Existing name-sensitive Blender fingerprint prohibits alias without changing historical gate; do NOT use alias render in MUGI. Instead release temporary proof-only native/prop BVHs, triangle/owner arrays, mask maps after all existing 24-frame+45-segment/48 prop/source checks. No geometry or light/material/camera changes. Same existing frame11 source, exact historic RGB 2d0d4b9d9b3220fad5130f67fd1349622662838ba8c2341a72acad28eda29bc2. Existing historical source/prop fingerprint and pilot proof exact retained. Root-only future independent A0/B/A1 use old /tmp/mugi-walkthrough-pilot-keyframe-source/run.sh exact pins and arguments, replace Python driver with $S/mugi-memory-render.py, output each /tmp/mugi-memory-render-{A0,B,A1}, wrap blender with python $S/rss-monitor.py /tmp/mugi-memory-proc-{A0,B,A1} 400 nice -n 12, MUGI_MEMORY_MODE=CONTROL,RELEASE,CONTROL. Then python $S/memory-audit.py MUGI /tmp/mugi-memory-audit-v1.json. No MUGI actual authorized yet.
