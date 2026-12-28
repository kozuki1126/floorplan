#!/usr/bin/env bash
# Root-only default-off complete test run, no browser/build.
set -euo pipefail
D=/tmp/w5-default-off-1303-full-prereg
Q=/tmp/w5-default-off-1303-private-stage
LOG=/tmp/w5-default-off-1303-full.log
PROOF=/tmp/w5-default-off-1303-full-proof.json
for f in "$LOG" "$PROOF";do test ! -e "$f" && test ! -L "$f";done
sha256sum -c "$D/pins.txt"
for i in $(seq 1 90);do if awk '/MemAvailable:/{exit($2<4194304)}' /proc/meminfo;then break;fi;sleep 1;done
awk '/MemAvailable:/{print;exit($2<4194304)}' /proc/meminfo
cd "$Q"
unset VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE VITE_FLOOR_POINT_PLACEMENT_PILOT VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE
checkSource(){ python -B - <<'PY'
from pathlib import Path
import hashlib,json
r=Path.cwd();h=lambda b:hashlib.sha256(b).hexdigest()
a={}
for f in (r/'src').rglob('*'):
 assert not f.is_symlink()
 if f.is_file():a[str(f.relative_to(r))]=(f.stat().st_size,h(f.read_bytes()))
assert len(a)==1303 and h(''.join(f'{k}\0{n}\0{s}\n'for k,(n,s)in sorted(a.items())).encode())=='05bbf436c4bd5dc25f6b8826ad19ab718eb9848661ca02f0e85e7fa1cc8696f1'
assert h((r/'vite.config.ts').read_bytes())=='0b8fc4ca9b052d16e043e15c717bfd8df955b142a812923ab1ffb59ad897d880'
assert not (r/'src/lib/planSvgCeilingOpeningTagRecovery.test.ts').exists()
PY
}
checkSource
set +e
npm test -- --maxWorkers=1 >"$LOG" 2>&1
RC=$?
set -e
checkSource
python -B - "$RC" <<'PY'
from pathlib import Path
import json,re,hashlib,sys
r=Path('/tmp/w5-default-off-1303-full.log').read_bytes();s=r.decode('utf-8',errors='replace')
f=re.findall(r'Test Files\s+(\d+) passed \((\d+)\)',s);t=re.findall(r'Tests\s+(\d+) passed \((\d+)\)',s)
g={'exit0':sys.argv[1]=='0','exactFiles':f==[('494','494')],'exactTests':t==[('5006','5006')],'sourceExactBeforeAfter':True}
p={'terminal':'PASS_W5_DEFAULT_OFF_1303_FULL_ONLY'if all(g.values())else'HOLD_W5_DEFAULT_OFF_1303_FULL','source':[1303,'05bbf436c4bd5dc25f6b8826ad19ab718eb9848661ca02f0e85e7fa1cc8696f1'],'returnCode':int(sys.argv[1]),'actualPassedCounts':{'files':f,'tests':t},'expectedCounts':[494,5006],'expectedDerivation':'1301 actual493/4992 plus exactly new 14 unit cases, former ON existing test count unchanged','logSHA':hashlib.sha256(r).hexdigest(),'gates':g,'flagsOff':True,'ceiling1302Excluded':True,'nativeRawCurrentAdmission':False,'normalZipAdmission':False,'publicBrowserAdmission':False,'runtimeAdoption':False}
Path('/tmp/w5-default-off-1303-full-proof.json').write_text(json.dumps(p,indent=2)+'\n');print(json.dumps(p));sys.exit(0 if all(g.values())else 2)
PY
