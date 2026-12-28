#!/bin/bash
set -euo pipefail
test ! -e /tmp/cafe-oak-newrig-CROP1-render-actual
printf '%s\n' '2c88a2a275bf5ab51fe83bdb77078da52855c2c677e15acfede2927ce51fdd7c  /tmp/cafe-oak-newrig-CROP1-source/probe.py' '1b6ececbe9ebb3d7bf6c5c48d17d28774a358c31d59cb9c3f68a9c551f336f4d  /tmp/cafe-oak-newrig-CROP1-source/render.py' '13d111887f47b61a0d99c83eaa66345cf198f5e52af388c343e38a85b19415ec  /tmp/cafe-oak-newrig-CROP1-source/audit.py' '95c4d36d3ec4d9250ad8da329e1595a973f7057a3c7a909b19c339b55910cc71  /tmp/cafe-oak-newrig-CROP1-source/PLAN.md' '5c501156da2d3068362635157079e743806f78d2e01b10f0f0440c3ba01a7420  /tmp/cafe-oak-newrig-CROP1-source/estimate.json' '58ed8feeee538843ac6c5e8a340a5c6147511fc7d6832b621828de26574d3f46  /tmp/cafe-oak-newrig-CROP1-probe-actual/source-mask-receipt.json' '067e5a8f517ccef42274e8782c77b35f7964a4ab0d0e30f796cb8c7b47f44216  /tmp/cafe-oak-newrig-CROP1-probe-actual/frozen-crop-source-masks.npz' 'b0459d31528ff2c3f7b661ae61fa43fa89e4b77e2c69e368aaf8cfe2add6c9f5  /tmp/cafe-oak-newrig-CROP1-probe-actual/receipt.json' | sha256sum -c
awk '/MemAvailable/ {print; exit !($2>=4194304)}' /proc/meminfo
df -Pm /tmp | awk 'NR==2 {print; exit !($4>=100)}'
blender -b -t 1 --python-exit-code 23 --python /tmp/cafe-oak-newrig-CROP1-source/render.py -- \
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
 --out /tmp/cafe-oak-newrig-CROP1-render-actual > /tmp/cafe-oak-newrig-CROP1-render-actual.log 2>&1

PYTHONDONTWRITEBYTECODE=1 /opt/codex/runtimes/codex-primary-runtime/dependencies/python/bin/python /tmp/cafe-oak-newrig-CROP1-source/audit.py final /tmp/cafe-oak-newrig-CROP1-render-actual > /tmp/cafe-oak-newrig-CROP1-render-actual-final.log 2>&1
