#!/usr/bin/env bash
# Root only. Exact original A0 retained; fresh original B/A1 paths, separate V2 audits.
set -euo pipefail
D=/tmp/atelier-facility-xfx6-native-gate-v2
V1=/tmp/atelier-facility-xfx6-native-gate-v1
S=/tmp/offline-cg-source-atelier-xfx6-native-1317
A=/tmp/atelier-facility-raw-source/atelier-facility-reference-v1.floorplan.json
B=/tmp/atelier-facility-xfx6-source-v1/candidate-private-native-v2.floorplan.json
export FP_ATELIER_PRIOR_IMAGE_RECEIPT=/tmp/atelier-import-image-probe-v2/receipt.json
export FP_ATELIER_ORIGINAL_B_RECEIPT=/tmp/atelier-offline-raw-authority-b/receipt.json
unset VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE VITE_FLOOR_POINT_PLACEMENT_PILOT VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE NODE_OPTIONS
fresh(){ test ! -e "$1" && test ! -L "$1"; }
mem(){ awk '/MemAvailable/{print;exit !($2>=4194304)}' /proc/meminfo;df -Pm /tmp|awk 'NR==2{print;exit !($4>=120)}'; }
sha256sum -c "$V1/pins.txt"; sha256sum -c "$D/pins-final.txt"
(cd "$S";node --input-type=module -e 'import {verifySource,verifyBackend} from "./scripts/offline-cg/contract.mjs";const s=verifySource(process.cwd());if(s.files!==1317||s.sha256!=="08bd8f958902991d05aa199acd2b6a159af6041df92fd82e0a895096a7d5c7b5")throw Error("1317 exact");console.log(JSON.stringify({source:s,backend:verifyBackend(process.cwd())}));')
cmp "$V1/contract-1317.mjs" "$S/scripts/offline-cg/contract.mjs"
for f in atelierXfx6Raw.worker.ts atelierXfx6Cad.worker.ts vitest.atelier-xfx6.config.ts;do cmp "$V1/$f" "$S/scripts/offline-cg/$f";done
# No re-export of original A0. Verify same raw + CAD receipts and exact V2 preflight receipt.
python -B - <<'PY'
import json
from pathlib import Path
r=json.loads(Path('/tmp/atelier-facility-xfx6-native-gate-v2/a0-corrected-actual.json').read_bytes())
assert r['terminal']=='PASS_ATELIER_XFX6_V2_A0_HISTORICAL_RAW_CAD_ONLY' and r['rawSHA']=='044d20fdfb298eff643519a5ca1d686860ffb363ae8ab87cb95dd3c8bd93e5ba' and r['exactLineRosterSHA']=='37771d8e8616188e7479dd45411a05caf2a55fcafa9f6ec06fa58447527ca70c'
PY
for arm in B A1;do
 export FP_ATELIER_ARM="$arm";export FP_ATELIER_NATIVE="$A";test "$arm" != B || export FP_ATELIER_NATIVE="$B"
 for kind in raw cad;do
  mem;export FP_ATELIER_OUT="/tmp/atelier-xfx6-native-1317-v1-${arm,,}-$kind";fresh "$FP_ATELIER_OUT";fresh "$FP_ATELIER_OUT.log"
  worker=atelierXfx6Raw.worker.ts;test "$kind" != cad || worker=atelierXfx6Cad.worker.ts
  (cd "$S";node node_modules/vitest/vitest.mjs run --config scripts/offline-cg/vitest.atelier-xfx6.config.ts "scripts/offline-cg/$worker" --exclude 'evidence/**' --maxWorkers=1) 2>&1|tee "$FP_ATELIER_OUT.log"
 done
 if test "$arm" = B; then
  fresh "/tmp/atelier-xfx6-native-1317-v2-b-pre-a1-independent.json"
  python -B "$D/audit-v2-b-pre-a1.py" b 1317-v1 |tee "/tmp/atelier-xfx6-native-1317-v2-b-pre-a1-independent.json"
 fi
done
fresh "/tmp/atelier-xfx6-native-1317-v2-final-independent.json"
python -B "$D/audit-v2.py" final 1317-v1 |tee "/tmp/atelier-xfx6-native-1317-v2-final-independent.json"
