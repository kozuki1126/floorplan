#!/bin/bash
# Root grant only, full native first. Regular private root; no browser or adoption.
set -euo pipefail
D=/tmp/view-saved-glb-1246-repin-source
test "$(sha256sum "$D/verify-stage.py"|cut -d' ' -f1)" = 5960c744e47afbcc8b04ff147a4f95dcf8bd897760d5f26ecc90ca21d2675bd2
test "$(sha256sum "$D/intent.json"|cut -d' ' -f1)" = 4e8ebcfda71afe723679be17cafd005c9bda0faa90f09214ab83e4fbfb33f77c
grep -Eq '469 passed \(469\)' /tmp/view-saved-glb-group-sar-ui-1246-full.log
grep -Eq '4854 passed \(4854\)' /tmp/view-saved-glb-group-sar-ui-1246-full.log
test -e /workspace/scratch/ccdb7c42ce26/view-saved-glb-group-sar-ui-candidate-1246/dist/index.html
python -B "$D/verify-stage.py" /tmp/offline-cg-source-package-view-saved-glb-1246
test ! -e /tmp/view-saved-glb-1246-repin-transition.json
node /tmp/offline-cg-source-package-sar350-preview-1244/scripts/offline-cg/repin-transition.mjs --spec "$D/intent.json" --sha256 4e8ebcfda71afe723679be17cafd005c9bda0faa90f09214ab83e4fbfb33f77c > /tmp/view-saved-glb-1246-repin-transition.json
python -B -c 'import json;q=json.load(open("/tmp/view-saved-glb-1246-repin-transition.json"));assert q["terminal"]=="SOURCE_REPIN_PROPOSAL_ONLY" and q["candidatePin"]["sha256"]=="ab84a7273a5b8ab6354532a3bf6ef8faebf175bb61a0af5241925e3f7a07bc01" and q["comparison"]["modified"]==1 and q["comparison"]["added"]==2 and q["comparison"]["removed"]==0'
cd /tmp/offline-cg-source-package-view-saved-glb-1246
test "$(sha256sum scripts/offline-cg/contract.mjs | cut -d' ' -f1)" = d84938a60b1140d0da782770668591158d2a02af29814d7e431cbd7684c84141
test "$(sha256sum scripts/offline-cg/README.md | cut -d' ' -f1)" = 3f05ada3bd4304c6a9b0f1f8d74dfb26a7c692fe93c72b633a4c89402e9edc15
node --test scripts/offline-cg/contract.unit.mjs scripts/offline-cg/repin-transition.unit.mjs > /tmp/offline-cg-repin-view-saved-glb-1246-pure.log 2>&1
./node_modules/.bin/vitest list --filesOnly --exclude 'evidence/**' src scripts > /tmp/offline-cg-pack-view-saved-glb-1246-default-source-files.log
./node_modules/.bin/vitest list --filesOnly --config scripts/offline-cg/vitest.offline.config.ts > /tmp/offline-cg-pack-view-saved-glb-1246-optin-files.log
test "$(wc -l < /tmp/offline-cg-pack-view-saved-glb-1246-default-source-files.log)" = 469
test "$(wc -l < /tmp/offline-cg-pack-view-saved-glb-1246-optin-files.log)" = 1
! grep -q 'officialSourceDiagnostic.worker' /tmp/offline-cg-pack-view-saved-glb-1246-default-source-files.log
grep -q 'officialSourceDiagnostic.worker' /tmp/offline-cg-pack-view-saved-glb-1246-optin-files.log
HIST=/tmp/W5b-PASSIVE-v3-320-B-mobile-stay-three-v8/B/direct-include-registered.glb
RECEIPT=/tmp/offline-cg-result-pack-1226-phase1-historical/worker/receipt.json
ALT=/tmp/E-MUGI-kitchen-front-native-design/cafe-E-KPA2-MUGI-native-front-design.floorplan.json
run(){
 local mode="$1" id="$2" native="$3";shift 3
 local prefix="/tmp/offline-cg-pack-view-saved-glb-1246-$mode" out="/tmp/offline-cg-result-pack-view-saved-glb-1246-$mode" prev="/tmp/offline-cg-result-pack-sar350-preview-1244-$mode"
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
