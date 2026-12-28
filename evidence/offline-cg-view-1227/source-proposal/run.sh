#!/bin/bash
# Explicit root grant only; fresh regular source with exact proposed contract+README already restored.
set -euo pipefail
cd /tmp/offline-cg-source-package-view-1227
test "$(sha256sum scripts/offline-cg/contract.mjs | cut -d' ' -f1)" = d166684d02646da74b7acd5d0f1e7bba1704c0620aa9584aabae256c69b8adcb
test "$(sha256sum scripts/offline-cg/README.md | cut -d' ' -f1)" = 37edf8c54757d22dc2252845454e0ff7dae9f8e82203e48b35a43289c4cd0f09
node --test scripts/offline-cg/contract.unit.mjs scripts/offline-cg/repin-transition.unit.mjs > /tmp/offline-cg-repin-view-pure.log 2>&1
./node_modules/.bin/vitest list --filesOnly src scripts > /tmp/offline-cg-pack-view-1227-default-source-files.log
./node_modules/.bin/vitest list --filesOnly --config scripts/offline-cg/vitest.offline.config.ts > /tmp/offline-cg-pack-view-1227-optin-files.log
test "$(wc -l < /tmp/offline-cg-pack-view-1227-default-source-files.log)" = 460
test "$(wc -l < /tmp/offline-cg-pack-view-1227-optin-files.log)" = 1
! grep -q 'officialSourceDiagnostic.worker' /tmp/offline-cg-pack-view-1227-default-source-files.log
grep -q 'officialSourceDiagnostic.worker' /tmp/offline-cg-pack-view-1227-optin-files.log
HIST=/tmp/W5b-PASSIVE-v3-320-B-mobile-stay-three-v8/B/direct-include-registered.glb
RECEIPT=/tmp/offline-cg-result-pack-1226-phase1-historical/worker/receipt.json
ALT=/tmp/E-MUGI-kitchen-front-native-design/cafe-E-KPA2-MUGI-native-front-design.floorplan.json
run(){
 local mode="$1" id="$2" native="$3";shift 3
 local prefix="/tmp/offline-cg-pack-view-1227-$mode" out="/tmp/offline-cg-result-pack-view-1227-$mode" prev="/tmp/offline-cg-result-pack-sar-header-1227-$mode"
 test "$(awk '/MemAvailable:/ {print $2}' /proc/meminfo)" -ge 4194304
 test ! -e "$out" && test ! -e "$prefix.manifest.json"
 node scripts/offline-cg/make-manifest.mjs "$id" "$PWD" "$native" "$out" "$@" > "$prefix.manifest.json"
 node scripts/offline-cg/supervisor.mjs --manifest "$prefix.manifest.json" --sha256 "$(sha256sum "$prefix.manifest.json" | cut -d' ' -f1)" > "$prefix.log" 2>&1
 cmp "$out/worker/offline-diagnostic.glb" "$prev/worker/offline-diagnostic.glb"
 cmp "$out/worker/receipt.json" "$prev/worker/receipt.json"
}
run historical historical-30-control /tmp/W5b-recovered-inputs/cafe.floorplan.json "historicalBrowser=$HIST" sameBackendV2=/tmp/offline-skia-cafe-historical-v2-trace/offline-diagnostic.glb
run p0 p0-service-31-active /tmp/cafe-P0-service-redesign-source.floorplan.json "historicalBrowser=$HIST" "serialHistoricalReceipt=$RECEIPT"
run active alternate-40-active "$ALT" "historicalBrowser=$HIST" "serialHistoricalReceipt=$RECEIPT"
run passive alternate-40-passive "$ALT" "historicalBrowser=$HIST" "serialHistoricalReceipt=$RECEIPT" sameSourceActive=/tmp/offline-skia-cafe-alternate-v3-serial/offline-diagnostic.glb historicalBrowserPassive=/tmp/E-MUGI-kitchen-front-passive-actual/B/cg-passive.glb
