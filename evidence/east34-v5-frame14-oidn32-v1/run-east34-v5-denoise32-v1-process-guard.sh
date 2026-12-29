#!/usr/bin/env bash
set -euo pipefail
python -B - <<'PY'
from pathlib import Path as P
import hashlib,shutil
H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
assert H('/tmp/east34-v5-denoise32-v1-fresh-arm.py')=='94473618ce385b30b0c4edf3ccfc93478683f86b500c7a8d66a90e16fdb84c11'
assert H('/tmp/audit-east34-v5-denoise32-v1.py')=='46b16740846b3e44500a7c21bef30c479e79da7cacd92c443fdc34b1baf97169'
r=P('/workspace/scratch/ccdb7c42ce26/east34-v5-snapshot');assert not(r/'denoise32-v1').exists()
assert H(r/'materialized-scene/east34-accepted-v5.blend')=='07b935657149c55cb247a61aa0218014f8c4ccbd3c070c572bbf1bfaf33176d3'
assert H(r/'render-14/receipt.json')=='ba75cd902e037938fa7dcc9904fc4b699d709f77b1069b0c2b74629bb3cca5d6'
PY
export EAST34_DENOISE32_PERMIT=root-authorized-east34-denoise32-v1
export EAST34_ENTRY_STATIC_SHA=9d791cfb907d9266353a29b9985338c7acd9098253eff447ac9cb0c32ba37c43
export EAST34_ENTRY_V5_MATERIALIZED_SHA=12bac38291e924b733b24c256d81a00d5d41eb85f4bb0b75025f73e346ea3e89
snap=/workspace/scratch/ccdb7c42ce26/east34-v5-snapshot/materialized-scene/east34-accepted-v5.blend
cpu="$(python -B -c 'import os;print(min(os.sched_getaffinity(0)))')"
for arm in A0 B A1;do
 python -B - <<'PY'
from pathlib import Path as P
import shutil
r=P('/workspace/scratch/ccdb7c42ce26/east34-v5-snapshot');m=int(next(x.split()[1]for x in P('/proc/meminfo').read_text().splitlines()if x.startswith('MemAvailable:')))
print('EAST34_V5_DENOISE32_EXTERNAL_PRE_MEM_KIB',m,flush=True)
assert m>=4500000 and min(shutil.disk_usage('/tmp').free,shutil.disk_usage(r).free)>=300*1024**2
PY
 taskset -c "$cpu" blender -b "$snap" -t 1 --python-exit-code 23 --python /tmp/east34-v5-denoise32-v1-fresh-arm.py -- 14 "$arm"
 python -B - "$arm" <<'PY'
from pathlib import Path as P
import sys,json,hashlib
a=sys.argv[1];p=P('/workspace/scratch/ccdb7c42ce26/east34-v5-snapshot/denoise32-v1')/a;assert(p/'receipt.json').is_file()
r=json.loads((p/'receipt.json').read_bytes());assert r['terminal']=='CAPTURED_EAST34_V5_DENOISE32_V1_ARM_PENDING_INDEPENDENT'and r['arm']==a and len(r['frames'])==1
f=r['frames'][0]
for name,sha,n in ((f['file'],f['rawSHA256'],f['bytes']),(f['exrFile'],f['exrSHA256'],f['exrBytes'])):
 b=(p/name).read_bytes();assert len(b)==n and hashlib.sha256(b).hexdigest()==sha
print('EAST34_V5_DENOISE32_ARM_RECEIPT_COMPLETE_ONLY',a,flush=True)
PY
done
exec python -B /tmp/audit-east34-v5-denoise32-v1.py
