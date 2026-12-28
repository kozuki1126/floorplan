#!/bin/bash
# Root explicit grant only. Phase2 serial three, no historical repeat or browser.
set -euo pipefail
D=/tmp/combined-storage-1255-requalification-source
Q=/tmp/offline-cg-source-package-combined-storage-1255-phase2
RECEIPT=/tmp/offline-cg-result-pack-combined-storage-1255-phase1-historical/worker/receipt.json
HIST=/tmp/W5b-PASSIVE-v3-320-B-mobile-stay-three-v8/B/direct-include-registered.glb
ALT=/tmp/E-MUGI-kitchen-front-native-design/cafe-E-KPA2-MUGI-native-front-design.floorplan.json
test "$(sha256sum "$RECEIPT"|cut -d' ' -f1)" = 258b4531b867590f87c56cd4702c0545c3a623b6eeaa4c9951bc7bb4c02c5037
grep -q HISTORICAL_STORAGE_CRITICAL_PIN_QUALIFIED_ONLY /tmp/combined-storage-1255-phase1-historical-proof.json
python -B "$D/verify-phase2.py" stage
cd "$Q"
awk '/MemAvailable:/{if($2<4194304)exit 1}' /proc/meminfo
node --test scripts/offline-cg/contract.unit.mjs scripts/offline-cg/repin-transition.unit.mjs > /tmp/combined-storage-1255-phase2-pure.log 2>&1
./node_modules/.bin/vitest list --filesOnly --exclude 'evidence/**' src scripts > /tmp/combined-storage-1255-phase2-default-files.log
./node_modules/.bin/vitest list --filesOnly --config scripts/offline-cg/vitest.offline.config.ts > /tmp/combined-storage-1255-phase2-optin-files.log
cmp /tmp/combined-storage-1255-phase2-default-files.log /tmp/combined-storage-1255-phase1-default-files.log || python -B - <<'PY'
from pathlib import Path
a=Path('/tmp/combined-storage-1255-phase1-default-files.log').read_text();b=Path('/tmp/combined-storage-1255-phase2-default-files.log').read_text();assert a.replace('/tmp/offline-cg-source-package-combined-storage-1255-phase1','/tmp/offline-cg-source-package-combined-storage-1255-phase2')==b
PY
test "$(wc -l < /tmp/combined-storage-1255-phase2-default-files.log)" = 473
test "$(wc -l < /tmp/combined-storage-1255-phase2-optin-files.log)" = 1
! grep -q 'officialSourceDiagnostic.worker' /tmp/combined-storage-1255-phase2-default-files.log
grep -q 'officialSourceDiagnostic.worker' /tmp/combined-storage-1255-phase2-optin-files.log
run(){
 local mode="$1" id="$2" native="$3";shift 3
 local prefix="/tmp/offline-cg-pack-combined-storage-1255-phase2-$mode" out="/tmp/offline-cg-result-pack-combined-storage-1255-phase2-$mode"
 test "$(awk '/MemAvailable:/ {print $2}' /proc/meminfo)" -ge 4194304
 test ! -e "$out" && test ! -e "$prefix.manifest.json"
 node scripts/offline-cg/make-manifest.mjs "$id" "$Q" "$native" "$out" "$@" > "$prefix.manifest.json"
 node scripts/offline-cg/supervisor.mjs --manifest "$prefix.manifest.json" --sha256 "$(sha256sum "$prefix.manifest.json" | cut -d' ' -f1)" > "$prefix.log" 2>&1
 python -B "$D/verify-phase2.py" "$mode" > "$prefix.verify.json"
}
run p0 p0-service-31-active /tmp/cafe-P0-service-redesign-source.floorplan.json "historicalBrowser=$HIST" "serialHistoricalReceipt=$RECEIPT"
run active alternate-40-active "$ALT" "historicalBrowser=$HIST" "serialHistoricalReceipt=$RECEIPT"
run passive alternate-40-passive "$ALT" "historicalBrowser=$HIST" "serialHistoricalReceipt=$RECEIPT" sameSourceActive=/tmp/offline-skia-cafe-alternate-v3-serial/offline-diagnostic.glb historicalBrowserPassive=/tmp/E-MUGI-kitchen-front-passive-actual/B/cg-passive.glb
python -B "$D/verify-phase2.py" stage
# Stop. Separate runtime8 proof required.
