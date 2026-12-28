#!/bin/bash
# Root grant AFTER full and raw4 actual terminal. Build only private pair stage.
set -euo pipefail
D=/tmp/checkout-placement-1237-repin-source
test "$(sha256sum "$D/verify-stage.py"|cut -d' ' -f1)" = 46ba017f64142a4041901b1007ea155dbe102c43910b9935652c2a3399fe3871
python -B "$D/verify-stage.py" /workspace/scratch/ccdb7c42ce26/checkout-placement-pure-ui-adopted1237
grep -Eq '464 passed \(464\)' /tmp/checkout-placement-pure-ui-adopted1237-full.log
grep -Eq '4815 passed \(4815\)' /tmp/checkout-placement-pure-ui-adopted1237-full.log
for arm in historical p0 active passive; do
 cmp "/tmp/offline-cg-result-pack-checkout-1237-$arm/worker/offline-diagnostic.glb" "/tmp/offline-cg-result-pack-sample-disclosure-1235-$arm/worker/offline-diagnostic.glb"
 cmp "/tmp/offline-cg-result-pack-checkout-1237-$arm/worker/receipt.json" "/tmp/offline-cg-result-pack-sample-disclosure-1235-$arm/worker/receipt.json"
done
BASE=/workspace/scratch/ccdb7c42ce26/checkout-placement-pure-ui-adopted1237
OUT=/workspace/scratch/ccdb7c42ce26/checkout-placement-pair-runtime-1237
PAIR=/tmp/offline-cg-source-package-checkout-1237/scripts/offline-cg
test ! -e "$OUT"
# Pure unmounted module must leave adopted UI1235 runtime bytes unchanged.
python -B - "$BASE" <<'PYBASE'
from pathlib import Path
import sys,hashlib
a=Path(sys.argv[1])/'dist';b=Path('/tmp/export-load-compact-1235-pair-runtime/dist')
rows=lambda r:{p.relative_to(r).as_posix():p for p in r.rglob('*') if p.is_file()}
x,y=rows(a),rows(b);assert len(x)==len(y)==8 and x.keys()==y.keys() and all(x[k].read_bytes()==y[k].read_bytes() for k in x)
assert hashlib.sha256(x['index.html'].read_bytes()).hexdigest()=='a70f30f82f96540e49163b285d2a4e419f897d199de44fc037c9a444ba89910a'
print('PASS pure native checkout runtime all8 exact to adopted UI1235')
PYBASE
mkdir "$OUT"
while IFS= read -r -d '' p; do cp -a "$p" "$OUT/"; done < <(find "$BASE" -mindepth 1 -maxdepth 1 ! -name dist -print0)
test -d "$OUT/scripts/offline-cg" && test ! -L "$OUT/scripts" && test ! -L "$OUT/scripts/offline-cg"
test "$(sha256sum "$PAIR/contract.mjs"|cut -d' ' -f1)" = 16b4e381d8c3630953c86d2209254124ac18fbe73f074f160a31bfe0a8ba386f
test "$(sha256sum "$PAIR/README.md"|cut -d' ' -f1)" = 9405cf63d14e20fd466305ab5745b3d3e3a361263305066f8953f61f010bfd87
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
print('PASS same tested checkout pure source and symlink layout, only exact offline pair differs')
PYPAIR
cd "$OUT"
test ! -e dist && test ! -e /tmp/checkout-placement-1237-pair-runtime-build.log && test ! -e /tmp/checkout-placement-1237-pair-runtime-proof.json
awk '/MemAvailable/{print $2;if($2<4194304)exit 1}' /proc/meminfo
./node_modules/.bin/vite build > /tmp/checkout-placement-1237-pair-runtime-build.log 2>&1
python -B "$D/verify-stage.py" /workspace/scratch/ccdb7c42ce26/checkout-placement-pure-ui-adopted1237
python -B "$D/verify-stage.py" "$OUT"
python -B - <<'PY'
import hashlib,json,pathlib,sys
a=pathlib.Path('/workspace/scratch/ccdb7c42ce26/checkout-placement-pure-ui-adopted1237/dist');b=pathlib.Path('/workspace/scratch/ccdb7c42ce26/checkout-placement-pair-runtime-1237/dist')
def rows(d):return {p.relative_to(d).as_posix():p for p in d.rglob('*') if p.is_file()}
aa,bb=rows(a),rows(b);r=[]
for k in sorted(aa.keys()|bb.keys()):
 x=aa[k].read_bytes() if k in aa else None;y=bb[k].read_bytes() if k in bb else None
 r.append({'path':k,'baselineBytes':len(x) if x is not None else None,'candidateBytes':len(y) if y is not None else None,'baselineSha256':hashlib.sha256(x).hexdigest() if x is not None else None,'candidateSha256':hashlib.sha256(y).hexdigest() if y is not None else None,'byteExact':x is not None and y is not None and x==y})
ok=len(aa)==len(bb)==8 and all(q['byteExact'] for q in r)
p={'terminal':'PASS_CHECKOUT_REPIN_RUNTIME_ALL8_BYTE_EXACT' if ok else 'HOLD_CHECKOUT_REPIN_RUNTIME','scope':'checkout same source1237 pure pair-only offline contract/readme private build compare, no browser/production admission','sourceSha256':'65a1f559313b14474f65a171112055b88098c7fc4e258926b1be9a41dcdb1574','files':r,'publicAdmission':False}
with open('/tmp/checkout-placement-1237-pair-runtime-proof.json','x') as f:f.write(json.dumps(p,indent=2)+'\n')
print(p['terminal']);sys.exit(0 if ok else 2)
PY
