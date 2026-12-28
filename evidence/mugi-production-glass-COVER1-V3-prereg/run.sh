#!/bin/bash
set -euo pipefail
P=/tmp/mugi-production-glass-COVER1-V3-prereg;D=/tmp/mugi-xfx-reference-actual/B;SRC=/tmp/mugi-xfx-reference-prereg/bakery-D-xfx-OFF-reference.floorplan.json;O="$1"
test "$O" = /tmp/mugi-production-glass-COVER1-V3-actual;test ! -e "$O"
printf '%s\n' '7da1bde2536d2beb8744eaae06ea129163d552d03f1dca1e81cefc3f4d9d0800  /tmp/mugi-production-glass-COVER1-V3-prereg/runner.py' '4df11e603277c1d6ee6dae210de0a2c7c83cbbdef28eee0048b3e343db49cc0d  /tmp/mugi-production-glass-COVER1-V3-prereg/audit.py' '81dea42ac9d60eb9f14828f1e0e952682857a08bcd4ec34cd2efc510b6d3f459  /tmp/mugi-production-glass-COVER1-V3-prereg/render-prereg.json' '6376dc57a592dea2d41a906f4f589d0c8b7a6981a286d9493b433b1c2009ac51  /tmp/mugi-production-glass-COVER1-V3-prereg/candidate.py' '51ced31455f74927a1d2a4508e694c691a2a3a5cca4671f18a8d4b78445fa728  /tmp/mugi-production-glass-COVER1-V3-prereg/prereg.json' | sha256sum -c
awk '/MemAvailable/ {print; exit !($2>=4194304)}' /proc/meminfo
df -Pm /tmp | awk 'NR==2 {print; exit !($4>=150)}'
blender -b -t 1 --python-exit-code 23 --python "$P/runner.py" -- "$SRC" "$D/cg-passive.glb" "$D/passive-direct-raw.json" "$D/passive-architecture-raw.json" "$D/cg-passive-ceiling-raw.json" /tmp/mugi-xfx-scale-alternate-actual/terminal.json /tmp/mugi-xfx-reference-prereg/source-proof.json /tmp/mugi-ceiling-still-actual/receipt.json /tmp/mugi-aisle-clip-actual "$O" > "$O-render.log" 2>&1
PYTHONDONTWRITEBYTECODE=1 /opt/codex/runtimes/codex-primary-runtime/dependencies/python/bin/python "$P/audit.py" final "$O" > "$O-final.log" 2>&1
