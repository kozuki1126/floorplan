#!/bin/bash
set -euo pipefail
D=/tmp/localmart-XFX12-S128-V3-source;O=/tmp/localmart-XFX12-S128-V3-actual
test ! -e "$O"
sha256sum -c "$D/source-sha256.txt"
awk '/MemAvailable/ {print; exit !($2>=4194304)}' /proc/meminfo
df -Pm /tmp | awk 'NR==2 {print; exit !($4>=100)}'
blender -b -t 1 --python-exit-code 23 --python "$D/driver.py" -- \
 --raw /tmp/offline-cg-result-localmart-ceil1-b-v3/worker/offline-diagnostic.glb \
 --asset /tmp/offline-cg-source-localmart-1227-ceil1/src/assets/builtin/panasonic-xfx450denle9-v0.1.1-near.glb \
 --actors /tmp/localmart-XFX12-cg-reference.source-receipt.json \
 --masks /tmp/localmart-XFX12-fixed-masks.json \
 --prior /tmp/localmart-ceil1-central-still-v3/receipt.json \
 --plan /tmp/localmart-fixed-camera-v1.json \
 --nearest /tmp/localmart-ceil1-central-nearest-actual.json \
 --base /tmp/localmartFixedCameraStatic.py \
 --out "$O" \
 --importDriver /tmp/localmartXfx12ActualOffImport.py \
 --staticReceipt /tmp/localmart-xfx12-actual-off-import.json \
 --staticSha fab8bf1fb361b5840b8937175e97431df4b4a037c3cf7c42d641976b4ad76727 \
 --ledger /tmp/offline-cg-source-localmart-1227-ceil1/scripts/walkthrough_frame_ledger_v1.py \
 --oldPng /tmp/localmart-ceil1-central-still-v3/I-central.png > "$O.log" 2>&1
PYTHONDONTWRITEBYTECODE=1 /opt/codex/runtimes/codex-primary-runtime/dependencies/python/bin/python "$D/audit.py" "$O" > "$O-final.log" 2>&1
