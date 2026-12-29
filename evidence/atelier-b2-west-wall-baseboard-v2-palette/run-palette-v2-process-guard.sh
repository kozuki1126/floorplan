#!/usr/bin/env bash
set -euo pipefail
python -B - <<'PY'
from pathlib import Path as P
import hashlib,shutil
H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
assert H('/tmp/run-b2-west-wall-baseboard-palette-v2.py')=='67fbfbb19752616b395947957334932b3c203cbe051e67ad4de8a1734d96694a'
assert H('/tmp/audit-b2-west-wall-baseboard-palette-v2.py')=='9f05e37e41f80396eed108621b9c27a772e95e2760de94e0a04311365cd9a171'
assert H('/tmp/atelier-b2-west-wall-baseboard-v1-actual/receipt.json')=='d09c5bb10bb47fe50306949af74ddbf4cf9d7ed8275c02cd092ca19520cc65e6'
assert H('/tmp/atelier-b2-west-wall-baseboard-v1-actual/independent.json')=='096357ecf4b44c54b1ca278b5fdf87f03acd992664ff273e43ee41823829b0d1'
assert not P('/tmp/atelier-b2-west-wall-baseboard-palette-v2-actual').exists()
mem=int(next(x.split()[1]for x in P('/proc/meminfo').read_text().splitlines()if x.startswith('MemAvailable:')))
print('B2_PALETTE_V2_EXTERNAL_PRE_MEM_AVAILABLE_KIB',mem,flush=True)
assert mem>=4500000 and shutil.disk_usage('/tmp').free>=50*1024**2
PY
export B2_WEST_BASEBOARD_PALETTE_PERMIT=root-authorized-b2-west-baseboard-palette-v2
export B2_DIAG_LOG_SHA=be25cd0efac69e358cd96644d6509dc5e59e40a94a1427c7b0233f401b9477c9
export B2_DIAG_MARKER_SHA=d9321c304555e47a7905e9f19a0f535709a7b83645e10f6c0309263486bef6a7
blender -b -t 1 --python-exit-code 23 --python /tmp/run-b2-west-wall-baseboard-palette-v2.py -- 3020cbfb0af0886238cc9609662f36d3289cb73632c98602bdb143fca28d278c
python -B - <<'PY'
from pathlib import Path as P
import json,hashlib
O=P('/tmp/atelier-b2-west-wall-baseboard-palette-v2-actual');p=O/'receipt.json'
assert p.is_file(),'actual capture receipt absent; audit must not run'
r=json.loads(p.read_bytes());assert r['terminal']=='CAPTURED_B2_WEST_WALL_BASEBOARD_PALETTE_V2_TWO_FRESH_PENDING_INDEPENDENT'
assert r['sourceInverseExact']and r['historicalA0NotNewCapture']and r['priorV1LocalHOLD']and [x['arm']for x in r['frames']]==['B2','A1']
assert not(O/'A0.png').exists()and not(O/'A0.exr').exists(),'no fabricated A0 capture'
for x in r['frames']:
 for file,sha,size in ((x['file'],x['sha256'],x['bytes']),(x['exrFile'],x['exrSHA'],x['exrBytes'])):
  q=O/file;assert q.is_file();b=q.read_bytes();assert len(b)==size and hashlib.sha256(b).hexdigest()==sha
print('B2_PALETTE_V2_TWO_FRESH_RECEIPT_COMPLETE_ONLY',flush=True)
PY
exec python -B /tmp/audit-b2-west-wall-baseboard-palette-v2.py
