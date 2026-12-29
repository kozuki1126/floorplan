#!/usr/bin/env bash
# Root-only actual, 1 CPU Blender. No source/native change.
set -euo pipefail
D=/tmp/atelier-facility-xfx6-cg-source-v1
O=/tmp/atelier-facility-xfx6-cg-actual-v1
sha256sum -c "$D/pins.txt"
awk '/MemAvailable/{print;exit !($2>=4194304)}' /proc/meminfo
df -Pm /tmp|awk 'NR==2{print;exit !($4>=100)}'
test ! -e "$O" && test ! -L "$O"
test ! -e "$O-render.log" && test ! -e "$O-independent.json"
blender -b -t 1 --python-exit-code 23 --python "$D/render.py" -- 3020cbfb0af0886238cc9609662f36d3289cb73632c98602bdb143fca28d278c 2>&1 |tee "$O-render.log"
python -B "$D/audit.py" |tee "$O-independent.json"
