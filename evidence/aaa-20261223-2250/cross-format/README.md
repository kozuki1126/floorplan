# Cross-format fixture support evidence (22:50 JST)

Actual VM Chromium exports JSON, SVG, DXF, CSV, A4 equipment schedule and A3 drawing from the same synthetic import on two isolated snapshots. Each directory has its actual canonical exported JSON and exact browser receipt.

Important normalization boundary: the synthetic input requests 37.125° for the countertop and two POS fixtures, and an invalid distant POS has a support ID. Both imports snap rotation to 30° and remove the invalid support ID. All comparisons below use each exported canonical JSON (30°, missing support). 37.125° + same-ID invalid support is covered in the direct-document regression test, NOT claimed as actual arbitrary-angle import behavior. Separate UX/import investigation is warranted.

Actual grounded POS: prior CSV leaves FL blank; new CSV reports 950 mm and geometrically verified/reference height. A4 now displays FL+950 mm as reference lower elevation. SVG attributes and DXF XDATA/comment agree. Missing support has review status, no numeric FL; DXF UNKNOWN. This is geometric and authored reference, not installation approval.

All 21 CSV fixture dimensions/poses and 63 A4 ID/dimension/pose native strings match canonical JSON. Target fixture SVG vertex error <0.043 micrometres (rounded scale metadata), DXF vertex error <0.481 mm (model coordinates rounded to 0.001 m). All fixture SVG polygons and DXF line coordinates identical between snapshots. A3 1:50 (20 mm per model metre), 420x297 mm media; raster 3360x2376. The three fixture A3 image regions changed 0 pixels. Printed physical measurement and formal JIS conformity not verified.

- prior/new: actual files and observed browser receipts
- scene-input.json: synthetic test input before normalization
- cross-format-audit.json: independent JSON/CSV/XML/DXF/PDF comparison
- grounded-support-comparison.jpg / missing-support-comparison.jpg: actual A4 paper-scale crops
- a3-geometry-comparison.jpg: actual A3 raster view
