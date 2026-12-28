#!/bin/bash
set -euo pipefail
for i in $(seq 1 240); do
 if grep -Eq '^XFX3_CINEMATIC264_THREE_REPRESENTATIVE_STILLS_CAPTURED_ONLY$|^HOLD_XFX3_CINEMATIC264_STILL_RENDER_OR_CAPTURE$' /tmp/cafe-xfx3-cinematic264-representative-stills-actual.log 2>/dev/null && [ "$(awk '/MemAvailable/{print $2}' /proc/meminfo)" -ge 4194304 ]; then break; fi
 sleep 5; if [ "$i" = 240 ]; then echo HOLD_CINEMATIC_OR_RESOURCE; exit 2; fi
done
sleep 3
bash /tmp/kz-ui-1233-repin-source/raw-gate.sh
