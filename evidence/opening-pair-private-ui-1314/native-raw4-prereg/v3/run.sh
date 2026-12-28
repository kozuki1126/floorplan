#!/usr/bin/env bash
# Private native raw4 on clean 1314 source only, after full + all isolated gates.
set -euo pipefail
D=/tmp/opening-pair-private-1314-v3-native-prereg
B=/tmp/offline-cg-source-opening-drawing-six-1309-native-raw4-v2
Q=/tmp/opening-pair-private-ui-1314-v3-private
R=/tmp/offline-cg-source-opening-pair-private-1314-v3-native-raw4
L=/tmp/offline-cg-opening-pair-private-1314-v3-pure.log
unset VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE VITE_FLOOR_POINT_PLACEMENT_PILOT VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE VITE_OPENING_LOCATION_PAIRED_DRAWING_V2_PRIVATE NODE_OPTIONS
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
  # Refuse stage before all literal current full/build/isolated ZIP gate terminals.
  python -B - <<'PY'
import json,pathlib
p=pathlib.Path('/tmp');base='opening-pair-private-ui-1314-v3';source=[1314,'7fbb0ac2030a53a36052f594c5d1fcc62d0485fe9f94f49fdd611e9d93632795']
for name,terminal,code in [('full','FULL_PASS_ONLY',0),('build-off','BUILD-OFF_PASS_ONLY',0),('build-on','BUILD-ON_PASS_ONLY',0),('build-conflict','BUILD-CONFLICT_PASS_ONLY',1)]:
 d=json.loads((p/(base+'-'+name+'.json')).read_bytes());assert d['terminal']==terminal and d['source']==source and d['returncode']==code and d['sourceExact']
for n in ['actual','compare']:
 d=json.loads((p/('opening-pair-private-zip-actual-1314-v3-'+n+'.json')).read_bytes());assert d['terminal']==n.upper()+'_PASS_ONLY' and d['source']==source and d['returncode']==0
PY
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
