# Native v4 angle retention: six-format actual consistency (23:05 JST)

No new exporter source changes in this verification slot. The UX import fix preserves valid finite v4 authored rotations; the old actual baseline is the 22:50 six-format export of the same synthetic input. The current actual isolated Vite snapshot hash is recorded in new/receipt.json. No formal JIS certification or physical print claim.

The same input requests 37.125 degrees for the freestanding support counter, its centred surface POS and a distant unsupported POS. Old imported canonical JSON snapped to 30 degrees. New actual canonical JSON retains 37.125 for all three. Only their rotation fields differ across the 21 canonical fixtures. The valid POS retains its support identity and reference lower FL 950 mm; the distant POS still loses its invalid support on import and is explicitly missing/unverified with no invented lower FL.

Cross-format:
- all 21 CSV fixture values and 63 A4 ID/dimension/pose native strings match actual canonical JSON
- exactly three SVG fixture polygons change; their actual SVG edge angles equal 37.125 degrees to floating precision, vertex error <0.043 micrometres due to rounded scale metadata
- exactly 12 DXF lines removed and 12 added (4 per changed fixture), all other lines identical; max target vertex error 0.471 mm, independent CAD audit 0/0
- SVG 1:50 = 20 mm/m; A3 media 420x297 mm; image 3360x2376; comparison images show expected actual rotation difference
- grounded/missing FL references remain aligned across CSV, SVG semantic attributes, DXF XDATA/comment and visible A4 schedule. A4 support text remains raster.

Prior/new directories hold exact six outputs and receipts; new/check.py and audit.py are the actual VM proof scripts. scene-input.json is the synthetic input, not the canonical document.
