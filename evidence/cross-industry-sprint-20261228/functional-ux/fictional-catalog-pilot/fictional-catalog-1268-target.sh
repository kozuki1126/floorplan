#!/bin/bash
# Run only after root resource grant. No deployment or activation.
set -euo pipefail
Q=/tmp/offline-cg-source-package-fictional-catalog-1268
S=/tmp/fictional-catalog-1268-stage.py
D=/tmp
test -d "$Q" && test -f "$S"
test "$(sha256sum "$S"|cut -d' ' -f1)" = 3bf5a23fda655d1744daed0a38ba961d546e90fd0c9ccd078a76539cdd14712c
memory(){ awk '/MemAvailable:/{if($2<4194304)exit 1;print "memory_kB=" $2}' /proc/meminfo; }
fresh(){ test ! -e "$1" && test ! -L "$1"; }
for f in target app-tsc node-tsc docs default-build enabled-build; do fresh "$D/fictional-catalog-1268-$f.log"; done
for d in "$Q/dist-off" "$Q/dist-enabled";do fresh "$d";done
python -B "$S" verify
memory
cd "$Q"
# Feature is off unless explicitly stubbed inside the new isolated enabled SSR test.
env -u VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE timeout 300s ./node_modules/.bin/vitest run src/lib/fictionalProjectCatalog.test.ts src/components/FictionalProjectCatalogDetails.test.tsx src/lib/businessSampleLibrary.test.ts src/components/ExportPanelBusinessSamplesDisclosure.test.ts src/lib/storage.test.ts src/App.test.ts src/lib/planningReservationReference.test.ts src/lib/cgGlbExportContract.test.ts --maxWorkers=1 --exclude 'evidence/**' > "$D/fictional-catalog-1268-target.log" 2>&1
env -u VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE timeout 120s ./node_modules/.bin/tsc --noEmit -p tsconfig.app.json > "$D/fictional-catalog-1268-app-tsc.log" 2>&1
env -u VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE timeout 120s ./node_modules/.bin/tsc --noEmit -p tsconfig.node.json > "$D/fictional-catalog-1268-node-tsc.log" 2>&1
node scripts/check-doc-links.mjs > "$D/fictional-catalog-1268-docs.log" 2>&1
python -B "$S" verify
memory
# Separate private build dirs; no replacement of adopted runtime. OFF equality measured rather than assumed.
env -u VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE timeout 120s ./node_modules/.bin/vite build --outDir "$Q/dist-off" > "$D/fictional-catalog-1268-default-build.log" 2>&1
memory
VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE=1 timeout 120s ./node_modules/.bin/vite build --outDir "$Q/dist-enabled" > "$D/fictional-catalog-1268-enabled-build.log" 2>&1
python -B "$S" verify
# Neither build is admitted. Compare all bytes and record presence separately, no browser claims.
python -B - <<'PY'
from pathlib import Path
import hashlib,json
q=Path('/tmp/offline-cg-source-package-fictional-catalog-1268')
a=Path('/tmp/offline-cg-source-package-combined-dormant-1264/dist')
def inv(root):return {p.relative_to(root).as_posix():{'bytes':p.stat().st_size,'sha256':hashlib.sha256(p.read_bytes()).hexdigest()}for p in root.rglob('*')if p.is_file()}
aa,off,on=inv(a),inv(q/'dist-off'),inv(q/'dist-enabled')
assert len(aa)==8 and aa['index.html']['sha256']=='3bb77d02492a727305b4173bfd42085ace94fbfa4c7ae503af0654bc9569bd3e'
assert len(off)==8 and len(on)==8
same=aa==off and all((a/k).read_bytes()==(q/'dist-off'/k).read_bytes()for k in aa)
r={'terminal':'PRIVATE_CATALOG_BUILDS_ONLY_DEFAULT_BYTE_EXACT'if same else 'PRIVATE_CATALOG_BUILDS_ONLY_DEFAULT_BYTES_DIFFER_HOLD','sourceCount':1268,'sourceSHA':'b4f5076e6382496b145c31363fbd9c2ae8c4924eb8931d375778f405cb021619','ordinaryDefaultByteExact':same,'adopted':aa,'defaultOff':off,'enabledPrivate':on,'publicAdmission':False,'actualBrowser':False,'nativeSampleAdmissionAfterBrowser':False}
p=Path('/tmp/fictional-catalog-1268-runtime-proof.json')
with p.open('x')as f:json.dump(r,f,ensure_ascii=False,indent=2);f.write('\n')
print(r['terminal'])
PY
