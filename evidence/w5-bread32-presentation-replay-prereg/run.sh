#!/usr/bin/env bash
set -euo pipefail
D=/tmp/w5-bread32-presentation-replay-source
sha256sum -c "$D/pins.txt"
sha256sum -c /tmp/w5-bread32-sidecar-v3-source/pins.txt
export OPENBLAS_NUM_THREADS=1 PYTHONDONTWRITEBYTECODE=1
cd "$D"
case "${1:-}" in
test) test "$#" -eq 1;python -B -m unittest -v test_static;;
proposal) test "$#" -eq 5;python -B binding.py proposal "${@:2}";;
check) test "$#" -eq 7;python -B binding.py check "$2" "$3" "$4" "$5" --selection "$6" --selection-sha "$7";;
render)
 test "$#" -eq 7
 python -B binding.py check "$2" "$3" "$4" "$5" --selection "$6" --selection-sha "$7"
 awk '$1=="MemAvailable:"{exit !($2>=4194304)}' /proc/meminfo
 /usr/bin/blender -b -t 1 --python-exit-code 23 --python "$D/actual-wrapper.py" -- "${@:2}";;
audit) test "$#" -eq 8;python -B audit-wrapper.py "${@:2}";;
*)exit 64;;
esac
