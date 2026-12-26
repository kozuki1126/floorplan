# Exact runnable supplement (no execution by design agent)
After root exclusive actual slot:
W=/workspace/scratch/ccdb7c42ce26
P=$W/manufacturer-reference-compact-blacklg-static
A=$W/apparel-lg90-comparison-disposable-m11-v1
B=$W/blacklg-manufacturer-reference-compact-current
MANIFEST=$P/manifest.json
PIN_A=4f7c6730f6cf620c42feea121178b27b3b541a00349b07c42eb9824c235224ac
PIN_B=<root verified candidate dist/index.html sha256>
OUT=$W/manufacturer-reference-compact-actual-<unique>
mkdir "$OUT"
python "$P/run-price-summary-ui.py" "$A/dist" --source-root "$A" --expected-build "$PIN_A" --source-manifest "$MANIFEST" --fixture-pins "$P/fixture-pins.json" --lane A0 --out "$OUT/A0" --widths 1440 1281 390 320 --cases unknown-zero known-zero nonzero multi-level
python "$P/run-price-summary-ui.py" "$B/dist" --source-root "$B" --expected-build "$PIN_B" --source-manifest "$MANIFEST" --fixture-pins "$P/fixture-pins.json" --lane B --out "$OUT/B" --widths 1440 1281 390 320 --cases unknown-zero known-zero nonzero multi-level
python "$P/compare-price-summary-ui.py" "$OUT" "$OUT/comparison.json"

If adopting newer detail/section before this, root must first rebase same exact 4 paths onto latest adopted source in separate stage, verify all unrelated source paths and write a separate rebase manifest with exact same 4 pre/post SHAs and latest baselineDistSha256; then substitute A/B/MANIFEST/PIN_A/PIN_B only. Runner validates same 4 source SHAs (no arbitrary new source pin), exact baseline index, candidate index, 4 separately hardcoded input pins and expected known count/price. Gate criteria in prior RUNBOOK remain unchanged. 
Reasonable selective first 1440 with --widths 1440 --cases unknown-zero known-zero nonzero both lanes but comparator explicitly reports SCOPED_LOCAL_PRICE_UI_PASS_NOT_FULL_MATRIX. Full adoption requires all 4 widths ×4 cases; use fresh unique receipts, not merged/ad hoc screenshots. 
Actual desired: 1440 zero ≥40px subtotal advance, zero visible count text ≥15 chars less; any other scope subtotal earlier, all nonzero counts visible; all 6 counts/subtotal exact A/B, current floor and building, prior tax/fee/no aggregation note unchanged visible; raw 6 standard exports before/after both lanes exact (JSON/SVG/DXF/equipment/area/spec CSV). Actual 44px native SKU detail controls, keyboard Enter/Space and touch/pointer; exact source rows/cost unaffected. No whole viewport/pipeline/native GPU claim. AST validation only; no browser/build yet. 
