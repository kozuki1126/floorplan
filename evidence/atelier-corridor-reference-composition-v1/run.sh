#!/usr/bin/env bash
set -euo pipefail
R=/tmp/atelier-corridor-reference-composition-v1; M=${1:?probe or render}
case "$M" in probe) O=/tmp/atelier-sign1-probe-actual;; render) O=/tmp/atelier-sign1-render-actual; test -n "${2:-}"; test "$(sha256sum /tmp/atelier-sign1-probe-actual/receipt.json|cut -d' ' -f1)" = "$2"; export ATELIER_SIGN1_PROBE_SHA="$2";;*) exit 2;;esac
test ! -e "$O";sha256sum -c "$R/pins.txt"
awk '/MemAvailable/ {print; exit !($2>=4194304)}' /proc/meminfo
df -Pm /tmp | awk 'NR==2 {print; exit !($4>=80)}'
export ATELIER_SIGN1_MODE="$M" ATELIER_SIGN1_BASE_SHA="$(sha256sum /tmp/atelier-facility-raw-source/render-facility-same-camera.py|cut -d' ' -f1)" ATELIER_SIGN1_EXT_SHA="$(sha256sum "$R/actual-extension.py"|cut -d' ' -f1)" ATELIER_SIGN1_PRIOR_SHA="$(sha256sum /tmp/atelier-facility-same-camera-actual/receipt.json|cut -d' ' -f1)"
blender -b -t 1 --python-exit-code 23 --python "$R/actual.py" -- --glb /tmp/atelier-facility-raw-ref/offline-diagnostic.glb --native /tmp/atelier-facility-raw-source/atelier-facility-reference-v1.floorplan.json --raw /tmp/atelier-facility-raw-ref/receipt.json --static /tmp/atelier-facility-raw-source/static-receipt.json --targets /tmp/atelier-facility-raw-compare.log --base /tmp/W5-camera-static-lineage/static-bvh-probe.py --out "$O" > "$O-render.log" 2>&1
