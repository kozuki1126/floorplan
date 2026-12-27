#!/bin/bash
set -euo pipefail
R="$(dirname "$(realpath "$0")")";O="$1";test ! -e "$O"
# exact actual source B, no KPA2/F1/passive/other source mixing.
D=/tmp/mugi-front-authority-W4a-actual/B
P=/tmp/mugi-front-authority-candidate/bakery-B-front-authority.floorplan.json
blender -b -t 1 --python-exit-code 23 --python "$R/studio.py" -- "$P" "$D/cg-visible-include.glb" "$D/cg-direct-raw.json" "$O" diagnostic-clip >"$O-render.log" 2>&1
python "$R/encode.py" "$O" | tee "$O-encode.log"
