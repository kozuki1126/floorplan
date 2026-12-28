#!/usr/bin/env bash
set -euo pipefail
S=/tmp/scene-memory-source-v1
G=/tmp/localmart-fos6-raw-v1/B
P=/tmp/localmart-fos6-camera-v1
N=/tmp/localmart-fos6-variant-v1.floorplan.json
D=/tmp/fos6-image-alias-v1
waitmem(){ for i in $(seq 1 18); do if awk '/MemAvailable/ {exit !($2>=4194304)}' /proc/meminfo; then break; fi; sleep 5; done; awk '/MemAvailable/ {print;exit !($2>=4194304)}' /proc/meminfo; }
# Continuation only: original pre-arm resource HOLD preserved; derivative/static proof already actual and exact. No render/process outputs allowed.
sha256sum -c <<'PIN'
25c08ccc25fea87812fafbed58757ec962f9f3d1426fafd3f09ca0835283b2bb  /tmp/run-fos6-memory-v1.sh
deb20026cf8746ecbe40922c01d26c540d1668e5d2aa03f44463461092a97e94  /tmp/fos6-memory-v1-driver.log
e0e6c771c985589e845892a1890be1322af66cb3f22c5751eedb506c5800232d  /tmp/localmart-fos6-raw-v1/B/offline-diagnostic.glb
b79bdf6698b9c20052a3a232de98795c233a36116c156bb6e74824f8081e8822  /tmp/fos6-image-alias-v1/B-private-import-plan.json
8e63e772ca3a40cb08bfff430b764d6a48dbdd9c09e77175fc8e5d6c21f73748  /tmp/fos6-image-alias-v1/alias-build.json
d8c043184e088f373738c5615ba04ae167c5a281bc4dbe1145967d5cbe39360c  /tmp/fos6-image-alias-v1/alias-independent.json
3e54001211a2c0619f4c8a7239581e9a116f186cfb05dff602ba5e2d1367a125  /tmp/fos6-image-alias-v1/private-import-only-image-alias.glb
PIN
python - <<'PY'
import json,pathlib as P
d=P.Path('/tmp/fos6-image-alias-v1')
a=json.loads((d/'alias-independent.json').read_text());b=json.loads((d/'alias-build.json').read_text());p=json.loads((d/'B-private-import-plan.json').read_text());o=json.loads(P.Path('/tmp/localmart-fos6-camera-v1/B-plan.json').read_text())
assert a['terminal']=='PRIVATE_IMAGE_ALIAS_EXACT_IMPORT_DERIVATIVE_PASS_ONLY' and a['binaryChunkByteExact'] and a['fullOtherJsonStructuralExact'] and a['allTextureIndicesSamplerTransformAndSourcePngBytesExact'] and a['allSourceRoleSetsExact'] and a['physicalTriangles']==99710 and a['geometryRestoredCount']==0 and a['canonicalImageCount']==16
assert a['rawSourceSha256']==b['rawSourceSha256']==o['source']['glbSha256'] and a['derivativeSha256']==b['derivativeSha256']==p['source']['privateImport']['derivativeSha256']
assert p['source'].pop('privateImport')['auditReceiptSha256']=='d8c043184e088f373738c5615ba04ae167c5a281bc4dbe1145967d5cbe39360c' and p==o
for arm in ('A0','B','A1'):
 for stem in ('fos6-memory-proc-','fos6-memory-render-'):
  assert not P.Path('/tmp/'+stem+arm).exists()
assert not P.Path('/tmp/fos6-memory-audit-v1.json').exists()
print('EXACT_ACTUAL_ALIAS_PREARM_RESUME_PROOF_PASS')
PY
# Original bounded 90s wait and 4194304KiB gate remain unchanged before every arm.
for arm in A0 B A1; do
  waitmem
  plan="$P/B-plan.json"; extra=()
  if [[ "$arm" == B ]]; then
    plan="$D/B-private-import-plan.json"; extra=(--import-glb "$D/private-import-only-image-alias.glb" --import-receipt "$D/alias-independent.json")
  fi
  python "$S/rss-monitor.py" "/tmp/fos6-memory-proc-$arm" 300 nice -n 12 blender -b -t 1 --python-exit-code 1 --python "$S/fos6-memory-render.py" -- --native "$N" --canonical "$G/canonical-source.json" --glb "$G/offline-diagnostic.glb" --raw-receipt "$G/receipt.json" --independent-raw-receipt "$P/B-independent.json" --camera-receipt "$P/B-camera.json" --plan "$plan" --expected-plan-sha "$(sha256sum "$plan"|cut -d' ' -f1)" --out "/tmp/fos6-memory-render-$arm" "${extra[@]}"
  python - "$arm" <<'PY'
import json,pathlib,sys
p=pathlib.Path('/tmp/fos6-memory-render-'+sys.argv[1])/'receipt.json'
r=json.loads(p.read_text());assert r['terminal']=='INDUSTRY_SOURCE_BOUND_DIAGNOSTIC_STILLS_CAPTURED_VISUAL_REVIEW_PENDING'
PY
done
python "$S/memory-audit.py" FOS6 /tmp/fos6-memory-audit-v1.json
