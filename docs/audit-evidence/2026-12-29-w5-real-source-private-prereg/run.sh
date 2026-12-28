#!/usr/bin/env bash
# Root-only execution after explicit CPU/memory grant; no browser/public package.
set -euo pipefail
D=/tmp/w5-real-source-mugi-1301-private-prereg
BASE=/tmp/offline-cg-source-package-w5-normal-asset-cause-rotation-1301-v2
OLD=/tmp/offline-cg-source-package-mugi-bl039-1255/scripts/offline-cg
P=/tmp/mugi-bl039-final1287-prereg
CG=/tmp/w5-real-native-1301-private-cg-stage
ORD=/tmp/w5-real-native-1301-private-ordinary-stage
CAD=/tmp/mugi-current1255-cad-w5-1301-private
CO=/tmp/offline-cg-result-mugi-current1255-w5-1301-private
A0=/tmp/offline-cg-result-mugi-current1255-w5-ordinary-1301-a0
A1=/tmp/offline-cg-result-mugi-current1255-w5-ordinary-1301-a1
unset VITE_FLOOR_POINT_PLACEMENT_PILOT VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE NODE_OPTIONS
h(){ sha256sum "$1"|cut -d' ' -f1; }
mem(){ awk '/MemAvailable/{print;exit !($2>=4194304)}' /proc/meminfo; df -Pm /tmp|awk 'NR==2{print;exit !($4>=100)}'; }
fresh(){ test ! -e "$1" && test ! -L "$1"; }
probe(){ (cd "$1";node --input-type=module -e 'import {verifySource,verifyBackend} from "./scripts/offline-cg/contract.mjs";let x=verifySource(process.cwd());if(x.files!==1301||x.sha256!=="3bdccea7ab5f42be2289300792fad5726a568e1ddb16d0507cc4fc8cec73983c")throw Error("inventory");console.log(JSON.stringify({source:x,backend:verifyBackend(process.cwd())}));'); }
stage(){ local target="$1" mode="$2";fresh "$target";mkdir "$target";cp -al "$BASE/src" "$target/src";cp -a "$BASE/scripts" "$target/scripts"
 for f in README.md index.html package.json package-lock.json tsconfig.app.json tsconfig.json tsconfig.node.json vite.config.ts artifacts docs evidence node_modules public; do cp -a "$BASE/$f" "$target/$f";done
 # Assets private read-only symlink, exact builtins in source inventory.
 ln -s "$BASE/assets" "$target/assets"
 local q="$target/scripts/offline-cg"
 for f in mugiDiscoveryContract.mjs mugiDiscovery.worker.ts mugiDiscoverySupervisor.mjs mugiDiscovery.config.ts mugiNativeCad.worker.ts mugiNativeCad.config.ts;do fresh "$q/$f";done
 cp "$D/contract.mjs" "$q/contract.mjs"
 cp "$OLD/mugiDiscovery.config.ts" "$OLD/mugiNativeCad.config.ts" "$q/"
 cp "$D/cad.worker.ts" "$q/mugiNativeCad.worker.ts"
 if test "$mode" = cg; then
  cp "$D/cg-contract.mjs" "$q/mugiDiscoveryContract.mjs";cp "$D/w5.worker.ts" "$q/mugiDiscovery.worker.ts";cp "$OLD/mugiDiscoverySupervisor.mjs" "$q/mugiDiscoverySupervisor.mjs"
 else
  cp "$D/ordinary-contract.mjs" "$q/mugiDiscoveryContract.mjs";cp "$P/mugiDiscovery.ordinary.worker.ts" "$q/mugiDiscovery.worker.ts";cp "$P/mugiDiscovery.ordinary.supervisor.mjs" "$q/mugiDiscoverySupervisor.mjs"
 fi
 probe "$target"
}
verify(){ sha256sum -c "$D/pins.txt"; }
prepare(){ verify;fresh "$CG";fresh "$ORD";stage "$CG" cg;stage "$ORD" ordinary; }
cad(){ verify;mem;probe "$CG";fresh "$CAD";fresh "$CAD.log";(cd "$CG";MUGI_CURRENT_CAD_OUT="$CAD" node node_modules/vitest/vitest.mjs run --config scripts/offline-cg/mugiNativeCad.config.ts scripts/offline-cg/mugiNativeCad.worker.ts --exclude 'evidence/**' --maxWorkers=1) 2>&1|tee "$CAD.log";for f in canonical.json parsed.json plan.svg plan.dxf fixtures.csv zones.csv;do cmp "$CAD/$f" "/tmp/mugi-current1255-cad-bl039-cg-link-1287/$f";done; }
raw(){ local stage="$1" mode="$2" out="$3";verify;mem;probe "$stage";fresh "$out";fresh "$out.log";local q="$stage/scripts/offline-cg"
 if test "$mode" = candidate-passive;then
  cmp "$q/mugiDiscoveryContract.mjs" "$D/cg-contract.mjs";cmp "$q/mugiDiscovery.worker.ts" "$D/w5.worker.ts";cmp "$q/mugiDiscoverySupervisor.mjs" "$OLD/mugiDiscoverySupervisor.mjs"
 else
  cmp "$q/mugiDiscoveryContract.mjs" "$D/ordinary-contract.mjs";cmp "$q/mugiDiscovery.worker.ts" "$P/mugiDiscovery.ordinary.worker.ts";cmp "$q/mugiDiscoverySupervisor.mjs" "$P/mugiDiscovery.ordinary.supervisor.mjs"
 fi
 cmp "$q/mugiDiscovery.config.ts" "$OLD/mugiDiscovery.config.ts"
 (cd "$stage";W5_PRIVATE_SIDECAR="$D/mugi-bl039-3shot.floorplan-walkthrough.json" W5_PRIVATE_SIDECAR_SHA="$(h "$D/mugi-bl039-3shot.floorplan-walkthrough.json")" node scripts/offline-cg/mugiDiscoverySupervisor.mjs "$stage" "$mode" "$out" "$(h "$q/mugiDiscoveryContract.mjs")" "$(h "$q/mugiDiscovery.worker.ts")" "$(h "$q/mugiDiscovery.config.ts")" "$CAD/receipt.json" "$(h "$CAD/receipt.json")") 2>&1|tee "$out.log"
}
a0(){ raw "$ORD" candidate-ordinary "$A0";cmp "$A0/worker/offline-diagnostic.glb" /tmp/offline-cg-result-mugi-current1255-bl039-ordinary-cg1287-v1/worker/offline-diagnostic.glb; }
cg(){ raw "$CG" candidate-passive "$CO";test -s "$CO/worker/private-w5-diagnostic-only.zip";cmp "$CO/worker/offline-diagnostic.glb" /tmp/offline-cg-result-mugi-current1255-bl039-cg-link-1287-v1/worker/offline-diagnostic.glb; }
a1(){ raw "$ORD" candidate-ordinary "$A1";cmp "$A1/worker/offline-diagnostic.glb" "$A0/worker/offline-diagnostic.glb"; }
case "${1:-}" in
 prepare)prepare;; cad)cad;; a0)a0;; cg)cg;; a1)a1;; verify)verify;python -B "$D/independent.py";;
 run)prepare;cad;a0;cg;a1;python -B "$D/independent.py";;
 *)exit 64;;
esac
