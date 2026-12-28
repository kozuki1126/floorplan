#!/bin/bash
set -euo pipefail
export Q1_SELECTED_VARIANT=DINING128_B_ONLY Q1_MODE=probe
O=/tmp/cafe-whole-room-HDR-Q1-diagnosis-actual
test ! -e "$O"
printf '%s\n' 'ccf2ac47bb932ebac5520a3b4a298e3eae976693128935f2d54d2897fe56a231  /tmp/cafe-whole-room-HDR-Q1-diagnosis-source/driver.py' 'bd920209e4c416fd323af801c992ddf1da0b9c841ab8f5079fab499fe02d8ce3  /tmp/cafe-whole-room-HDR-Q1-diagnosis-source/owner_inspect.py' '8f19ec4c4db5a8ec53be4935a1df9a7b3ded3d1853144735581d8522c3f926e2  /tmp/cafe-whole-room-HDR-Q1-source/driver.py' 'b9bee43d3afc4e95f32f404ccc404005bb9b2526d71c8b7182ee87bf3a2b9355  /tmp/cafe-whole-room-HDR-Q1-source/masks.py' '3785701c74e64194f4ae6aff45dcb68d37467fe83c4c9528df01af1958f2e2d8  /tmp/cafe-whole-room-HDR-Q1-probe-actual/receipt.json' | sha256sum -c
awk '/MemAvailable/ {print; exit !($2>=4194304)}' /proc/meminfo
df -Pm /tmp | awk 'NR==2 {print; exit !($4>=100)}'
blender -b -t 1 --python-exit-code 23 --python /tmp/cafe-whole-room-HDR-Q1-diagnosis-source/driver.py -- \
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

