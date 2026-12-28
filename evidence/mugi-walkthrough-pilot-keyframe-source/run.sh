#!/usr/bin/env bash
set -euo pipefail
R=/tmp/mugi-walkthrough-pilot-keyframe-source
MODE=${1:?probe or render}; case "$MODE" in probe) O=/tmp/mugi-walkthrough-pilot-keyframe-probe-actual;;render) O=/tmp/mugi-walkthrough-pilot-keyframe-render-actual; test -n "${2:-}"; test "$(sha256sum /tmp/mugi-walkthrough-pilot-keyframe-probe-actual/pilot-probe.json|cut -d' ' -f1)" = "$2"; export MUGI_PILOT_PROBE_SHA="$2";;*) exit 2;;esac
test ! -e "$O";sha256sum -c "$R/pins.txt"
awk '/MemAvailable/ {print; exit !($2>=4194304)}' /proc/meminfo
df -Pm /tmp | awk 'NR==2 {print; exit !($4>=100)}'
export MUGI_AUDIT_MODE=render MUGI_AUDIT_SHOTS=sales MUGI_AUDIT_PROBE_SHA=72a1ee35c0341b58e4fe2d56f89cbf40021f4e38f95b07711b552cbbbf2d73e3 MUGI_PILOT_MODE="$MODE"
export MUGI_PILOT_EXT_SHA="$(sha256sum "$R/actual-extension.py"|cut -d' ' -f1)"
D=/tmp/mugi-xfx-reference-actual/B; P=/tmp/mugi-xfx-reference-prereg/bakery-D-xfx-OFF-reference.floorplan.json
blender -b -t 1 --python-exit-code 23 --python "$R/actual.py" -- "$P" /tmp/offline-cg-result-mugi-current1255-v1/worker/offline-diagnostic.glb "$D/passive-direct-raw.json" "$D/passive-architecture-raw.json" "$D/cg-passive-ceiling-raw.json" /tmp/mugi-xfx-scale-alternate-actual/terminal.json /tmp/mugi-xfx-reference-prereg/source-proof.json /tmp/mugi-ceiling-still-actual/receipt.json /tmp/mugi-aisle-clip-actual "$O" > "$O-render.log" 2>&1
