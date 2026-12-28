#!/usr/bin/env bash
set -euo pipefail
D=/tmp/floorpoint-quarterturn-1303-native-prereg
B=/tmp/offline-cg-source-w5-default-off-1303-native-raw4
Q=/tmp/floorpoint-quarterturn-1303-private
R=/tmp/offline-cg-source-quarterturn-1303-native-raw4
unset VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE VITE_FLOOR_POINT_PLACEMENT_PILOT VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE NODE_OPTIONS
fresh(){ test ! -e "$1" && test ! -L "$1"; }
gate(){ awk '/MemAvailable:/{print;exit($2<4194304)}' /proc/meminfo;df -Pm /tmp|awk 'NR==2{print;exit !($4>=120)}'; }
pre(){ sha256sum -c "$D/pins.txt";python -B "$D/raw4.py" pre; }
CPU=$(awk '/Cpus_allowed_list:/{print $2}' /proc/self/status|cut -d, -f1|cut -d- -f1);test -n "$CPU"
case "${1:-}" in
 prepare)
   sha256sum -c "$D/pins.txt"
   grep -E 'Test Files +494 passed \(494\)' /tmp/floorpoint-quarterturn-1303-full.log
   grep -E 'Tests +5011 passed \(5011\)' /tmp/floorpoint-quarterturn-1303-full.log
   grep -F 'PHASE_PASS full' /tmp/floorpoint-quarterturn-1303-full-driver.log
   fresh "$R"
   mkdir "$R"
   cp -a "$Q/src" "$R/src"
   cp -a "$B/scripts" "$R/scripts"
   for f in README.md index.html package.json package-lock.json tsconfig.app.json tsconfig.json tsconfig.node.json vite.config.ts;do cp -a "$Q/$f" "$R/$f";done
   for f in assets artifacts docs evidence node_modules public;do ln -s "$(realpath "$Q/$f")" "$R/$f";done
   cp "$D/contract.mjs" "$R/scripts/offline-cg/contract.mjs"
   pre
   (cd "$R";node --input-type=module -e 'import{verifySource,verifyBackend}from "./scripts/offline-cg/contract.mjs";console.log(JSON.stringify({source:verifySource(process.cwd()),backend:verifyBackend(process.cwd())}));')
   ;;
 pure)
   pre;gate;L=/tmp/offline-cg-quarterturn-1303-pure.log;fresh "$L"
   (cd "$R";taskset -c "$CPU" node --test scripts/offline-cg/contract.unit.mjs scripts/offline-cg/repin-transition.unit.mjs)> "$L" 2>&1
   grep -E '^# tests 27$' "$L";grep -E '^# pass 27$' "$L";grep -E '^# fail 0$' "$L"
   ;;
 historical|p0|active|passive)
   pre;gate;grep -E '^# pass 27$' /tmp/offline-cg-quarterturn-1303-pure.log
   taskset -c "$CPU" python -B "$D/raw4.py" "$1"
   ;;
 *)exit 64;;
esac
