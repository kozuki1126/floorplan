#!/bin/bash
set -euo pipefail
R="$(dirname "$(realpath "$0")")";O="$1";test ! -e "$O"
D=/tmp/mugi-xfx-reference-actual/B
P=/tmp/mugi-xfx-reference-prereg/bakery-D-xfx-OFF-reference.floorplan.json
blender -b -t 1 --python-exit-code 23 --python "$R/studio.py" -- "$P" "$D/cg-passive.glb" "$D/passive-direct-raw.json" "$D/passive-architecture-raw.json" "$D/cg-passive-ceiling-raw.json" /tmp/mugi-xfx-scale-alternate-actual/terminal.json /tmp/mugi-xfx-reference-prereg/source-proof.json /tmp/mugi-ceiling-still-actual/receipt.json /tmp/mugi-aisle-clip-actual /tmp/mugi-xfx-presentation-actual /tmp/mugi-xfx-B64-guide-actual "$O" > "$O-render.log" 2>&1
python "$R/compare.py" "$O" /tmp/mugi-xfx-B64-guide-actual/B64.png | tee "$O-compare.log"
