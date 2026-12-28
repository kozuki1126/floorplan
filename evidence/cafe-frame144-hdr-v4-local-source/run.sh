#!/bin/bash
set -euo pipefail
[ "$(awk '/MemAvailable/{print $2}' /proc/meminfo)" -ge 4194304 ]
PERMIT=/tmp/cafe-frame144-light-reference/local-permit-v2.json
sha256sum -c - <<'PINS'
f3c85627be7165d4a074ca0e81b1455c1f680f41fc09e30eb0a05d771dc46811  /tmp/cafe-frame144-light-reference/render-lighting-v2.py
c532e4ea66c55882b3f9a9225f518d27407ca6f431f0e8510adcd62e9e9c2e01  /tmp/cafe-frame144-light-reference/local-permit-v2.json
af5654eaacb49684fa5d69b236896308ab7c0b28e6a87d8d6d23a7fc25f8893a  /tmp/cafe-frame144-light-reference/source-preflight.receipt.json
d46d193142e0fa1b0489deedede2454ad91d1a0c58c78fa2336999c44c015e16  /tmp/cafe-frame144-light-reference/source-plan.md
PINS
P=/tmp/cafe-frame144-hdr-v4-local-source
O=/tmp/cafe-frame144-hdr-v4-local
test ! -e "$O"
test "$(df -Pk /tmp | awk 'END {print $4}')" -ge 102400
test "$(sha256sum "$P/capture.py"|cut -d' ' -f1)" = f31e374e3c9145be69d5ebffb4887b2c48c80f69edd9ba0c1cadf64af55fd752
test "$(sha256sum "$P/display.py"|cut -d' ' -f1)" = 1da99abff99b3c07bb18a8ffecd4979269d6c8f0e64235d074f39172679439c7
test "$(sha256sum "$P/audit.py"|cut -d' ' -f1)" = 010b6e54f1feadff03f6dbedeb0e8027dc7bc89a9110b34f90404e914f76e304
test "$(sha256sum "$P/prereg.json"|cut -d' ' -f1)" = 65f69d22f2bd6720660d923a09ce4e68539df0fbfde8165bdcea3b84a6161239
test "$(sha256sum /tmp/cafe-frame144-lighting-actual-v2/receipt.json|cut -d' ' -f1)" = cb1b2caa585877b39cd5426fa652440b52ba9c42e7f33117b02327fea49e77fb
mkdir "$O"
blender -b -t 1 --python-exit-code 23 --python "$P/capture.py" -- --cinematic-gate /tmp/cafe-xfx3-cinematography-v3/xfx3_cinematic264_static_gate.py --prior48-gate /tmp/cafe-xfx3-static-48-v1/xfx3_current48_static_gate_v2.py --adjacent-method /tmp/cafe-xfx3-static-48-v1/xfx3_adjacent23_25_diagnostic.py --scripts-root /workspace/scratch/ccdb7c42ce26/floorplan-recovered-repo/scripts --geometry-helper /tmp/W5-camera-static-lineage/static-bvh-probe.py --continuous-helper /tmp/walkthrough-offline-v3-triangle-lineage/offline_v3_geometry_gate_collision_v2.py --native /tmp/cafe-p0-ceil1-xfx3-native-source/cafe-P0-CEIL1-XFX3-off-reference.floorplan.json --canonical /tmp/cafe-xfx3-walkthrough-reference-v1/canonical-native.json --sidecar /tmp/cafe-xfx3-walkthrough-reference-v1/checkout-2s-xfx3-off.floorplan-walkthrough.json --source-math /tmp/cafe-xfx3-walkthrough-reference-v1/source-camera-math.json --source-receipt /tmp/cafe-xfx3-walkthrough-reference-v1/source-receipt.json --initial-prereg /tmp/cafe-xfx3-walkthrough-reference-v1/continuity-prereg.json --producer-dir /tmp/offline-cg-result-xfx3-off-passive-v1 --scene /tmp/offline-cg-result-xfx3-off-passive-v1/worker/offline-diagnostic.glb --raw-compare /tmp/p0-ceil1-xfx3-raw-compare-actual.json --import-reference /tmp/cafe-p0-xfx3-import-actual.json --local-light-review /tmp/cafe-p0-xfx3-light-actual-review.json --local-light-receipt /tmp/cafe-p0-xfx3-light-actual/receipt.json --lineage /tmp/cafe-xfx3-mode-aware-lineage-actual.json --initial-static-hold /tmp/cafe-xfx3-current48-static-actual.json --old48-static /tmp/cafe-xfx3-current48-static-v2-actual.json --cinematic-sidecar /tmp/cafe-xfx3-cinematography-v3/cinematic-11s-xfx3-off-v3.floorplan-walkthrough.json --cinematic-math /tmp/cafe-xfx3-cinematography-v3/source-camera-math.json --cinematic-source-receipt /tmp/cafe-xfx3-cinematography-v3/source-receipt.json --raw-projection /tmp/cafe-xfx3-cinematography-v3/raw-framing-projection.json --raw-rays /tmp/cafe-xfx3-cinematography-v3/raw-target-ray-projection.json --static-receipt /tmp/cafe-xfx3-cinematic264-static-actual.json --permit "$PERMIT" --expected-permit-sha256 c532e4ea66c55882b3f9a9225f518d27407ca6f431f0e8510adcd62e9e9c2e01 --reference-preflight /tmp/cafe-frame144-light-reference/source-preflight.receipt.json --reference-plan /tmp/cafe-frame144-light-reference/source-plan.md --historical-checkpoint /tmp/cafe-xfx3-cinematic264-stills-v1/frame144-checkpoint/receipt-checkpoint.json --historical-png /tmp/cafe-xfx3-cinematic264-stills-v1/frame144-checkpoint/candidate-frame-000144.png --reference-terminal-sha256 cb1b2caa585877b39cd5426fa652440b52ba9c42e7f33117b02327fea49e77fb --out "$O/CAPTURE" > "$O-capture.log" 2>&1
PYTHONDONTWRITEBYTECODE=1 python "$P/audit.py" capture "$O" "$P/prereg.json" > "$O-capture-gate.log" 2>&1
test "$(awk '/MemAvailable/{print $2}' /proc/meminfo)" -ge 4194304
blender -b -t 1 --python-exit-code 23 --python "$P/display.py" -- capture "$O" > "$O-display-A0.log" 2>&1
test "$(awk '/MemAvailable/{print $2}' /proc/meminfo)" -ge 4194304
PYTHONDONTWRITEBYTECODE=1 python "$P/audit.py" filter "$O" "$P/prereg.json" > "$O-filter.log" 2>&1
test "$(awk '/MemAvailable/{print $2}' /proc/meminfo)" -ge 4194304
blender -b -t 1 --python-exit-code 23 --python "$P/display.py" -- filtered "$O" > "$O-display-B.log" 2>&1
PYTHONDONTWRITEBYTECODE=1 python "$P/audit.py" final "$O" "$P/prereg.json" > "$O-final.log" 2>&1
