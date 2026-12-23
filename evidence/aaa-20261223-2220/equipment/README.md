# Equipment schedule native identifier evidence (2026-12-23 22:20 JST)

Actual VM Chromium A4 export using the isolated build in the receipts, followed by PyMuPDF/pypdf extraction and raster-image inspection. The prior scene has 20 fixture records. All 20 complete ASCII fixture/level ID lines and 40 existing numerical dimension/pose lines extract exactly. Three A4 pages retained. The alternate scene exercises a Unicode ID and an overlength ASCII ID: both remain raster, with the long line wrapped; 18 other IDs and all 40 numerical facts remain selectable. Neither manufacturer text nor arbitrary names are claimed to be native.

Normal export: 888635 -> 714183 bytes. Across all 20 ID lanes the raster dark-pixel sum is 56127 -> 0, so native text is not duplicated underneath. Outside padded row boundaries remaining pixel differences localize to the footer timestamp. Physical print, formal JIS conformity, and commercial CAD verification are not asserted here.

- actual.pdf and fallback.pdf: actual exported files
- id-comparison.jpg and fallback-crop.png: same-paper-scale actual PDF renders
- geometry-audit.json: full text-value, page dimension, native operator, and raster-layer checks
- *-receipt.json: exact build/output hashes and browser error status
- scene.json / fallback-scene.json: exact synthetic test imports
