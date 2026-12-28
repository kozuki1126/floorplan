#!/usr/bin/env bash
# Root-only bounded private source/contract verification; no render or actual frame generation.
set -euo pipefail
D=/tmp/w5-v4-private-job-bridge-source
S=/tmp/w5-default-off-1303-private-stage/scripts
R=/tmp/offline-cg-result-mugi-current1255-w5-1301-private
P=/tmp/w5-real-source-mugi-1301-private-prereg/mugi-bl039-3shot.floorplan-walkthrough.json
N=/tmp/mugi-bl039-link-v1.floorplan.json
sha256sum -c "$D/pins.txt"
export PYTHONPATH="$D:$S" PYTHONDONTWRITEBYTECODE=1 OPENBLAS_NUM_THREADS=1
args=(--archive "$R/worker/private-w5-diagnostic-only.zip" --expected-archive 4731388b5216fdbea6ecd4a4b6afc2e5ccc48efc6c9e7953c5bd1e3b94ee83d7 --native "$N" --expected-native fbc1456089b1e93a2f6d0e686b2786abb4cb2ca394bd461a0540d9433307845b --originalSidecar "$P" --expected-originalSidecar 81a7b8c26ba5b27dfb5e5417809b80ce6e13de28bc2efa7abd05a93a4db2a877 --worker "$R/worker/receipt.json" --expected-worker 2fefca6159cd8e8e41d88b6f46ae39a2bf852d06d409c8d1e15cb6f8af23d7c3 --supervisor "$R/supervisor.json" --expected-supervisor 8a929647b9042d90f65e889d784fed783c27df40383d8312553714a6c8c6a5d5)
case "${1:-}" in
 test)cd "$D";python -B -m unittest -v test_walkthrough_private_v4_job;;
 preflight)python -B "$D/walkthrough_private_v4_job.py" --mode preflight "${args[@]}" --width 1280 --height 720 --samples 96 --seed 17;;
 scan)
  test "$#" -ge 2;root="$2";shift 2;python -B "$D/walkthrough_private_v4_job.py" --mode scan "${args[@]}" --width 1280 --height 720 --samples 96 --seed 17 --root "$root" "$@";;
 *)exit 64;;
esac
