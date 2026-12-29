#!/usr/bin/env bash
set -euo pipefail
export EAST34_EXTERNAL_OIDN32_PERMIT=root-authorized-east34-external-oidn32-v1
export EAST34_ENTRY_STATIC_SHA=9d791cfb907d9266353a29b9985338c7acd9098253eff447ac9cb0c32ba37c43
export EAST34_ENTRY_V5_MATERIALIZED_SHA=12bac38291e924b733b24c256d81a00d5d41eb85f4bb0b75025f73e346ea3e89
r=/workspace/scratch/ccdb7c42ce26/east34-v5-snapshot
snap="$r/materialized-scene/east34-accepted-v5.blend"
cd /tmp
sha256sum -c <<'EOF'
3e430c6aa4455458df43e04137c40501b09f4e5956c81adc76e447efb4e5269e  east34-external-oidn32-v1-fresh.py
bebead9844d464fdf7e3da10f3ea2448c39553d2109bad4e7ba7077bec5b9946  east34-external-oidn32-v1-filter.py
2d15dd45bf3a0391d46d82ece8f5512b3fbc32136692f728bb4d8d7bbde7d5ab  east34-external-oidn32-v1-display.py
511c3474ae4cc6a1ecc67038697c299fc8bce6085e12ad9536bf51d00d927735  east34-external-oidn32-v1-audit.py
EOF
test ! -e "$r/external-oidn32-v1"
cpu="$(python -B -c 'import os;print(min(os.sched_getaffinity(0)))')"
gate() {
 python -B -c 'from pathlib import Path as P;import shutil;m=int(next(x.split()[1]for x in P("/proc/meminfo").read_text().splitlines()if x.startswith("MemAvailable:")));print("EAST34_EXTERNAL_OIDN32_MEM_KIB",m,flush=True);assert m>=4500000 and min(shutil.disk_usage("/tmp").free,shutil.disk_usage("/workspace/scratch/ccdb7c42ce26/east34-v5-snapshot").free)>=300*1024**2'
}
gate
taskset -c "$cpu" blender -b "$snap" -t 1 --python-exit-code 23 --python /tmp/east34-external-oidn32-v1-fresh.py -- 14 A0
python -B -c 'import json;from pathlib import Path as P;p=P("/workspace/scratch/ccdb7c42ce26/east34-v5-snapshot/external-oidn32-v1/A0");r=json.loads((p/"receipt.json").read_bytes());assert r["terminal"]=="CAPTURED_EAST34_V5_EXTERNAL_OIDN32_V1_ARM_PENDING_INDEPENDENT" and len(r["frames"])==1'
gate
taskset -c "$cpu" python -B /tmp/east34-external-oidn32-v1-filter.py
gate
taskset -c "$cpu" blender -b "$snap" -t 1 --python-exit-code 23 --python /tmp/east34-external-oidn32-v1-display.py -- root-authorized-east34-external-oidn32-v1
gate
exec taskset -c "$cpu" python -B /tmp/east34-external-oidn32-v1-audit.py
