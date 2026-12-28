#!/bin/bash
# Root grant AFTER full and raw4 actual terminal. Build only private pair stage.
set -euo pipefail
D=/tmp/sar350-cold-1241-repin-source
test "$(sha256sum "$D/verify-stage.py"|cut -d' ' -f1)" = 73334b33afb5fde437a7634403bc9fe4c96591d0131234cd17d8f892925297a1
python -B "$D/verify-stage.py" /workspace/scratch/ccdb7c42ce26/sar350-cold-pure-checkout-ui-adopted1241
grep -Eq '466 passed \(466\)' /tmp/sar350-cold-pure-1241-full.log
grep -Eq '4831 passed \(4831\)' /tmp/sar350-cold-pure-1241-full.log
for arm in historical p0 active passive; do
 cmp "/tmp/offline-cg-result-pack-sar350-1241-$arm/worker/offline-diagnostic.glb" "/tmp/offline-cg-result-pack-checkout-preview-1239-$arm/worker/offline-diagnostic.glb"
 cmp "/tmp/offline-cg-result-pack-sar350-1241-$arm/worker/receipt.json" "/tmp/offline-cg-result-pack-checkout-preview-1239-$arm/worker/receipt.json"
done
BASE=/workspace/scratch/ccdb7c42ce26/sar350-cold-pure-checkout-ui-adopted1241
OUT=/workspace/scratch/ccdb7c42ce26/sar350-cold-pair-runtime-1241
PAIR=/tmp/offline-cg-source-package-sar350-1241/scripts/offline-cg
test ! -e "$OUT"
# Pure unmounted module must leave adopted checkout-preview UI1239 runtime bytes unchanged.
python -B - "$BASE" <<'PYBASE'
from pathlib import Path
import sys,hashlib
a=Path(sys.argv[1])/'dist';b=Path('/workspace/scratch/ccdb7c42ce26/checkout-preview-pair-runtime-1239/dist')
rows=lambda r:{p.relative_to(r).as_posix():p for p in r.rglob('*') if p.is_file()}
x,y=rows(a),rows(b);assert len(x)==len(y)==8 and x.keys()==y.keys() and all(x[k].read_bytes()==y[k].read_bytes() for k in x)
assert hashlib.sha256(x['index.html'].read_bytes()).hexdigest()=='22a23962d6c43a442b052fe17f8ae7c845127aa9ac5eefe469098d11b1024f97'
print('PASS pure SAR350 native runtime all8 exact to adopted checkout preview1239')
PYBASE
mkdir "$OUT"
while IFS= read -r -d '' p; do cp -a "$p" "$OUT/"; done < <(find "$BASE" -mindepth 1 -maxdepth 1 ! -name dist -print0)
test -d "$OUT/scripts/offline-cg" && test ! -L "$OUT/scripts" && test ! -L "$OUT/scripts/offline-cg"
test "$(sha256sum "$PAIR/contract.mjs"|cut -d' ' -f1)" = 531b6c1e498db1dfd55eeae784688a402f81a9840f2a4a8586f7b8229f092614
test "$(sha256sum "$PAIR/README.md"|cut -d' ' -f1)" = c883bdc395cbbd210c18fd42ef9f23109066ad1aef2cec5a11b94de822d8a293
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
print('PASS same tested SAR350 pure source and symlink layout, only exact offline pair differs')
PYPAIR
cd "$OUT"
test ! -e dist && test ! -e /tmp/sar350-cold-1241-pair-runtime-build.log && test ! -e /tmp/sar350-cold-1241-pair-runtime-proof.json
awk '/MemAvailable/{print $2;if($2<4194304)exit 1}' /proc/meminfo
./node_modules/.bin/vite build > /tmp/sar350-cold-1241-pair-runtime-build.log 2>&1
python -B "$D/verify-stage.py" /workspace/scratch/ccdb7c42ce26/sar350-cold-pure-checkout-ui-adopted1241
python -B "$D/verify-stage.py" "$OUT"
python -B - <<'PY'
import hashlib,json,pathlib,sys
a=pathlib.Path('/workspace/scratch/ccdb7c42ce26/sar350-cold-pure-checkout-ui-adopted1241/dist');b=pathlib.Path('/workspace/scratch/ccdb7c42ce26/sar350-cold-pair-runtime-1241/dist')
def rows(d):return {p.relative_to(d).as_posix():p for p in d.rglob('*') if p.is_file()}
aa,bb=rows(a),rows(b);r=[]
for k in sorted(aa.keys()|bb.keys()):
 x=aa[k].read_bytes() if k in aa else None;y=bb[k].read_bytes() if k in bb else None
 r.append({'path':k,'baselineBytes':len(x) if x is not None else None,'candidateBytes':len(y) if y is not None else None,'baselineSha256':hashlib.sha256(x).hexdigest() if x is not None else None,'candidateSha256':hashlib.sha256(y).hexdigest() if y is not None else None,'byteExact':x is not None and y is not None and x==y})
ok=len(aa)==len(bb)==8 and all(q['byteExact'] for q in r)
p={'terminal':'PASS_SAR350_REPIN_RUNTIME_ALL8_BYTE_EXACT' if ok else 'HOLD_SAR350_REPIN_RUNTIME','scope':'sar350 unmounted pure same source1241 pair-only offline contract/readme private build compare, no browser/production admission','sourceSha256':'b9e0e86429691e3dd092d1a6c3d709c022661a5d706e8851a1b056953102dcd6','files':r,'publicAdmission':False}
with open('/tmp/sar350-cold-1241-pair-runtime-proof.json','x') as f:f.write(json.dumps(p,indent=2)+'\n')
print(p['terminal']);sys.exit(0 if ok else 2)
PY
