#!/bin/bash
set -eu
ROOT=/tmp/ex1-door-actual
mkdir -p "$ROOT"
for ARM in A0 B A1; do
 test ! -e "$ROOT/$ARM"
 KPA2_EX1_ACCENT_ARM=B-active EX1_D1_ARM=$ARM OPENBLAS_NUM_THREADS=1 blender -b -t 1 --python-exit-code 23 --python /tmp/E-MUGI-kitchen-front-native-design/exterior-accent/D1-entry-material-reference.py -- /tmp/KPA2-accent-v1-actual-1440/B/before.json /tmp/KPA2-accent-v1-actual-1440/B/cg-passive.glb /tmp/KPA2-accent-v1-actual-1440/compare-acquired-raw-only.json "$ROOT/$ARM" > "$ROOT/$ARM.log" 2>&1
 python -c "import json; x=json.load(open('$ROOT/$ARM/D1-receipt.json')); assert x['terminal']=='EX1_D1_ACTUAL_OPTIONAL_REFERENCE_ARM' and x['D1Arm']=='$ARM';print('$ARM',x['frame'],flush=True)"
 if [ "$ARM" = A0 ]; then
  python -c "from PIL import Image;import numpy as np;assert np.array_equal(np.asarray(Image.open('$ROOT/A0/frame-EX1.png').convert('RGB')),np.asarray(Image.open('/tmp/ex1-s2-actual/B-still/frame-EX1.png').convert('RGB'))),'historical S2 decoded A0 HOLD'"
 elif [ "$ARM" = B ]; then
  python /tmp/ex1-door-source/compare.py --early
 fi
done
python /tmp/ex1-door-source/compare.py
