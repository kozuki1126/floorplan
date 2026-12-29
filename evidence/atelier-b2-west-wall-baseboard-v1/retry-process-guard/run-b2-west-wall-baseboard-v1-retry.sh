#!/usr/bin/env bash
# Source-only process exit and receipt guard for unchanged B2 west wall baseboard V1.
set -euo pipefail
python -B - <<'PY'
from pathlib import Path as P
import hashlib,shutil
H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
assert H('/tmp/run-b2-west-wall-baseboard-v1.py')=='14218ef75761a6a15c6e85ee5f4522620e6c6888fb198ed9766c058b78cbc032'
assert H('/tmp/audit-b2-west-wall-baseboard-v1.py')=='6457355fe5f6ebbd5cf17f3ffc6684957952a183c747658d53ea0e3609fe75fb'
assert H('/tmp/b2-west-wall-baseboard-v1-root.log')=='07e8a151a7d65713c84b75f78d2058d4b63d98f728a61cd8800b8ac1af09f26b'
assert not P('/tmp/atelier-b2-west-wall-baseboard-v1-actual').exists()
mem=int(next(x.split()[1]for x in P('/proc/meminfo').read_text().splitlines()if x.startswith('MemAvailable:')))
print('B2_BASEBOARD_EXTERNAL_PRE_MEM_AVAILABLE_KIB',mem,flush=True)
assert mem>=4500000 and shutil.disk_usage('/tmp').free>=50*1024**2
PY
export B2_WEST_BASEBOARD_PERMIT=root-authorized-b2-west-baseboard-v1
export B2_DIAG_LOG_SHA=be25cd0efac69e358cd96644d6509dc5e59e40a94a1427c7b0233f401b9477c9
export B2_DIAG_MARKER_SHA=d9321c304555e47a7905e9f19a0f535709a7b83645e10f6c0309263486bef6a7
# Blender's default exit may be 0 after uncaught Python failure; this flag makes it fail closed.
blender -b -t 1 --python-exit-code 23 --python /tmp/run-b2-west-wall-baseboard-v1.py -- 3020cbfb0af0886238cc9609662f36d3289cb73632c98602bdb143fca28d278c
python -B - <<'PY'
from pathlib import Path as P
import json,hashlib
O=P('/tmp/atelier-b2-west-wall-baseboard-v1-actual');p=O/'receipt.json'
assert p.is_file(),'actual capture receipt absent; audit must not run'
r=json.loads(p.read_bytes())
assert r['terminal']=='CAPTURED_B2_WEST_WALL_BASEBOARD_V1_ABA_PENDING_INDEPENDENT','actual capture terminal HOLD or incomplete; audit must not run'
assert [x['arm'] for x in r['frames']]==['A0','B','A1'] and r['sourceInverseExact']
for x in r['frames']:
 for file,sha,size in ((x['file'],x['sha256'],x['bytes']),(x['exrFile'],x['exrSHA'],x['exrBytes'])):
  q=O/file; assert q.is_file()
  b=q.read_bytes();assert len(b)==size and hashlib.sha256(b).hexdigest()==sha
print('B2_BASEBOARD_CAPTURE_RECEIPT_COMPLETE_ONLY',flush=True)
PY
exec python -B /tmp/audit-b2-west-wall-baseboard-v1.py
