#!/bin/bash
set -euo pipefail
P=/tmp/mugi-diffuser-hybrid-H1-prereg;D=/tmp/mugi-xfx-reference-actual/B;SRC=/tmp/mugi-xfx-reference-prereg/bakery-D-xfx-OFF-reference.floorplan.json;O="$1"
test "$O" = /tmp/mugi-diffuser-hybrid-H1-actual;test ! -e "$O"
printf '%s\n' '91908716679090a13e8636170386dcc11c5599c62854941cb049bd873e2d61ba  /tmp/mugi-diffuser-hybrid-H1-prereg/runner.py' '31894184b9af8b513276d56abded2d9d3baf2fc7486c6e2076e9d0a19d223089  /tmp/mugi-diffuser-hybrid-H1-prereg/audit.py' '11b55913331b1e9ba3d92d4a05f710b2270192b3a939f7de17ef9439cdefdc9c  /tmp/mugi-diffuser-hybrid-H1-prereg/candidate.py' 'f4068cfce6d72f175919196783dc63b2c34601914bb7355ee5690558b89d253e  /tmp/mugi-diffuser-hybrid-H1-prereg/prereg.json' 'd4845c04f9e63d04a70addedeb51dcd09a39af8787b4e5eef63f6edbdff27cba  /tmp/mugi-diffuser-meshlight-L2-prereg/diagnosis.json' | sha256sum -c
awk '/MemAvailable/ {print; exit !($2>=4194304)}' /proc/meminfo
df -Pm /tmp | awk 'NR==2 {print; exit !($4>=150)}'
blender -b -t 1 --python-exit-code 23 --python "$P/runner.py" -- "$SRC" "$D/cg-passive.glb" "$D/passive-direct-raw.json" "$D/passive-architecture-raw.json" "$D/cg-passive-ceiling-raw.json" /tmp/mugi-xfx-scale-alternate-actual/terminal.json /tmp/mugi-xfx-reference-prereg/source-proof.json /tmp/mugi-ceiling-still-actual/receipt.json /tmp/mugi-aisle-clip-actual "$O" > "$O-render.log" 2>&1
PYTHONDONTWRITEBYTECODE=1 /opt/codex/runtimes/codex-primary-runtime/dependencies/python/bin/python "$P/audit.py" final "$O" > "$O-final.log" 2>&1
