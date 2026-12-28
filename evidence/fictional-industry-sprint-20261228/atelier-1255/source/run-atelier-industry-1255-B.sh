#!/bin/bash
# Root grant only; B current exact source; fresh output, no app mutation.
set -euo pipefail
ROOT=/tmp/offline-cg-source-atelier-industry-1255
OUT=/tmp/atelier-offline-raw-industry-b-1255
NATIVE=/workspace/scratch/ccdb7c42ce26/floorplan-recovered-repo/evidence/fictional-retail-tenant-convenience-20261227/atelier-v2.floorplan.json
PRIOR=/tmp/atelier-offline-raw-authority-b
test ! -e "$OUT" && test ! -e /tmp/atelier-offline-raw-industry-b-1255.log
test "$(sha256sum "$ROOT/scripts/offline-cg/atelierAuthorityArm.worker.ts" | cut -d' ' -f1)" = e98bf4ef16e5e1a662d74e9bb8581c216ddc621130217ef5e37600649303ad47
test "$(sha256sum "$ROOT/scripts/offline-cg/vitest.atelier-authority.config.ts" | cut -d' ' -f1)" = 83ade504be19e190d4674d61240ee54177644b9c2272f13175b0da2aedd31c0c
test "$(sha256sum "$ROOT/scripts/offline-cg/contract.mjs" | cut -d' ' -f1)" = 4b6d7957e97b475aa330cc12f057fe070c1085d6b05873a5006f913f6cd4466d
awk '/MemAvailable/{print $2;if($2<4194304)exit 1}' /proc/meminfo
cd "$ROOT"
FP_ATELIER_OUT="$OUT" FP_ATELIER_NATIVE="$NATIVE" FP_ATELIER_ARM=B FP_ATELIER_PRIOR_IMAGE_RECEIPT=/tmp/atelier-import-image-probe-v2/receipt.json ./node_modules/.bin/vitest run --config scripts/offline-cg/vitest.atelier-authority.config.ts --maxWorkers=1 > /tmp/atelier-offline-raw-industry-b-1255.log 2>&1
cmp "$OUT/offline-diagnostic.glb" "$PRIOR/offline-diagnostic.glb"
python -B - <<'PY'
import pathlib,hashlib,json
P=pathlib.Path;old=P('/tmp/atelier-offline-raw-authority-b');new=P('/tmp/atelier-offline-raw-industry-b-1255')
H=lambda b:hashlib.sha256(b).hexdigest()
a=(old/'receipt.json').read_bytes();b=(new/'receipt.json').read_bytes()
x=b'"files": 1226,\n    "sha256": "2cd36c503253f9c972d6848dde36e335e0e14e2eb15e246f3b52ebd73663dae0"'
y=b'"files": 1255,\n    "sha256": "f128aef2c3f0b6df2e03bab15e7899454b630177875e9ac5304a76b509d0d1eb"'
assert H(a)=='c70960efd966a27e56f86a990a2e5f336d8105cad99349bdad400d7e1cd18a8c' and a.count(x)==1
assert b==a.replace(x,y) and H(b)=='7be0bd06baff584ed6a16c9de91ca638757b4d10d54e6e9deaec488369c960f2'
g=(new/'offline-diagnostic.glb').read_bytes();assert H(g)=='c07742095ba1539a58b85712ef97e92606bb48203386c43e628712ff3eccc22b'
r=json.loads(b);assert r['terminal']=='OFFLINE_ATELIER_AUTHORED_REFERENCE_ARM_PASS_ONLY' and r['sourceInventory']=={'files':1255,'sha256':'f128aef2c3f0b6df2e03bab15e7899454b630177875e9ac5304a76b509d0d1eb','algorithm':'sorted-src-path-NUL-size-NUL-sha256-LF-v1'}
out={'terminal':'ATELIER_1255_B_ONLY_RAW_EXACT_REQUALIFICATION_PASS','glbSha256':H(g),'glbBytes':len(g),'priorReceiptSha256':H(a),'currentReceiptSha256':H(b),'onlyReceiptDifference':'sourceInventory files+sha256 exactly one literal substitution','sourceInventory':r['sourceInventory'],'fixtureCount':13,'assets':8,'rendererAdmission':False,'nativeAppAdmission':False,'videoAdmission':False,'newFiveArmTriad':False}
with open('/tmp/atelier-industry-1255-B-raw-requalification.json','x') as f:f.write(json.dumps(out,indent=2)+'\n')
print(out['terminal'])
PY
