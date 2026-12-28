#!/bin/bash
# Root grant only, full native first. Regular private root; no browser or adoption.
set -euo pipefail
D=/tmp/dense-schedule-1242-repin-source
test "$(sha256sum "$D/verify-stage.py"|cut -d' ' -f1)" = 202d64e92287b600c6aea10e92f9bbae53ae32ed1411ee43ba88b3b4ccf1829c
test "$(sha256sum "$D/intent.json"|cut -d' ' -f1)" = fb39f15387c04a2308be18f74642557b301c2b66b15a4db84a32666d6588eb16
grep -Eq '467 passed \(467\)' /tmp/plan-svg-dense-1242-full.log
grep -Eq '4836 passed \(4836\)' /tmp/plan-svg-dense-1242-full.log
test -e /workspace/scratch/ccdb7c42ce26/plan-svg-dense-schedule-candidate-1242/dist/index.html
python -B "$D/verify-stage.py" /tmp/offline-cg-source-package-dense-schedule-1242
test ! -e /tmp/dense-schedule-1242-repin-transition.json
node /tmp/offline-cg-source-package-sar350-1241/scripts/offline-cg/repin-transition.mjs --spec "$D/intent.json" --sha256 fb39f15387c04a2308be18f74642557b301c2b66b15a4db84a32666d6588eb16 > /tmp/dense-schedule-1242-repin-transition.json
python -B -c 'import json;q=json.load(open("/tmp/dense-schedule-1242-repin-transition.json"));assert q["terminal"]=="SOURCE_REPIN_PROPOSAL_ONLY" and q["candidatePin"]["sha256"]=="28c9463654056c085318c6dd892144c0e16e12dbfe476c752fe1d7b79c7dedc6" and q["comparison"]["modified"]==1 and q["comparison"]["added"]==1 and q["comparison"]["removed"]==0'
cd /tmp/offline-cg-source-package-dense-schedule-1242
test "$(sha256sum scripts/offline-cg/contract.mjs | cut -d' ' -f1)" = ef152dcd6641d2a1e5f752899378dc12c5949ec92e42382f9584523b877d4dce
test "$(sha256sum scripts/offline-cg/README.md | cut -d' ' -f1)" = 69b1d2f09746ec0ae554130f7782e7c0f98b0877e5fc305eec5c45f8cac85705
node --test scripts/offline-cg/contract.unit.mjs scripts/offline-cg/repin-transition.unit.mjs > /tmp/offline-cg-repin-dense-schedule-pure.log 2>&1
./node_modules/.bin/vitest list --filesOnly --exclude 'evidence/**' src scripts > /tmp/offline-cg-pack-dense-schedule-1242-default-source-files.log
./node_modules/.bin/vitest list --filesOnly --config scripts/offline-cg/vitest.offline.config.ts > /tmp/offline-cg-pack-dense-schedule-1242-optin-files.log
test "$(wc -l < /tmp/offline-cg-pack-dense-schedule-1242-default-source-files.log)" = 467
test "$(wc -l < /tmp/offline-cg-pack-dense-schedule-1242-optin-files.log)" = 1
! grep -q 'officialSourceDiagnostic.worker' /tmp/offline-cg-pack-dense-schedule-1242-default-source-files.log
grep -q 'officialSourceDiagnostic.worker' /tmp/offline-cg-pack-dense-schedule-1242-optin-files.log
HIST=/tmp/W5b-PASSIVE-v3-320-B-mobile-stay-three-v8/B/direct-include-registered.glb
RECEIPT=/tmp/offline-cg-result-pack-1226-phase1-historical/worker/receipt.json
ALT=/tmp/E-MUGI-kitchen-front-native-design/cafe-E-KPA2-MUGI-native-front-design.floorplan.json
run(){
 local mode="$1" id="$2" native="$3";shift 3
 local prefix="/tmp/offline-cg-pack-dense-schedule-1242-$mode" out="/tmp/offline-cg-result-pack-dense-schedule-1242-$mode" prev="/tmp/offline-cg-result-pack-sar350-1241-$mode"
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
