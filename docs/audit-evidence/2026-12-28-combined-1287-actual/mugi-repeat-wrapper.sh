#!/usr/bin/env bash
# Root-only, explicit resource grant. Exact final1287 same-native BL039 private CG/ordinary repeats.
# No writes to BASE or historical sources. All newly attached scripts private.
set -euo pipefail
BASE=/tmp/offline-cg-source-package-combined-final-1287
OLD=/tmp/offline-cg-source-package-mugi-bl039-1255/scripts/offline-cg
P=/tmp/mugi-bl039-final1287-prereg
CG=/tmp/offline-cg-source-package-mugi-bl039-cg-link-1287
ORD=/tmp/offline-cg-source-package-mugi-bl039-ordinary-1287
CAD=/tmp/mugi-current1255-cad-bl039-cg-link-1287
CGOUT=/tmp/offline-cg-result-mugi-current1255-bl039-cg-link-1287-v1
ORDOUT=/tmp/offline-cg-result-mugi-current1255-bl039-ordinary-cg1287-v1
PREVCAD=/tmp/mugi-current1255-cad-bl039-cg-link-v1
PREVCG=/tmp/offline-cg-result-mugi-current1255-bl039-cg-link-v1
PREVORD=/tmp/offline-cg-result-mugi-current1255-bl039-ordinary-a-v1
NATIVE=/tmp/mugi-bl039-link-v1.floorplan.json
native_sha=fbc1456089b1e93a2f6d0e686b2786abb4cb2ca394bd461a0540d9433307845b
cg_contract=0db38ca472a9c9c400ac33eb52dd2073b044e261faed9c1027351650691d4ee9
cad_worker=f4f85db43a9f4286c40cb6c4cc0a71f45d978d9338023bb92981bf60e64cc1a3
ord_contract=7a697b6bce0354734baba5bce971ad97688736a84896c30f2dca16fd0a8cee34
cg_worker=7bd21d95d5829567fefd25d0c278d019d7775b54b00b2b41d9bd62e5f8c4a9d9
cg_supervisor=57df305b4f7daf08313769f6a7107d74ed00b18c677834ebc8efb12148f95daf
ord_worker=f21eb0e76455a2c790e3c2d1a7f2b75a58ee474974c8b79175083927841df25b
ord_supervisor=6815b0a3febc1fd614e2204ea81e6e903fbcd29d00d397c252432a7d2186928f
raw_config=695e5f2254dc3e980edf5f47533e6648d761ef80553ea84febbb8af1cf1c5d93
cad_config=d5ff9efda0b64e77c0c9357115823bf7949fa8263218dfed8ff843eaf9c4ce03
global_contract=1547a26a771208bf976d9c6c69a4fb95bd05393a9b8b5878bb5ada6fb64d65b9
cg_raw=c8c44ef824794604fc908ff4bee1be57892c54fe4307a571ff729ff746cc9b09
ord_raw=a6ff44d1eae316b995491d8320b09d18fafdafeeca99494d63921ad922905a1b
# No pilot overrides, ordinary source export remains default.
unset VITE_FLOOR_POINT_PLACEMENT_PILOT VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE NODE_OPTIONS
check(){ test -f "$2" && ! test -L "$2"; printf '%s  %s\n' "$1" "$2" | sha256sum -c -; }
fresh(){ test ! -e "$1" && ! test -L "$1"; }
mem(){ for _ in $(seq 1 19);do if test "$(awk '/^MemAvailable:/{print $2}' /proc/meminfo)" -ge 4194304;then return;fi;sleep 5;done;echo 'HOLD memory gate' >&2;return 2; }
verify_global(){
 check "$global_contract" "$BASE/scripts/offline-cg/contract.mjs"
 check d0e2d0e8481220e5b1213c0d55b0002178d28b74154c58615a11d7fe03b4b9f6 "$BASE/vite.config.ts"
 check "$native_sha" "$NATIVE"
 check "$cg_raw" "$PREVCG/worker/offline-diagnostic.glb"
 check "$ord_raw" "$PREVORD/worker/offline-diagnostic.glb"
 test -z "$(find "$BASE/src" -type l -print -quit)"
}
probe_stage(){ local stage="$1"; test -d "$stage";check "$global_contract" "$stage/scripts/offline-cg/contract.mjs";(cd "$stage"; node --input-type=module -e 'import {verifySource,verifyBackend} from "./scripts/offline-cg/contract.mjs";const x=verifySource(process.cwd());if(x.files!==1287||x.sha256!=="cb5735dc4843102efa78d20a476dae45be90b6575db68f209afe230944688012")throw Error("source inventory");console.log(JSON.stringify({source:x,backend:verifyBackend(process.cwd())}));'); }
stage(){
 local dest="$1" mode="$2";fresh "$dest";mkdir "$dest"
 cp -al "$BASE/src" "$dest/src"
 cp -a "$BASE/scripts" "$dest/scripts"
 for n in README.md index.html package.json package-lock.json tsconfig.app.json tsconfig.json tsconfig.node.json vite.config.ts artifacts assets docs evidence node_modules public; do cp -a "$BASE/$n" "$dest/$n";done
 local q="$dest/scripts/offline-cg"
 for n in mugiDiscovery.worker.ts mugiDiscoverySupervisor.mjs mugiDiscovery.config.ts mugiNativeCad.config.ts mugiDiscoveryContract.mjs mugiNativeCad.worker.ts;do fresh "$q/$n";done
 cp "$OLD/mugiDiscovery.config.ts" "$OLD/mugiNativeCad.config.ts" "$q/"
 cp "$P/mugiNativeCad.worker.ts" "$q/"
 if test "$mode" = cg;then
  cp "$OLD/mugiDiscovery.worker.ts" "$OLD/mugiDiscoverySupervisor.mjs" "$q/"
  cp "$P/mugiDiscoveryContract.cg.mjs" "$q/mugiDiscoveryContract.mjs"
 else
  cp "$P/mugiDiscoveryContract.ordinary.mjs" "$q/mugiDiscoveryContract.mjs"
  cp "$P/mugiDiscovery.ordinary.worker.ts" "$q/mugiDiscovery.worker.ts"
  cp "$P/mugiDiscovery.ordinary.supervisor.mjs" "$q/mugiDiscoverySupervisor.mjs"
 fi
 probe_stage "$dest"
}
prepare(){
 verify_global;fresh "$CG";fresh "$ORD"
 check "$cg_contract" "$P/mugiDiscoveryContract.cg.mjs"
 check "$ord_contract" "$P/mugiDiscoveryContract.ordinary.mjs"
 check "$cad_worker" "$P/mugiNativeCad.worker.ts"
 check "$ord_worker" "$P/mugiDiscovery.ordinary.worker.ts"
 check "$ord_supervisor" "$P/mugiDiscovery.ordinary.supervisor.mjs"
 check "$cg_worker" "$OLD/mugiDiscovery.worker.ts";check "$cg_supervisor" "$OLD/mugiDiscoverySupervisor.mjs"
 check "$raw_config" "$OLD/mugiDiscovery.config.ts";check "$cad_config" "$OLD/mugiNativeCad.config.ts"
 stage "$CG" cg;stage "$ORD" ordinary
}
cad(){
 mem;probe_stage "$CG";fresh "$CAD";fresh "$CAD.log"
 check "$cad_worker" "$CG/scripts/offline-cg/mugiNativeCad.worker.ts";check "$cad_config" "$CG/scripts/offline-cg/mugiNativeCad.config.ts"
 (cd "$CG"; MUGI_CURRENT_CAD_OUT="$CAD" node node_modules/vitest/vitest.mjs run --config scripts/offline-cg/mugiNativeCad.config.ts scripts/offline-cg/mugiNativeCad.worker.ts --exclude 'evidence/**' --maxWorkers=1) 2>&1 | tee "$CAD.log"
 for file in canonical.json parsed.json plan.svg plan.dxf fixtures.csv zones.csv; do cmp "$CAD/$file" "$PREVCAD/$file";done
}
raw(){
 local stage="$1" mode="$2" output="$3" con="$4" worker="$5" sup="$6"
 mem;probe_stage "$stage";fresh "$output";fresh "$output.log"
 check "$con" "$stage/scripts/offline-cg/mugiDiscoveryContract.mjs";check "$worker" "$stage/scripts/offline-cg/mugiDiscovery.worker.ts";check "$sup" "$stage/scripts/offline-cg/mugiDiscoverySupervisor.mjs";check "$raw_config" "$stage/scripts/offline-cg/mugiDiscovery.config.ts"
 test -s "$CAD/receipt.json"
 (cd "$stage"; node scripts/offline-cg/mugiDiscoverySupervisor.mjs "$stage" "$mode" "$output" "$con" "$worker" "$raw_config" "$CAD/receipt.json" "$(sha256sum "$CAD/receipt.json"|cut -d' ' -f1)") 2>&1 | tee "$output.log"
}
verify(){
 verify_global;probe_stage "$CG";probe_stage "$ORD"
 for f in canonical.json parsed.json plan.svg plan.dxf fixtures.csv zones.csv; do cmp "$CAD/$f" "$PREVCAD/$f"; done
 check "$cg_raw" "$CGOUT/worker/offline-diagnostic.glb";check "$ord_raw" "$ORDOUT/worker/offline-diagnostic.glb"
 cmp "$CGOUT/worker/offline-diagnostic.glb" "$PREVCG/worker/offline-diagnostic.glb";cmp "$ORDOUT/worker/offline-diagnostic.glb" "$PREVORD/worker/offline-diagnostic.glb"
 python - "$CAD" "$CGOUT" "$ORDOUT" <<'PY'
import json,sys,pathlib,hashlib,struct
D,C,O=map(pathlib.Path,sys.argv[1:]);H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
sha='cb5735dc4843102efa78d20a476dae45be90b6575db68f209afe230944688012';native='fbc1456089b1e93a2f6d0e686b2786abb4cb2ca394bd461a0540d9433307845b'
cad=json.loads((D/'receipt.json').read_bytes());assert cad['terminal']=='MUGI_CURRENT1255_NATIVE_CAD_DISCOVERY_PASS_ONLY' and cad['sourceInventory']['sha256']==sha and cad['nativeSha']==native and cad['semanticSourceExact'] and cad['criticalStorageParseDiff']==[] and cad['nativeUnchanged'] and cad['repeatedCadBytesExact'] and cad['fixtureCount']==30 and cad['assetCount']==16 and cad['negativeSupportCases']==3 and cad['support']['bottomElevation']==.85 and cad['support']['status']=='grounded'
fields={'importedAssetSurfaceSupportId':'fixture-fictional-bakery-mugi-20261227-prep-large','importedAssetSurfaceSupportVerified':True,'importedAssetSurfaceSupportScope':'authored-geometric-link-only','importedAssetSupportLoadStatus':'unverified'}
lanes=[]
for stage,terminal,cg in [(C,'MUGI_RAW_DISCOVERY_ONLY_NOT_ADMITTED',True),(O,'MUGI_ORDINARY_RAW_DISCOVERY_ONLY_NOT_ADMITTED',False)]:
 r=json.loads((stage/'supervisor.json').read_bytes());p=stage/'worker/offline-diagnostic.glb';b=p.read_bytes();n=struct.unpack_from('<I',b,12)[0];j=json.loads(b[20:20+n])
 assert r['terminal']==terminal and r['sourceInventory']['sha256']==sha and r['nativeSha']==native and r['outputSha']==H(p) and not any(r[k]for k in ['rendererAdmission','videoAdmission','packageAdmission'])
 assert r['workerReceiptSha']==H(stage/'worker/receipt.json') and r['cadReceiptSha']==H(D/'receipt.json')
 nodes=[x for x in j['nodes']if x.get('extras',{}).get('selectableId')=='fixture-fictional-bakery-mugi-BL039-scale-authored-reference-v1' and 'importedAssetId'in x['extras']];assert len(nodes)==1;e=nodes[0]['extras'];assert e['importedAssetWorldBaseElevationMm']==850 and e['importedAssetRenderedTriangleCount']==1260
 if cg:assert all(e.get(k)==v for k,v in fields.items())
 else:assert all(k not in e for k in fields) and not any('cgExport'in n.get('extras',{})for n in j['nodes'])
 lanes.append({'scope':'CG'if cg else 'ordinary','supervisorSHA':H(stage/'supervisor.json'),'receiptSHA':H(stage/'worker/receipt.json'),'rawSHA':H(p),'bytes':p.stat().st_size,'priorRawAbsoluteByteExact':True})
print(json.dumps({'terminal':'MUGI_BL039_FINAL1287_CAD_CG_ORDINARY_EXACT_SCOPE_PASS','nativeSHA':native,'sourceInventorySHA':sha,'cadReceiptSHA':H(D/'receipt.json'),'cad6Exact':True,'lanes':lanes,'publicUIAdmission':False,'rendererAdmission':False,'installationAdmission':False},indent=2))
PY
}
case "${1:-}" in
 prepare)prepare;;
 cad)cad;;
 cg)raw "$CG" candidate-passive "$CGOUT" "$cg_contract" "$cg_worker" "$cg_supervisor";check "$cg_raw" "$CGOUT/worker/offline-diagnostic.glb";cmp "$CGOUT/worker/offline-diagnostic.glb" "$PREVCG/worker/offline-diagnostic.glb";;
 ordinary)raw "$ORD" candidate-ordinary "$ORDOUT" "$ord_contract" "$ord_worker" "$ord_supervisor";check "$ord_raw" "$ORDOUT/worker/offline-diagnostic.glb";cmp "$ORDOUT/worker/offline-diagnostic.glb" "$PREVORD/worker/offline-diagnostic.glb";;
 verify)verify;;
 run)prepare;cad;raw "$CG" candidate-passive "$CGOUT" "$cg_contract" "$cg_worker" "$cg_supervisor";check "$cg_raw" "$CGOUT/worker/offline-diagnostic.glb";cmp "$CGOUT/worker/offline-diagnostic.glb" "$PREVCG/worker/offline-diagnostic.glb";raw "$ORD" candidate-ordinary "$ORDOUT" "$ord_contract" "$ord_worker" "$ord_supervisor";verify;;
 *)exit 64;;
esac
