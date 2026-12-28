#!/bin/bash
# Root grant only, full native first. Regular private root; no browser or adoption.
set -euo pipefail
D=/tmp/checkout-preview-1239-repin-source
test "$(sha256sum "$D/verify-stage.py"|cut -d' ' -f1)" = 6f5a48474f9c8fea06657e0cc43bb01d691e1ec10979375f1fa5d3d9160ee2ed
test "$(sha256sum "$D/intent.json"|cut -d' ' -f1)" = badd9a2682e4e2eaaa0bd57e833ac91866e4c55bda1151451c89f02151d89f6c
grep -Eq '465 passed \(465\)' /tmp/checkout-preview-ui-1239-full.log
grep -Eq '4821 passed \(4821\)' /tmp/checkout-preview-ui-1239-full.log
test -e /workspace/scratch/ccdb7c42ce26/checkout-preview-ui-pure-adopted1239/dist/index.html
python -B "$D/verify-stage.py" /tmp/offline-cg-source-package-checkout-preview-1239
test ! -e /tmp/checkout-preview-1239-repin-transition.json
node /tmp/offline-cg-source-package-checkout-1237/scripts/offline-cg/repin-transition.mjs --spec "$D/intent.json" --sha256 badd9a2682e4e2eaaa0bd57e833ac91866e4c55bda1151451c89f02151d89f6c > /tmp/checkout-preview-1239-repin-transition.json
python -B -c 'import json;q=json.load(open("/tmp/checkout-preview-1239-repin-transition.json"));assert q["terminal"]=="SOURCE_REPIN_PROPOSAL_ONLY" and q["candidatePin"]["sha256"]=="996b4dfe8b387a7dfa0e547921a94d4bb11dd5401893fa6b3bf1ff2e2671bd34" and q["comparison"]["modified"]==3 and q["comparison"]["added"]==2 and q["comparison"]["removed"]==0'
cd /tmp/offline-cg-source-package-checkout-preview-1239
test "$(sha256sum scripts/offline-cg/contract.mjs | cut -d' ' -f1)" = 8f6f3cbbcccf8de43c7714215f497f0d3419388e18d60c5c9abcfda78b46a2ba
test "$(sha256sum scripts/offline-cg/README.md | cut -d' ' -f1)" = 9b27b3b46e720854f5c4d25debbc653110f5e40ccf3dc744ed5144620dc3707c
node --test scripts/offline-cg/contract.unit.mjs scripts/offline-cg/repin-transition.unit.mjs > /tmp/offline-cg-repin-checkout-preview-pure.log 2>&1
./node_modules/.bin/vitest list --filesOnly --exclude 'evidence/**' src scripts > /tmp/offline-cg-pack-checkout-preview-1239-default-source-files.log
./node_modules/.bin/vitest list --filesOnly --config scripts/offline-cg/vitest.offline.config.ts > /tmp/offline-cg-pack-checkout-preview-1239-optin-files.log
test "$(wc -l < /tmp/offline-cg-pack-checkout-preview-1239-default-source-files.log)" = 465
test "$(wc -l < /tmp/offline-cg-pack-checkout-preview-1239-optin-files.log)" = 1
! grep -q 'officialSourceDiagnostic.worker' /tmp/offline-cg-pack-checkout-preview-1239-default-source-files.log
grep -q 'officialSourceDiagnostic.worker' /tmp/offline-cg-pack-checkout-preview-1239-optin-files.log
HIST=/tmp/W5b-PASSIVE-v3-320-B-mobile-stay-three-v8/B/direct-include-registered.glb
RECEIPT=/tmp/offline-cg-result-pack-1226-phase1-historical/worker/receipt.json
ALT=/tmp/E-MUGI-kitchen-front-native-design/cafe-E-KPA2-MUGI-native-front-design.floorplan.json
run(){
 local mode="$1" id="$2" native="$3";shift 3
 local prefix="/tmp/offline-cg-pack-checkout-preview-1239-$mode" out="/tmp/offline-cg-result-pack-checkout-preview-1239-$mode" prev="/tmp/offline-cg-result-pack-checkout-1237-$mode"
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
