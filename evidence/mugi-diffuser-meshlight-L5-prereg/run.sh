#!/bin/bash
set -euo pipefail
P=/tmp/mugi-diffuser-meshlight-L5-prereg;D=/tmp/mugi-xfx-reference-actual/B;SRC=/tmp/mugi-xfx-reference-prereg/bakery-D-xfx-OFF-reference.floorplan.json;O="$1"
test "$O" = /tmp/mugi-diffuser-meshlight-L5-actual;test ! -e "$O"
printf '%s\n' '0c7521fa2139127245ead306f9bfdcb3af11ffa1e1e5cf135b7d59366b0f1910  /tmp/mugi-diffuser-meshlight-L5-prereg/runner.py' '4663aff41f52896a34d3df7fceaacf57dbbd59f34c5a24553808e24ff367ba58  /tmp/mugi-diffuser-meshlight-L5-prereg/audit.py' '6c6de2213bdfaaec82d66d15da0781c24d72c5e8d1b02e314e562098f37c9b7a  /tmp/mugi-diffuser-meshlight-L5-prereg/candidate.py' '26cb9204fae89814795a0ec74273d85dd771faef310bd44c3cbd578df177e47b  /tmp/mugi-diffuser-meshlight-L5-prereg/prereg.json' 'd4845c04f9e63d04a70addedeb51dcd09a39af8787b4e5eef63f6edbdff27cba  /tmp/mugi-diffuser-meshlight-L2-prereg/diagnosis.json' | sha256sum -c
awk '/MemAvailable/ {print; exit !($2>=4194304)}' /proc/meminfo
df -Pm /tmp | awk 'NR==2 {print; exit !($4>=150)}'
blender -b -t 1 --python-exit-code 23 --python "$P/runner.py" -- "$SRC" "$D/cg-passive.glb" "$D/passive-direct-raw.json" "$D/passive-architecture-raw.json" "$D/cg-passive-ceiling-raw.json" /tmp/mugi-xfx-scale-alternate-actual/terminal.json /tmp/mugi-xfx-reference-prereg/source-proof.json /tmp/mugi-ceiling-still-actual/receipt.json /tmp/mugi-aisle-clip-actual "$O" > "$O-render.log" 2>&1
PYTHONDONTWRITEBYTECODE=1 /opt/codex/runtimes/codex-primary-runtime/dependencies/python/bin/python "$P/audit.py" final "$O" > "$O-final.log" 2>&1
