# Equipment schedule native maker/model evidence (2026-12-23 22:35 JST)

Actual VM Chromium A4 export on the isolated source snapshot in the receipt, compared against the 22:20 actual PDF of the same 20-fixture synthetic scene.

12 complete registered maker/ASCII-model cells are now selectable. All 12 strings match the entered fixture fields; existing 60 native ID/numeric spans (including their exact PDF coordinates) are unchanged. Three A4 pages and one raster per page remain. Registered values are not a claim of certified manufacturer specifications. The remaining mixed-Unicode POS model and seven unset manufacturer/model cells remain raster; model fallback crop shows the POS field wrapped without truncation.

File size 714183 -> 631102 bytes. Independent PyMuPDF/pypdf audit confirms native text counts, right-column fit, all converted row rasters blank (dark pixels 25634 -> 0), and other raster regions equal except export/import timestamp footer. Physical print and JIS certification not asserted.

- actual.pdf: actual new export
- model-comparison.jpg: same-paper-scale render, old and new
- unicode-model-fallback.png: actual retained mixed-script POS model
- geometry-audit.json: extracted text and coordinates, raster-lane counts
- *-receipt.json: observed hashes and errors
- scene.json: synthetic imported QA document
