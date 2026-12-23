# Registered local dimensions versus plan-axis projection (23:20 JST)

Actual six-format output from the coordinated final build af6e4e0c... (see new/receipt.json), using the same synthetic 37.125-degree native-v4 scene and 23:05 actual prior output. No independent Vite build in this slot.

Independent polygon corner math from canonical JSON verifies all 21 fixtures: 84 projected min/span values and 42 registered local W/D values exactly match CSV, SVG attributes and DXF XDATA to the declared 1 mm rounding. CSV existing columns, all SVG fixture polygons, DXF LINE/TEXT geometry, and all A4 native text spans remain identical. DXF world vertices remain quantized to 0.001 m; the new projection metadata is calculated from authored geometry, not measured from the rounded DXF. X/Y anchor is the unrotated reference rectangle top-left, plan axes X-right/Y-down, not the DXF upward Y axis.

Example: 37.125-degree support counter registered W1500 x D600 mm, its world-plan axis-aligned projection X1558 x Y1384 mm; POS local W360 x D368 mm projects X509 x Y511 mm. These projection envelopes are not actual rotated collision polygons. A4 footer states the reference coordinate and uses the existing equipment CSV for projection ranges. Footer and all report warnings retain distinct meaning.

- prior/new: exact six-format actual results and receipts
- new/check.py: actual browser proof; audit.py: independent XML/DXF/CSV/PDF comparison
- a3-projection-example.jpg: actual A3 image crop with clearly labelled audit-only overlay (not output drawing lines)
- a4-projection-note-comparison.jpg: actual A4 footer before/after
- projection-audit.json: exact all-fixture calculations and comparisons

Formal JIS conformity and physical printed precision remain unverified.
