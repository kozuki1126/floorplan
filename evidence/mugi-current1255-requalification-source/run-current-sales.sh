#!/usr/bin/env bash
set -euo pipefail
R=/tmp/mugi-current1255-requalification-source
export MUGI_AUDIT_MODE="$1"
case "$1" in
 probe) O=/tmp/mugi-current1255-sales-probe-actual ;;
 render) O=/tmp/mugi-current1255-sales-render-actual; export MUGI_AUDIT_SHOTS=sales MUGI_AUDIT_PROBE_SHA="$2"; test -f /tmp/mugi-current1255-sales-probe-actual/source-preflight.json ;;
 *) exit 2;;
esac
test ! -e "$O"
sha256sum -c "$R/current-sales-pins.txt"
awk '/MemAvailable/ {print; exit !($2>=4194304)}' /proc/meminfo
df -Pm /tmp | awk 'NR==2 {print; exit !($4>=100)}'
D=/tmp/mugi-xfx-reference-actual/B
P=/tmp/mugi-xfx-reference-prereg/bakery-D-xfx-OFF-reference.floorplan.json
blender -b -t 1 --python-exit-code 23 --python "$R/current-sales-actual.py" -- "$P" /tmp/offline-cg-result-mugi-current1255-v1/worker/offline-diagnostic.glb "$D/passive-direct-raw.json" "$D/passive-architecture-raw.json" "$D/cg-passive-ceiling-raw.json" /tmp/mugi-xfx-scale-alternate-actual/terminal.json /tmp/mugi-xfx-reference-prereg/source-proof.json /tmp/mugi-ceiling-still-actual/receipt.json /tmp/mugi-aisle-clip-actual "$O" > "$O-render.log" 2>&1
