#!/bin/bash
# Explicit root grant only AFTER raw4 terminal & renderer free. No source root changes.
set -euo pipefail
BASE=/workspace/scratch/ccdb7c42ce26/kz-optional-shelf-ui-candidate-1233
OUT=/workspace/scratch/ccdb7c42ce26/kz-offline-repin-proof-ui-1233
PAIR=/tmp/offline-cg-source-package-kz-ui-1233/scripts/offline-cg
LOG=/tmp/offline-cg-runtime-repin-kz-ui-build.log
PROOF=/tmp/offline-cg-runtime-repin-kz-ui-dist-proof.json
test "$(awk '/MemAvailable:/{print $2}' /proc/meminfo)" -ge 4194304
test ! -e "$OUT" && test ! -e "$LOG" && test ! -e "$PROOF"
test "$(sha256sum "$BASE/dist/index.html"|cut -d' ' -f1)" = a3cdd7669109604d2f504c963cb0ba34228697d66e70cd047bd5fdebdd91160e
test "$(sha256sum "$PAIR/contract.mjs"|cut -d' ' -f1)" = dea24a15b49ea2fee65bbf48b45b72088b3a7f7e6162152578bccf5ac7aa2f48
test "$(sha256sum "$PAIR/README.md"|cut -d' ' -f1)" = ffc833626e48b23a9cbb4359ef12b77cd49bbf023837736520daea12ccf1b613
mkdir "$OUT"
while IFS= read -r -d '' p; do cp -a "$p" "$OUT/"; done < <(find "$BASE" -mindepth 1 -maxdepth 1 ! -name dist -print0)
# Only normal developer-script pair changes. No symlink destination writes.
test -d "$OUT/scripts/offline-cg" && test ! -L "$OUT/scripts" && test ! -L "$OUT/scripts/offline-cg"
test -f "$OUT/scripts/offline-cg/contract.mjs" && test ! -L "$OUT/scripts/offline-cg/contract.mjs"
test -f "$OUT/scripts/offline-cg/README.md" && test ! -L "$OUT/scripts/offline-cg/README.md"
cp "$PAIR/contract.mjs" "$PAIR/README.md" "$OUT/scripts/offline-cg/"
python - "$BASE" "$OUT" <<'PY'
import os,sys,hashlib
from pathlib import Path
a,b=map(Path,sys.argv[1:])
def inv(root):
 h=hashlib.sha256(); rows=[]
 for d,dirs,files in os.walk(root/'src',followlinks=True):
  for n in files:
   p=Path(d)/n; raw=p.read_bytes(); rows.append((p.relative_to(root).as_posix(),len(raw),hashlib.sha256(raw).hexdigest()))
 for p,size,sha in sorted(rows): h.update(f'{p}\0{size}\0{sha}\n'.encode())
 return len(rows),h.hexdigest()
expected=(1233,'e3c37cad922905c6b702534ae9aa75913926fe485d7d41009c7b974b08cba356')
assert inv(a)==inv(b)==expected
# Identical layout links, plus exact copied files before build; only pair differs.
def scan(root):
 rows={}
 for dp,dirs,files in os.walk(root,followlinks=False):
  d=Path(dp)
  if d==root: dirs[:]=[n for n in dirs if n!='dist']
  for n in dirs+files:
   p=d/n; rel=p.relative_to(root).as_posix()
   if p.is_symlink(): rows[rel]=('symlink',os.readlink(p))
   elif p.is_file(): rows[rel]=('file',hashlib.sha256(p.read_bytes()).hexdigest())
 return rows
left,right=scan(a),scan(b)
assert left.keys()==right.keys()
assert {k for k in left if left[k]!=right[k]}=={'scripts/offline-cg/contract.mjs','scripts/offline-cg/README.md'}
assert not (b/'dist').exists()
print('Exact source1233 and symlink-layout pair-only comparison PASS')
PY
test "$(awk '/MemAvailable:/{print $2}' /proc/meminfo)" -ge 4194304
cd "$OUT"
./node_modules/.bin/vite build > "$LOG" 2>&1
python - "$BASE" "$OUT" "$PROOF" <<'PY'
import hashlib,json,sys,os
from pathlib import Path
base,out,proof=map(Path,sys.argv[1:])
def rows(r):
 return {p.relative_to(r/'dist').as_posix():p for p in (r/'dist').rglob('*') if p.is_file()}
a,b=rows(base),rows(out); names=sorted(a.keys()|b.keys()); result=[]
for n in names:
 x=a[n].read_bytes() if n in a else None;y=b[n].read_bytes() if n in b else None
 result.append({'path':n,'baselineBytes':len(x) if x is not None else None,'candidateBytes':len(y) if y is not None else None,'baselineSha256':hashlib.sha256(x).hexdigest() if x is not None else None,'candidateSha256':hashlib.sha256(y).hexdigest() if y is not None else None,'byteExact':x is not None and y is not None and x==y})
ok=len(a)==len(b)==8 and all(r['byteExact'] for r in result) and next(r['baselineSha256'] for r in result if r['path']=='index.html')=='a3cdd7669109604d2f504c963cb0ba34228697d66e70cd047bd5fdebdd91160e'
report={'terminal':'PASS_KZ_UI_REPIN_RUNTIME_ALL8_BYTE_EXACT' if ok else 'HOLD_KZ_UI_REPIN_RUNTIME','scope':'exact candidate native1233 vs fresh same-symlink-layout pair-only offline developer contract/readme; no browser or production admission','baseline':str(base),'candidate':str(out),'sourceFiles':1233,'sourceSha256':'e3c37cad922905c6b702534ae9aa75913926fe485d7d41009c7b974b08cba356','files':result,'browserVerified':False}
with proof.open('x') as f: f.write(json.dumps(report,indent=2)+'\n')
print(report['terminal'])
sys.exit(0 if ok else 2)
PY
