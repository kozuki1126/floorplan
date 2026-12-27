#!/bin/bash
set -euo pipefail
R="$(dirname "$(realpath "$0")")";O="$1";test ! -e "$O"
D=/tmp/mugi-ceiling-reference-actual/B
P=/tmp/mugi-ceiling-reference-prereg/bakery-C-ceiling-reference.floorplan.json
blender -b -t 1 --python-exit-code 23 --python "$R/studio.py" -- "$P" "$D/cg-passive.glb" "$D/passive-direct-raw.json" "$D/passive-architecture-raw.json" "$D/cg-passive-ceiling-raw.json" "$(dirname "$D")/terminal.json" /tmp/mugi-aisle-clip-actual "$O" >"$O-render.log" 2>&1
