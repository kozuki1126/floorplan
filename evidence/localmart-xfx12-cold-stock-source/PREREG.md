{
  "terminal": "STATIC_LOCALMART_COLD_STOCK_V2_SOURCE_PREFLIGHT_PASS_NO_RENDER",
  "sourcePlan": "f51b341a57096f7065be31a6d2a7fad782aa27b0755f4dab1c5dd36e54a0f094",
  "sourceRaw": "0d75ab973016cc892fe5bdfe5f55c029b017653ebd27f01dfaf15ef90f56808b",
  "sourceNative": "29fd6955f3e94f915dd76383e03dd050028fd39de8c7d4cbf42217c5e850b4e7",
  "V1": {
    "terminal": "HOLD_RAW_TRIANGLE_AABB_INTRUSION",
    "generatorGit": "c1c76efdeaf69f95c9df958d75cc672bd4bad806",
    "failure": "fx-mart-chilled1 tier1 slot0 bottle AABB x[-1.837,-1.773] intersects actual source under-shelf bracket x[-1.839,-1.835] FL838–915; no allowance changed; V2 centers −.30..+.30 rather than −.35..+.35",
    "completeOriginalPreserved": true
  },
  "V2": {
    "generatorGit": "32dd3b40353a9bc294d88092f147d84f7a62a8b0",
    "manifestGit": "35bab94ec7faffe59e5ca324d2dd72908e29de70",
    "wrapperGit": "a42bb46fe4b457a85eebbead4cbda44da1c79694",
    "auditGit": "5d4294a647a85489c87df05f9dda2ac13aad08b6",
    "owners": 6,
    "shelves": 18,
    "shelfPlaneMm": [
      840,
      300
    ],
    "shelfFLmm": [
      710,
      920,
      1130
    ],
    "stock": 126,
    "bottles": 42,
    "cartons": 84,
    "proceduralTriangles": 10920,
    "rawSupportFootprintWitnesses": 630,
    "rawVisibleCenters": 121,
    "projectionEligiblePixels": [
      1833,
      1587,
      1612,
      1663,
      1345,
      1578
    ],
    "sourceGeometryUnchanged": true
  },
  "scope": "Explicit CG-only sealed fictional bottles/cartons, no brands/text/prices, no real stock, inventory quantities, load, actual cooling or hygiene, installation, operating fit. Bounding footprint 5 support witnesses include cylinder corners outside cap, not load contact. All 6 SAR350 actual source shelves; bare gondolas/optional shelves absent and preserved, no imaginary shelf. 3 source external lights and 12 source-linked illustrative actors all arms, 640x360/32spp CPU1 seed17, same existing camera. No denoise due prior strict HOLD. A0/B/A1 historical exact and rollback exact, actual source/import/material/actor guard, no color-response claim outside stock due indirect shadows. Independent source-projected mask and thresholds: 4/6 owners each ≥25% pixels Δ≥20DN and chroma≥25DN fraction increase ≥0.05. Local signal only; human review needed and whole visual HOLD retained.",
  "restore": {
    "/tmp/localmart-cold-stock-manifest-v2.json": "35bab94ec7faffe59e5ca324d2dd72908e29de70",
    "/tmp/localmart-cold-stock-render-v2.py": "a42bb46fe4b457a85eebbead4cbda44da1c79694",
    "/tmp/localmart-cold-stock-audit-v2.py": "5d4294a647a85489c87df05f9dda2ac13aad08b6"
  },
  "run": "blender -b -t 1 --python /tmp/localmart-cold-stock-render-v2.py -- --native /tmp/localmart-xfx12-industry-1255.floorplan.json --canonical /tmp/localmart-xfx12-raw-v2/canonical-source.json --glb /tmp/localmart-xfx12-raw-v2/offline-diagnostic.glb --raw-receipt /tmp/localmart-xfx12-raw-v2/receipt.json --plan /tmp/localmart-xfx12-actor-plan-v2.json --expected-plan-sha f51b341a57096f7065be31a6d2a7fad782aa27b0755f4dab1c5dd36e54a0f094 --independent-raw-receipt /tmp/localmart-xfx12-off-raw-v2-compare.json --camera-receipt /tmp/localmart-xfx12-actor-camera-v2.json --stock-manifest /tmp/localmart-cold-stock-manifest-v2.json --out /tmp/localmart-cold-stock-actual-v2",
  "audit": "python /tmp/localmart-cold-stock-audit-v2.py /tmp/localmart-cold-stock-actual-v2 /tmp/localmart-cold-stock-manifest-v2.json /tmp/localmart-cold-stock-actual-v2-audit.json"
}
