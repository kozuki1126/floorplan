# Pro tool UI quality programme — 2026-12-25 20:12 JST
User requirement: 「並行してUIデザインもプロツール品質まで高めてください。現在は文字が多すぎる。」
Baseline development source d8898ee63f2a35b28d6f5cc8a216cacc446fb9c5 (24 layouts, 154 registered assets).
Design goal: the floor or 3D canvas is the workstation, not a document sidebar. Keep facts, controls and warnings; reduce persistent verbosity by changing their hierarchy.

## Progressive disclosure and layout
- Persistent: selected mode, current object/level, dimension and quantity values, status, essential action, critical blocker.
- Inspectable: manufacturer identity and source date, estimated vs official details, long explanations, source URLs, installation assumptions, pricing scope. Keep accessible details in context; no information loss or hidden critical blocker.
- Left: compact project/level/zone overview; on an empty plan keep generation actions prominent, while existing layouts place non-current generation actions in a clearly labelled disclosure. Preserve confirmation and history.
- Right: selected fixture heading once, compact W/D/H numeric grid, source state/unknown badges, concise primary warning, disclosure for exact evidence. Invalid/external/edited identities keep full existing warnings. NKB-120 is isolated initial pilot.
- Toolbar/canvas: one state summary per mode, terse visible labels/icons with proper accessible names and keyboard operation; secondary explanatory text in detail/tooltip. Do not suppress software/lightweight rendering or validation limitations.
- Design-language pass: align spacing and numeric columns, consistent label/value/badge contrast and size, 44px practical touch targets for actions, focus state visible, predictable undo/close routes. Avoid tiny all-uppercase metadata.

## Acceptance gates
Compare same document, viewport, fit scale, zoom, panel states, data and selected IDs on 1440/390/320. Capture actual A0/B/A1. Measure persistent text lines/characters, occupied panel height, visible rows and primary-action count, canvas area, minimum click target, overflow, Tab/Shift+Tab and focus restoration. Confirm no geometry/JSON/history/export changes, old workflows intact (empty layout, existing layout, modal, edited/unknown fixture, readonly). Important source/evidence/limits remain discoverable and labels are truthful. Accept improvements only for observed usability scope; do not claim AAA overall or native hardware/JIS certification.
Each pilot should be narrow, reversible and tested independently; combine only after exact overlap check and final clean regression. Baseline screenshot and output receipts remain preservable.
