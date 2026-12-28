#!/bin/bash
# Root grant only, full native first. Regular private root; no browser or adoption.
set -euo pipefail
D=/tmp/export-load-compact-1235-repin-source
test "$(sha256sum "$D/verify-stage.py"|cut -d' ' -f1)" = c9002f139ea563cc1a93cb35e5d2c7c334440895665a59a1b37d3c8fdac572c5
test "$(sha256sum "$D/intent.json"|cut -d' ' -f1)" = fa01261424cc5121549cba3f6bb6993106fe88a25199eb819a0e09504016bcd4
grep -Eq '463 passed \(463\)' /tmp/export-load-compact-1235-full.log
grep -Eq '4807 passed \(4807\)' /tmp/export-load-compact-1235-full.log
test -e /tmp/export-load-compact-1235-s1-private/dist/index.html
python -B "$D/verify-stage.py" /tmp/offline-cg-source-package-sample-disclosure-1235
test ! -e /tmp/export-load-compact-1235-repin-transition.json
node /tmp/offline-cg-source-package-s1-1233/scripts/offline-cg/repin-transition.mjs --spec "$D/intent.json" --sha256 fa01261424cc5121549cba3f6bb6993106fe88a25199eb819a0e09504016bcd4 > /tmp/export-load-compact-1235-repin-transition.json
python -B -c 'import json;q=json.load(open("/tmp/export-load-compact-1235-repin-transition.json"));assert q["terminal"]=="SOURCE_REPIN_PROPOSAL_ONLY" and q["candidatePin"]["sha256"]=="964e079e5fbf4bbb2f33ccf2f495f1b37c388baf1c45ad0cb4b68452fb71db80" and q["comparison"]["modified"]==1 and q["comparison"]["added"]==2 and q["comparison"]["removed"]==0'
cd /tmp/offline-cg-source-package-sample-disclosure-1235
test "$(sha256sum scripts/offline-cg/contract.mjs | cut -d' ' -f1)" = 9c4a12030a637abbf3b8123ae75950e401210210dc29a69c3411a4e6df61183c
test "$(sha256sum scripts/offline-cg/README.md | cut -d' ' -f1)" = 92bc6170ccd67b529cb120ffa12a3ca633861ddf38cddd15b99ae0d29f7eab40
node --test scripts/offline-cg/contract.unit.mjs scripts/offline-cg/repin-transition.unit.mjs > /tmp/offline-cg-repin-sample-disclosure-pure.log 2>&1
./node_modules/.bin/vitest list --filesOnly --exclude 'evidence/**' src scripts > /tmp/offline-cg-pack-sample-disclosure-1235-default-source-files.log
./node_modules/.bin/vitest list --filesOnly --config scripts/offline-cg/vitest.offline.config.ts > /tmp/offline-cg-pack-sample-disclosure-1235-optin-files.log
test "$(wc -l < /tmp/offline-cg-pack-sample-disclosure-1235-default-source-files.log)" = 463
test "$(wc -l < /tmp/offline-cg-pack-sample-disclosure-1235-optin-files.log)" = 1
! grep -q 'officialSourceDiagnostic.worker' /tmp/offline-cg-pack-sample-disclosure-1235-default-source-files.log
grep -q 'officialSourceDiagnostic.worker' /tmp/offline-cg-pack-sample-disclosure-1235-optin-files.log
HIST=/tmp/W5b-PASSIVE-v3-320-B-mobile-stay-three-v8/B/direct-include-registered.glb
RECEIPT=/tmp/offline-cg-result-pack-1226-phase1-historical/worker/receipt.json
ALT=/tmp/E-MUGI-kitchen-front-native-design/cafe-E-KPA2-MUGI-native-front-design.floorplan.json
run(){
 local mode="$1" id="$2" native="$3";shift 3
 local prefix="/tmp/offline-cg-pack-sample-disclosure-1235-$mode" out="/tmp/offline-cg-result-pack-sample-disclosure-1235-$mode" prev="/tmp/offline-cg-result-pack-s1-1233-$mode"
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

python -B "$D/verify-stage.py" "$PWD"
