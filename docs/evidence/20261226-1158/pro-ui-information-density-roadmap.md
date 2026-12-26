# floorplan Professional UI: information density roadmap (2026-12-26 11:54 JST)

## Current verified baseline
- Development branch runtime commit `175a06c0e2ceb78bb440062cdf2fb8f744a12045`, build `f54ec7f1903280ab9e052ed49dfb919ae78e550922161921c572170fad04147d`. No production deployment.
- Default regression: 345 actual test files / 3,664 tests, 315 documentation indexes. No formal JIS or native GPU certification.
- Actual four-width tenant constraint compact proof: 2,460 checks, unique/non-conflict internal IDs fold into detail, same-name/ambiguous/conflict IDs remain visible. Bakery first eight row list 1,588→1,462px desktop, 1,556→1,412px 390px, 1,754→1,610px 320px. The dense header before first row is still about 289px on desktop. Only two full equipment rows are visible in the reviewed 1440px viewport.
- Actual 7 ramen layouts × three widths noodle source comparison, 1,203 checks: default collapsed, source/actual requirements separate from synthetic comparison. Large detail remains text-dense when expanded, intentionally not visible by default.
- Native planning select style visual A/B four widths: near-white area ~93%→~2%, contrast14.864; keyboard/options, layout, design and ordinary outputs preserved.

## Design principles and priorities
**Primary workspace:** the canvas and selected object must dominate; controls related to the active mode/selection should be immediate. Context and source detail should open on intent rather than repeat across the page. Critical uncertainty, interference, source/installation status must never be hidden behind aesthetic simplification.

| priority | candidate | target | explicit preservation |
| --- | --- | --- | --- |
| P0 | Tenant reference review row/header compaction | filter label and independent live page count on same wrapping row; tighten non-critical margins/padding; first-eight list height −100px desktop / −80px mobile and header −18px desktop, no mobile header growth | all safety text, full ambiguous/conflict IDs, exact dimensions, 44px controls, selection/focus/page/filter, six exports |
| P0 | Planning comparison readability | concise one-line equipment purpose and status; facts grouped as model/nominal WxDxH, capacity/method, deviation, source; avoid repeated manufacturer labels by group where exact identity remains explicit | seven noodle and all original comparison guards; fold only noncritical repetitive context; unknowns/requirements remain explicit; no placement/price/quantity change |
| P1 | Selection-first 2D inspector | primary object identity, dimensions, transform, placement states at top; actions as concise labels/icons with visible selected/disabled states, tooltips/AX; advanced editing disclosed by intent | 0.1mm precision, dimensions/negative coordinates, support/lock/retired semantics, abrupt input/Undo/Redo; no shorthand that confuses stock and custom |
| P1 | Mode-specific right sidebar | 2D design / 3D render / calculation / review / output have distinct priorities; suppress duplicate commands only if existing equivalent direct accessible route verified | existing tabs/keyboard; no hiding pending warning or blocking command; no new data mutations; from each mode exact return/selection |
| P2 | Workspace composition | evaluate adjustable panel width/collapse in desktop and explicit mobile drawer; preserve current document and fit/center unless user invokes it | canvas measured geometry, selection, view state, viewport scroll, drawer modal focus, no clipping, responsive and touch |
| P2 | Export and calculation mode | group primary actions into drawing, quantities/cost, source/reference; secondary details and certification caveats adjacent to result | normal SVG/DXF/PDF/JSON/CSV exact, manufacturer reference vs estimates, source/actual distinction; no standards compliance claims |

## Actual evaluation protocol
Use fixed screen/camera/clock and representative registered layouts (ramen, bakery, apparel, mini-super plus synthetic tenant reference conditions distinct from a real lease). Each scope must pass 1440, 1281, 390, 320 widths; actual viewport screenshot not locator tall capture. Compare screenshot before/after and preserve raw JSON/SVG/DXF/fixtures, zones and specifications CSV; price/quantity and document must remain invariant for presentation-only tasks. Independent checks: control count/order/AX, 44px min, native keyboard/pointer, focus/scroll restore, no horizontal overflow, immutable warnings, rows/panel height and useful content in viewport. Measure repeated text/visible state only as supporting evidence, not a reason to reduce critical meaning. A/B/A or capture guard where appropriate. Any failed case stays HOLD with raw evidence; address root cause or pivot, never lower threshold to pass. Actual rendering and native GPU tests remain independent.

## Next sequence
1. Tenant header/row compaction stage from adopted949; preserve previous compact state and use exact current baseline actual receipts.
2. Long-run checkout source comparison (11 uncovered real reservation frames, not generic new products) and BL029 depth deficit readout with distinct source identities. Introduce in compact existing disclosure patterns, no auto placement. Keep SPF/noodle hooks intact.
3. Review actual 2D selected-fixture workflow with all precision and support/lock gates; design targeted improvements in parallel with static asset generation.
4. Independent façade renderer and materials diagnostics only after quiet performance gate; no blanket AAA certification.
