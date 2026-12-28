#!/bin/bash
set -euo pipefail
export Q1_SELECTED_VARIANT=DINING128_B_ONLY
O=/tmp/cafe-whole-room-HDR-R64-actual
test ! -e "$O"
printf '%s\n' '1e07500094543adddedecfba488e1e6cabb5f4bebb9b3c0639fcd9044e2ed6b9  /tmp/cafe-whole-room-HDR-R64-source/driver.py' '7f4b2e48221cc6e8253b0b6b6cc9a451baea7a1faa5c302af9f047a3806ca053  /tmp/cafe-whole-room-HDR-R64-source/audit.py' 'f9808a2ed3c4542a424a1bd476ae7d370d2872745673e8417160021770e9e781  /tmp/cafe-whole-room-HDR-R64-source/PLAN.md' '61d18ae819b8b15a163c8b5cb4219611fc452185c12573cefd61f82a4c3bd7ec  /tmp/cafe-whole-room-HDR-Q2-source/driver.py' '3e6f244e79affaa9048731e9e96c48cb6ca60f8531da7a154406e7d1f2ee9cd4  /tmp/cafe-whole-room-HDR-Q2-source/audit.py' '8e72ff1f2009e8c4120848fd12a549f76b9fa53d8e96f747bdc2f20f7d01c50e  /tmp/cafe-whole-room-HDR-Q1-v2-source/masks.py' '21376de5100a5cea8da560e0a7c77488a1e7e65694109f4693907587afe29134  /tmp/cafe-whole-room-HDR-Q2-source/texture-admission/source-texture-pairs.npy' '5daa0e8eb98f497b44565a0e95c1d1d4410e511956727c483821f1a32e9c7890  /tmp/cafe-whole-room-HDR-Q2-actual/Q2-receipt.json' '4b3f8a728ad076511d6fb8591d7ae3d83e9985cc247a90df86bedd29ff90f2e9  /tmp/cafe-whole-room-HDR-Q2-actual/seed-17/optical.json' | sha256sum -c
awk '/MemAvailable/ {print; exit !($2>=4194304)}' /proc/meminfo
df -Pm /tmp | awk 'NR==2 {print; exit !($4>=100)}'
blender -b -t 1 --python-exit-code 23 --python /tmp/cafe-whole-room-HDR-R64-source/driver.py -- \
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


PYTHONDONTWRITEBYTECODE=1 /opt/codex/runtimes/codex-primary-runtime/dependencies/python/bin/python /tmp/cafe-whole-room-HDR-R64-source/audit.py "$O" > "$O-final.log" 2>&1
