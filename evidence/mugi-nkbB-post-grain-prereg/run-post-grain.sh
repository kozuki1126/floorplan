#!/bin/bash
set -euo pipefail
R="$(dirname "$(realpath "$0")")"; O="$1";test ! -e "$O"
M=$(free -m|awk '/^Mem:/{print $7}');D=$(df -m /tmp|awk 'NR==2{print $4}');echo "preflight RAM=$M MiB /tmp=$D MiB";test "$M" -ge 4096;test "$D" -ge 80
D=/tmp/mugi-xfx-reference-actual/B
P=/tmp/mugi-xfx-reference-prereg/bakery-D-xfx-OFF-reference.floorplan.json
blender -b -t 1 --python-exit-code 23 --python "$R/studio-post-grain.py" -- "$P" "$D/cg-passive.glb" "$D/passive-direct-raw.json" "$D/passive-architecture-raw.json" "$D/cg-passive-ceiling-raw.json" /tmp/mugi-xfx-scale-alternate-actual/terminal.json /tmp/mugi-xfx-reference-prereg/source-proof.json /tmp/mugi-ceiling-still-actual/receipt.json /tmp/mugi-aisle-clip-actual "$O" > "$O-render.log" 2>&1
python "$R/compare-post-grain.py" "$O" | tee "$O-compare.log"
