#!/bin/bash
# Root grant only, full native first. Regular private root; no browser or adoption.
set -euo pipefail
D=/tmp/checkout-placement-1237-repin-source
test "$(sha256sum "$D/verify-stage.py"|cut -d' ' -f1)" = 46ba017f64142a4041901b1007ea155dbe102c43910b9935652c2a3399fe3871
test "$(sha256sum "$D/intent.json"|cut -d' ' -f1)" = 2e20b5e90a2cdac00e12306b81a571c8b677a7ae355e52940a5d413e2a27fdbc
grep -Eq '464 passed \(464\)' /tmp/checkout-placement-pure-ui-adopted1237-full.log
grep -Eq '4815 passed \(4815\)' /tmp/checkout-placement-pure-ui-adopted1237-full.log
test -e /workspace/scratch/ccdb7c42ce26/checkout-placement-pure-ui-adopted1237/dist/index.html
python -B "$D/verify-stage.py" /tmp/offline-cg-source-package-checkout-1237
test ! -e /tmp/checkout-placement-1237-repin-transition.json
node /tmp/offline-cg-source-package-sample-disclosure-1235/scripts/offline-cg/repin-transition.mjs --spec "$D/intent.json" --sha256 2e20b5e90a2cdac00e12306b81a571c8b677a7ae355e52940a5d413e2a27fdbc > /tmp/checkout-placement-1237-repin-transition.json
python -B -c 'import json;q=json.load(open("/tmp/checkout-placement-1237-repin-transition.json"));assert q["terminal"]=="SOURCE_REPIN_PROPOSAL_ONLY" and q["candidatePin"]["sha256"]=="65a1f559313b14474f65a171112055b88098c7fc4e258926b1be9a41dcdb1574" and q["comparison"]["modified"]==0 and q["comparison"]["added"]==2 and q["comparison"]["removed"]==0'
cd /tmp/offline-cg-source-package-checkout-1237
test "$(sha256sum scripts/offline-cg/contract.mjs | cut -d' ' -f1)" = 16b4e381d8c3630953c86d2209254124ac18fbe73f074f160a31bfe0a8ba386f
test "$(sha256sum scripts/offline-cg/README.md | cut -d' ' -f1)" = 9405cf63d14e20fd466305ab5745b3d3a361263305066f8953f61f010bfd87
node --test scripts/offline-cg/contract.unit.mjs scripts/offline-cg/repin-transition.unit.mjs > /tmp/offline-cg-repin-checkout-pure.log 2>&1
./node_modules/.bin/vitest list --filesOnly --exclude 'evidence/**' src scripts > /tmp/offline-cg-pack-checkout-1237-default-source-files.log
./node_modules/.bin/vitest list --filesOnly --config scripts/offline-cg/vitest.offline.config.ts > /tmp/offline-cg-pack-checkout-1237-optin-files.log
test "$(wc -l < /tmp/offline-cg-pack-checkout-1237-default-source-files.log)" = 464
test "$(wc -l < /tmp/offline-cg-pack-checkout-1237-optin-files.log)" = 1
! grep -q 'officialSourceDiagnostic.worker' /tmp/offline-cg-pack-checkout-1237-default-source-files.log
grep -q 'officialSourceDiagnostic.worker' /tmp/offline-cg-pack-checkout-1237-optin-files.log
HIST=/tmp/W5b-PASSIVE-v3-320-B-mobile-stay-three-v8/B/direct-include-registered.glb
RECEIPT=/tmp/offline-cg-result-pack-1226-phase1-historical/worker/receipt.json
ALT=/tmp/E-MUGI-kitchen-front-native-design/cafe-E-KPA2-MUGI-native-front-design.floorplan.json
run(){
 local mode="$1" id="$2" native="$3";shift 3
 local prefix="/tmp/offline-cg-pack-checkout-1237-$mode" out="/tmp/offline-cg-result-pack-checkout-1237-$mode" prev="/tmp/offline-cg-result-pack-sample-disclosure-1235-$mode"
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
