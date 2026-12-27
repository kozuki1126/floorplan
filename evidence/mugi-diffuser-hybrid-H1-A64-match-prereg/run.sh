#!/bin/bash
set -euo pipefail
P=/tmp/mugi-diffuser-hybrid-H1-A64-match-prereg;D=/tmp/mugi-xfx-reference-actual/B;SRC=/tmp/mugi-xfx-reference-prereg/bakery-D-xfx-OFF-reference.floorplan.json;O="$1"
test "$O" = /tmp/mugi-diffuser-hybrid-H1-A64-match-actual;test ! -e "$O"
printf '%s\n' '9f13f40bf78d16ed5d632d0032fc1208ccf1dd0555393a87dd2050bef09971e2  /tmp/mugi-diffuser-hybrid-H1-A64-match-prereg/runner.py' '71d735832aabbfa9a3abc6b1887d33f2d881544a6d68569312e27bd97975d692  /tmp/mugi-diffuser-hybrid-H1-A64-match-prereg/audit.py' 'f48dece7855ad22509faa98ac7acff7a676211d2c2c966f0172091fd7e398d37  /tmp/mugi-diffuser-hybrid-H1-A64-match-prereg/prereg.json' | sha256sum -c
awk '/MemAvailable/ {print; exit !($2>=4194304)}' /proc/meminfo
df -Pm /tmp | awk 'NR==2 {print; exit !($4>=150)}'
blender -b -t 1 --python-exit-code 23 --python "$P/runner.py" -- "$SRC" "$D/cg-passive.glb" "$D/passive-direct-raw.json" "$D/passive-architecture-raw.json" "$D/cg-passive-ceiling-raw.json" /tmp/mugi-xfx-scale-alternate-actual/terminal.json /tmp/mugi-xfx-reference-prereg/source-proof.json /tmp/mugi-ceiling-still-actual/receipt.json /tmp/mugi-aisle-clip-actual "$O" > "$O-render.log" 2>&1
PYTHONDONTWRITEBYTECODE=1 /opt/codex/runtimes/codex-primary-runtime/dependencies/python/bin/python "$P/audit.py" final "$O" > "$O-final.log" 2>&1
