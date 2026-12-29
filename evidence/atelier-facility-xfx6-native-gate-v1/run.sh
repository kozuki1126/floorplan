#!/usr/bin/env bash
# Root only after corresponding source adoption. No runtime edits. No render.
set -euo pipefail
D=/tmp/atelier-facility-xfx6-native-gate-v1
epoch="${1:?1316 or 1317}"
mode="${2:?prepare or actual}"
case "$epoch" in
1316) Q=/tmp/offline-cg-source-validation-imagebitmap-1316-native-raw4;;
1317) Q=/tmp/a3-worker-raster-imagebitmap-1316-b;;
*)exit 64;;
esac
S=/tmp/offline-cg-source-atelier-xfx6-native-$epoch
H=/tmp/offline-cg-source-validation-imagebitmap-1316-native-raw4/scripts/offline-cg
suffix=$epoch-v1
A=/tmp/atelier-facility-raw-source/atelier-facility-reference-v1.floorplan.json
B=/tmp/atelier-facility-xfx6-source-v1/candidate-private-native-v2.floorplan.json
export FP_ATELIER_PRIOR_IMAGE_RECEIPT=/tmp/atelier-import-image-probe-v2/receipt.json
export FP_ATELIER_ORIGINAL_B_RECEIPT=/tmp/atelier-offline-raw-authority-b/receipt.json
unset VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE VITE_FLOOR_POINT_PLACEMENT_PILOT VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE NODE_OPTIONS
fresh(){ test ! -e "$1" && test ! -L "$1"; }
mem(){ awk '/MemAvailable/{print;exit !($2>=4194304)}' /proc/meminfo;df -Pm /tmp | awk 'NR==2{print;exit !($4>=120)}'; }
verify(){ sha256sum -c "$D/pins.txt"; }
probe(){ (cd "$S";node --input-type=module -e 'import {verifySource,verifyBackend} from "./scripts/offline-cg/contract.mjs"; console.log(JSON.stringify({source:verifySource(process.cwd()),backend:verifyBackend(process.cwd())}));'); }
prepare(){
 verify;fresh "$S";mkdir -p "$S/scripts/offline-cg";cp -al "$Q/src" "$S/src";
 for f in README.md index.html package.json package-lock.json tsconfig.app.json tsconfig.json tsconfig.node.json vite.config.ts;do cp -a "$Q/$f" "$S/$f";done
 for f in assets artifacts docs evidence node_modules public;do ln -s "$(realpath "$Q/$f")" "$S/$f";done
 for f in officialSourceDiagnostic.worker.ts admissions.mjs vitest.offline.config.ts;do cp "$H/$f" "$S/scripts/offline-cg/$f";done
 cp "$D/contract-$epoch.mjs" "$S/scripts/offline-cg/contract.mjs"
 for f in atelierXfx6Raw.worker.ts atelierXfx6Cad.worker.ts vitest.atelier-xfx6.config.ts;do cp "$D/$f" "$S/scripts/offline-cg/$f";done
 probe
}
actual(){
 verify;probe;cmp "$D/contract-$epoch.mjs" "$S/scripts/offline-cg/contract.mjs";
 for f in atelierXfx6Raw.worker.ts atelierXfx6Cad.worker.ts vitest.atelier-xfx6.config.ts;do cmp "$D/$f" "$S/scripts/offline-cg/$f";done
 for arm in A0 B A1; do
  export FP_ATELIER_ARM="$arm";export FP_ATELIER_NATIVE="$A";test "$arm" != B || export FP_ATELIER_NATIVE="$B"
  for kind in raw cad;do
   mem;export FP_ATELIER_OUT="/tmp/atelier-xfx6-native-$suffix-${arm,,}-$kind";fresh "$FP_ATELIER_OUT";fresh "$FP_ATELIER_OUT.log"
   worker=atelierXfx6Raw.worker.ts;test "$kind" != cad || worker=atelierXfx6Cad.worker.ts
   (cd "$S";node node_modules/vitest/vitest.mjs run --config scripts/offline-cg/vitest.atelier-xfx6.config.ts "scripts/offline-cg/$worker" --exclude 'evidence/**' --maxWorkers=1) 2>&1|tee "$FP_ATELIER_OUT.log"
  done
  if test "$arm" = A0;then (python -B "$D/audit.py" a0 "$suffix")|tee "/tmp/atelier-xfx6-native-$suffix-a0-independent.json";fi
 done
 (python -B "$D/audit.py" final "$suffix")|tee "/tmp/atelier-xfx6-native-$suffix-final-independent.json"
}
case "$mode" in prepare)prepare;; actual)actual;;*)exit 64;;esac
