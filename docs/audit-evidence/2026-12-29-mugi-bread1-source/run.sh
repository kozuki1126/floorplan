#!/usr/bin/env bash
set -euo pipefail
D=/tmp/mugi-rimg-sales-bread1-source
O=/tmp/mugi-rimg-sales-bread1-V2-actual
test ! -e "$O"
sha256sum -c "$D/pins.txt"
awk '/MemAvailable/ {print; exit !($2>=4194304)}' /proc/meminfo
df -Pm /tmp | awk 'NR==2 {print; exit !($4>=100)}'
export PYTHONDONTWRITEBYTECODE=1 OPENBLAS_NUM_THREADS=1
set +e
/usr/bin/blender -b -t 1 --python-exit-code 23 --python "$D/actual.py" -- "$O" > "$O-render.log" 2>&1
rc=$?
if test -f "$O/receipt.json"; then python -B "$D/audit.py" > "$O-independent-audit.json"; audit=$?; else audit=2; fi
set -e
printf 'renderer=%s independent=%s\n' "$rc" "$audit"
test "$rc" = 0 && test "$audit" = 0
