#!/bin/bash
# Root grant AFTER full and raw4 actual terminal. Build only private pair stage.
set -euo pipefail
D=/tmp/export-load-compact-1235-repin-source
test "$(sha256sum "$D/verify-stage.py"|cut -d' ' -f1)" = c9002f139ea563cc1a93cb35e5d2c7c334440895665a59a1b37d3c8fdac572c5
python -B "$D/verify-stage.py" /tmp/export-load-compact-1235-s1-private
grep -Eq '463 passed \(463\)' /tmp/export-load-compact-1235-full.log
grep -Eq '4807 passed \(4807\)' /tmp/export-load-compact-1235-full.log
for arm in historical p0 active passive; do
 cmp "/tmp/offline-cg-result-pack-sample-disclosure-1235-$arm/worker/offline-diagnostic.glb" "/tmp/offline-cg-result-pack-s1-1233-$arm/worker/offline-diagnostic.glb"
 cmp "/tmp/offline-cg-result-pack-sample-disclosure-1235-$arm/worker/receipt.json" "/tmp/offline-cg-result-pack-s1-1233-$arm/worker/receipt.json"
done
BASE=/tmp/export-load-compact-1235-s1-private
OUT=/tmp/export-load-compact-1235-pair-runtime
PAIR=/tmp/offline-cg-source-package-sample-disclosure-1235/scripts/offline-cg
test ! -e "$OUT"; mkdir "$OUT"
while IFS= read -r -d '' p; do cp -a "$p" "$OUT/"; done < <(find "$BASE" -mindepth 1 -maxdepth 1 ! -name dist -print0)
test -d "$OUT/scripts/offline-cg" && test ! -L "$OUT/scripts" && test ! -L "$OUT/scripts/offline-cg"
test "$(sha256sum "$PAIR/contract.mjs"|cut -d' ' -f1)" = 9c4a12030a637abbf3b8123ae75950e401210210dc29a69c3411a4e6df61183c
test "$(sha256sum "$PAIR/README.md"|cut -d' ' -f1)" = 92bc6170ccd67b529cb120ffa12a3ca633861ddf38cddd15b99ae0d29f7eab40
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
print('PASS same tested sample disclosure source and symlink layout, only exact offline pair differs')
PYPAIR
cd "$OUT"
test ! -e dist && test ! -e /tmp/export-load-compact-1235-pair-runtime-build.log && test ! -e /tmp/export-load-compact-1235-pair-runtime-proof.json
awk '/MemAvailable/{print $2;if($2<4194304)exit 1}' /proc/meminfo
./node_modules/.bin/vite build > /tmp/export-load-compact-1235-pair-runtime-build.log 2>&1
python -B "$D/verify-stage.py" /tmp/export-load-compact-1235-s1-private
python -B "$D/verify-stage.py" "$OUT"
python -B - <<'PY'
import hashlib,json,pathlib,sys
a=pathlib.Path('/tmp/export-load-compact-1235-s1-private/dist');b=pathlib.Path('/tmp/export-load-compact-1235-pair-runtime/dist')
def rows(d):return {p.relative_to(d).as_posix():p for p in d.rglob('*') if p.is_file()}
aa,bb=rows(a),rows(b);r=[]
for k in sorted(aa.keys()|bb.keys()):
 x=aa[k].read_bytes() if k in aa else None;y=bb[k].read_bytes() if k in bb else None
 r.append({'path':k,'baselineBytes':len(x) if x is not None else None,'candidateBytes':len(y) if y is not None else None,'baselineSha256':hashlib.sha256(x).hexdigest() if x is not None else None,'candidateSha256':hashlib.sha256(y).hexdigest() if y is not None else None,'byteExact':x is not None and y is not None and x==y})
ok=len(aa)==len(bb)==8 and all(q['byteExact'] for q in r)
p={'terminal':'PASS_SAMPLE_DISCLOSURE_REPIN_RUNTIME_ALL8_BYTE_EXACT' if ok else 'HOLD_SAMPLE_DISCLOSURE_REPIN_RUNTIME','scope':'sample disclosure same source1235 pair-only offline contract/readme private build compare, no browser/production admission','sourceSha256':'964e079e5fbf4bbb2f33ccf2f495f1b37c388baf1c45ad0cb4b68452fb71db80','files':r,'publicAdmission':False}
with open('/tmp/export-load-compact-1235-pair-runtime-proof.json','x') as f:f.write(json.dumps(p,indent=2)+'\n')
print(p['terminal']);sys.exit(0 if ok else 2)
PY
