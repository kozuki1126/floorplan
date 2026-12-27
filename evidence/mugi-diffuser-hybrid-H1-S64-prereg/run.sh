#!/bin/bash
set -euo pipefail
P=/tmp/mugi-diffuser-hybrid-H1-S64-prereg;D=/tmp/mugi-xfx-reference-actual/B;SRC=/tmp/mugi-xfx-reference-prereg/bakery-D-xfx-OFF-reference.floorplan.json;O="$1"
test "$O" = /tmp/mugi-diffuser-hybrid-H1-S64-actual;test ! -e "$O"
printf '%s\n' 'd0525b1736fded369dc3b10a9623d0aaeb6dd47329967e5c88987a8d3795ab39  /tmp/mugi-diffuser-hybrid-H1-S64-prereg/runner.py' 'd1916048b02eac42b4cd47eea6e1de1421b172b46afac5bc45b25abbedcd9a78  /tmp/mugi-diffuser-hybrid-H1-S64-prereg/audit.py' '398364d8fbf28ae0ed5f3624cf51017e185b4a30723d10246274f99c61263f80  /tmp/mugi-diffuser-hybrid-H1-S64-prereg/prereg.json' | sha256sum -c
awk '/MemAvailable/ {print; exit !($2>=4194304)}' /proc/meminfo
df -Pm /tmp | awk 'NR==2 {print; exit !($4>=150)}'
blender -b -t 1 --python-exit-code 23 --python "$P/runner.py" -- "$SRC" "$D/cg-passive.glb" "$D/passive-direct-raw.json" "$D/passive-architecture-raw.json" "$D/cg-passive-ceiling-raw.json" /tmp/mugi-xfx-scale-alternate-actual/terminal.json /tmp/mugi-xfx-reference-prereg/source-proof.json /tmp/mugi-ceiling-still-actual/receipt.json /tmp/mugi-aisle-clip-actual "$O" > "$O-render.log" 2>&1
PYTHONDONTWRITEBYTECODE=1 /opt/codex/runtimes/codex-primary-runtime/dependencies/python/bin/python "$P/audit.py" final "$O" > "$O-final.log" 2>&1
