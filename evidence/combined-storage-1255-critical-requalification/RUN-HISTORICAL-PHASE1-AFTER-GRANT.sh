#!/bin/bash
# Root explicit grant only. Critical-pin phase1; historical mode only.
set -euo pipefail
D=/tmp/combined-storage-1255-requalification-source
P=/tmp/offline-cg-source-package-view-saved-glb-1246
Q=/tmp/offline-cg-source-package-combined-storage-1255-phase1
N=/workspace/scratch/ccdb7c42ce26/view1246-combined-phase1A-inspector-fs63-1255-corrected
test -s "$N/dist/index.html"
grep -Eq '473 passed \(473\)' /tmp/view1246-combined1255-corrected-full.log
grep -Eq '4891 passed \(4891\)' /tmp/view1246-combined1255-corrected-full.log
test "$(sha256sum "$D/intent.json"|cut -d' ' -f1)" = d531262f428e2f3637b7162de8e82cabf3346357f02d1105c089aea8c91d079e
python -B "$D/verify-stage-and-historical.py" stage
HOLD=/tmp/combined-storage-1255-ordinary-transition-HOLD.json
test ! -e "$HOLD"
set +e
node "$P/scripts/offline-cg/repin-transition.mjs" --spec "$D/intent.json" --sha256 d531262f428e2f3637b7162de8e82cabf3346357f02d1105c089aea8c91d079e > "$HOLD"
RC=$?
set -e
test "$RC" = 2
python -B - "$HOLD" <<'PY'
import json,sys
q=json.load(open(sys.argv[1]));assert q['terminal']=='HOLD_SOURCE_TRANSITION' and q['priorExact'] and q['reconciliation']['exact'] and q['candidatePin'] is None
assert q['critical']['prior']['exact'] and q['critical']['backendExact']
bad=[k for k,v in q['critical']['candidate']['rows'].items() if not v['exact']]
assert bad==['src/lib/storage.ts']
assert q['critical']['candidate']['rows']['src/lib/storage.ts']['actual']=='8309b764476f6fa84c4b67c09d9d7e78d522e1a8960d750a69b63fd0df4d6d62'
PY
cd "$Q"
awk '/MemAvailable:/{if($2<4194304)exit 1}' /proc/meminfo
node --test scripts/offline-cg/contract.unit.mjs scripts/offline-cg/repin-transition.unit.mjs > /tmp/combined-storage-1255-phase1-pure.log 2>&1
./node_modules/.bin/vitest list --filesOnly --exclude 'evidence/**' src scripts > /tmp/combined-storage-1255-phase1-default-files.log
./node_modules/.bin/vitest list --filesOnly --config scripts/offline-cg/vitest.offline.config.ts > /tmp/combined-storage-1255-phase1-optin-files.log
test "$(wc -l < /tmp/combined-storage-1255-phase1-default-files.log)" = 473
test "$(wc -l < /tmp/combined-storage-1255-phase1-optin-files.log)" = 1
! grep -q 'officialSourceDiagnostic.worker' /tmp/combined-storage-1255-phase1-default-files.log
grep -q 'officialSourceDiagnostic.worker' /tmp/combined-storage-1255-phase1-optin-files.log
O=/tmp/offline-cg-result-pack-combined-storage-1255-phase1-historical
M=/tmp/offline-cg-pack-combined-storage-1255-phase1-historical.manifest.json
test ! -e "$O" && test ! -e "$M"
awk '/MemAvailable:/{if($2<4194304)exit 1}' /proc/meminfo
node scripts/offline-cg/make-manifest.mjs historical-30-control "$Q" /tmp/W5b-recovered-inputs/cafe.floorplan.json "$O" historicalBrowser=/tmp/W5b-PASSIVE-v3-320-B-mobile-stay-three-v8/B/direct-include-registered.glb sameBackendV2=/tmp/offline-skia-cafe-historical-v2-trace/offline-diagnostic.glb > "$M"
node scripts/offline-cg/supervisor.mjs --manifest "$M" --sha256 "$(sha256sum "$M"|cut -d' ' -f1)" > /tmp/combined-storage-1255-phase1-historical.log 2>&1
python -B "$D/verify-stage-and-historical.py" historical > /tmp/combined-storage-1255-phase1-historical-proof.json
# STOP. No phase2, no serial modes, no predecessor pin update until independent review.
