#!/bin/bash
# Root explicit grant only after phase2 three serial actuals. Isolated runtime8.
set -euo pipefail
D=/tmp/combined-storage-1255-requalification-source
BASE=/workspace/scratch/ccdb7c42ce26/view1246-combined-phase1A-inspector-fs63-1255-corrected
OUT=/workspace/scratch/ccdb7c42ce26/combined-storage-1255-pair-runtime
PAIR=/tmp/offline-cg-source-package-combined-storage-1255-phase2/scripts/offline-cg
grep -Eq '473 passed \(473\)' /tmp/view1246-combined1255-corrected-full.log
grep -Eq '4891 passed \(4891\)' /tmp/view1246-combined1255-corrected-full.log
for mode in p0 active passive;do
 grep -q SERIAL_STORAGE_CRITICAL_PIN_QUALIFIED_ONLY "/tmp/offline-cg-pack-combined-storage-1255-phase2-$mode.verify.json"
 python -B "$D/verify-phase2.py" "$mode"
done
test "$(sha256sum "$BASE/dist/index.html"|cut -d' ' -f1)" = 3bb77d02492a727305b4173bfd42085ace94fbfa4c7ae503af0654bc9569bd3e
test ! -e "$OUT"
mkdir "$OUT"
while IFS= read -r -d '' p; do cp -a "$p" "$OUT/"; done < <(find "$BASE" -mindepth 1 -maxdepth 1 ! -name dist -print0)
test -d "$OUT/scripts/offline-cg" && test ! -L "$OUT/scripts" && test ! -L "$OUT/scripts/offline-cg"
test "$(sha256sum "$PAIR/admissions.mjs"|cut -d' ' -f1)" = 2adea30137d4b97b796556469eb7cfe2e76d18017e61ede48e75a9814bd4b83f
test "$(sha256sum "$PAIR/contract.mjs"|cut -d' ' -f1)" = 4b6d7957e97b475aa330cc12f057fe070c1085d6b05873a5006f913f6cd4466d
test "$(sha256sum "$PAIR/README.md"|cut -d' ' -f1)" = 488bd38143dbf9045e343475f58cceac8e7d911ae7ef08d2847332d230ac6810
for f in admissions.mjs contract.mjs README.md;do test -f "$OUT/scripts/offline-cg/$f" && test ! -L "$OUT/scripts/offline-cg/$f";cp "$PAIR/$f" "$OUT/scripts/offline-cg/$f";done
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
   p=d/n;rel=p.relative_to(root).as_posix()
   if p.is_symlink():rows[rel]=('symlink',os.readlink(p))
   elif p.is_file():rows[rel]=('file',hashlib.sha256(p.read_bytes()).hexdigest())
 return rows
def inv(root):
 paths=sorted((p.relative_to(root).as_posix(),p) for p in (root/'src').rglob('*') if p.is_file());h=hashlib.sha256()
 for k,p in paths:
  assert not p.is_symlink();v=p.read_bytes();h.update((k+chr(0)+str(len(v))+chr(0)+hashlib.sha256(v).hexdigest()+chr(10)).encode())
 return len(paths),h.hexdigest()
left,right=scan(a),scan(b)
assert left.keys()==right.keys() and {k for k in left if left[k]!=right[k]}=={'scripts/offline-cg/contract.mjs','scripts/offline-cg/README.md','scripts/offline-cg/admissions.mjs'}
assert inv(a)==inv(b)==(1255,'f128aef2c3f0b6df2e03bab15e7899454b630177875e9ac5304a76b509d0d1eb')
assert not (b/'dist').exists()
print('PASS same full-tested combined1255 source, only exact offline critical triplet differs')
PYPAIR
cd "$OUT"
test ! -e dist && test ! -e /tmp/combined-storage-1255-pair-runtime-build.log && test ! -e /tmp/combined-storage-1255-pair-runtime-proof.json
awk '/MemAvailable/{if($2<4194304)exit 1}' /proc/meminfo
./node_modules/.bin/vite build > /tmp/combined-storage-1255-pair-runtime-build.log 2>&1
python -B "$D/verify-phase2.py" stage
python -B - <<'PY'
import hashlib,json,pathlib,sys
a=pathlib.Path('/workspace/scratch/ccdb7c42ce26/view1246-combined-phase1A-inspector-fs63-1255-corrected/dist');b=pathlib.Path('/workspace/scratch/ccdb7c42ce26/combined-storage-1255-pair-runtime/dist')
def rows(d):return {p.relative_to(d).as_posix():p for p in d.rglob('*') if p.is_file()}
aa,bb=rows(a),rows(b);r=[]
for k in sorted(aa.keys()|bb.keys()):
 x=aa[k].read_bytes() if k in aa else None;y=bb[k].read_bytes() if k in bb else None
 r.append({'path':k,'baselineBytes':len(x) if x is not None else None,'candidateBytes':len(y) if y is not None else None,'baselineSha256':hashlib.sha256(x).hexdigest() if x is not None else None,'candidateSha256':hashlib.sha256(y).hexdigest() if y is not None else None,'byteExact':x is not None and y is not None and x==y})
ok=len(aa)==len(bb)==8 and all(q['byteExact'] for q in r)
p={'terminal':'PASS_COMBINED_STORAGE_REPIN_RUNTIME_ALL8_BYTE_EXACT' if ok else 'HOLD_COMBINED_STORAGE_REPIN_RUNTIME','scope':'combined1255 identical full-tested source; phase2 critical storage triplet only; no browser or production admission','sourceSha256':'f128aef2c3f0b6df2e03bab15e7899454b630177875e9ac5304a76b509d0d1eb','files':r,'publicAdmission':False}
with open('/tmp/combined-storage-1255-pair-runtime-proof.json','x') as f:f.write(json.dumps(p,indent=2)+'\n')
print(p['terminal']);sys.exit(0 if ok else 2)
PY
