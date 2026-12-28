#!/usr/bin/env bash
set -euo pipefail
D=/tmp/w5-v4-slot48-benchmark-source
sha256sum -c "$D/pins.txt"
sha256sum -c /tmp/w5-v4-private-job-bridge-source/pins.txt
export PYTHONDONTWRITEBYTECODE=1 OPENBLAS_NUM_THREADS=1
case "${1:-}" in
probe)
 test "$#" -eq 1; awk '$1=="MemAvailable:"{exit !($2>=4194304)}' /proc/meminfo
 /usr/bin/blender -b -t 1 --python-exit-code 23 --python "$D/actual.py" -- probe /tmp/w5-v4-slot48-probe-actual;;
render)
 test "$#" -eq 5; awk '$1=="MemAvailable:"{exit !($2>=4194304)}' /proc/meminfo
 /usr/bin/blender -b -t 1 --python-exit-code 23 --python "$D/actual.py" -- render /tmp/w5-v4-slot48-render-actual --probe "$2" --probe-sha "$3" --permit "$4" --permit-sha "$5";;
audit)
 test "$#" -eq 7; python -B "$D/audit.py" "${@:2}";;
*)exit 64;;
esac
