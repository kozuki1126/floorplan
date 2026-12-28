#!/bin/bash
# Private dormant-only source candidate. Root resource grant only; no runtime activation.
set -euo pipefail
Q=/tmp/offline-cg-source-package-combined-placement-catalog-dormant-v3-1277
S=/tmp/combined-placement-catalog-dormant-v3-1277-stage.py
D=/tmp
P=combined-placement-catalog-dormant-v3-1277
test "$(sha256sum "$S"|cut -d' ' -f1)" = 90bf04ea4406ed03cf4f3f5f0e1e7c99da0ba3c432fee454fdff5e0291dda2e7
fresh(){ test ! -e "$1" && test ! -L "$1"; }
memory(){ awk '/MemAvailable:/{if($2<4194304)exit 1;print "memory_kB=" $2}' /proc/meminfo; }
for name in target app-tsc node-tsc docs full default-build both-build runtime-proof.json;do
 if [[ "$name" == *.json ]];then fresh "$D/$P-$name";else fresh "$D/$P-$name.log";fi
done
fresh "$Q/dist-off";fresh "$Q/dist-both-private"
python -B "$S" verify
memory
cd "$Q"
unset VITE_FLOOR_POINT_PLACEMENT_PILOT VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE
./node_modules/.bin/vitest run --maxWorkers=1 --exclude 'evidence/**' src/AppFloorPointPilot.test.tsx src/lib/floorPointPlacementIntentV1.test.ts src/components/Editor2D.test.tsx src/components/Inspector.test.tsx src/App.test.ts src/lib/fixtureAutoPlacement.test.ts src/lib/fixturePlacement.test.ts src/lib/storage.test.ts src/lib/walkthroughPlanV1.test.ts src/lib/fictionalProjectCatalog.test.ts src/components/FictionalProjectCatalogDetails.test.tsx src/lib/businessSampleLibrary.test.ts src/components/ExportPanelBusinessSamplesDisclosure.test.ts src/lib/planningReservationReference.test.ts src/lib/cgGlbExportContract.test.ts > "$D/$P-target.log" 2>&1
./node_modules/.bin/tsc --noEmit -p tsconfig.app.json > "$D/$P-app-tsc.log" 2>&1
./node_modules/.bin/tsc --noEmit -p tsconfig.node.json > "$D/$P-node-tsc.log" 2>&1
node scripts/check-doc-links.mjs > "$D/$P-docs.log" 2>&1
python -B "$S" verify
memory
./node_modules/.bin/vitest run --maxWorkers=1 --exclude 'evidence/**' > "$D/$P-full.log" 2>&1
# Count drift is a stop, even if Vitest exits0. Existing base476/4913 + four new suites/20 tests.
grep -Eq 'Test Files[[:space:]]+480 passed \(480\)' "$D/$P-full.log"
grep -Eq 'Tests[[:space:]]+4933 passed \(4933\)' "$D/$P-full.log"
python -B "$S" verify
memory
./node_modules/.bin/vite build --outDir "$Q/dist-off" > "$D/$P-default-build.log" 2>&1
# Default exact check first; separate optional two-pilot enabled build after this only.
python -B - <<'PY'
from pathlib import Path
import hashlib,json
q=Path('/tmp/offline-cg-source-package-combined-placement-catalog-dormant-v3-1277');a=Path('/tmp/offline-cg-source-package-combined-dormant-1264/dist')
def inv(root):return {p.relative_to(root).as_posix():[p.stat().st_size,hashlib.sha256(p.read_bytes()).hexdigest()]for p in root.rglob('*')if p.is_file()}
aa,off=inv(a),inv(q/'dist-off')
same=len(aa)==8 and aa['index.html']==[37367279,'3bb77d02492a727305b4173bfd42085ace94fbfa4c7ae503af0654bc9569bd3e'] and aa==off and all((a/k).read_bytes()==(q/'dist-off'/k).read_bytes()for k in aa)
r={'terminal':'COMBINED_DORMANT_FULL_AND_DEFAULT8_EXACT_ONLY'if same else 'COMBINED_DORMANT_DEFAULT_BYTES_HOLD','sourceCount':1277,'sourceSHA':'676d26217b3426fb99c1e8e075c8f45ef69f3a5609d8a8d7d63ecd6de99744dc','actualFull':[480,4933],'defaultByteExact':same,'adopted':aa,'defaultOff':off,'bothEnabledPrivate':None,'runtimeAdmission':False,'browserActual':False,'raw4Pending':True}
p=Path('/tmp/combined-placement-catalog-dormant-v3-1277-runtime-proof.json');p.write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n')
print(r['terminal']);assert same
PY
memory
# Only an isolated optional combined graph build; no published flag or feature admission.
VITE_FLOOR_POINT_PLACEMENT_PILOT=1 VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE=1 ./node_modules/.bin/vite build --outDir "$Q/dist-both-private" > "$D/$P-both-build.log" 2>&1
python -B "$S" verify
python -B - <<'PY'
from pathlib import Path
import hashlib,json
q=Path('/tmp/offline-cg-source-package-combined-placement-catalog-dormant-v3-1277')
p=Path('/tmp/combined-placement-catalog-dormant-v3-1277-runtime-proof.json');r=json.loads(p.read_bytes())
def inv(root):return {p.relative_to(root).as_posix():[p.stat().st_size,hashlib.sha256(p.read_bytes()).hexdigest()]for p in root.rglob('*')if p.is_file()}
b=inv(q/'dist-both-private');aa=r['adopted']
enabled=(q/'dist-both-private/index.html').read_text();off=(q/'dist-off/index.html').read_text()
markers=['図面で配置（試行）','data-floor-point-ghost','a856a80286ba934b400e27ede5b79500e3bd47138ad254de30087543d8f7e11c','CG資料・読み込み不可']
ok=len(b)==8 and set(b)==set(aa) and all(b[k]==aa[k]for k in aa if k!='index.html') and all(m in enabled and m not in off for m in markers)
r['bothEnabledPrivate']=b;r['combinedEnabledMarkers']=ok;r['terminal']='COMBINED_DORMANT_FULL_DEFAULT8_AND_PRIVATE_BOTH_GRAPH_PASS_ONLY'if ok else 'COMBINED_PRIVATE_BOTH_GRAPH_HOLD'
p.write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n');print(r['terminal']);assert ok
PY
