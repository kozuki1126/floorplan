#!/bin/bash
set -euo pipefail
R="$(dirname "$(realpath "$0")")";O="$1";test ! -e "$O";mkdir -p "$O"
D=/tmp/ef1-C
for arm in A0 B A1;do m=neutral-reference;test "$arm" != B || m=D50-illustrative
 blender -b -t 1 --python-exit-code 23 --python "$R/lighting-control.py" -- "$D/C-input.json" "$D/cg-include.glb" "$D/cg-direct-raw.json" "$O/$arm" stills 1 1 proposed "$m" >"$O/$arm.log" 2>&1
 if test "$arm" = A0;then python - "$O/A0" <<'PY'
from PIL import Image
import numpy as np,sys,pathlib
p=pathlib.Path(sys.argv[1]);a=np.asarray(Image.open('/tmp/ef1-E24-visual-actual/frame-000001.png').convert('RGB'));b=np.asarray(Image.open(p/'frame-000001.png').convert('RGB'));assert np.array_equal(a,b),'historical E-F1 A0 RGB exact HOLD';print('FRESH_EF1_A0_EXACT_RGB')
PY
 fi
done
python "$R/compare.py" "$O"
