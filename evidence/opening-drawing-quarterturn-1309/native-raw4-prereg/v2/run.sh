#!/usr/bin/env bash
# Private native raw4 on clean 1309 source only, after fresh regular full and BOTH build gates.
set -euo pipefail
D=/tmp/opening-drawing-six-1309-native-v2-prereg
B=/tmp/offline-cg-source-quarterturn-1303-native-raw4
Q=/tmp/opening-drawing-six-quarterturn-1309-full-v2-private
R=/tmp/offline-cg-source-opening-drawing-six-1309-native-raw4-v2
L=/tmp/offline-cg-opening-drawing-six-1309-v2-pure.log
unset VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE VITE_FLOOR_POINT_PLACEMENT_PILOT VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE NODE_OPTIONS
fresh(){ test ! -e "$1" && test ! -L "$1"; }
gate(){ awk '/MemAvailable:/{print;exit($2<4194304)}' /proc/meminfo;df -Pm /tmp|awk 'NR==2{print;exit !($4>=120)}'; }
pre(){ sha256sum -c "$D/pins.txt";python -B "$D/raw4.py" pre; }
purecheck(){ python -B - "$R" "$L" <<'PY'
import pathlib,re,sys
r=pathlib.Path(sys.argv[1]);text=pathlib.Path(sys.argv[2]).read_text()
expected=[]
for f in ['contract.unit.mjs','repin-transition.unit.mjs']:
 expected.extend(re.findall(r"^test\('([^']+)'",(r/'scripts/offline-cg'/f).read_text(),re.M))
actual=re.findall(r'^✔ (.*?) \([0-9.]+ms\)$',text,re.M)
assert len(expected)==len(actual)==27 and expected==actual and len(set(actual))==27
for k,v in {'tests':27,'suites':0,'pass':27,'fail':0,'cancelled':0,'skipped':0,'todo':0}.items():
 assert re.findall(rf'^ℹ {k} (\d+)$',text,re.M)==[str(v)]
assert len(text.splitlines())==35 and not any(l.startswith(('✖','✗'))for l in text.splitlines())
print('EXACT_NODE_SPEC_27_ALL_CASE_TITLES_PASS')
PY
}
CPU=$(awk '/Cpus_allowed_list:/{print $2}' /proc/self/status|cut -d, -f1|cut -d- -f1);test -n "$CPU"
case "${1:-}" in
 prepare)
  sha256sum -c "$D/pins.txt"
  # Refuse staging before clean V2 full + two literal build passes.
  python -B - <<'PY'
import json,pathlib
p=pathlib.Path('/tmp');base='opening-drawing-six-quarterturn-1309';source=[1309,'dfc3eb0e8bf34c01368612b0151bc740aebc6a08525eecf9ef2930e1c4e7e430']
for name,terminal in [('full-v2','FULL_PASS_ONLY'),('build-off','BUILD-OFF_PASS_ONLY'),('build-floor-on','BUILD-FLOOR-ON_PASS_ONLY')]:
 d=json.loads((p/(base+'-'+name+'.json')).read_bytes());assert d['terminal']==terminal and d['source']==source and d['stage']==str(p/(base+'-full-v2-private')) and d['returncode']==0
PY
  test -d /tmp/offline-cg-source-opening-drawing-six-1309-native-raw4
  for m in historical p0 active passive;do fresh "/tmp/offline-cg-result-pack-opening-drawing-six-1309-$m";fresh "/tmp/offline-cg-pack-opening-drawing-six-1309-$m.manifest.json";done
  fresh "$R"
  mkdir "$R";cp -a "$Q/src" "$R/src";cp -a "$B/scripts" "$R/scripts"
  for f in README.md index.html package.json package-lock.json tsconfig.app.json tsconfig.json tsconfig.node.json vite.config.ts;do cp -a "$Q/$f" "$R/$f";done
  for f in assets artifacts docs evidence node_modules public;do ln -s "$(realpath "$Q/$f")" "$R/$f";done
  cp "$D/contract.mjs" "$R/scripts/offline-cg/contract.mjs"
  pre
  (cd "$R";node --input-type=module -e 'import{verifySource,verifyBackend}from "./scripts/offline-cg/contract.mjs";console.log(JSON.stringify({source:verifySource(process.cwd()),backend:verifyBackend(process.cwd())}));')
  ;;
 pure)
  pre;gate;fresh "$L"
  (cd "$R";taskset -c "$CPU" node --test --test-reporter=spec scripts/offline-cg/contract.unit.mjs scripts/offline-cg/repin-transition.unit.mjs) >"$L" 2>&1
  purecheck
  ;;
 historical|p0|active|passive)
  pre;purecheck;gate
  taskset -c "$CPU" python -B "$D/raw4.py" "$1"
  ;;
 *)exit 64;;
esac
