#!/bin/bash
set -euo pipefail
BASE=/tmp/cg-passive-ceiling-MUGI-v2-source
P=/tmp/kpa2-facade-accent-v1-source
DEST=${1:?usage: stage-from-passive.sh /tmp/new-private-stage}
[[ "$DEST" == /tmp/* && ! -e "$DEST" ]]
[[ "$(df -m /tmp | awk 'NR==2{print $4}')" -ge 80 ]]
python - "$BASE" "$P/source-manifest.json" <<'PY'
import pathlib,sys,json,hashlib
r=pathlib.Path(sys.argv[1]);m=json.load(open(sys.argv[2]));h=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
source={str(p.relative_to(r)):h(p) for p in (r/'src').rglob('*')if p.is_file()};assert len(source)==m['baseSourceCount'] and hashlib.sha256(json.dumps(source,sort_keys=True,separators=(',',':')).encode()).hexdigest()==m['baseSourceSHA']
assert all(source.get(x['path'])==x['beforeSHA']for x in m['paths'])
assert h(pathlib.Path(sys.argv[2]).parent/'accent-tint-authority-v1.patch')==m['patchSHA']
PY
mkdir "$DEST"
cp -a --reflink=auto "$BASE/src" "$DEST/src"
for x in package.json package-lock.json index.html tsconfig.app.json tsconfig.json tsconfig.node.json vite.config.ts; do cp -a "$BASE/$x" "$DEST/$x"; done
for x in node_modules assets public scripts docs evidence; do ln -s "$(readlink -f "$BASE/$x")" "$DEST/$x"; done
# No dist, no root checkout, no browser or build. Candidate patch writes private files only.
(cd "$DEST" && git apply --check "$P/accent-tint-authority-v1.patch" && git apply "$P/accent-tint-authority-v1.patch")
python - "$BASE" "$DEST" "$P/source-manifest.json" <<'PY'
import pathlib,sys,json,hashlib
base,dest=map(pathlib.Path,sys.argv[1:3]);m=json.load(open(sys.argv[3]));h=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
def inv(r,groups):
 sources={str(p.relative_to(r)):h(p)for group in groups.split('/')for p in(r/group).rglob('*')if p.is_file()};return sources,(len(sources),hashlib.sha256(json.dumps(sources,sort_keys=True,separators=(',',':')).encode()).hexdigest())
old,oldpin=inv(base,'src');new,newpin=inv(dest,'src');assert oldpin==(m['baseSourceCount'],m['baseSourceSHA']) and newpin==(m['candidateSourceCount'],m['candidateSourceSHA']);assert {k for k in old.keys()|new.keys()if old.get(k)!=new.get(k)}=={row['path']for row in m['paths']};assert all(old.get(row['path'])==row['beforeSHA']and new.get(row['path'])==row['afterSHA']for row in m['paths'])
assert inv(base,'assets/public/scripts')[1]==inv(dest,'assets/public/scripts')[1]==(318,'7f054abdbcabb0e3f5ac7cb02081b0e17832f07088fea8a8676c894384c2b168')
assert not(dest/'dist').exists();print(json.dumps({'terminal':'STAGED_EXACT_SOURCE_ONLY','base':oldpin,'candidate':newpin,'pathsChanged':len(m['paths']),'noDist':True,'rootUnchanged':True}))
PY
