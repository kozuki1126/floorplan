#!/bin/bash
set -euo pipefail
export Q1_SELECTED_VARIANT=DINING128_B_ONLY GLZ_MODE="$1"
case "$GLZ_MODE" in
probe) O=/tmp/cafe-facade-GLZ-COVER1-probe-actual;;
render) O=/tmp/cafe-facade-GLZ-COVER1-render-actual; export GLZ_FROZEN_PROBE_SHA="$2"; test -f /tmp/cafe-facade-GLZ-COVER1-probe-actual/native-pane-probe.json;;
*) exit 2;;
esac
test ! -e "$O"
printf '%s\n' '2193d0bdf7da80e8f83b907c2aaaf4a978171eafc8d487a55f139de910aea6c5  /tmp/cafe-facade-GLZ-COVER1-source/driver.py' '1f848cbe9f112b0f029d0b40c3fdeb185abaab45943a5cae9f583aac20115d11  /tmp/cafe-facade-GLZ-COVER1-source/candidate.py' 'a9bcdd6176692e5af037526283673da3f7b83de8457e4832ee3f79a6f82ea1df  /tmp/cafe-facade-GLZ-COVER1-source/native-probe.py' '840006de5b50a43cb7626436f85b563bcb9791f5b15fe066e0905681feba00d4  /tmp/cafe-facade-GLZ-COVER1-source/audit.py' 'c2c8410de0c37ffc09aaf5ab5849ad6e99de2e020be63c198e36ad7eef22b2cd  /tmp/cafe-facade-GLZ-COVER1-source/static.json' '67921f1df6ea60ab49420cf81d4fa2fd2e1e32e882b0f25b5a854dba42a7bb76  /tmp/cafe-facade-GLZ-COVER1-source/owners.json' 'cfe11df426428965ae2e5fa2af9318c982aee1ee0b5ce88d903d80e84d85199a  /tmp/cafe-facade-GLZ-COVER1-source/PLAN.md' '61d18ae819b8b15a163c8b5cb4219611fc452185c12573cefd61f82a4c3bd7ec  /tmp/cafe-whole-room-HDR-Q2-source/driver.py' '8e72ff1f2009e8c4120848fd12a549f76b9fa53d8e96f747bdc2f20f7d01c50e  /tmp/cafe-whole-room-HDR-Q1-v2-source/masks.py' 'd6e54d606373309ab6e8e40a413ced0cc9e41fafd53dfb262a759452ac8d1709  /tmp/cafe-oak-FOH-ROWPHASE1-prereg/candidate.py' '7e6b375d9f3fa642cc44a47b21822a847eb19f98f42084cc64d1125b82f51e05  /tmp/cafe-whole-room-HDR-Q1-v2-probe-actual/source-base-masks.npz' | sha256sum -c
awk '/MemAvailable/ {print; exit !($2>=4194304)}' /proc/meminfo
df -Pm /tmp | awk 'NR==2 {print; exit !($4>=100)}'
blender -b -t 1 --python-exit-code 23 --python /tmp/cafe-facade-GLZ-COVER1-source/driver.py -- \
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


if test "$GLZ_MODE" = render; then
 PYTHONDONTWRITEBYTECODE=1 /opt/codex/runtimes/codex-primary-runtime/dependencies/python/bin/python /tmp/cafe-facade-GLZ-COVER1-source/audit.py "$O" final > "$O-final.log" 2>&1
fi
