#!/bin/bash
set -euo pipefail
D=/tmp/cafe-SITE3-OBLIQUE-SKY1-source
export SKY1_MODE="$1"
case "$SKY1_MODE" in
 probe) O=/tmp/cafe-SITE3-OBLIQUE-SKY1-probe-actual ;;
 render) O=/tmp/cafe-SITE3-OBLIQUE-SKY1-render-actual; export SKY1_MASK_SHA="$2" SKY1_WORLD_SHA="$3"; test -f /tmp/cafe-SITE3-OBLIQUE-SKY1-probe-actual/source-mask-receipt.json ;;
 *) exit 2;;
esac
test ! -e "$O"
sha256sum -c "$D/actual-pins.txt"
awk '/MemAvailable/ {print; exit !($2>=4194304)}' /proc/meminfo
df -Pm /tmp | awk 'NR==2 {print; exit !($4>=100)}'
blender -b -t 1 --python-exit-code 23 --python "$D/actual.py" -- --cinematic-gate /tmp/cafe-xfx3-cinematography-v3/xfx3_cinematic264_static_gate.py --prior48-gate /tmp/cafe-xfx3-static-48-v1/xfx3_current48_static_gate_v2.py --adjacent-method /tmp/cafe-xfx3-static-48-v1/xfx3_adjacent23_25_diagnostic.py --scripts-root /workspace/scratch/ccdb7c42ce26/floorplan-recovered-repo/scripts --geometry-helper /tmp/W5-camera-static-lineage/static-bvh-probe.py --continuous-helper /tmp/walkthrough-offline-v3-triangle-lineage/offline_v3_geometry_gate_collision_v2.py --native /tmp/cafe-p0-ceil1-xfx3-native-source/cafe-P0-CEIL1-XFX3-off-reference.floorplan.json --canonical /tmp/cafe-xfx3-walkthrough-reference-v1/canonical-native.json --sidecar /tmp/cafe-xfx3-walkthrough-reference-v1/checkout-2s-xfx3-off.floorplan-walkthrough.json --source-math /tmp/cafe-xfx3-walkthrough-reference-v1/source-camera-math.json --source-receipt /tmp/cafe-xfx3-walkthrough-reference-v1/source-receipt.json --initial-prereg /tmp/cafe-xfx3-walkthrough-reference-v1/continuity-prereg.json --producer-dir /tmp/offline-cg-result-xfx3-off-passive-v1 --scene /tmp/offline-cg-result-xfx3-off-passive-v1/worker/offline-diagnostic.glb --raw-compare /tmp/p0-ceil1-xfx3-raw-compare-actual.json --import-reference /tmp/cafe-p0-xfx3-import-actual.json --local-light-review /tmp/cafe-p0-xfx3-light-actual-review.json --local-light-receipt /tmp/cafe-p0-xfx3-light-actual/receipt.json --lineage /tmp/cafe-xfx3-mode-aware-lineage-actual.json --initial-static-hold /tmp/cafe-xfx3-current48-static-actual.json --old48-static /tmp/cafe-xfx3-current48-static-v2-actual.json --cinematic-sidecar /tmp/cafe-xfx3-cinematography-v3/cinematic-11s-xfx3-off-v3.floorplan-walkthrough.json --cinematic-math /tmp/cafe-xfx3-cinematography-v3/source-camera-math.json --cinematic-source-receipt /tmp/cafe-xfx3-cinematography-v3/source-receipt.json --raw-projection /tmp/cafe-xfx3-cinematography-v3/raw-framing-projection.json --raw-rays /tmp/cafe-xfx3-cinematography-v3/raw-target-ray-projection.json --static-receipt /tmp/cafe-xfx3-cinematic264-static-actual.json --permit "$D/permit.json" --expected-permit-sha256 8e680e7d06a4e0eb9377b3d2ea2528a70d1eceb49ed397bd8e419b4c89ce93cb --out "$O" > "$O.log" 2>&1
