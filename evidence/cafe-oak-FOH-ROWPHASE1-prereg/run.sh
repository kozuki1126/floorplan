#!/bin/bash
set -euo pipefail
P=/tmp/cafe-oak-FOH-ROWPHASE1-prereg;O="$1"
test "$O" = /tmp/cafe-oak-FOH-ROWPHASE1-actual;test ! -e "$O"
printf '%s\n' 'c6578081c84cbb05301102ccca4d089655d6078636ce5f475ac3056ade043fec  /tmp/cafe-oak-FOH-ROWPHASE1-prereg/runner.py' '6cc27eb4f8cd55bd852dc8b490af13bc9fb1a34e527e3afe0bf834f2b05640c5  /tmp/cafe-oak-FOH-ROWPHASE1-prereg/audit.py' 'd6e54d606373309ab6e8e40a413ced0cc9e41fafd53dfb262a759452ac8d1709  /tmp/cafe-oak-FOH-ROWPHASE1-prereg/candidate.py' 'cc068ee1c9d62ebbdcd3bbacd99920e4a1e35b673de2cbc460570d3a8aa378f4  /tmp/cafe-oak-FOH-ROWPHASE1-prereg/render-prereg.json' '0579ced70f1d704155ef1133115baf1fab09b6b921a62c5dea020fe9c773c69e  /tmp/cafe-oak-FOH-ROWPHASE1-prereg/prereg.json' | sha256sum -c
awk '/MemAvailable/ {print; exit !($2>=4194304)}' /proc/meminfo
df -Pm /tmp | awk 'NR==2 {print; exit !($4>=150)}'
blender -b -t 1 --python-exit-code 23 --python "$P/runner.py" -- --glb /tmp/offline-skia-cafe-p0-v4-serial/offline-diagnostic.glb --raw-receipt /tmp/offline-skia-cafe-p0-v4-serial/receipt.json --native /tmp/cafe-P0-service-redesign-source.floorplan.json --static /tmp/cafe-p0-straight-2s-source/static-camera-receipt.json --plan /tmp/cafe-p0-straight-2s-source/straight-2s-customer-reference.floorplan-walkthrough.json --bijection /tmp/cafe-p0-hero-import-bijection-actual.json --previous-probe /tmp/cafe-p0-hero-import-probe-actual.json --baseline-three-stills /tmp/cafe-p0-straight-2s-three-stills-actual/receipt.json --base /tmp/W5-camera-static-lineage/static-bvh-probe.py --ledger /tmp/W5-camera-math-v1/walkthrough_frame_ledger_v1.py --batch-id P0HDR12 --out "$O" > "$O-render.log" 2>&1
PYTHONDONTWRITEBYTECODE=1 /opt/codex/runtimes/codex-primary-runtime/dependencies/python/bin/python "$P/audit.py" final "$O" > "$O-final.log" 2>&1
