#!/usr/bin/env bash
set -euo pipefail
# Fresh triad; no render if source mask admission fails. CPU1, no retry.
BASE=/tmp/bl045-seed180s-reference
OUT=/tmp/bl045-seed180s-albedo-triad-v1
PATCH=/tmp/bl045-seed180s-patch-cabinet-albedo.py
RENDER=/tmp/bl045-seed180s-albedo-arm.py
AUDIT=/tmp/bl045-seed180s-albedo-audit.py
test ! -e "$OUT"
printf '%s  %s\n' \
 75d5544cd9c0a12508765a123b2d84cd73772fb4c399177910eeb823df7b768a "$PATCH" \
 5ebaaf4a77bbfcfe9ef949457ee120d02794ee8caae152469b68d98f73189401 "$RENDER" \
 2f9928597c79de5633a0ce10209c2dc85cd4a67d1b237006b4472d74ff9253c5 "$AUDIT" | sha256sum -c -
mkdir "$OUT"
function memory_gate(){
 local mem; mem=$(awk '/MemAvailable:/ {print $2}' /proc/meminfo)
 echo "MemAvailable_kB=$mem threshold=4194304"
 test "$mem" -ge 4194304
}
function arm(){
 local kind=$1 raw=$2
 memory_gate
 blender -b -t 1 --python-exit-code 17 -P "$RENDER" -- "$raw" "$OUT/$kind" "$kind" 2>&1 | tee "$OUT/$kind-render.log"
 python - "$OUT/$kind" <<'PY'
import json,pathlib,sys
p=pathlib.Path(sys.argv[1]);m=json.loads((p/'source-masks.json').read_text());r=json.loads((p/'receipt.json').read_text())
assert m['terminal']=='SEED_ALBEDO_SOURCE_MASKS_PASS' and r['terminal']=='SEED_ALBEDO_ARM_TECHNICAL_ONLY' and len(r['images'])==2
PY
}
arm A0 "$BASE"
# The source mask is fixed by source points BEFORE this new derivative exists.
python "$PATCH" "$BASE" "$OUT/B-raw" 2>&1 | tee "$OUT/B-patch.log"
arm B "$OUT/B-raw"
arm A1 "$BASE"
python "$AUDIT" "$OUT" > "$OUT/audit.json"
