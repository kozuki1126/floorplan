#!/usr/bin/env bash
set -euo pipefail
D=/tmp/w5-sign-wall1-source
sha256sum -c "$D/pins.txt"
sha256sum -c /tmp/w5-v4-private-job-bridge-source/pins.txt
export OPENBLAS_NUM_THREADS=1 PYTHONDONTWRITEBYTECODE=1
cd "$D"
case "${1:-}" in
probe) test "$#" -eq 1;awk '$1=="MemAvailable:"{exit !($2>=4194304)}' /proc/meminfo; /usr/bin/blender -b -t 1 --python-exit-code 23 --python "$D/actual.py" -- probe /tmp/w5-sign-wall1-probe-actual;;
proposal) test "$#" -eq 2;python -B permit-proposal.py "$2";;
render) test "$#" -eq 4;awk '$1=="MemAvailable:"{exit !($2>=4194304)}' /proc/meminfo; /usr/bin/blender -b -t 1 --python-exit-code 23 --python "$D/actual.py" -- render /tmp/w5-sign-wall1-render-actual --probe /tmp/w5-sign-wall1-probe-actual/receipt.json --probe-sha "$2" --permit "$3" --permit-sha "$4";;
audit) test "$#" -eq 5;python -B audit.py "${@:2}";;
*)exit 64;;
esac
