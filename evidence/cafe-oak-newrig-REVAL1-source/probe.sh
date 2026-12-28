#!/bin/bash
set -euo pipefail
export DINING128_FINAL_RECEIPT_SHA="$1" DINING128_FINAL_REVIEW_SHA="$2"
test ! -e /tmp/cafe-oak-newrig-REVAL1-probe-actual
printf '%s\n' '98961eccda35b5d7aed37607bb7c397043d97a02ca893a6b3a9b41a994418555  /tmp/cafe-oak-newrig-REVAL1-source/probe.py' '1ec0c04a2b182fd504723f9380cebcb4cc4520b6e44e53ad5182b1248eb736bf  /tmp/cafe-oak-newrig-REVAL1-source/source-pins.json' '1222972a6bdf7e37c18b4c53ceba50de19ef152a5665feff3b4cd131e4df1aa6  /tmp/cafe-oak-newrig-REVAL1-source/PLAN.md' 'ea5fb201cf370411789defaf5a9216d99609d24b462f4266565c2477a580a293  /tmp/cafe-oak-newrig-REVAL1-source/raw-parity-v2.py' '0d00300da6e419615263bcafb825b8f981422c7831c357e0beceb99f13aba18a  /tmp/cafe-oak-newrig-REVAL1-source/raw-parity-v2.json' | sha256sum -c
awk '/MemAvailable/ {print; exit !($2>=4194304)}' /proc/meminfo
df -Pm /tmp | awk 'NR==2 {print; exit !($4>=75)}'
blender -b -t 1 --python-exit-code 23 --python /tmp/cafe-oak-newrig-REVAL1-source/probe.py -- \
 --glb /tmp/offline-cg-result-xfx3-off-passive-v1/worker/offline-diagnostic.glb \
 --native /tmp/cafe-p0-ceil1-xfx3-native-source/cafe-P0-CEIL1-XFX3-off-reference.floorplan.json \
 --sidecar /tmp/cafe-p0-dining-pendant-source/cafe-p0-dining-pendant.cg-reference.json \
 --static-receipt /tmp/cafe-p0-dining-pendant-static-v2-actual.json \
 --model /tmp/slb15081w-static-off-v010-actual/slb15081w-drop-1000-off-near.glb \
 --generator /tmp/slb15081w-static-off-source-prereg/generate-pendant.py \
 --base /tmp/W5-camera-static-lineage/static-bvh-probe.py \
 --helper /tmp/cafe-p0-ceil1-bvh-source/probe-ceil1-import-camera.py \
 --static-driver /tmp/cafe-p0-dining-pendant-static-v2-source/probe-dining-cg-reference-v2.py \
 --kitchen-receipt /tmp/cafe-p0-xfx3-light-actual/receipt.json \
 --kitchen-driver /tmp/cafe-p0-xfx3-light-source/render-xfx3-kitchen-light.py \
 --ledger /tmp/W5-camera-math-v1/walkthrough_frame_ledger_v1.py \
 --prereg /tmp/cafe-p0-dining-pendant-source/STILL-PREREG.md \
 --prior-capture /tmp/cafe-p0-dining-pendant-still-v2-actual/receipt.json \
 --prior-review /tmp/cafe-p0-dining-pendant-still-v2-actual-review.json \
 --direct-support /tmp/cafe-p0-dining-direct-support-actual.json \
 --direct-analysis /tmp/cafe-p0-dining-direct-support-actual-analysis.json \
 --out /tmp/cafe-oak-newrig-REVAL1-probe-actual > /tmp/cafe-oak-newrig-REVAL1-probe-actual.log 2>&1
