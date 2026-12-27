#!/bin/bash
set -euo pipefail
P=/tmp/mugi-diffuser-meshlight-L4-prereg;D=/tmp/mugi-xfx-reference-actual/B;SRC=/tmp/mugi-xfx-reference-prereg/bakery-D-xfx-OFF-reference.floorplan.json;O="$1"
test "$O" = /tmp/mugi-diffuser-meshlight-L4-actual;test ! -e "$O"
printf '%s\n' '8e983635289a1fd710c601b59d0874894cc937b64f02acafa2f6b63562e0660e  /tmp/mugi-diffuser-meshlight-L4-prereg/runner.py' 'b127c08d1fe81cdb9fe0b4e09aff37457e221ded694cd5b05188e9d8ee6c45ac  /tmp/mugi-diffuser-meshlight-L4-prereg/audit.py' 'ca961f5e2a7a83e444b54732b7005f3e5c46104b90dc64cbed7fe8c8a5add822  /tmp/mugi-diffuser-meshlight-L4-prereg/candidate.py' 'ec76043f65785f3b690038e511e046eedcf067c272021a524da622f9f6069c40  /tmp/mugi-diffuser-meshlight-L4-prereg/prereg.json' 'd4845c04f9e63d04a70addedeb51dcd09a39af8787b4e5eef63f6edbdff27cba  /tmp/mugi-diffuser-meshlight-L2-prereg/diagnosis.json' | sha256sum -c
awk '/MemAvailable/ {print; exit !($2>=4194304)}' /proc/meminfo
df -Pm /tmp | awk 'NR==2 {print; exit !($4>=150)}'
blender -b -t 1 --python-exit-code 23 --python "$P/runner.py" -- "$SRC" "$D/cg-passive.glb" "$D/passive-direct-raw.json" "$D/passive-architecture-raw.json" "$D/cg-passive-ceiling-raw.json" /tmp/mugi-xfx-scale-alternate-actual/terminal.json /tmp/mugi-xfx-reference-prereg/source-proof.json /tmp/mugi-ceiling-still-actual/receipt.json /tmp/mugi-aisle-clip-actual "$O" > "$O-render.log" 2>&1
PYTHONDONTWRITEBYTECODE=1 /opt/codex/runtimes/codex-primary-runtime/dependencies/python/bin/python "$P/audit.py" final "$O" > "$O-final.log" 2>&1
