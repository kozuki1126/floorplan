#!/bin/bash
set -euo pipefail
D=/tmp/east-court-WALLMACRO1-source
case "$1" in
 probe) O=/tmp/east-court-WALLMACRO1-probe-actual; P=() ;;
 render) O=/tmp/east-court-WALLMACRO1-render-actual; P=(--mask-sha "$2" --binding-sha "$3"); test -f /tmp/east-court-WALLMACRO1-probe-actual/source-mask-receipt.json ;;
 *) exit 2 ;;
esac
test ! -e "$O"
sha256sum -c "$D/actual-pins.txt"
awk '/MemAvailable/ {print; exit !($2>=4194304)}' /proc/meminfo
df -Pm /tmp | awk 'NR==2 {print; exit !($4>=100)}'
blender -b -t 1 --python-exit-code 23 --python "$D/actual.py" -- --mode "$1" --out "$O" --anchor-receipt /tmp/east-court-light-anchors-v1.json --expected-anchor-sha f24281933b0e34011be9e88fd9eba1f74fb3c834babc3edf6e7a214ae09cb2d1 --permit "$D/permit.json" --expected-permit-sha 57120dc3d311ed0b98f2a96604f6b5f1383e57ef85bb2671dec752b6786c2c55 "${P[@]}" > "$O.log" 2>&1
