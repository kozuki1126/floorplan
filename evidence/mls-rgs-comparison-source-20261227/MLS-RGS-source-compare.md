{
  "scope": "Read-only source research, no model/registration/placement/requirement/cost/geometry changes. Separate gas appliance catalogue identities, not operation/installation guidance.",
  "base": "f239db7aa7719abb3003f90fabcb6907bbc15394",
  "sources": {
    "MLS_product": "https://www.maruzen-kitchen.co.jp/product/warmer-all/gas-range/item-rgr_180/",
    "MLS_catalog_jp": "https://www.maruzen-kitchen.co.jp/catalog/pdf/41201.pdf#page=35",
    "MLS_catalog_en": "https://www.maruzen-kitchen.co.jp/eng/product/download/catalogue/PDF/51201.pdf#page=35",
    "MLS_individual_en": "https://www.maruzen-kitchen.co.jp/eng/product/search/GRG/PDF/180.pdf#page=1",
    "MLS_drawing": "https://www.maruzen-kitchen.co.jp/pdf/syouninzu/MLS-096CB.pdf",
    "RGS_product": "https://maruzen-kitchen.co.jp/product/warmer-all/gas-range/item-rgr_040/",
    "RGS_catalog": "https://www.maruzen-kitchen.co.jp/catalog/pdf/41201.pdf#page=16",
    "RGS_drawing": "https://www.maruzen-kitchen.co.jp/pdf/syouninzu/RGS-H096D.pdf"
  },
  "results": {
    "MLS": {
      "sku": "MLS-096CB",
      "nominalMm": [
        900,
        600,
        450
      ],
      "catalogueBurners": {
        "count": 2,
        "diameterMm": 175
      },
      "stockpotDiameterSourceMm": [
        270,
        390
      ],
      "guardStatus": "back and side guards optional; not included in basic nominal comparison, optional fitted full envelope unknown",
      "nominalTopHeightMm": 450,
      "actualMaxEnvelope": null,
      "modelStatus": "not in adopted asset ledger or fixture registry"
    },
    "RGS": {
      "sku": "RGS-H096D",
      "nominalMm": [
        900,
        600,
        450
      ],
      "catalogueBurners": {
        "count": 2,
        "diameterMm": 190
      },
      "stockpotDiameterSourceMm": [
        270,
        400
      ],
      "backGuardAboveTopMm": 550,
      "sideGuardAboveTopMm": 350,
      "heightArithmeticWithBackGuardMm": 1000,
      "actualMaxEnvelope": null,
      "modelStatus": "not in adopted asset ledger or fixture registry",
      "drawingNumber": "10164",
      "drawingPrintedDate": "2025-02 (PDF title 24.2 not used as printed date)"
    },
    "potComparison": "Documented ranges differ: upper catalogue diameter +10 mm only. No equivalence inferred. Actual pot/contents/volume/weight/throughput/operational requirements unknown.",
    "heightComparison": "Both base nominal H450; RGS drawing dimension chain 450+550=1000, side 350 above nominal top. MLS optional guard mounted dimensions unknown. No automatic fit or installation inference.",
    "sourceLimitation": "JP catalogue p35 search index accessible, direct PDF fetch failed in web tool; manufacturer English full p35 and product-specific PDF exact text separately confirm MLS 270–390 (not MLS-066CB 270–450). RGS individual direct PDF text and image verified independently, printed 2025.2. No external images copied."
  },
  "businessScope": {
    "ledger": "BL-036 backlog P0, existing MIHL-10 electric registered, requires separate actual need; seven source gaps P1 and unplaced, no requiredRectMm, no derived residual width/depth or capacity/fulfillment, no auto selection or source price rollup. No model registrations for MLS or RGS in adopted current source.",
    "originals": {
      "ramen-bs096-width-trial": {
        "path": "assets/samples/ramen-bs096-width-trial.json",
        "fileSHA": "5e709f996033a1399940d5b1e963b6f42584ba9d86cdf5202cb6157ad4fe0c44",
        "fixtures": 23,
        "gaps": 5,
        "gap": {
          "key": "soup",
          "label": "スープ用機器",
          "priority": "P1",
          "reason": "業態の必要設備。原寸型番・設置条件を確認して制作/実装",
          "sizeBasis": "設計仮予約寸法（製品寸法ではない）",
          "placementState": "unplaced",
          "backlogIds": [
            "BL-036"
          ]
        }
      },
      "ramen-mihl10-reference-trial": {
        "path": "assets/samples/ramen-mihl10-reference-trial.json",
        "fileSHA": "d46538b9dbc1096f0a43d951ffb99d2293d84004e6ca63ceb7f3354eed5b0207",
        "fixtures": 24,
        "gaps": 5,
        "gap": {
          "key": "soup",
          "label": "スープ用機器",
          "priority": "P1",
          "reason": "業態の必要設備。原寸型番・設置条件を確認して制作/実装",
          "sizeBasis": "設計仮予約寸法（製品寸法ではない）",
          "placementState": "unplaced",
          "backlogIds": [
            "BL-036"
          ]
        }
      },
      "ramen-hr120bt-cold-access-trial": {
        "path": "assets/samples/ramen-hr120bt-cold-access-trial.json",
        "fileSHA": "50babc7971c3399dac3c78ce9c612c45aea0a0bdb519187e8614d96c832ab552",
        "fixtures": 22,
        "gaps": 5,
        "gap": {
          "key": "soup",
          "label": "スープ用機器",
          "priority": "P1",
          "reason": "業態の必要設備。原寸型番・設置条件を確認して制作/実装",
          "sizeBasis": "設計仮予約寸法（製品寸法ではない）",
          "placementState": "unplaced",
          "backlogIds": [
            "BL-036"
          ]
        }
      },
      "ramen-quick": {
        "path": "assets/samples/business-samples-linked.json",
        "fileSHA": "f02cc25d04545c9cd7658cc85e218a54cafd0b057c008221e79a7c17e6c3ce15",
        "fixtures": 21,
        "gaps": 5,
        "gap": {
          "key": "soup",
          "label": "スープ用機器",
          "priority": "P1",
          "reason": "業態の必要設備。原寸型番・設置条件を確認して制作/実装",
          "sizeBasis": "設計仮予約寸法（製品寸法ではない）",
          "placementState": "unplaced",
          "backlogIds": [
            "BL-036"
          ]
        }
      },
      "ramen-fryer-extension": {
        "path": "assets/samples/ramen-fryer-extension.json",
        "fileSHA": "e9d07b2aa0a6d23de359ab67a8bca2e8844828ccf38f8e41b0742f7335020c74",
        "fixtures": 22,
        "gaps": 5,
        "gap": {
          "key": "soup",
          "label": "スープ用機器",
          "priority": "P1",
          "reason": "業態の必要設備。原寸型番・設置条件を確認して制作/実装",
          "sizeBasis": "設計仮予約寸法（製品寸法ではない）",
          "placementState": "unplaced",
          "backlogIds": [
            "BL-036"
          ]
        }
      },
      "ramen-vtb20-estimated-ticket-trial": {
        "path": "assets/samples/ramen-vtb20-estimated-ticket-trial.json",
        "fileSHA": "be7a66b74c9c3d643e42af173a5da4ee0c03b6975187f084b800985f9c95adbb",
        "fixtures": 25,
        "gaps": 5,
        "gap": {
          "key": "soup",
          "label": "スープ用機器",
          "priority": "P1",
          "reason": "業態の必要設備。原寸型番・設置条件を確認して制作/実装",
          "sizeBasis": "設計仮予約寸法（製品寸法ではない）",
          "placementState": "unplaced",
          "backlogIds": [
            "BL-036"
          ]
        }
      },
      "ramen-mrycl06-fixed-trial": {
        "path": "assets/samples/ramen-mrycl06-fixed-trial.json",
        "fileSHA": "d4839228140dd3e3535e35037ba7ad128728ca826e8cdcf0edd85e5daf569562",
        "fixtures": 23,
        "gaps": 5,
        "gap": {
          "key": "soup",
          "label": "スープ用機器",
          "priority": "P1",
          "reason": "業態の必要設備。原寸型番・設置条件を確認して制作/実装",
          "sizeBasis": "設計仮予約寸法（製品寸法ではない）",
          "placementState": "unplaced",
          "backlogIds": [
            "BL-036"
          ]
        }
      }
    }
  },
  "candidatePlan": "If later authorized, only strict exact-original source detail optional disclosure, source links/short nominal H+guard height and documented pot diameter rows. Use separate candidate IDs if raw evidence/model gates eventually pass; no read/write of normal geometry, source gap, quantity, price or demand. Negative cases: changed source/layout/level/gap classification, other category, missing source, duplicate; default closed compact UI, explicit unknown. No use as cooking/installation/operation assessment."
}
