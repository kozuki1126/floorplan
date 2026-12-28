{
  "terminal": "LOCALMART_CHILLED_B96_SOURCE_ONLY_READY_NO_ACTUAL",
  "baselineGraphicActualArchiveGit": "06112173c5ae7c258b330325313a70b353dd68d4",
  "baselineGraphicReceiptSHA": "0cbcee80713cb88d03573b14368d579416705c88a950e6a462bdbf965bd85f54",
  "baselineGraphicAuditSHA": "8c611618c5b0e4ca7873362b3e774edab2056d68cea8ad2dd543213271337f04",
  "baselineGraphicB32ImageSHA": "38e9e1c2be3d6f66f638c0543019296dfbe0c09b766d84f69fc47be51b71d5b3",
  "separateNoGraphic96ActualArchiveGit": "b2c35d9d89814248c4bd3f2c440ce4c8362475ed",
  "priorOIDNHOLDSeparate": "8f499171f0d83be0c9f28db47a7c6abcf9132624",
  "roiFreeze": {
    "generatorGit": "9fc57e3fcdf0c2d219da572342dbbc118dac8dca",
    "manifestGit": "1d2833e17ca194296541407baeee8e2c9b8b696a",
    "fourFlatRegions": [
      {
        "name": "wall-back-cell9",
        "boxXYXY": [
          20,
          20,
          44,
          44
        ],
        "noise32DN": 21.212599999999988,
        "medianLuma32DN": 140.6768,
        "source": "same plane raw 9 witness from original ROI prereg; graphic non-target"
      },
      {
        "name": "case1-body",
        "boxXYXY": [
          20,
          276,
          44,
          300
        ],
        "noise32DN": 17.99799999999999,
        "medianLuma32DN": 175.8175,
        "source": "same plane raw 9 witness from original ROI prereg; graphic non-target"
      },
      {
        "name": "case2-body",
        "boxXYXY": [
          84,
          276,
          108,
          300
        ],
        "noise32DN": 17.85300000000001,
        "medianLuma32DN": 176.7132,
        "source": "same plane raw 9 witness from original ROI prereg; graphic non-target"
      },
      {
        "name": "graphic-background",
        "boxXYXY": [
          180,
          20,
          204,
          44
        ],
        "noise32DN": 17.853599999999997,
        "medianLuma32DN": 58.1508,
        "source": "first row-major 24×24 wholly inside projected graphic background core on 32px grid"
      }
    ],
    "threeEdges": [
      {
        "id": "outer-top",
        "xSpan": [
          250,
          390
        ],
        "preRows": [
          67,
          76
        ],
        "postRows": [
          86,
          95
        ],
        "crossingWindow": [
          77,
          87
        ],
        "baselineContrastDN": 31.578649999999982,
        "baselineLocationPx": 82.50268724286774,
        "baselineWidthPx": 3.5770000939922966
      },
      {
        "id": "fascia-opening",
        "xSpan": [
          250,
          390
        ],
        "preRows": [
          100,
          110
        ],
        "postRows": [
          120,
          130
        ],
        "crossingWindow": [
          111,
          123
        ],
        "baselineContrastDN": 114.60250000000002,
        "baselineLocationPx": 116.29845957148223,
        "baselineWidthPx": 1.4480656908377654
      },
      {
        "id": "graphic-top-edge",
        "xSpan": [
          180,
          204
        ],
        "preRows": [
          3,
          9
        ],
        "postRows": [
          22,
          28
        ],
        "crossingWindow": [
          10,
          20
        ],
        "baselineContrastDN": 104.03659999999996,
        "baselineLocationPx": 15.0401502715944,
        "baselineWidthPx": 1.6405946252629722
      }
    ],
    "sourceStockGraphicMasksPriorExact": true
  },
  "restore": {
    "/tmp/localmart-chilled-96-render.py": "3ae850a6fb07307965979695171dab30acc120e8",
    "/tmp/localmart-chilled-96-audit.py": "89ea66fdf39aed32b831e5effadfcfa6cfab6858",
    "/tmp/localmart-chilled-96-rois.json": "1d2833e17ca194296541407baeee8e2c9b8b696a"
  },
  "run": "timeout 330s blender -b -t 1 --python /tmp/localmart-chilled-96-render.py -- --native /tmp/localmart-xfx12-industry-1255.floorplan.json --canonical /tmp/localmart-xfx12-raw-v2/canonical-source.json --glb /tmp/localmart-xfx12-raw-v2/offline-diagnostic.glb --raw-receipt /tmp/localmart-xfx12-raw-v2/receipt.json --plan /tmp/localmart-close-cold-plan-v2.json --expected-plan-sha 86347214e2bc8f44fc7d87aca33e82a44f63b0a771bbdf0c2022914d730f3bd6 --independent-raw-receipt /tmp/localmart-xfx12-off-raw-v2-compare.json --camera-receipt /tmp/localmart-close-cold-camera-v2.json --stock-manifest /tmp/localmart-cold-stock-manifest-v2.json --graphic-manifest /tmp/localmart-cold-graphic-manifest-v1.json --out /tmp/localmart-chilled-96-actual-v1",
  "audit": "python /tmp/localmart-chilled-96-audit.py /tmp/localmart-chilled-96-actual-v1 /tmp/localmart-cold-graphic-manifest-v1.json /tmp/localmart-chilled-96-rois.json /tmp/localmart-chilled-96-actual-v1-audit.json",
  "gates": {
    "noiseReductionEach": 0.25,
    "noiseReductionStrong": 0.35,
    "noiseReductionStrongCount": 3,
    "medianShiftDN": 10,
    "edgeContrastRetention": 0.75,
    "edgeMinContrastDN": 15,
    "edgeShiftPx": 2,
    "edgeWidthGrowthPx": 2,
    "overallLetterContrastRetention": 0.75,
    "overallLetterMinContrastDN": 25,
    "eachGlyphContrastRetention": 0.75,
    "eachGlyphMinContrastDN": 15,
    "accentContrastRetention": 0.75,
    "accentMinRGBDistance": 5
  },
  "scope": "One 96 sample-only CPU1 no alternate camera, no OIDN native, no source/stock/graphic/material/light/AgX/seed change, exact same accepted B32 actual stock/graphic 268 tri and 17+9 actual first hit rays; prior no-graphic 96 not baseline. A0 sign-free historical close and A1 rollback prior exact unchanged. B32 sign is frozen baseline. Observed B32 ~84.1s, estimated B96 ~252s, timeout330. Source-based 4 regions and 3 edges plus exact 7 glyph projected masks, no candidate observed. All4 noise reduction≥25%, ≥3≥35%, brightness shift≤10; 3 edges retained≥75%, shift/width growth≤2px; text all7 and overall contrast 75% of accepted B32 and absolute min, accent same. Human visual readability and grain assessment; no whole AAA/native/installation/photometry."
}
