# Executable separate 1440 explicit F local control
W=/workspace/scratch/ccdb7c42ce26
P=$W/manufacturer-reference-compact-blacklg-static
A=$W/detail-lg90-v3-section-box-compact-current
B=$W/detail-section-manufacturer-reference-compact-current
OUT=$W/price-focused-visual-proof-<unique>
mkdir "$OUT"
python "$P/run-focused-price-visual.py" "$A/dist" --source-root "$A" --expected-build a05c7336976918eae6adc087d71b8ead0a3f4df494df6c6f78b0ac49844b2f14 --lane A0 --out "$OUT/A0"
python "$P/run-focused-price-visual.py" "$B/dist" --source-root "$B" --expected-build d057305060da1b655f6637faaa8b5599a373aab891ad13dcce2884d61d3552d4 --lane B --out "$OUT/B"
python "$P/compare-focused-price-visual.py" "$OUT" "$OUT/comparison.json"

Root quiet slot only, one trial each, exact adopted section/price source pins and same original SAR/RCS63 unknown-zero. Natural snapshot/CTM retained as informational old divergence, no natural PASS implied. User explicit same RCS fixture via real keyboard Enter then F once, actual selected ID and dimension label, stable actual CTM/rect/focus, no automatic Fit rewrite or DOM transform assignment. Full actual SVG element image predeclared, same-lane exact through active/building price scopes, across-lane exact F and both scopes, no pixel mask, normal JSON/SVG/DXF/equipment/area/spec raw bytes before/after/cross exact. Whole viewport evidence retained separately. If focus refused or small pixel difference, HOLD and pivot. Original initial fit/whole-screen HOLD remains. AST only, no actual run.
