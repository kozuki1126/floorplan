#!/bin/bash
# Root grant only, full native first. Regular private root; no browser or adoption.
set -euo pipefail
D=/tmp/sar350-preview-1244-repin-source
test "$(sha256sum "$D/verify-stage.py"|cut -d' ' -f1)" = a2e30268125684cc1e40c84dc95f8dbefa2c326ee2c2d79a3cdebe17b89b0265
test "$(sha256sum "$D/intent.json"|cut -d' ' -f1)" = 5ac40712083db79299259b3b4b355b82337f8fe0fe0541495e1e1c4da62ed0c0
grep -Eq '468 passed \(468\)' /tmp/sar350-preview-ui-1244-full.log
grep -Eq '4843 passed \(4843\)' /tmp/sar350-preview-ui-1244-full.log
test -e /workspace/scratch/ccdb7c42ce26/sar350-preview-ui-drawing-adopted1244/dist/index.html
python -B "$D/verify-stage.py" /tmp/offline-cg-source-package-sar350-preview-1244
test ! -e /tmp/sar350-preview-1244-repin-transition.json
node /tmp/offline-cg-source-package-dense-schedule-1242/scripts/offline-cg/repin-transition.mjs --spec "$D/intent.json" --sha256 5ac40712083db79299259b3b4b355b82337f8fe0fe0541495e1e1c4da62ed0c0 > /tmp/sar350-preview-1244-repin-transition.json
python -B -c 'import json;q=json.load(open("/tmp/sar350-preview-1244-repin-transition.json"));assert q["terminal"]=="SOURCE_REPIN_PROPOSAL_ONLY" and q["candidatePin"]["sha256"]=="b701a32b68e8829090d2ee0cf613f89c01bb05d6bc2f0fee18a4a4546dde22a2" and q["comparison"]["modified"]==3 and q["comparison"]["added"]==2 and q["comparison"]["removed"]==0'
cd /tmp/offline-cg-source-package-sar350-preview-1244
test "$(sha256sum scripts/offline-cg/contract.mjs | cut -d' ' -f1)" = 39fb31005206220e9ecaa91ce09f870694066c2c7111ca464fd6b9fb0e837b57
test "$(sha256sum scripts/offline-cg/README.md | cut -d' ' -f1)" = ac2e1ff7aecae28b8ae99a4950b347c6200046d7970809345e0c7e47e73af6e7
node --test scripts/offline-cg/contract.unit.mjs scripts/offline-cg/repin-transition.unit.mjs > /tmp/offline-cg-repin-sar350-preview-pure.log 2>&1
./node_modules/.bin/vitest list --filesOnly --exclude 'evidence/**' src scripts > /tmp/offline-cg-pack-sar350-preview-1244-default-source-files.log
./node_modules/.bin/vitest list --filesOnly --config scripts/offline-cg/vitest.offline.config.ts > /tmp/offline-cg-pack-sar350-preview-1244-optin-files.log
test "$(wc -l < /tmp/offline-cg-pack-sar350-preview-1244-default-source-files.log)" = 468
test "$(wc -l < /tmp/offline-cg-pack-sar350-preview-1244-optin-files.log)" = 1
! grep -q 'officialSourceDiagnostic.worker' /tmp/offline-cg-pack-sar350-preview-1244-default-source-files.log
grep -q 'officialSourceDiagnostic.worker' /tmp/offline-cg-pack-sar350-preview-1244-optin-files.log
HIST=/tmp/W5b-PASSIVE-v3-320-B-mobile-stay-three-v8/B/direct-include-registered.glb
RECEIPT=/tmp/offline-cg-result-pack-1226-phase1-historical/worker/receipt.json
ALT=/tmp/E-MUGI-kitchen-front-native-design/cafe-E-KPA2-MUGI-native-front-design.floorplan.json
run(){
 local mode="$1" id="$2" native="$3";shift 3
 local prefix="/tmp/offline-cg-pack-sar350-preview-1244-$mode" out="/tmp/offline-cg-result-pack-sar350-preview-1244-$mode" prev="/tmp/offline-cg-result-pack-dense-schedule-1242-$mode"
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
