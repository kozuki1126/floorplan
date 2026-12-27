#!/bin/bash
set -euo pipefail
R="$(dirname "$(realpath "$0")")";O="$1";test ! -e "$O";mkdir -p "$O"
E=/tmp/cafe-E-checkout-source/studio-W900/lighting-control.py
P=/tmp/cafe-E-checkout-source/cafe-E-v1-checkout-only.floorplan.json
G=/tmp/cg-passive-ceiling-MUGI-v2-actual/B/cg-passive.glb
RAW=/tmp/cafe-E-checkout-actual-W900/B/cg-direct-raw.json
PIN=/tmp/E-grain64-prereg/E-grain-historical-pin.json
for arm in A0 B A1;do m=PASSIVE_ENERGY_A;test "$arm" != B || m=PASSIVE_ENERGY_B
 blender -b -t 1 --python-exit-code 23 --python "$R/capture.py" -- "$m" "$E" "$P" "$G" "$RAW" "$PIN" "$O/$arm" >"$O/$arm.log" 2>&1
 if test "$arm" = A0;then python - "$O/A0" <<'PY'
from PIL import Image
import numpy as np,sys,pathlib
p=pathlib.Path(sys.argv[1]);a=np.asarray(Image.open('/tmp/passive-E24-guide-actual/CAPTURE/frame-000001.png').convert('RGB'));b=np.asarray(Image.open(p/'frame-000001.png').convert('RGB'));assert np.array_equal(a,b),'historical passive E24 A0 RGB exact HOLD';print('FRESH_PASSIVE_A0_EXACT_RGB')
PY
 fi
done
python "$R/compare.py" "$O"
