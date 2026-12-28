#!/bin/bash
set -euo pipefail
D=/tmp/east-court-PLANT3-source
case "$1" in
 probe) O=/tmp/east-court-PLANT3-studio49-probe-actual; P=() ;;
 render) O=/tmp/east-court-PLANT3-studio49-render-actual; P=(--probe-sha256 "$2"); test -f /tmp/east-court-PLANT3-studio49-probe-actual/source-preflight.json ;;
 *) exit 2 ;;
esac
test ! -e "$O"
sha256sum -c "$D/pins49.txt"
awk '/MemAvailable/ {print; exit !($2>=4194304)}' /proc/meminfo
df -Pm /tmp | awk 'NR==2 {print; exit !($4>=100)}'
blender -b -t 1 --python-exit-code 23 --python "$D/actual49.py" -- --mode "$1" --out "$O" --permit-sha256 68b4d51a9c0e89ecf6c47309fc5b11e849ad9d6bd8418fa2500a62d46b6538e7 "${P[@]}" > "$O.log" 2>&1
