#!/bin/bash
# Root grant AFTER full and raw4 actual terminal. Build only private pair stage.
set -euo pipefail
D=/tmp/checkout-preview-1239-repin-source
test "$(sha256sum "$D/verify-stage.py"|cut -d' ' -f1)" = 6f5a48474f9c8fea06657e0cc43bb01d691e1ec10979375f1fa5d3d9160ee2ed
python -B "$D/verify-stage.py" /workspace/scratch/ccdb7c42ce26/checkout-preview-ui-pure-adopted1239
grep -Eq '465 passed \(465\)' /tmp/checkout-preview-ui-1239-full.log
grep -Eq '4821 passed \(4821\)' /tmp/checkout-preview-ui-1239-full.log
for arm in historical p0 active passive; do
 cmp "/tmp/offline-cg-result-pack-checkout-preview-1239-$arm/worker/offline-diagnostic.glb" "/tmp/offline-cg-result-pack-checkout-1237-$arm/worker/offline-diagnostic.glb"
 cmp "/tmp/offline-cg-result-pack-checkout-preview-1239-$arm/worker/receipt.json" "/tmp/offline-cg-result-pack-checkout-1237-$arm/worker/receipt.json"
done
BASE=/workspace/scratch/ccdb7c42ce26/checkout-preview-ui-pure-adopted1239
OUT=/workspace/scratch/ccdb7c42ce26/checkout-preview-pair-runtime-1239
PAIR=/tmp/offline-cg-source-package-checkout-preview-1239/scripts/offline-cg
test ! -e "$OUT"
# This UI changes runtime intentionally; compare only exact tested candidate source and same-layout pair.
test -f "$BASE/dist/index.html"
mkdir "$OUT"
while IFS= read -r -d '' p; do cp -a "$p" "$OUT/"; done < <(find "$BASE" -mindepth 1 -maxdepth 1 ! -name dist -print0)
test -d "$OUT/scripts/offline-cg" && test ! -L "$OUT/scripts" && test ! -L "$OUT/scripts/offline-cg"
test "$(sha256sum "$PAIR/contract.mjs"|cut -d' ' -f1)" = 8f6f3cbbcccf8de43c7714215f497f0d3419388e18d60c5c9abcfda78b46a2ba
test "$(sha256sum "$PAIR/README.md"|cut -d' ' -f1)" = 9b27b3b46e720854f5c4d25debbc653110f5e40ccf3dc744ed5144620dc3707c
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
print('PASS same tested checkout preview source and symlink layout, only exact offline pair differs')
PYPAIR
cd "$OUT"
test ! -e dist && test ! -e /tmp/checkout-preview-1239-pair-runtime-build.log && test ! -e /tmp/checkout-preview-1239-pair-runtime-proof.json
awk '/MemAvailable/{print $2;if($2<4194304)exit 1}' /proc/meminfo
./node_modules/.bin/vite build > /tmp/checkout-preview-1239-pair-runtime-build.log 2>&1
python -B "$D/verify-stage.py" /workspace/scratch/ccdb7c42ce26/checkout-preview-ui-pure-adopted1239
python -B "$D/verify-stage.py" "$OUT"
python -B - <<'PY'
import hashlib,json,pathlib,sys
a=pathlib.Path('/workspace/scratch/ccdb7c42ce26/checkout-preview-ui-pure-adopted1239/dist');b=pathlib.Path('/workspace/scratch/ccdb7c42ce26/checkout-preview-pair-runtime-1239/dist')
def rows(d):return {p.relative_to(d).as_posix():p for p in d.rglob('*') if p.is_file()}
aa,bb=rows(a),rows(b);r=[]
for k in sorted(aa.keys()|bb.keys()):
 x=aa[k].read_bytes() if k in aa else None;y=bb[k].read_bytes() if k in bb else None
 r.append({'path':k,'baselineBytes':len(x) if x is not None else None,'candidateBytes':len(y) if y is not None else None,'baselineSha256':hashlib.sha256(x).hexdigest() if x is not None else None,'candidateSha256':hashlib.sha256(y).hexdigest() if y is not None else None,'byteExact':x is not None and y is not None and x==y})
ok=len(aa)==len(bb)==8 and all(q['byteExact'] for q in r)
p={'terminal':'PASS_CHECKOUT_PREVIEW_REPIN_RUNTIME_ALL8_BYTE_EXACT' if ok else 'HOLD_CHECKOUT_PREVIEW_REPIN_RUNTIME','scope':'checkout preview same source1239 pair-only offline contract/readme private build compare, no browser/production admission','sourceSha256':'996b4dfe8b387a7dfa0e547921a94d4bb11dd5401893fa6b3bf1ff2e2671bd34','files':r,'publicAdmission':False}
with open('/tmp/checkout-preview-1239-pair-runtime-proof.json','x') as f:f.write(json.dumps(p,indent=2)+'\n')
print(p['terminal']);sys.exit(0 if ok else 2)
PY
