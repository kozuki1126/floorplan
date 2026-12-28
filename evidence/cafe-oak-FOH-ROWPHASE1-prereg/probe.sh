#!/bin/bash
set -euo pipefail
P=/tmp/cafe-oak-FOH-ROWPHASE1-prereg;O="$1"
test "$O" = /tmp/cafe-oak-FOH-ROWPHASE1-probe-actual.json;test ! -e "$O"
printf '%s\n' '403b9a29e627e010ea013146f24913dcdc4f71f6b6d5b7defe524ae1efc81d38  /tmp/cafe-oak-FOH-ROWPHASE1-prereg/probe.py' '0579ced70f1d704155ef1133115baf1fab09b6b921a62c5dea020fe9c773c69e  /tmp/cafe-oak-FOH-ROWPHASE1-prereg/prereg.json' | sha256sum -c
awk '/MemAvailable/ {print; exit !($2>=4194304)}' /proc/meminfo
blender -b -t 1 --python-exit-code 23 --python "$P/probe.py" -- /tmp/offline-skia-cafe-p0-v4-serial/offline-diagnostic.glb "$O" > "$O.log" 2>&1
