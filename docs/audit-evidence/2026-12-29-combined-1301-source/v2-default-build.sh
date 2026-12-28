#!/usr/bin/env bash
# Root-only CPU1 default build; no pilot/browser/CG admission.
set -euo pipefail
Q=/tmp/offline-cg-source-package-w5-normal-asset-cause-rotation-1301-v2
O=/tmp/combined1301-v2-dist-off
LOG=/tmp/combined1301-v2-default-build.log
PROOF=/tmp/combined1301-v2-default-build-proof.json
for p in "$O" "$LOG" "$PROOF"; do test ! -e "$p" && test ! -L "$p"; done
for i in $(seq 1 90); do if awk '/MemAvailable:/{exit($2<4194304)}' /proc/meminfo; then break; fi; sleep 1; done
awk '/MemAvailable:/{print;exit($2<4194304)}' /proc/meminfo
grep -Eq 'Test Files[[:space:]]+493 passed \(493\)' "$Q-full.log"
grep -Eq 'Tests[[:space:]]+4992 passed \(4992\)' "$Q-full.log"
cd "$Q"
checkSource(){ python -B - <<'PY'
from pathlib import Path
import hashlib
p=Path.cwd();h=lambda b:hashlib.sha256(b).hexdigest()
a={}
for f in (p/'src').rglob('*'):
 assert not f.is_symlink()
 if f.is_file():a[str(f.relative_to(p))]=(f.stat().st_size,h(f.read_bytes()))
assert len(a)==1301 and h(''.join(f'{k}\0{n}\0{s}\n' for k,(n,s) in sorted(a.items())).encode())=='3bdccea7ab5f42be2289300792fad5726a568e1ddb16d0507cc4fc8cec73983c'
assert h((p/'vite.config.ts').read_bytes())=='d0e2d0e8481220e5b1213c0d55b0002178d28b74154c58615a11d7fe03b4b9f6'
assert h((p/'src/components/NoodlePlanningComparisonPanel.test.tsx').read_bytes())=='6fb9d4d379ebf33d4f5de3bc8e2691280a48f4e2752e161f6bf7dd85f1d410fc'
PY
}
checkSource
unset VITE_FLOOR_POINT_PLACEMENT_PILOT VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE
CPU=$(awk '/Cpus_allowed_list:/{print $2}' /proc/self/status | cut -d, -f1 | cut -d- -f1)
test -n "$CPU";echo "CPU1=$CPU default flags unset; isolated output=$O"
taskset -c "$CPU" ./node_modules/.bin/vite build --outDir "$O" > "$LOG" 2>&1
checkSource
python -B - <<'PY'
from pathlib import Path
import hashlib,json
h=lambda b:hashlib.sha256(b).hexdigest()
prev=Path('/tmp/combined-final-1287-default-build-proof.json')
assert h(prev.read_bytes())=='464a17394f5802141cc43eeb8168d8b0c1609a45154b76eff9b3842c83970314'
actual=json.loads(prev.read_bytes());assert actual['terminal']=='COMBINED_1287_DEFAULT_BUILD_AND_INVENTORY_ONLY' and actual['sourceCount']==1287 and actual['full']==[486,4967]
a=Path('/workspace/scratch/ccdb7c42ce26/retained-inactive-dist/combined-final-1287-dist-off')
b=Path('/tmp/combined1301-v2-dist-off')
def inv(p):return {str(f.relative_to(p)):[f.stat().st_size,h(f.read_bytes())]for f in p.rglob('*')if f.is_file()}
A=inv(a);B=inv(b);assert A==actual['candidate1287'] and len(A)==len(B)==8 and set(A)==set(B)
same=sorted(k for k in A if A[k]==B[k]and(a/k).read_bytes()==(b/k).read_bytes());changed=sorted(set(A)-set(same))
assert len(same)==7 and changed==['index.html'],('default static inventory mismatch',same,changed)
markers=list(actual['dormantMarkerState'])
old=(a/'index.html').read_text();new=(b/'index.html').read_text();ma={m:m in old for m in markers};mb={m:m in new for m in markers}
assert ma==mb==actual['dormantMarkerState'] and not any(mb.values())
r={'terminal':'COMBINED_1301_V2_DEFAULT_BUILD_AND_INVENTORY_ONLY','sourceCount':1301,'sourceSHA':'3bdccea7ab5f42be2289300792fad5726a568e1ddb16d0507cc4fc8cec73983c','full':[493,4992],'defaultFlagsOff':True,'buildLogSHA':h(Path('/tmp/combined1301-v2-default-build.log').read_bytes()),'previous1287ProofSHA':h(prev.read_bytes()),'adopted1287':A,'candidate1301V2':B,'same':same,'changed':changed,'added':[],'removed':[],'indexDeltaBytes':B['index.html'][0]-A['index.html'][0],'dormantMarkerState':mb,'raw4Pending':True,'nativeBrowserPending':True,'runtimeAdmission':False}
Path('/tmp/combined1301-v2-default-build-proof.json').write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n')
print(json.dumps(r,ensure_ascii=False))
PY
