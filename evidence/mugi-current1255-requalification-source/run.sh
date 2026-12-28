#!/usr/bin/env bash
set -euo pipefail
P=/tmp/mugi-current1255-requalification-source
BASE=/tmp/offline-cg-source-package-combined-storage-1255-phase2
STAGE=/tmp/offline-cg-source-package-mugi-industry-1255
cd "$P"
sha256sum -c source-pins.txt
echo '4b6d7957e97b475aa330cc12f057fe070c1085d6b05873a5006f913f6cd4466d  /tmp/offline-cg-source-package-combined-storage-1255-phase2/scripts/offline-cg/contract.mjs' | sha256sum -c -
mem=$(awk '/^MemAvailable:/{print $2}' /proc/meminfo); test "$mem" -ge 4194304
case "${1:-}" in
 prepare)
  test ! -e "$STAGE"; mkdir "$STAGE"
  cp -al "$BASE/src" "$STAGE/src"
  cp -a "$BASE/scripts" "$STAGE/scripts"
  for n in README.md index.html package.json package-lock.json tsconfig.app.json tsconfig.json tsconfig.node.json vite.config.ts artifacts assets docs evidence node_modules public; do cp -a "$BASE/$n" "$STAGE/$n"; done
  cp "$P"/*.mjs "$P"/*.ts "$STAGE/scripts/offline-cg/"
  cd "$STAGE"
  node --input-type=module -e 'import {verifySource,verifyBackend} from "./scripts/offline-cg/contract.mjs";console.log(JSON.stringify({source:verifySource(process.cwd()),backend:verifyBackend(process.cwd())}));'
  ;;
 cad)
  test -d "$STAGE"; test ! -e /tmp/mugi-current1255-cad-v1
  cd "$STAGE"
  MUGI_CURRENT_CAD_OUT=/tmp/mugi-current1255-cad-v1 node node_modules/vitest/vitest.mjs run --config scripts/offline-cg/mugiNativeCad.config.ts scripts/offline-cg/mugiNativeCad.worker.ts --exclude 'evidence/**' --maxWorkers=1
  ;;
 raw)
  test "$#" = 2; test -d "$STAGE"
  cd "$STAGE"
  node scripts/offline-cg/mugiDiscoverySupervisor.mjs "$STAGE" candidate-passive /tmp/offline-cg-result-mugi-current1255-v1 53d55428ceaedd1383cef01f5f3a77db74b285390aa4f8b0aef76b89943e3f79 7bd21d95d5829567fefd25d0c278d019d7775b54b00b2b41d9bd62e5f8c4a9d9 695e5f2254dc3e980edf5f47533e6648d761ef80553ea84febbb8af1cf1c5d93 /tmp/mugi-current1255-cad-v1/receipt.json "$2"
  ;;
 *) exit 64;;
esac
