#!/usr/bin/env bash
set -euo pipefail
D=/tmp/w5-bread32-sidecar-v3-source
sha256sum -c "$D/pins.txt"
sha256sum -c /tmp/w5-v4-private-job-bridge-source/pins.txt
export OPENBLAS_NUM_THREADS=1 PYTHONDONTWRITEBYTECODE=1
cd "$D"
case "${1:-}" in
verify) test "$#" -eq 1;python -B contract.py verify --sidecar candidate.json;;
test) test "$#" -eq 1;python -B -m unittest -v test_contract;;
alternate) test "$#" -eq 1;python -B alternate-readback.py;;
*)exit 64;;
esac
