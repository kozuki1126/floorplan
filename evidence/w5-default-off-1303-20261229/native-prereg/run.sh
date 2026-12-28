#!/usr/bin/env bash
# Root-only after exact 1303 full PASS. Separate frozen source, no browser/public output.
set -euo pipefail
D=/tmp/w5-default-off-1303-native-prereg
Q=/tmp/w5-default-off-1303-private-stage
B=/tmp/offline-cg-source-package-w5-normal-asset-cause-rotation-1301-v2-raw4
R=/tmp/offline-cg-source-w5-default-off-1303-native-raw4
M0=/tmp/w5-real-native-1301-private-ordinary-stage
M=/tmp/offline-cg-source-w5-default-off-1303-native-mugi
C=/tmp/mugi-current1255-cad-w5-1303-native
O=/tmp/offline-cg-result-mugi-current1255-w5-ordinary-1303-native
unset VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE VITE_FLOOR_POINT_PLACEMENT_PILOT VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE NODE_OPTIONS
h(){ sha256sum "$1"|cut -d' ' -f1; }
fresh(){ test ! -e "$1" && test ! -L "$1"; }
mem(){ awk '/MemAvailable/{print;exit !($2>=4194304)}' /proc/meminfo;df -Pm /tmp|awk 'NR==2{print;exit !($4>=120)}'; }
full(){ python -B - <<'PY'
from pathlib import Path
import json
j=json.loads(Path('/tmp/w5-default-off-1303-full-proof.json').read_bytes())
assert j['terminal']=='PASS_W5_DEFAULT_OFF_1303_FULL_ONLY'and j['source']==[1303,'05bbf436c4bd5dc25f6b8826ad19ab718eb9848661ca02f0e85e7fa1cc8696f1']and j['expectedCounts']==[494,5006]and all(j['gates'].values())and j['flagsOff']and j['ceiling1302Excluded']
PY
}
verify(){ sha256sum -c "$D/pins.txt";full; }
probe(){ (cd "$1";node --input-type=module -e 'import {verifySource,verifyBackend} from "./scripts/offline-cg/contract.mjs";const r=verifySource(process.cwd());if(r.files!==1303||r.sha256!=="05bbf436c4bd5dc25f6b8826ad19ab718eb9848661ca02f0e85e7fa1cc8696f1")throw Error("source inventory");console.log(JSON.stringify({source:r,backend:verifyBackend(process.cwd())}));'); }
stage(){ local out="$1" scripts="$2";fresh "$out";mkdir "$out";cp -al "$Q/src" "$out/src";cp -a "$scripts/scripts" "$out/scripts"
 for f in README.md index.html package.json package-lock.json tsconfig.app.json tsconfig.json tsconfig.node.json vite.config.ts;do cp -a "$Q/$f" "$out/$f";done
 for f in assets artifacts docs evidence node_modules public;do ln -s "$(realpath "$Q/$f")" "$out/$f";done
 local s="$out/scripts/offline-cg";cp "$D/contract.mjs" "$s/contract.mjs"
 if test "$out" = "$M";then cp "$D/ordinary-contract.mjs" "$s/mugiDiscoveryContract.mjs";cp "$D/cad.worker.ts" "$s/mugiNativeCad.worker.ts";fi
 probe "$out"
}
prepare(){ verify;fresh "$R";fresh "$M";stage "$R" "$B";stage "$M" "$M0";python -B "$D/raw4.py" pre; }
raw(){ verify;mem;python -B "$D/raw4.py" "$1"; }
cad(){ verify;mem;probe "$M";fresh "$C";fresh "$C.log";cmp "$M/scripts/offline-cg/mugiNativeCad.worker.ts" "$D/cad.worker.ts";(cd "$M";MUGI_CURRENT_CAD_OUT="$C" node node_modules/vitest/vitest.mjs run --config scripts/offline-cg/mugiNativeCad.config.ts scripts/offline-cg/mugiNativeCad.worker.ts --exclude 'evidence/**' --maxWorkers=1) 2>&1|tee "$C.log";for f in canonical.json parsed.json plan.svg plan.dxf fixtures.csv zones.csv;do cmp "$C/$f" "/tmp/mugi-current1255-cad-w5-1301-private/$f";done; }
ordinary(){ verify;mem;probe "$M";fresh "$O";fresh "$O.log";local s="$M/scripts/offline-cg";cmp "$s/mugiDiscoveryContract.mjs" "$D/ordinary-contract.mjs";cmp "$s/mugiDiscovery.worker.ts" "$M0/scripts/offline-cg/mugiDiscovery.worker.ts";cmp "$s/mugiDiscoverySupervisor.mjs" "$M0/scripts/offline-cg/mugiDiscoverySupervisor.mjs";cmp "$s/mugiDiscovery.config.ts" "$M0/scripts/offline-cg/mugiDiscovery.config.ts"
 (cd "$M";node scripts/offline-cg/mugiDiscoverySupervisor.mjs "$M" candidate-ordinary "$O" "$(h "$s/mugiDiscoveryContract.mjs")" "$(h "$s/mugiDiscovery.worker.ts")" "$(h "$s/mugiDiscovery.config.ts")" "$C/receipt.json" "$(h "$C/receipt.json")") 2>&1|tee "$O.log"
 cmp "$O/worker/offline-diagnostic.glb" /tmp/offline-cg-result-mugi-current1255-w5-ordinary-1301-a0/worker/offline-diagnostic.glb
 python -B "$D/mugi-verify.py"|tee /tmp/w5-default-off-1303-native-mugi-verify.json
}
case "${1:-}" in
 prepare)prepare;; historical|p0|active|passive)raw "$1";; cad)cad;; ordinary)ordinary;;
 run)prepare;for mode in historical p0 active passive;do raw "$mode";done;cad;ordinary;;
 *)exit 64;;
esac
