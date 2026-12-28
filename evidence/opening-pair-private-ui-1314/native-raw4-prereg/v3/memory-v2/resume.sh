#!/usr/bin/env bash
# Root-only append-only streaming fallback; no stage modification or test rerun.
set -euo pipefail
D=/tmp/opening-pair-private-1314-v3-native-mem-v2-prereg
O=/tmp/opening-pair-private-1314-v3-native-prereg
R=/tmp/offline-cg-source-opening-pair-private-1314-v3-native-raw4
L=/tmp/offline-cg-opening-pair-private-1314-v3-pure.log
case "${1:-}" in pre|historical|p0|active|passive) MODE="$1";;*)exit 64;;esac
unset VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE VITE_FLOOR_POINT_PLACEMENT_PILOT VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE VITE_OPENING_LOCATION_PAIRED_DRAWING_V2_PRIVATE NODE_OPTIONS
sha256sum -c "$O/pins.txt"
sha256sum -c "$D/pins.txt"
printf '%s  %s\n' 'c50bba2dd6a1d6638f6814c088a0ecd642dbab29283bce1a4510a7953c8b017a' "$L"|sha256sum -c -
cmp "$D/qualification-pins.json" "$O/qualification-pins.json"
python -B - "$R" "$L" <<'PY'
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
print('EXACT_ORIGINAL_NODE_SPEC_27_ALL_CASES_PASS_NO_RERUN')
PY
df -Pm /tmp|awk 'NR==2{print;exit !($4>=120)}'
CPU=$(awk '/Cpus_allowed_list:/{print $2}' /proc/self/status|cut -d, -f1|cut -d- -f1);test -n "$CPU"
# Exactly one preflight in raw4.py. No second outer source scan, no stage write.
taskset -c "$CPU" python -B "$D/raw4-streaming.py" "$MODE"
