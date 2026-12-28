#!/bin/bash
# Root grant AFTER full and raw4 actual terminal. Build only private pair stage.
set -euo pipefail
D=/tmp/view-saved-glb-1246-repin-source
test "$(sha256sum "$D/verify-stage.py"|cut -d' ' -f1)" = 5960c744e47afbcc8b04ff147a4f95dcf8bd897760d5f26ecc90ca21d2675bd2
python -B "$D/verify-stage.py" /workspace/scratch/ccdb7c42ce26/view-saved-glb-group-sar-ui-candidate-1246
grep -Eq '469 passed \(469\)' /tmp/view-saved-glb-group-sar-ui-1246-full.log
grep -Eq '4854 passed \(4854\)' /tmp/view-saved-glb-group-sar-ui-1246-full.log
for arm in historical p0 active passive; do
 cmp "/tmp/offline-cg-result-pack-view-saved-glb-1246-$arm/worker/offline-diagnostic.glb" "/tmp/offline-cg-result-pack-sar350-preview-1244-$arm/worker/offline-diagnostic.glb"
 cmp "/tmp/offline-cg-result-pack-view-saved-glb-1246-$arm/worker/receipt.json" "/tmp/offline-cg-result-pack-sar350-preview-1244-$arm/worker/receipt.json"
done
BASE=/workspace/scratch/ccdb7c42ce26/view-saved-glb-group-sar-ui-candidate-1246
OUT=/workspace/scratch/ccdb7c42ce26/view-saved-glb-pair-runtime-1246
PAIR=/tmp/offline-cg-source-package-view-saved-glb-1246/scripts/offline-cg
test ! -e "$OUT"
# View saved GLB group intentionally changes runtime; compare only exact tested source and same-layout pair.
test -f "$BASE/dist/index.html"
mkdir "$OUT"
while IFS= read -r -d '' p; do cp -a "$p" "$OUT/"; done < <(find "$BASE" -mindepth 1 -maxdepth 1 ! -name dist -print0)
test -d "$OUT/scripts/offline-cg" && test ! -L "$OUT/scripts" && test ! -L "$OUT/scripts/offline-cg"
test "$(sha256sum "$PAIR/contract.mjs"|cut -d' ' -f1)" = d84938a60b1140d0da782770668591158d2a02af29814d7e431cbd7684c84141
test "$(sha256sum "$PAIR/README.md"|cut -d' ' -f1)" = 3f05ada3bd4304c6a9b0f1f8d74dfb26a7c692fe93c72b633a4c89402e9edc15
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
print('PASS same tested View saved GLB group source and symlink layout, only exact offline pair differs')
PYPAIR
cd "$OUT"
test ! -e dist && test ! -e /tmp/view-saved-glb-1246-pair-runtime-build.log && test ! -e /tmp/view-saved-glb-1246-pair-runtime-proof.json
awk '/MemAvailable/{print $2;if($2<4194304)exit 1}' /proc/meminfo
./node_modules/.bin/vite build > /tmp/view-saved-glb-1246-pair-runtime-build.log 2>&1
python -B "$D/verify-stage.py" /workspace/scratch/ccdb7c42ce26/view-saved-glb-group-sar-ui-candidate-1246
python -B "$D/verify-stage.py" "$OUT"
python -B - <<'PY'
import hashlib,json,pathlib,sys
a=pathlib.Path('/workspace/scratch/ccdb7c42ce26/view-saved-glb-group-sar-ui-candidate-1246/dist');b=pathlib.Path('/workspace/scratch/ccdb7c42ce26/view-saved-glb-pair-runtime-1246/dist')
def rows(d):return {p.relative_to(d).as_posix():p for p in d.rglob('*') if p.is_file()}
aa,bb=rows(a),rows(b);r=[]
for k in sorted(aa.keys()|bb.keys()):
 x=aa[k].read_bytes() if k in aa else None;y=bb[k].read_bytes() if k in bb else None
 r.append({'path':k,'baselineBytes':len(x) if x is not None else None,'candidateBytes':len(y) if y is not None else None,'baselineSha256':hashlib.sha256(x).hexdigest() if x is not None else None,'candidateSha256':hashlib.sha256(y).hexdigest() if y is not None else None,'byteExact':x is not None and y is not None and x==y})
ok=len(aa)==len(bb)==8 and all(q['byteExact'] for q in r)
p={'terminal':'PASS_VIEW_SAVED_GLB_REPIN_RUNTIME_ALL8_BYTE_EXACT' if ok else 'HOLD_VIEW_SAVED_GLB_REPIN_RUNTIME','scope':'View saved GLB group same source1246 pair-only offline contract/readme private build compare, no browser/production admission','sourceSha256':'ab84a7273a5b8ab6354532a3bf6ef8faebf175bb61a0af5241925e3f7a07bc01','files':r,'publicAdmission':False}
with open('/tmp/view-saved-glb-1246-pair-runtime-proof.json','x') as f:f.write(json.dumps(p,indent=2)+'\n')
print(p['terminal']);sys.exit(0 if ok else 2)
PY
