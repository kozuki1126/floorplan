#!/bin/bash
# Root grant AFTER full and raw4 actual terminal. Build only private pair stage.
set -euo pipefail
D=/tmp/sar350-preview-1244-repin-source
test "$(sha256sum "$D/verify-stage.py"|cut -d' ' -f1)" = a2e30268125684cc1e40c84dc95f8dbefa2c326ee2c2d79a3cdebe17b89b0265
python -B "$D/verify-stage.py" /workspace/scratch/ccdb7c42ce26/sar350-preview-ui-drawing-adopted1244
grep -Eq '468 passed \(468\)' /tmp/sar350-preview-ui-1244-full.log
grep -Eq '4843 passed \(4843\)' /tmp/sar350-preview-ui-1244-full.log
for arm in historical p0 active passive; do
 cmp "/tmp/offline-cg-result-pack-sar350-preview-1244-$arm/worker/offline-diagnostic.glb" "/tmp/offline-cg-result-pack-dense-schedule-1242-$arm/worker/offline-diagnostic.glb"
 cmp "/tmp/offline-cg-result-pack-sar350-preview-1244-$arm/worker/receipt.json" "/tmp/offline-cg-result-pack-dense-schedule-1242-$arm/worker/receipt.json"
done
BASE=/workspace/scratch/ccdb7c42ce26/sar350-preview-ui-drawing-adopted1244
OUT=/workspace/scratch/ccdb7c42ce26/sar350-preview-pair-runtime-1244
PAIR=/tmp/offline-cg-source-package-sar350-preview-1244/scripts/offline-cg
test ! -e "$OUT"
# SAR350 preview intentionally changes runtime; compare only exact tested source and same-layout pair.
test -f "$BASE/dist/index.html"
mkdir "$OUT"
while IFS= read -r -d '' p; do cp -a "$p" "$OUT/"; done < <(find "$BASE" -mindepth 1 -maxdepth 1 ! -name dist -print0)
test -d "$OUT/scripts/offline-cg" && test ! -L "$OUT/scripts" && test ! -L "$OUT/scripts/offline-cg"
test "$(sha256sum "$PAIR/contract.mjs"|cut -d' ' -f1)" = 39fb31005206220e9ecaa91ce09f870694066c2c7111ca464fd6b9fb0e837b57
test "$(sha256sum "$PAIR/README.md"|cut -d' ' -f1)" = ac2e1ff7aecae28b8ae99a4950b347c6200046d7970809345e0c7e47e73af6e7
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
print('PASS same tested SAR350 preview source and symlink layout, only exact offline pair differs')
PYPAIR
cd "$OUT"
test ! -e dist && test ! -e /tmp/sar350-preview-1244-pair-runtime-build.log && test ! -e /tmp/sar350-preview-1244-pair-runtime-proof.json
awk '/MemAvailable/{print $2;if($2<4194304)exit 1}' /proc/meminfo
./node_modules/.bin/vite build > /tmp/sar350-preview-1244-pair-runtime-build.log 2>&1
python -B "$D/verify-stage.py" /workspace/scratch/ccdb7c42ce26/sar350-preview-ui-drawing-adopted1244
python -B "$D/verify-stage.py" "$OUT"
python -B - <<'PY'
import hashlib,json,pathlib,sys
a=pathlib.Path('/workspace/scratch/ccdb7c42ce26/sar350-preview-ui-drawing-adopted1244/dist');b=pathlib.Path('/workspace/scratch/ccdb7c42ce26/sar350-preview-pair-runtime-1244/dist')
def rows(d):return {p.relative_to(d).as_posix():p for p in d.rglob('*') if p.is_file()}
aa,bb=rows(a),rows(b);r=[]
for k in sorted(aa.keys()|bb.keys()):
 x=aa[k].read_bytes() if k in aa else None;y=bb[k].read_bytes() if k in bb else None
 r.append({'path':k,'baselineBytes':len(x) if x is not None else None,'candidateBytes':len(y) if y is not None else None,'baselineSha256':hashlib.sha256(x).hexdigest() if x is not None else None,'candidateSha256':hashlib.sha256(y).hexdigest() if y is not None else None,'byteExact':x is not None and y is not None and x==y})
ok=len(aa)==len(bb)==8 and all(q['byteExact'] for q in r)
p={'terminal':'PASS_SAR350_PREVIEW_REPIN_RUNTIME_ALL8_BYTE_EXACT' if ok else 'HOLD_SAR350_PREVIEW_REPIN_RUNTIME','scope':'SAR350 preview same source1244 pair-only offline contract/readme private build compare, no browser/production admission','sourceSha256':'b701a32b68e8829090d2ee0cf613f89c01bb05d6bc2f0fee18a4a4546dde22a2','files':r,'publicAdmission':False}
with open('/tmp/sar350-preview-1244-pair-runtime-proof.json','x') as f:f.write(json.dumps(p,indent=2)+'\n')
print(p['terminal']);sys.exit(0 if ok else 2)
PY
