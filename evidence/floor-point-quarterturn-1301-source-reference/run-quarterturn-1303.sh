#!/usr/bin/env bash
# Root-only, private candidate qualification; explicit phase, fresh outputs; never start browser.
set -euo pipefail
umask 022
A=/tmp/w5-default-off-1303-private-stage
Q=/tmp/floorpoint-quarterturn-1303-private
BASE=/tmp/w5-default-off-1303-dist-off
PATCH=/tmp/stage-floorpoint-quarterturn-1303.py
P=/tmp/floorpoint-quarterturn-1303
BASE_PROOF=/tmp/w5-default-off-1303-build-off-proof.json
phase=${1:-}
case "$phase" in stage|target|app-tsc|node-tsc|full|off|floor-on) ;; *) exit 64;; esac
fresh(){ for f in "$@"; do test ! -e "$f" && test ! -L "$f"; done; }
pin(){ printf '%s  %s\n' "$1" "$2"|sha256sum -c -; }
pin 207b7c5d7b81707fa6c195ff4da7658bed5afc035fbd284e841be156653d7d39 "$PATCH"
pin b3444b84e85c39f3f2b67ce860af6b94c392c5bf230c52fd9392990ebf87bf2a "$BASE_PROOF"
unset VITE_FLOOR_POINT_PLACEMENT_PILOT VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE
CPU=$(awk '/Cpus_allowed_list:/{print $2}' /proc/self/status|cut -d, -f1|cut -d- -f1)
test -n "$CPU"
gate(){ awk '/MemAvailable:/{print;exit($2<4194304)}' /proc/meminfo; }
sourcecheck(){ python -B - "$A" "$Q" <<'PY'
from pathlib import Path
import hashlib,sys
P=Path(sys.argv[1]);Q=Path(sys.argv[2]);H=lambda x:hashlib.sha256(x).hexdigest()
def inv(r):
 d={}
 for f in (r/'src').rglob('*'):
  assert not f.is_symlink()
  if f.is_file():
   b=f.read_bytes();d[f.relative_to(r).as_posix()]=(len(b),H(b))
 return d
def fp(d):return H(''.join(f'{k}\0{v[0]}\0{v[1]}\n'for k,v in sorted(d.items())).encode())
a=inv(P);b=inv(Q)
assert len(a)==len(b)==1303 and fp(a)=='05bbf436c4bd5dc25f6b8826ad19ab718eb9848661ca02f0e85e7fa1cc8696f1' and fp(b)=='fcb6685f6591fca3d95ab2ce484141ede8c6428ed85138764e427ed650f99641'
assert set(a)==set(b)
assert {k for k in a if a[k]!=b[k]}=={'src/lib/floorPointPlacementIntentV1.ts','src/AppFloorPointPilot.tsx','src/components/FloorPointPlacementPilotControls.tsx','src/components/Editor2DFloorPointPilot.tsx','src/lib/floorPointPlacementIntentV1.test.ts','src/AppFloorPointPilot.test.tsx'}
for n in ['vite.config.ts','package.json','package-lock.json','index.html','tsconfig.app.json','tsconfig.json','tsconfig.node.json']:
 assert (P/n).read_bytes()==(Q/n).read_bytes(),n
assert H((Q/'vite.config.ts').read_bytes())=='0b8fc4ca9b052d16e043e15c717bfd8df955b142a812923ab1ffb59ad897d880'
for n in ['assets','node_modules','public','scripts','artifacts','docs','evidence']:
 assert (P/n).is_symlink() and (Q/n).is_symlink() and (P/n).readlink()==(Q/n).readlink(),n
print('EXACT_SOURCE_AND_LAYOUT',len(b),fp(b))
PY
}
if [ "$phase" = stage ];then
 fresh "$Q" "$P-stage.json"
 # Copy independently, not cp -al; source patch must not mutate A.
 cp -a "$A" "$Q"
 python -B "$PATCH" "$Q" --write >"$P-stage.json"
 sourcecheck
 exit 0
