#!/bin/bash
set -euo pipefail
export Q1_SELECTED_VARIANT=DINING128_B_ONLY
O=/tmp/cafe-whole-room-HDR-Q2-actual
test ! -e "$O"
printf '%s\n' '61d18ae819b8b15a163c8b5cb4219611fc452185c12573cefd61f82a4c3bd7ec  /tmp/cafe-whole-room-HDR-Q2-source/driver.py' '3e6f244e79affaa9048731e9e96c48cb6ca60f8531da7a154406e7d1f2ee9cd4  /tmp/cafe-whole-room-HDR-Q2-source/audit.py' '4a23d275790380ba103ba1b7d53958e568bc5ed5a715ca35b2910fdfa6234633  /tmp/cafe-whole-room-HDR-Q2-source/PLAN.md' '4184cf1a175497d9b95e2e0d08fa379fccc58dd9d65abdda0205cf1076c3af02  /tmp/cafe-whole-room-HDR-Q2-source/texture-admission/source-texture-receipt.json' '21376de5100a5cea8da560e0a7c77488a1e7e65694109f4693907587afe29134  /tmp/cafe-whole-room-HDR-Q2-source/texture-admission/source-texture-pairs.npy' '8e72ff1f2009e8c4120848fd12a549f76b9fa53d8e96f747bdc2f20f7d01c50e  /tmp/cafe-whole-room-HDR-Q1-v2-source/masks.py' '2dd9b6effd9fc3bba8b2723cad4f180189f0b00187dc9ca6c295b41e9c3fd38f  /tmp/cafe-whole-room-HDR-Q1-source/texture.py' '9ef722938277557693be84e43b2ad46c48510900e2f1a7942c61c6808e39b25f  /tmp/cafe-whole-room-HDR-Q1-source/audit.py' '7e6b375d9f3fa642cc44a47b21822a847eb19f98f42084cc64d1125b82f51e05  /tmp/cafe-whole-room-HDR-Q1-v2-probe-actual/source-base-masks.npz' 'e4170a24e2a31603b1c4f0a6566ac1ff8f6f32f012d3fa1e52ede83732bdc134  /tmp/cafe-whole-room-HDR-Q1-v2-probe-actual/source-base-receipt.json' | sha256sum -c
awk '/MemAvailable/ {print; exit !($2>=4194304)}' /proc/meminfo
df -Pm /tmp | awk 'NR==2 {print; exit !($4>=100)}'
blender -b -t 1 --python-exit-code 23 --python /tmp/cafe-whole-room-HDR-Q2-source/driver.py -- \
 --glb /tmp/offline-cg-result-xfx3-off-passive-v1/worker/offline-diagnostic.glb \
 --native /tmp/cafe-p0-ceil1-xfx3-native-source/cafe-P0-CEIL1-XFX3-off-reference.floorplan.json \
 --sidecar /tmp/cafe-p0-dining-pendant-source/cafe-p0-dining-pendant.cg-reference.json \
 --static-receipt /tmp/cafe-p0-dining-pendant-static-v2-actual.json \
 --model /tmp/slb15081w-static-off-v010-actual/slb15081w-drop-1000-off-near.glb \
 --generator /tmp/slb15081w-static-off-source-prereg/generate-pendant.py \
 --base /tmp/W5-camera-static-lineage/static-bvh-probe.py \
 --helper /tmp/cafe-p0-ceil1-bvh-source/probe-ceil1-import-camera.py \
 --static-driver /tmp/cafe-p0-dining-pendant-static-v2-source/probe-dining-cg-reference-v2.py \
 --kitchen-receipt /tmp/cafe-p0-xfx3-light-actual/receipt.json \
 --kitchen-driver /tmp/cafe-p0-xfx3-light-source/render-xfx3-kitchen-light.py \
 --ledger /tmp/W5-camera-math-v1/walkthrough_frame_ledger_v1.py \
 --prereg /tmp/cafe-p0-dining-pendant-source/STILL-PREREG.md \
 --prior-capture /tmp/cafe-p0-dining-pendant-still-v2-actual/receipt.json \
 --prior-review /tmp/cafe-p0-dining-pendant-still-v2-actual-review.json \
 --direct-support /tmp/cafe-p0-dining-direct-support-actual.json \
 --direct-analysis /tmp/cafe-p0-dining-direct-support-actual-analysis.json \
 --out "$O" > "$O.log" 2>&1


PYTHONDONTWRITEBYTECODE=1 /opt/codex/runtimes/codex-primary-runtime/dependencies/python/bin/python /tmp/cafe-whole-room-HDR-Q2-source/audit.py "$O" final > "$O-final.log" 2>&1
