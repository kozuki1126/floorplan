#!/bin/bash
# Root grant AFTER full and raw4 actual terminal. Build only private pair stage.
set -euo pipefail
D=/tmp/dense-schedule-1242-repin-source
test "$(sha256sum "$D/verify-stage.py"|cut -d' ' -f1)" = 202d64e92287b600c6aea10e92f9bbae53ae32ed1411ee43ba88b3b4ccf1829c
python -B "$D/verify-stage.py" /workspace/scratch/ccdb7c42ce26/plan-svg-dense-schedule-candidate-1242
grep -Eq '467 passed \(467\)' /tmp/plan-svg-dense-1242-full.log
grep -Eq '4836 passed \(4836\)' /tmp/plan-svg-dense-1242-full.log
for arm in historical p0 active passive; do
 cmp "/tmp/offline-cg-result-pack-dense-schedule-1242-$arm/worker/offline-diagnostic.glb" "/tmp/offline-cg-result-pack-sar350-1241-$arm/worker/offline-diagnostic.glb"
 cmp "/tmp/offline-cg-result-pack-dense-schedule-1242-$arm/worker/receipt.json" "/tmp/offline-cg-result-pack-sar350-1241-$arm/worker/receipt.json"
done
BASE=/workspace/scratch/ccdb7c42ce26/plan-svg-dense-schedule-candidate-1242
OUT=/workspace/scratch/ccdb7c42ce26/dense-schedule-pair-runtime-1242
PAIR=/tmp/offline-cg-source-package-dense-schedule-1242/scripts/offline-cg
test ! -e "$OUT"
# Drawing output intentionally changes runtime; compare only exact tested source and same-layout pair.
test -f "$BASE/dist/index.html"
mkdir "$OUT"
while IFS= read -r -d '' p; do cp -a "$p" "$OUT/"; done < <(find "$BASE" -mindepth 1 -maxdepth 1 ! -name dist -print0)
test -d "$OUT/scripts/offline-cg" && test ! -L "$OUT/scripts" && test ! -L "$OUT/scripts/offline-cg"
test "$(sha256sum "$PAIR/contract.mjs"|cut -d' ' -f1)" = ef152dcd6641d2a1e5f752899378dc12c5949ec92e42382f9584523b877d4dce
test "$(sha256sum "$PAIR/README.md"|cut -d' ' -f1)" = 69b1d2f09746ec0ae554130f7782e7c0f98b0877e5fc305eec5c45f8cac85705
for f in contract.mjs README.md; do test -f "$OUT/scripts/offline-cg/$f" && test ! -L "$OUT/scripts/offline-cg/$f"; cp "$PAIR/$f" "$OUT/scripts/offline-cg/$f"; done
python -B - "$BASE" "$OUT" <<'PYPAIR'
import os,sys,hashlib
from pathlib import Path
a,b=map(Path,sys.argv[1:])
def scan(root):
 rows={}
 for dp,ds,fs in os.walk(root,followlinks=False):
  d=Path(dp)
  if d==root:ds[:]=[n for n in ds if n!='dist']
  for n in ds+fs:
   p=d/n; rel=p.relative_to(root).as_posix()
   if p.is_symlink():rows[rel]=('symlink',os.readlink(p))
   elif p.is_file():rows[rel]=('file',hashlib.sha256(p.read_bytes()).hexdigest())
 return rows
left,right=scan(a),scan(b)
assert left.keys()==right.keys() and {k for k in left if left[k]!=right[k]}=={'scripts/offline-cg/contract.mjs','scripts/offline-cg/README.md'}
assert not (b/'dist').exists()
print('PASS same tested dense schedule source and symlink layout, only exact offline pair differs')
PYPAIR
cd "$OUT"
test ! -e dist && test ! -e /tmp/dense-schedule-1242-pair-runtime-build.log && test ! -e /tmp/dense-schedule-1242-pair-runtime-proof.json
awk '/MemAvailable/{print $2;if($2<4194304)exit 1}' /proc/meminfo
./node_modules/.bin/vite build > /tmp/dense-schedule-1242-pair-runtime-build.log 2>&1
python -B "$D/verify-stage.py" /workspace/scratch/ccdb7c42ce26/plan-svg-dense-schedule-candidate-1242
python -B "$D/verify-stage.py" "$OUT"
python -B - <<'PY'
import hashlib,json,pathlib,sys
a=pathlib.Path('/workspace/scratch/ccdb7c42ce26/plan-svg-dense-schedule-candidate-1242/dist');b=pathlib.Path('/workspace/scratch/ccdb7c42ce26/dense-schedule-pair-runtime-1242/dist')
def rows(d):return {p.relative_to(d).as_posix():p for p in d.rglob('*') if p.is_file()}
aa,bb=rows(a),rows(b);r=[]
for k in sorted(aa.keys()|bb.keys()):
 x=aa[k].read_bytes() if k in aa else None;y=bb[k].read_bytes() if k in bb else None
 r.append({'path':k,'baselineBytes':len(x) if x is not None else None,'candidateBytes':len(y) if y is not None else None,'baselineSha256':hashlib.sha256(x).hexdigest() if x is not None else None,'candidateSha256':hashlib.sha256(y).hexdigest() if y is not None else None,'byteExact':x is not None and y is not None and x==y})
ok=len(aa)==len(bb)==8 and all(q['byteExact'] for q in r)
p={'terminal':'PASS_DENSE_SCHEDULE_REPIN_RUNTIME_ALL8_BYTE_EXACT' if ok else 'HOLD_DENSE_SCHEDULE_REPIN_RUNTIME','scope':'dense schedule same source1242 pair-only offline contract/readme private build compare, no browser/production admission','sourceSha256':'28c9463654056c085318c6dd892144c0e16e12dbfe476c752fe1d7b79c7dedc6','files':r,'publicAdmission':False}
with open('/tmp/dense-schedule-1242-pair-runtime-proof.json','x') as f:f.write(json.dumps(p,indent=2)+'\n')
print(p['terminal']);sys.exit(0 if ok else 2)
PY
