#!/bin/bash
set -euo pipefail
export Q1_SELECTED_VARIANT=DINING128_B_ONLY
O=/tmp/cafe-oak-BOARDREAD1-actual
test ! -e "$O"
printf '%s\n' '5aea98c2d41a9cf85e40411b0b110d96c44f927b6eb780c6e4b9bc7a37fdc0b9  /tmp/cafe-oak-BOARDREAD1-source/driver.py' '6cb4dcca80b6f3366e4a39f76b11cd8c89a11c4c6d4df57f2b24a5879d38d6ac  /tmp/cafe-oak-BOARDREAD1-source/audit.py' 'be61921dd4990f1f59d983617d9d700b2673979df4cd377ba3b0dae9c045deb1  /tmp/cafe-oak-BOARDREAD1-source/board-masks.py' '815e09a9078e2b276390dd3c0ec689f8e81c91b83376a876846b87d113b5e8db  /tmp/cafe-oak-BOARDREAD1-source/diagnosis.json' '0afd9945fa1aa7ac509a26b8c638d42c612c92bf26139f7e3fc58105b0019401  /tmp/cafe-oak-BOARDREAD1-source/PLAN.md' 'a6ddf41413df0d5295ba3f3bee1b351dd3ebdfe562308927d5ca64ac95f544f5  /tmp/cafe-oak-BOARDREAD1-source/source-mask-preflight/board-masks.npz' 'de992ed345f922b876596a6b53da21a28eb9e4cd67136633aa8f9f111c73af19  /tmp/cafe-oak-BOARDREAD1-source/source-mask-preflight/board-mask-receipt.json' '8e72ff1f2009e8c4120848fd12a549f76b9fa53d8e96f747bdc2f20f7d01c50e  /tmp/cafe-whole-room-HDR-Q1-v2-source/masks.py' '61d18ae819b8b15a163c8b5cb4219611fc452185c12573cefd61f82a4c3bd7ec  /tmp/cafe-whole-room-HDR-Q2-source/driver.py' 'd6e54d606373309ab6e8e40a413ced0cc9e41fafd53dfb262a759452ac8d1709  /tmp/cafe-oak-FOH-ROWPHASE1-prereg/candidate.py' '72b8a78f87d70f4f19751425323d5bf9d10cc9b6057f0865a13aa3d0881c1b55  /tmp/cafe-oak-FOH-FIGURE1-prereg/candidate.py' '58ed8feeee538843ac6c5e8a340a5c6147511fc7d6832b621828de26574d3f46  /tmp/cafe-oak-newrig-CROP1-probe-actual/source-mask-receipt.json' | sha256sum -c
awk '/MemAvailable/ {print; exit !($2>=4194304)}' /proc/meminfo
df -Pm /tmp | awk 'NR==2 {print; exit !($4>=100)}'
blender -b -t 1 --python-exit-code 23 --python /tmp/cafe-oak-BOARDREAD1-source/driver.py -- \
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
 --out "$O" > "$O.log" 2>&1


PYTHONDONTWRITEBYTECODE=1 /opt/codex/runtimes/codex-primary-runtime/dependencies/python/bin/python /tmp/cafe-oak-BOARDREAD1-source/audit.py "$O" final > "$O-final.log" 2>&1
