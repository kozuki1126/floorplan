#!/bin/bash
set -euo pipefail
P=/tmp/mugi-production-glass-COVER1-V2-prereg;D=/tmp/mugi-xfx-reference-actual/B;SRC=/tmp/mugi-xfx-reference-prereg/bakery-D-xfx-OFF-reference.floorplan.json;O="$1"
test "$O" = /tmp/mugi-production-glass-COVER1-V2-actual;test ! -e "$O"
printf '%s\n' '80ce0644d31ee793ff1ae69d49bc4a94a3d8fb3ede70caf72a9207fc3fd85d5b  /tmp/mugi-production-glass-COVER1-V2-prereg/runner.py' '5f8af82366d2844e3c18cacad506a85d17f459d3d97c7b621f6b4b1510281660  /tmp/mugi-production-glass-COVER1-V2-prereg/audit.py' 'f27c8e332e8f5d2f9ab3d9dc5d66f0f881d726b3fd46dfb96a01e98604bf8ce2  /tmp/mugi-production-glass-COVER1-V2-prereg/render-prereg.json' '6376dc57a592dea2d41a906f4f589d0c8b7a6981a286d9493b433b1c2009ac51  /tmp/mugi-production-glass-COVER1-V2-prereg/candidate.py' '51ced31455f74927a1d2a4508e694c691a2a3a5cca4671f18a8d4b78445fa728  /tmp/mugi-production-glass-COVER1-V2-prereg/prereg.json' | sha256sum -c
awk '/MemAvailable/ {print; exit !($2>=4194304)}' /proc/meminfo
df -Pm /tmp | awk 'NR==2 {print; exit !($4>=150)}'
blender -b -t 1 --python-exit-code 23 --python "$P/runner.py" -- "$SRC" "$D/cg-passive.glb" "$D/passive-direct-raw.json" "$D/passive-architecture-raw.json" "$D/cg-passive-ceiling-raw.json" /tmp/mugi-xfx-scale-alternate-actual/terminal.json /tmp/mugi-xfx-reference-prereg/source-proof.json /tmp/mugi-ceiling-still-actual/receipt.json /tmp/mugi-aisle-clip-actual "$O" > "$O-render.log" 2>&1
PYTHONDONTWRITEBYTECODE=1 /opt/codex/runtimes/codex-primary-runtime/dependencies/python/bin/python "$P/audit.py" final "$O" > "$O-final.log" 2>&1