fi
sourcecheck
cd "$Q"
LOG="$P-$phase.log"
fresh "$LOG"
case "$phase" in
 target)
  gate
  taskset -c "$CPU" ./node_modules/.bin/vitest run --maxWorkers=1 --exclude 'evidence/**' src/lib/floorPointPlacementIntentV1.test.ts src/AppFloorPointPilot.test.tsx src/lib/fixtureAutoPlacement.test.ts src/components/FixturePlacementModeControls.test.tsx src/components/InspectorBasicPlacementOrder.test.tsx src/App.test.ts src/lib/walkthroughPrivateFlagV4.test.ts src/components/ExportPanelWalkthroughPackageV4.test.ts >"$LOG" 2>&1
  grep -E 'Test Files +8 passed \(8\)' "$LOG"
  grep -E 'Tests +120 passed \(120\)' "$LOG"
  ;;
 app-tsc|node-tsc)
  gate
  cfg=tsconfig.app.json; if [ "$phase" = node-tsc ];then cfg=tsconfig.node.json;fi
  taskset -c "$CPU" ./node_modules/.bin/tsc --noEmit -p "$cfg" >"$LOG" 2>&1
  ;;
 full)
  gate
  taskset -c "$CPU" npm test -- --maxWorkers=1 >"$LOG" 2>&1
  grep -E 'Test Files +494 passed \(494\)' "$LOG"
  grep -E 'Tests +5011 passed \(5011\)' "$LOG"
  ;;
 off|floor-on)
  O="$P-dist-$phase"
  PROOF="$P-build-$phase-proof.json"
  fresh "$O" "$PROOF"
  gate
  df -Pm /tmp|awk 'NR==2{print;exit !($4>=120)}'
  if [ "$phase" = floor-on ];then
    # OFF proof is required, and no combined W5/catalog pilot.
    python -B - "$P-build-off-proof.json" <<'PY'
import json,sys
r=json.load(open(sys.argv[1]));assert r['terminal']=='PASS_QUARTERTURN_1303_OFF_ALL8_EXACT'
PY
    export VITE_FLOOR_POINT_PLACEMENT_PILOT=1 VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE=0 VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE=0
  fi
  taskset -c "$CPU" ./node_modules/.bin/vite build --outDir "$O" >"$LOG" 2>&1
  python -B - "$phase" "$BASE" "$BASE_PROOF" "$O" "$LOG" <<'PY'|tee "$PROOF"
import sys,pathlib,hashlib,json
mode=sys.argv[1];B,proof,O,L=map(pathlib.Path,sys.argv[2:]);H=lambda b:hashlib.sha256(b).hexdigest()
def inv(r):return {f.relative_to(r).as_posix():[f.stat().st_size,H(f.read_bytes())]for f in r.rglob('*')if f.is_file()}
a=inv(B);b=inv(O);p=json.loads(proof.read_bytes());assert p['terminal']=='PASS_W5_1303_OFF_BUILD_STATIC_MARKERS_ONLY' and a==p['actual'] and len(a)==8
same=sorted(k for k in a if a[k]==b.get(k) and (B/k).read_bytes()==(O/k).read_bytes())
w5=['walkthrough-input-package-v4','CG・撮影計画をまとめる','制作素材ZIP（参考）']
floor=['図面で配置（試行）','data-floor-point-ghost','data-floor-point-rotation','配置候補を90度回転、現在','90°回転']
catalog=['a856a80286ba934b400e27ede5b79500e3bd47138ad254de30087543d8f7e11c','CG資料・読み込み不可']
normal=['GLB 3Dモデル','ZIP一括']
def markers(r):
 z=(r/'index.html').read_bytes();return {k:z.count(k.encode())for k in w5+floor+catalog+normal}
ma,mb=markers(B),markers(O)
gates={'sameNames8':len(b)==8 and set(a)==set(b),'W5ActionAbsent':all(mb[k]==0 for k in w5),'catalogPilotAbsent':all(mb[k]==0 for k in catalog)}
if mode=='off':
 gates.update({'all8Exact':len(same)==8,'allMarkersExact':ma==mb,'floorPilotAbsent':all(mb[k]==0 for k in floor)})
else:
 gates.update({'same7NonIndex':set(same)==set(a)-{'index.html'},'indexDifferent':a['index.html']!=b.get('index.html'),'floorPilotMarkersPresent':all(mb[k]>0 for k in floor),'ordinaryLabelsPresent':all(mb[k]>0 for k in normal)})
ok=all(gates.values())
r={'terminal':('PASS_QUARTERTURN_1303_OFF_ALL8_EXACT' if mode=='off' else 'PASS_QUARTERTURN_1303_FLOOR_ON_STATIC_ONLY')if ok else 'HOLD_QUARTERTURN_1303_'+mode.upper(),'source':[1303,'fcb6685f6591fca3d95ab2ce484141ede8c6428ed85138764e427ed650f99641'],'mode':mode,'flags':{'floorPoint':mode=='floor-on','W5':False,'catalog':False},'baseline':a,'actual':b,'same':same,'gates':gates,'baselineMarkers':ma,'actualMarkers':mb,'logSHA':H(L.read_bytes()),'actualBrowserAdmission':False,'rawOutputAdmission':False,'publicActivation':False,'runtimeAdoption':False}
print(json.dumps(r,ensure_ascii=False,indent=2));sys.exit(0 if ok else 2)
PY
  ;;
esac
sourcecheck
echo "PHASE_PASS $phase"
