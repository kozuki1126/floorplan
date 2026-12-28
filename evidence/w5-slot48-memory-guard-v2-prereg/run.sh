#!/usr/bin/env bash
set -euo pipefail
D=/tmp/w5-slot48-memory-guard-v2-source
sha256sum -c "$D/pins.txt"
export PYTHONDONTWRITEBYTECODE=1 OPENBLAS_NUM_THREADS=1
case "${1:-}" in
preflight) test "$#" -eq 1;python -B "$D/guard.py" preflight;;
test) test "$#" -eq 1;cd "$D";python -B -m unittest -v test_guard test_exit_race;;
witness) test "$#" -eq 1;cd "$D";python -B actual_exit_witness.py;;
watch) test "$#" -eq 3;python -B "$D/guard.py" watch /tmp/w5-v4-slot48-memory-guard-v2-actual "$2" "$3";;
*)exit 64;;
esac
