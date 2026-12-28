#!/bin/bash
set -euo pipefail
R=/tmp/mugi-industry-audit-1255-source
export MUGI_AUDIT_MODE="$1"
case "$1" in
 probe) O=/tmp/mugi-industry-audit-1255-probe-actual ;;
 render) O=/tmp/mugi-industry-audit-1255-render-actual; export MUGI_AUDIT_SHOTS="$2" MUGI_AUDIT_PROBE_SHA="$3"; test -f /tmp/mugi-industry-audit-1255-probe-actual/source-preflight.json ;;
 *) exit 2;;
esac
test ! -e "$O"
sha256sum -c "$R/actual-pins.txt"
awk '/MemAvailable/ {print; exit !($2>=4194304)}' /proc/meminfo
df -Pm /tmp | awk 'NR==2 {print; exit !($4>=100)}'
D=/tmp/mugi-xfx-reference-actual/B
P=/tmp/mugi-xfx-reference-prereg/bakery-D-xfx-OFF-reference.floorplan.json
blender -b -t 1 --python-exit-code 23 --python "$R/actual.py" -- "$P" "$D/cg-passive.glb" "$D/passive-direct-raw.json" "$D/passive-architecture-raw.json" "$D/cg-passive-ceiling-raw.json" /tmp/mugi-xfx-scale-alternate-actual/terminal.json /tmp/mugi-xfx-reference-prereg/source-proof.json /tmp/mugi-ceiling-still-actual/receipt.json /tmp/mugi-aisle-clip-actual "$O" > "$O-render.log" 2>&1
if [ "$1" = render ]; then /opt/codex/runtimes/codex-primary-runtime/dependencies/python/bin/python "$R/audit.py" "$O" | tee "$O-audit.log"; fi
