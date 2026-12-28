#!/usr/bin/env bash
# Append-only resume after original actual Node spec reporter 27/27; no pure rerun.
set -euo pipefail
D=/tmp/floorpoint-quarterturn-1303-native-prereg
R=/tmp/offline-cg-source-quarterturn-1303-native-raw4
P=/tmp/offline-cg-quarterturn-1303-pure.log
case "${1:-}" in historical|p0|active|passive) M="$1";; *)exit 64;; esac
unset VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE VITE_FLOOR_POINT_PLACEMENT_PILOT VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE NODE_OPTIONS
sha256sum -c "$D/pins.txt"
printf '%s  %s\n' '1f7041f98b9212ee2db02239978e43801b7c0634b7856b38af8252c483acd5e1' "$P"|sha256sum -c -
python -B - "$R" "$P" <<'PY'
import pathlib,re,sys
r=pathlib.Path(sys.argv[1]);text=pathlib.Path(sys.argv[2]).read_text()
expected=[]
for f in ['contract.unit.mjs','repin-transition.unit.mjs']:
 expected.extend(re.findall(r"^test\('([^']+)'", (r/'scripts/offline-cg'/f).read_text(),re.M))
actual=re.findall(r'^✔ (.*?) \([0-9.]+ms\)$',text,re.M)
assert len(expected)==len(actual)==27 and len(set(actual))==27 and expected==actual
for k,v in {'tests':27,'suites':0,'pass':27,'fail':0,'cancelled':0,'skipped':0,'todo':0}.items():
 assert re.findall(rf'^ℹ {k} (\d+)$',text,re.M)==[str(v)]
assert len(text.splitlines())==35 and not any(l.startswith(('✖','✗')) for l in text.splitlines())
print('EXACT_ACTUAL_NODE_SPEC_27_ALL_CASE_TITLES_PASS_NO_RERUN')
PY
python -B "$D/raw4.py" pre
awk '/MemAvailable:/{print;exit($2<4194304)}' /proc/meminfo
df -Pm /tmp|awk 'NR==2{print;exit !($4>=120)}'
CPU=$(awk '/Cpus_allowed_list:/{print $2}' /proc/self/status|cut -d, -f1|cut -d- -f1)
test -n "$CPU"
taskset -c "$CPU" python -B "$D/raw4.py" "$M"
