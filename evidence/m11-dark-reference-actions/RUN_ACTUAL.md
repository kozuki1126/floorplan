# Price-conditional exact two CTA actual gate (static only)
Workspace root W=/workspace/scratch/ccdb7c42ce26. Candidate source stage W/price-section-dark-reference-actions-current, baseline W/detail-section-manufacturer-reference-compact-current (d057305060da1b655f6637faaa8b5599a373aab891ad13dcce2884d61d3552d4). Price full/adoption and root exclusive runtime slot prerequisite. Exactly 2 changed paths, 935/937 src hardlink byte exact, no dist copied; don't modify the baseline hardlinks. Source overlay reuses existing verified-only replacements from original source.patch. Source hashes and protected price4/section4/BlackLG7/detail4 in price-section-rebase-manifest.json. Old independent evidence retained.
 
Target related existing TenantEntranceRevealDetailDownload.test.tsx, tenantEntranceRevealDetailSvg.test.ts, tenantFrontageAuthoring.test.ts and related authoring/price tests with max1 worker; tsc; normal Vite candidate root only. Freeze exact candidate dist/index.html SHA in commands. Keep A0/B run directories unique; no retries or masks/gate relaxation on failure.

```sh
W=/workspace/scratch/ccdb7c42ce26
S="$W/m11-dark-reference-actions-static"
A="$W/detail-section-manufacturer-reference-compact-current"
B="$W/price-section-dark-reference-actions-current"
O="$W/price-section-dark-cta-actual-proof"
mkdir -p "$O"
BSHA=$(sha256sum "$B/dist/index.html" | cut -d' ' -f1)
python "$S/run-dark-reference-actions-price.py" "$A/dist" --source-root "$A" \
 --expected-build-sha d057305060da1b655f6637faaa8b5599a373aab891ad13dcce2884d61d3552d4 \
 --mode baseline --widths 1440 1281 390 320 --out "$O/A0" &&
ASHA=$(sha256sum "$O/A0/receipt.json" | cut -d' ' -f1) &&
python "$S/run-dark-reference-actions-price.py" "$B/dist" --source-root "$B" \
 --expected-build-sha "$BSHA" --mode candidate --baseline "$O/A0" \
 --baseline-receipt-sha "$ASHA" --widths 1440 1281 390 320 --out "$O/B"
```

Scope: 7 exact source documents ×4 widths (1440×900; other widths×720). Six genuine prior M11 source cases A/B positive and CDEF negative independently hash-pinned against pure proof; seventh source is original prior M2.3 public QA inline-absent a92eaa3a047561ae9dc4b6f76072c0c10c58e486ad41f471bf980a37f3b29827, not new product/document data. Existing real edit and ready create click+Escape and keyboard Enter+Cancel restore focus (no write). Original HOLD edge and readonly mode remain disabled with explanation, complete negative CDEF source reasons intact. Actual five source choices, Save native Tab/Enter and pointer both download same exact dedicated SVG, clear source/return edge never stale. Native sibling select/details style/semantics exact A/B. Normal JSON/SVG/DXF/CSV/spec CSV byte exact before-after and cross; prior detail PDF gate exact normalized text, geometry, raster, raw equality recorded separately. No WebGL.
 
Each ready A0 actual target legacy white mode/area measured; B exact native action and name, 44px min dimensions, text fully inside box, visible hit center, actual screenshot mode <=80 all channels and near-white interior <15%, effective computed background/foreground contrast >=4.5, actual hover changes border/color & keyboard focus-visible outline. Disabled B buttons dark and native disabled, actual warnings remain visible. Actual button inset2 excludes perimeter for predeclared fill measurement only, no screenshot masking or claim full viewport equality. Raw button/hover/focus and full screenshots preserved. B cross checks exact button semantics and actual A0 element image hashes; normal PNG differences are expected intended style. Any failed check is HOLD or harness issue to diagnose, not a candidate PASS. No claim previous price Fit or full-screen gates approved; optional section strict 3D HOLD independent and unchanged.
