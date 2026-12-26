# ViewPanel next UX: single-floor empty vertical connection card only
Status: STATIC DIAGNOSIS AND PREREGISTRATION. No source changes or actual measurement yet.
Previous visual discovery: exact KPI select44 v2 image B-320/ordinary reached the next 階段・EV card. Do not claim a measured height gain before fresh A0.

## Source
Latest candidate `sar450-m12-facade-kpi-select44-current1020-v2/src/components/ViewPanel.tsx`, section aria-label="階間接続" around line 310. Current one-level view shows:
- `otherLevels.length === 0`: 「階を追加すると、避難・バリアフリー動線を結ぶ階段またはEVを登録できます。」
- Unconditional final `p.hint` around line 489: 「全館動線は最低FL階の出入口を外部避難点とし、各乗降点までの平面経路、通行方向、バリアフリー属性を含めて評価します。」
These are informative when only one floor and no active connections; two paragraphs precede actual display-template controls. They are not to be deleted.
- `verticalTargetLevels.length===0` role=status is a real FL restriction, and multi-level activeConnections===0 warning is actual unconnected full-building route status. Neither may be hidden.
- Existing connections' status/derived dims, proposal/auto-calculate, delete, editable/locked endpoint, staircase wheelchair warning, EV stop checkboxes, all geometry fields remain exact.

## Narrow candidate
Only when `otherLevels.length === 0 && activeConnections.length === 0`, maintain section h2/tag; use one visible native summary "単一階・階間接続なし" and compact "詳しく" indicator; min-height44, font not below baseline. The former exact two p strings remain expanded beneath it. Space stopPropagation (not preventDefault) matching native existing safe pattern; Enter native. Readonly disclosure remains navigable; no project handler, source schema, geometry, evaluation, exports, score or repair change. Preserve other branches DOM literally. Do not collapse actual warnings in multi-floor or move real operations.

## Actual preregistered gates
Fresh latest-adopted A0/B/A1 at 320,390,1440, identical source/clock. Public selected sample with exact one floor and zero active connections (assert JSON before any measurement). Use scrollIntoView section top and fixed actual after-fonts measurement; record raw bounding boxes, body/client and scroll widths, next section template controls and viewport visibility. A0/B/A1 native control text and source geometry/ordinary JSON, SVG, DXF, fixture/zone/specification CSV exact before/after. Use adopted Fit witness fixed offsets 2500/4000/5000 and actual CTM/extent/selection; raw attr also record. No whole viewport pixel promise. 
- Candidate collapsed section/class status readable with no clip/overflow; all previous texts on public open, exact string content, proper details/summary Accessibility tree name/role/expanded. Summary target >=44 actual; click/Space/Enter open-close native, no global pan/mutation or focus loss.
- On ordinary single-floor card: section height reduction >=24px, following "表示テンプレート" heading relative position advance equals target card height reduction within 1px, count of fully visible four template buttons not lower and at least one width gains actual actionable control in same viewport. If not, revert/defer; no tiny fonts or hidden warning.
- In readonly same summary native operation, no source change or disabled state regression. Public template switching and projection test only if exact saved data unchanged or reverted by actual documented operation; no hidden mutation.
- Negative controls must include explicit multi-level with eligible target, near-FL rejected target, no active connection warning, existing stair+EV with valid/invalid and locked endpoints (registered synthetic QA docs, no arbitrary desired geometry changes). All non-target text/role/controls/order/options/disabled/geometry local DOM exact from baseline; no new disclosure. Existing warn states/validation and normal six exports exact. 
- No action to auto-repair/add/delete in candidate test; any actual existing source bug is separate HOLD.

Build/test/browser only after root authorization. A0 baseline discovery before code. If baseline already compact or true net gain under24, stop and prioritize a different workflow.
