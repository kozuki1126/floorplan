#!/bin/bash
# Root grant only, full native first. Regular private root; no browser or adoption.
set -euo pipefail
D=/tmp/sar350-cold-1241-repin-source
test "$(sha256sum "$D/verify-stage.py"|cut -d' ' -f1)" = 73334b33afb5fde437a7634403bc9fe4c96591d0131234cd17d8f892925297a1
test "$(sha256sum "$D/intent.json"|cut -d' ' -f1)" = 74a4d18852a7ced2d5e5a25f77f2af28591f5d8f9753f82951fad5b35dd4b210
grep -Eq '466 passed \(466\)' /tmp/sar350-cold-pure-1241-full.log
grep -Eq '4831 passed \(4831\)' /tmp/sar350-cold-pure-1241-full.log
test -e /workspace/scratch/ccdb7c42ce26/sar350-cold-pure-checkout-ui-adopted1241/dist/index.html
python -B "$D/verify-stage.py" /tmp/offline-cg-source-package-sar350-1241
test ! -e /tmp/sar350-cold-1241-repin-transition.json
node /tmp/offline-cg-source-package-checkout-preview-1239/scripts/offline-cg/repin-transition.mjs --spec "$D/intent.json" --sha256 74a4d18852a7ced2d5e5a25f77f2af28591f5d8f9753f82951fad5b35dd4b210 > /tmp/sar350-cold-1241-repin-transition.json
python -B -c 'import json;q=json.load(open("/tmp/sar350-cold-1241-repin-transition.json"));assert q["terminal"]=="SOURCE_REPIN_PROPOSAL_ONLY" and q["candidatePin"]["sha256"]=="b9e0e86429691e3dd092d1a6c3d709c022661a5d706e8851a1b056953102dcd6" and q["comparison"]["modified"]==0 and q["comparison"]["added"]==2 and q["comparison"]["removed"]==0'
cd /tmp/offline-cg-source-package-sar350-1241
test "$(sha256sum scripts/offline-cg/contract.mjs | cut -d' ' -f1)" = 531b6c1e498db1dfd55eeae784688a402f81a9840f2a4a8586f7b8229f092614
test "$(sha256sum scripts/offline-cg/README.md | cut -d' ' -f1)" = c883bdc395cbbd210c18fd42ef9f23109066ad1aef2cec5a11b94de822d8a293
node --test scripts/offline-cg/contract.unit.mjs scripts/offline-cg/repin-transition.unit.mjs > /tmp/offline-cg-repin-sar350-pure.log 2>&1
./node_modules/.bin/vitest list --filesOnly --exclude 'evidence/**' src scripts > /tmp/offline-cg-pack-sar350-1241-default-source-files.log
./node_modules/.bin/vitest list --filesOnly --config scripts/offline-cg/vitest.offline.config.ts > /tmp/offline-cg-pack-sar350-1241-optin-files.log
test "$(wc -l < /tmp/offline-cg-pack-sar350-1241-default-source-files.log)" = 466
test "$(wc -l < /tmp/offline-cg-pack-sar350-1241-optin-files.log)" = 1
! grep -q 'officialSourceDiagnostic.worker' /tmp/offline-cg-pack-sar350-1241-default-source-files.log
grep -q 'officialSourceDiagnostic.worker' /tmp/offline-cg-pack-sar350-1241-optin-files.log
HIST=/tmp/W5b-PASSIVE-v3-320-B-mobile-stay-three-v8/B/direct-include-registered.glb
RECEIPT=/tmp/offline-cg-result-pack-1226-phase1-historical/worker/receipt.json
ALT=/tmp/E-MUGI-kitchen-front-native-design/cafe-E-KPA2-MUGI-native-front-design.floorplan.json
run(){
 local mode="$1" id="$2" native="$3";shift 3
 local prefix="/tmp/offline-cg-pack-sar350-1241-$mode" out="/tmp/offline-cg-result-pack-sar350-1241-$mode" prev="/tmp/offline-cg-result-pack-checkout-preview-1239-$mode"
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
