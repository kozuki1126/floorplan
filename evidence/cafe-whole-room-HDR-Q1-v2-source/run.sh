#!/bin/bash
set -euo pipefail
export Q1_SELECTED_VARIANT=DINING128_B_ONLY Q1_MODE=probe
O=/tmp/cafe-whole-room-HDR-Q1-v2-probe-actual
test ! -e "$O"
printf '%s\n' 'a14ada65ee74c1ff5c7817247970f058939c1ecfdfa006915a0a4d90ad9be00a  /tmp/cafe-whole-room-HDR-Q1-v2-source/driver.py' '8e72ff1f2009e8c4120848fd12a549f76b9fa53d8e96f747bdc2f20f7d01c50e  /tmp/cafe-whole-room-HDR-Q1-v2-source/masks.py' 'b9f1ad50d41d405fe1b3d0a20babd9e5c633240115fa416239efa6bc2c5c1a57  /tmp/cafe-whole-room-HDR-Q1-v2-source/raw-lines.json' '8f19ec4c4db5a8ec53be4935a1df9a7b3ded3d1853144735581d8522c3f926e2  /tmp/cafe-whole-room-HDR-Q1-source/driver.py' 'b9bee43d3afc4e95f32f404ccc404005bb9b2526d71c8b7182ee87bf3a2b9355  /tmp/cafe-whole-room-HDR-Q1-source/masks.py' '2dd9b6effd9fc3bba8b2723cad4f180189f0b00187dc9ca6c295b41e9c3fd38f  /tmp/cafe-whole-room-HDR-Q1-source/texture.py' 'cc4d2268ba23f41280a00332714fd4cdf76eb22d3330ba2734455652fb237898  /tmp/cafe-whole-room-HDR-Q1-source/gates.json' '3785701c74e64194f4ae6aff45dcb68d37467fe83c4c9528df01af1958f2e2d8  /tmp/cafe-whole-room-HDR-Q1-probe-actual/receipt.json' 'e74bfeb7ba94bf3d9fca02c110b5a34b88271a3c1f875e1fb8ae3190867df516  /tmp/cafe-whole-room-HDR-Q1-diagnosis-actual/owner-assertion-diagnosis.json' | sha256sum -c
awk '/MemAvailable/ {print; exit !($2>=4194304)}' /proc/meminfo
df -Pm /tmp | awk 'NR==2 {print; exit !($4>=100)}'
blender -b -t 1 --python-exit-code 23 --python /tmp/cafe-whole-room-HDR-Q1-v2-source/driver.py -- \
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

