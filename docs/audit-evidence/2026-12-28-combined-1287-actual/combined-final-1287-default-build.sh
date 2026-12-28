#!/bin/bash
set -euo pipefail
Q=/tmp/offline-cg-source-package-combined-final-1287
test ! -e "$Q/dist-off"
test ! -e /tmp/combined-final-1287-default-build.log
test ! -e /tmp/combined-final-1287-default-build-proof.json
for i in $(seq 1 90); do if awk '/MemAvailable:/{exit($2<4194304)}' /proc/meminfo; then break; fi; sleep 1; done
awk '/MemAvailable:/{print;exit($2<4194304)}' /proc/meminfo
grep -Eq 'Test Files[[:space:]]+486 passed \(486\)' /tmp/combined-final-1287-full.log
grep -Eq 'Tests[[:space:]]+4967 passed \(4967\)' /tmp/combined-final-1287-full.log
cd "$Q"
python -B - <<'PY'
from pathlib import Path
import hashlib
h=lambda b:hashlib.sha256(b).hexdigest()
p=Path.cwd()
a={str(f.relative_to(p)):(f.stat().st_size,h(f.read_bytes())) for f in (p/'src').rglob('*') if f.is_file()}
assert len(a)==1287 and h(''.join(f'{k}\0{n}\0{s}\n' for k,(n,s) in sorted(a.items())).encode())=='cb5735dc4843102efa78d20a476dae45be90b6575db68f209afe230944688012'
assert h((p/'vite.config.ts').read_bytes())=='d0e2d0e8481220e5b1213c0d55b0002178d28b74154c58615a11d7fe03b4b9f6'
PY
unset VITE_FLOOR_POINT_PLACEMENT_PILOT VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE
./node_modules/.bin/vite build --outDir "$Q/dist-off" > /tmp/combined-final-1287-default-build.log 2>&1
python -B - <<'PY'
from pathlib import Path
import hashlib,json
h=lambda b:hashlib.sha256(b).hexdigest()
q=Path.cwd()
a=Path('/tmp/offline-cg-source-package-combined-placement-catalog-dormant-v3-1277/dist-off')
b=q/'dist-off'
def inv(p):return {str(f.relative_to(p)):[f.stat().st_size,h(f.read_bytes())] for f in p.rglob('*') if f.is_file()}
A=inv(a);B=inv(b)
assert len(A)==8 and A['index.html']==[37367279,'3bb77d02492a727305b4173bfd42085ace94fbfa4c7ae503af0654bc9569bd3e']
same=[k for k in A if k in B and A[k]==B[k] and (a/k).read_bytes()==(b/k).read_bytes()]
changed=sorted(k for k in A.keys()&B.keys() if k not in same)
added=sorted(B.keys()-A.keys());removed=sorted(A.keys()-B.keys())
p=(b/'index.html').read_text()
markers=['図面で配置（試行）','data-floor-point-ghost','a856a80286ba934b400e27ede5b79500e3bd47138ad254de30087543d8f7e11c','CG資料・読み込み不可']
markerA={m:m in (a/'index.html').read_text() for m in markers}
markerB={m:m in p for m in markers}
assert markerA==markerB and all(not v for v in markerB.values())
src={str(f.relative_to(q)):(f.stat().st_size,h(f.read_bytes())) for f in (q/'src').rglob('*') if f.is_file()}
assert len(src)==1287 and h(''.join(f'{k}\0{n}\0{s}\n' for k,(n,s) in sorted(src.items())).encode())=='cb5735dc4843102efa78d20a476dae45be90b6575db68f209afe230944688012'
r={'terminal':'COMBINED_1287_DEFAULT_BUILD_AND_INVENTORY_ONLY','sourceCount':1287,'sourceSHA':'cb5735dc4843102efa78d20a476dae45be90b6575db68f209afe230944688012','full':[486,4967],'defaultFlagsOff':True,'adopted1277':A,'candidate1287':B,'same':sorted(same),'changed':changed,'added':added,'removed':removed,'dormantMarkerState':markerB,'raw4Pending':True,'nativeBrowserPending':True,'runtimeAdmission':False}
Path('/tmp/combined-final-1287-default-build-proof.json').write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n')
print(json.dumps(r,ensure_ascii=False))
PY
