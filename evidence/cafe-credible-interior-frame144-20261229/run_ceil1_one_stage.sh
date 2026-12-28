#!/bin/bash
# Invoked by root under separately granted CPU/Blender slot. No auto-chain.
set -euo pipefail
D=/workspace/scratch/ccdb7c42ce26/cafe-ceil1-directed-static-01
O=/tmp/ceil1-directed-private-v1
G=/tmp/ceil1-directed-route-v1.json
I=/tmp/offline-cg-result-xfx3-off-passive-v1/worker/offline-diagnostic.glb
B=/usr/bin/blender
R=/workspace/scratch/ccdb7c42ce26/floorplan-recovered-repo/scripts
MEM=$(awk '/MemAvailable/{print $2;exit}' /proc/meminfo)
[ "$MEM" -ge 4194304 ] || { echo HOLD_MEMORY; exit 2; }
sha(){ sha256sum "$1"|cut -d' ' -f1; }
case "$1" in
raw)
 python -B "$D/build_private_ceil1_directed_glb.py" "$I" "$O";;
import)
 test ! -e "$O/import-receipt.json"
 "$B" -b --factory-startup -t 1 --python-exit-code 2 --python "$D/audit_ceil1_private_import.py" -- "$I" "$O/private-import-only.glb" "$O/import-receipt.json";;
route|render)
 P="$O/private-import-only.glb"; A="$O/import-receipt.json"
 args=(--prior48-gate /tmp/cafe-xfx3-static-48-v1/xfx3_current48_static_gate_v2.py --adjacent-method /tmp/cafe-xfx3-static-48-v1/xfx3_adjacent23_25_diagnostic.py --scripts-root "$R" --geometry-helper /tmp/W5-camera-static-lineage/static-bvh-probe.py --continuous-helper /tmp/walkthrough-offline-v3-triangle-lineage/offline_v3_geometry_gate_collision_v2.py --native /tmp/cafe-p0-ceil1-xfx3-native-source/cafe-P0-CEIL1-XFX3-off-reference.floorplan.json --canonical /tmp/cafe-xfx3-walkthrough-reference-v1/canonical-native.json --sidecar /tmp/cafe-xfx3-walkthrough-reference-v1/checkout-2s-xfx3-off.floorplan-walkthrough.json --source-math /tmp/cafe-xfx3-walkthrough-reference-v1/source-camera-math.json --source-receipt /tmp/cafe-xfx3-walkthrough-reference-v1/source-receipt.json --initial-prereg /tmp/cafe-xfx3-walkthrough-reference-v1/continuity-prereg.json --producer-dir /tmp/offline-cg-result-xfx3-off-passive-v1 --scene "$I" --raw-compare /tmp/p0-ceil1-xfx3-raw-compare-actual.json --import-reference /tmp/cafe-p0-xfx3-import-actual.json --local-light-review /tmp/cafe-p0-xfx3-light-actual-review.json --local-light-receipt /tmp/cafe-p0-xfx3-light-actual/receipt.json --lineage /tmp/cafe-xfx3-mode-aware-lineage-actual.json --initial-static-hold /tmp/cafe-xfx3-current48-static-actual.json --old48-static /tmp/cafe-xfx3-current48-static-v2-actual.json --cinematic-sidecar /tmp/cafe-xfx3-cinematography-v3/cinematic-11s-xfx3-off-v3.floorplan-walkthrough.json --cinematic-math /tmp/cafe-xfx3-cinematography-v3/source-camera-math.json --cinematic-source-receipt /tmp/cafe-xfx3-cinematography-v3/source-receipt.json --raw-projection /tmp/cafe-xfx3-cinematography-v3/raw-framing-projection.json --raw-rays /tmp/cafe-xfx3-cinematography-v3/raw-target-ray-projection.json --private-scene "$P" --directed-import-receipt "$A" --expected-private-sha "$(sha "$P")" --expected-import-receipt-sha "$(sha "$A")" --prior264-static /tmp/cafe-xfx3-cinematic264-static-actual.json)
 if [ "$1" = route ]; then
   test ! -e "$G"
   "$B" -b --factory-startup -t 1 --python-exit-code 2 --python "$D/revalidate_ceil1_restored_route.py" -- "${args[@]}" --out "$G"
 else
   # Explicit root permit creation is separated. This runner never mints it.
   PERMIT=/tmp/ceil1-frame144-permit-v1.json
   test -f "$PERMIT"
   test ! -e /tmp/ceil1-frame144-private-v1
   [ "$(df -Pk /tmp|awk 'END{print $4}')" -ge 131072 ] || { echo HOLD_DISK; exit 2; }
   timeout --signal=TERM --kill-after=15s 480s "$B" -b --factory-startup -t 1 --python-exit-code 2 --python "$D/render_ceil1_frame144_private_v1.py" -- "${args[@]}" --restored-route-receipt "$G" --expected-route-sha "$(sha "$G")" --permit "$PERMIT" --expected-permit-sha "$(sha "$PERMIT")" --out /tmp/ceil1-frame144-private-v1
 fi;;
*) echo "Usage: raw|import|route|render; explicit root grant for each"; exit 2;;
esac
