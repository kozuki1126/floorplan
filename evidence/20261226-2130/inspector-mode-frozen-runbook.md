# Current 1083 basic placement mode native UI proof (frozen before any actual)
Scope: two native radio groups only; ordinary dimensions/model/reference/warnings untouched.
Immutable A0 stage `fixture-basic-mode-density-baseline1083`, build `6443808a2f3602faf094bc8b8fe68c017cde6cabce5fd94aed69242617f7cc37`.
Immutable B stage `fixture-basic-mode-density-current1083`, build `3ed38643bc418c919534b110d98dce05da038e3b990eeee2221683734391b54e`.
Pin Git `da8ab5652710b08ab8050f356e46c890e24fe06e`; runner Git `89c9c44d3f9daefdacb6d2b7a8b77139c33c8493`; comparator Git `05d4fa7b9288607e74ac07c9bdfa1255d1f75516`; bundled exact proof Git `b8947a3d0d4f48638e745e527afff77bd17b3f0a`.

CPU/browser run only after explicit parent resource release; no concurrent timing/A3/full jobs. No source, CSS, browser measurement injection; actual public sample loading. All runs separate scope, first actual HOLD stops later cohorts. Original failed receipts remain. A0 must fully pass before B. Local B must fully pass before A1. Strict cross includes A0=A1 initial viewport pixel exact, outside mode/following-flow region exact, old native AX including full help once, dimensions/source/geometry/selection/readonly/lock and raw output. Prior 1281 Fit border envelope does not apply. No post-B threshold or mask change.

The first representative cohort is **1440 only, UI/JSON-only**, full7 not certified.
From workspace shell:
```bash
set -e
S=fixture-basic-mode-density-static-v1
A=fixture-basic-mode-density-baseline1083
B=fixture-basic-mode-density-current1083
O=fixture-basic-mode-density-actual-1440-ui-json
mkdir "$O"
for L in A0 B A1; do
  test "$(awk '/MemAvailable/{print $2}' /proc/meminfo)" -ge 5242880
  ST="$A"; if [ "$L" = B ]; then ST="$B"; fi
  nice -n15 python "$S/run_fixture_basic_mode_actual.py" --pin "$S/actual-pins.json" --stage "$ST" --lane "$L" --widths 1440 --out "$O/$L" --ui-json-only > "$O/$L.log" 2>&1
done
python "$S/compare_fixture_basic_mode_actual.py" --A0 "$O/A0" --B "$O/B" --A1 "$O/A1" --out "$O/cross.json"
```
Only after representative triad passes and parent authorizes further actual: main cohorts in order 390, 320, 1281, each independent A0/B/A1 by replacing 1440 and directory name above. If actual container width >=240px, mode block >=24px and next X advance >=24px. If <240, legacy stack height exact and next-X no increase. Four checkbox-radio labels each native 44x44 min actual; no clipped glyph/label or horizontal overflow. Check existing four radiogroup names/order/full old native labels and instructions once in accessible tree, Tab/Arrow/Space focus, m/mm + center/corner, 30mm width arithmetic center-preserved + Undo, zero minimum rejected, 120cm unchanged equivalence, lock/viewing no edit; raw fixed-clock JSON, non-target model and FL warnings.

Only after main cohorts pass and parent authorizes a separate boundary cohort: same command with directory `fixture-basic-mode-density-actual-boundary-ui-json`, `--widths 325 326 327 328 --ui-json-only`. Natural mobile drawer width min(88vw,320px), no forced style/viewport hacks; measured container must bracket 240 with adjacent measured distances <=1px on both sides (if real layout differs, HOLD measured boundary; don't adjust after B). Passive boundary runs still native names/44/title/full AX and JSON/Fit/no mutation, but no edits or full7. Capture actual source geometry and screenshots. A0/B/A1 width sweep only; no cross-build candidate-driven exclusion.

Seven ordinary export gate is separate independently authorized run, only main 1440/390/320/1281 (no 325–328 passive sampling), remove `--ui-json-only` and choose a distinct directory. A3 failure is separately recorded, never treated as UI pass or 7/7. No new adoption without root's all required gates.
