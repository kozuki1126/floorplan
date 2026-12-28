#!/usr/bin/env bash
set -euo pipefail
S=/tmp/scene-memory-source-v1
G=/tmp/localmart-fos6-raw-v1/B
P=/tmp/localmart-fos6-camera-v1
N=/tmp/localmart-fos6-variant-v1.floorplan.json
D=/tmp/fos6-image-alias-v1
waitmem(){ for i in $(seq 1 18); do if awk '/MemAvailable/ {exit !($2>=4194304)}' /proc/meminfo; then break; fi; sleep 5; done; awk '/MemAvailable/ {print;exit !($2>=4194304)}' /proc/meminfo; }
waitmem
python "$S/alias-build.py" FOS6 "$G/offline-diagnostic.glb" "$D"
python "$S/alias-verify.py" FOS6 "$G/offline-diagnostic.glb" "$D"
python "$S/fos6-private-plan.py" "$D/alias-independent.json" "$D/B-private-import-plan.json"
for arm in A0 B A1; do
  waitmem
  plan="$P/B-plan.json"; extra=()
  if [[ "$arm" == B ]]; then
    plan="$D/B-private-import-plan.json"; extra=(--import-glb "$D/private-import-only-image-alias.glb" --import-receipt "$D/alias-independent.json")
  fi
  python "$S/rss-monitor.py" "/tmp/fos6-memory-proc-$arm" 300 nice -n 12 blender -b -t 1 --python-exit-code 1 --python "$S/fos6-memory-render.py" -- --native "$N" --canonical "$G/canonical-source.json" --glb "$G/offline-diagnostic.glb" --raw-receipt "$G/receipt.json" --independent-raw-receipt "$P/B-independent.json" --camera-receipt "$P/B-camera.json" --plan "$plan" --expected-plan-sha "$(sha256sum "$plan"|cut -d' ' -f1)" --out "/tmp/fos6-memory-render-$arm" "${extra[@]}"
  python - "$arm" <<'PY'
import json,pathlib,sys
p=pathlib.Path('/tmp/fos6-memory-render-'+sys.argv[1])/'receipt.json'
r=json.loads(p.read_text());assert r['terminal']=='INDUSTRY_SOURCE_BOUND_DIAGNOSTIC_STILLS_CAPTURED_VISUAL_REVIEW_PENDING'
PY
done
python "$S/memory-audit.py" FOS6 /tmp/fos6-memory-audit-v1.json
