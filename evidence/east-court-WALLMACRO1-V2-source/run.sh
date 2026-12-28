#!/bin/bash
set -euo pipefail
D=/tmp/east-court-WALLMACRO1-V2-source
case "$1" in
 probe) O=/tmp/east-court-WALLMACRO1-V2-probe-actual; P=() ;;
 render) O=/tmp/east-court-WALLMACRO1-V2-render-actual; P=(--mask-sha "$2" --binding-sha "$3"); test -f /tmp/east-court-WALLMACRO1-V2-probe-actual/source-mask-receipt.json ;;
 *) exit 2 ;;
esac
test ! -e "$O"
sha256sum -c "$D/actual-pins.txt"
awk '/MemAvailable/ {print; exit !($2>=4194304)}' /proc/meminfo
df -Pm /tmp | awk 'NR==2 {print; exit !($4>=100)}'
blender -b -t 1 --python-exit-code 23 --python "$D/actual.py" -- --mode "$1" --out "$O" --anchor-receipt /tmp/east-court-light-anchors-v1.json --expected-anchor-sha f24281933b0e34011be9e88fd9eba1f74fb3c834babc3edf6e7a214ae09cb2d1 --permit "$D/permit.json" --expected-permit-sha ef9ebd90be9472e697bcec778e51a70b5622890345b9e41a66a6d4f13f300873 "${P[@]}" > "$O.log" 2>&1
