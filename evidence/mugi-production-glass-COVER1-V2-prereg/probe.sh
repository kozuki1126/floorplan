#!/bin/bash
set -euo pipefail
P=/tmp/mugi-production-glass-COVER1-V2-prereg;D=/tmp/mugi-xfx-reference-actual/B;SRC=/tmp/mugi-xfx-reference-prereg/bakery-D-xfx-OFF-reference.floorplan.json;O="$1"
test "$O" = /tmp/mugi-production-glass-COVER1-V2-probe-actual;test ! -e "$O"
printf '%s\n' '0ee05cc50ad9e5881012b83b3c5484f6845e0259cff7449e114ad2747fe120be  /tmp/mugi-production-glass-COVER1-V2-prereg/probe.py' '51ced31455f74927a1d2a4508e694c691a2a3a5cca4671f18a8d4b78445fa728  /tmp/mugi-production-glass-COVER1-V2-prereg/prereg.json' | sha256sum -c
awk '/MemAvailable/ {print; exit !($2>=4194304)}' /proc/meminfo
blender -b -t 1 --python-exit-code 23 --python "$P/probe.py" -- "$SRC" "$D/cg-passive.glb" "$D/passive-direct-raw.json" "$D/passive-architecture-raw.json" "$D/cg-passive-ceiling-raw.json" /tmp/mugi-xfx-scale-alternate-actual/terminal.json /tmp/mugi-xfx-reference-prereg/source-proof.json /tmp/mugi-ceiling-still-actual/receipt.json /tmp/mugi-aisle-clip-actual "$O" > "$O.log" 2>&1
