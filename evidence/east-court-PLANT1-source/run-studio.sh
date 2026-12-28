#!/bin/bash
set -euo pipefail
D=/tmp/east-court-PLANT1-source
case "$1" in
 probe) O=/tmp/east-court-PLANT1-studio-probe-actual; P=() ;;
 render) O=/tmp/east-court-PLANT1-studio-render-actual; P=(--probe-sha256 "$2"); test -f /tmp/east-court-PLANT1-studio-probe-actual/studio-preflight.json ;;
 *) exit 2 ;;
esac
test ! -e "$O"
sha256sum -c "$D/studio-pins.txt"
awk '/MemAvailable/ {print; exit !($2>=4194304)}' /proc/meminfo
df -Pm /tmp | awk 'NR==2 {print; exit !($4>=100)}'
blender -b -t 1 --python-exit-code 23 --python "$D/studio.py" -- --mode "$1" --out "$O" --permit-sha256 ff89e4699ef5e5fe6bff18928c8d7243f73c97637f646b84d2725a51c1ca7926 "${P[@]}" > "$O.log" 2>&1
