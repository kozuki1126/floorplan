#!/usr/bin/env bash
set -euo pipefail
# Separate same-FOS6-B raw triad, explicit inner204 only, no source/native writes.
WR=/tmp/localmart-fos6-merch-inner-render.py
AU=/tmp/localmart-fos6-merch-inner-audit.py
ST=/tmp/localmart-fos6-static-props-receipt.json
SRC=/tmp/localmart-fos6-raw-v1/B
CAM=/tmp/localmart-fos6-camera-v1
NATIVE=/tmp/localmart-fos6-variant-v1.floorplan.json
OUT=/tmp/localmart-fos6-merch-inner-v1
for f in B A1; do test ! -e "$OUT-$f"; test ! -e "$OUT-$f.log"; done
# A0 exact completed source/actual receipt. Never rerun or modify it.
printf '%s  %s\n' \
 c78ac07bd996b1fc133ac3cbfc22522e93b644a84a8685089376ba1309a6907e "$OUT-A0/receipt.json" \
 49b95dee3142604fdb66407a484c6e52c08f449f503bb46a9ca37148cd46aec6 "$OUT-A0/LOCALMART-central-six-reference.png" | sha256sum -c -
python - "$OUT-A0" <<'PY'
import json,pathlib,sys
p=pathlib.Path(sys.argv[1]);r=json.loads((p/"receipt.json").read_text());m=r["merchScope"]
assert r["terminal"]=="INDUSTRY_SOURCE_BOUND_DIAGNOSTIC_STILLS_CAPTURED_VISUAL_REVIEW_PENDING" and m["terminal"]=="FOS6_INNER_SYNTHETIC_SOURCE_GATE_PASS_ONLY" and m["arm"]=="A0" and m["actualSelectedInnerInstances"]==0 and len(m["supportWitnesses"])==2040 and all(x["pass"] for x in m["supportWitnesses"])
PY
test ! -e "$OUT-independent.json"
printf '%s  %s\n' \
 59f7b2689c11e668acb5d89fa3b7b0c560a53c0688e2bbf9c19a407c91acadc5 "$WR" \
 008271c6e3654c79a13da3e47d884f62ecefb42b3abd3053ad71961e225a8b82 "$AU" \
 a5ada1ec5891005067a2aae2fd568b32a73b7a5d56cddd1911db88e67188a1cb "$ST" \
 84dc2d5e36529cba4c12fff1e6a698ac30ef0998fd19c81186c6eef3cbba05d6 /tmp/localmart-fos6-fixed-render.py \
 7987daac13deb5caf08f4a6aff2ebd27ad510ebfd543e7c95ffa13ff32776ad8 /tmp/render_industry_source_stills_hibiki.py \
 7933813b078442ffeb6623f5dcc39f2ef2f07116be09251c7de7bebbce005f25 "$NATIVE" \
 e0e6c771c985589e845892a1890be1322af66cb3f22c5751eedb506c5800232d "$SRC/offline-diagnostic.glb" \
 4806f9d58bf1dccc73e6372500a7c1c00d0727f84e24dca30c7de62682fddd0d "$SRC/canonical-source.json" \
 81f1927e3c3c146da54a4eb2cfbe6d4816783b456193764296088547dfbdc29f "$SRC/receipt.json" \
 2f8734e1b9c26804d2156404e9e8e4929d1a0083bf181da486343aa3cfeb7965 "$CAM/B-plan.json" \
 1cc0611660c7e2cd11afe369acffa1fa3491621ca538023caf5219dd8a7ed931 "$CAM/B-independent.json" \
 ae852c4ee86f0865ba559f7a93ea7dd7b6893b0d6334f0856ff2803ec64bdf9e "$CAM/B-camera.json" | sha256sum -c -
for arm in B A1; do
 # Resource-only wait max90 seconds per pending arm; exact gate unchanged.
 for attempt in $(seq 0 18); do
  mem=$(awk '/MemAvailable:/ {print $2}' /proc/meminfo)
  echo "resume arm=$arm attempt=$attempt MemAvailable_kB=$mem threshold=4194304"
  if test "$mem" -ge 4194304; then break; fi
  if test "$attempt" -eq 18; then echo "RESOURCE_GATE_HOLD_PENDING_$arm"; exit 1; fi
  sleep 5
 done
 test "$mem" -ge 4194304
 FOS6_MERCH_ARM="$arm" blender -b -t 1 --python-exit-code 17 -P "$WR" -- \
  --native "$NATIVE" --canonical "$SRC/canonical-source.json" --glb "$SRC/offline-diagnostic.glb" \
  --raw-receipt "$SRC/receipt.json" --plan "$CAM/B-plan.json" --independent-raw-receipt "$CAM/B-independent.json" \
  --camera-receipt "$CAM/B-camera.json" --expected-plan-sha 2f8734e1b9c26804d2156404e9e8e4929d1a0083bf181da486343aa3cfeb7965 --out "$OUT-$arm" \
  2>&1 | tee "$OUT-$arm.log"
 python - "$OUT-$arm" <<'PY'
import json,pathlib,sys
r=json.loads((pathlib.Path(sys.argv[1])/'receipt.json').read_text())
assert r['terminal']=='INDUSTRY_SOURCE_BOUND_DIAGNOSTIC_STILLS_CAPTURED_VISUAL_REVIEW_PENDING' and r['merchScope']['terminal']=='FOS6_INNER_SYNTHETIC_SOURCE_GATE_PASS_ONLY' and len(r['frames'])==1
PY
done
python "$AU" "$OUT-independent.json"
