#!/bin/bash
set -euo pipefail
test "$1" = DINING128_B_ONLY
export Q1_SELECTED_VARIANT="$1" Q1_MODE="$2"
case "$Q1_MODE" in
probe) O=/tmp/cafe-whole-room-HDR-Q1-probe-actual;;
render) O=/tmp/cafe-whole-room-HDR-Q1-render-actual; export Q1_FROZEN_RECEIPT_SHA="$3"; test -f /tmp/cafe-whole-room-HDR-Q1-probe-actual/Q1-source-receipt.json;;
*) exit 2;;
esac
test ! -e "$O"
printf '%s\n' '8f19ec4c4db5a8ec53be4935a1df9a7b3ded3d1853144735581d8522c3f926e2  /tmp/cafe-whole-room-HDR-Q1-source/driver.py' '9ef722938277557693be84e43b2ad46c48510900e2f1a7942c61c6808e39b25f  /tmp/cafe-whole-room-HDR-Q1-source/audit.py' 'b9bee43d3afc4e95f32f404ccc404005bb9b2526d71c8b7182ee87bf3a2b9355  /tmp/cafe-whole-room-HDR-Q1-source/masks.py' '2dd9b6effd9fc3bba8b2723cad4f180189f0b00187dc9ca6c295b41e9c3fd38f  /tmp/cafe-whole-room-HDR-Q1-source/texture.py' '84070e39d99e985280145078c5c147e7add1f459bf385f2f37d78eea6609e301  /tmp/cafe-whole-room-HDR-Q1-source/DECISION.md' 'f3438b16ee283d1e87b499e6e70e424c87ce8d899107d24f90bec9a6f835e5bd  /tmp/cafe-whole-room-HDR-Q1-source/pins.json' 'cc4d2268ba23f41280a00332714fd4cdf76eb22d3330ba2734455652fb237898  /tmp/cafe-whole-room-HDR-Q1-source/gates.json' | sha256sum -c
awk '/MemAvailable/ {print; exit !($2>=4194304)}' /proc/meminfo
df -Pm /tmp | awk 'NR==2 {print; exit !($4>=100)}'
blender -b -t 1 --python-exit-code 23 --python /tmp/cafe-whole-room-HDR-Q1-source/driver.py -- \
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

if test "$Q1_MODE" = render; then
 PYTHONDONTWRITEBYTECODE=1 /opt/codex/runtimes/codex-primary-runtime/dependencies/python/bin/python /tmp/cafe-whole-room-HDR-Q1-source/audit.py "$O" > "$O-final.log" 2>&1
fi
