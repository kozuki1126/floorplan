{
  "scope": "Archived app-exported registered bakery/apparel layouts, both preserved unchanged; only synthetic tenantContext references added. Duplicate-id rejection input changes one fixture id in separate disposable copy; no actual duplicate row may enter valid app document.",
  "baseCommit": "95a44b97f5814fc6adb81d6e89b7e0a31b986d55",
  "cases": [
    {
      "tag": "bakery",
      "source": "evidence/aaa-20261225-1257/mgf-combined-2d-price-smoke.zip",
      "entry": "bakery-equipment-line-before.json",
      "sourceSha256": "e4dee5d4607adc42aaafaadf5165d91c7a1271a1dd55e8ae0e493fe6a99c6140",
      "inputSha256": "1114273b248398bac4e93ea6f5fbb81b8c2a3b47f20768e01ca3fc3b19188aab",
      "archiveSha256": "64a62e96bd46d873c999502cc9cbcbc184bf229220f397d4e99ffce262255665",
      "fixtures": 13,
      "uniqueNames": 11,
      "project": "business-sample-bakery-equipment-line",
      "level": "level_ground",
      "context": {
        "schemaVersion": 1,
        "coordinateUnit": "m",
        "mode": "commercial-tenant",
        "id": "audit-compact-bakery",
        "levelId": "level_ground",
        "facilityName": "合成QA施設・実在なし",
        "unitName": "ベーカリー・設備ライン拡張案 ／ 参照検証区画",
        "evidence": {
          "state": "reference",
          "label": "合成QA参照・実在施設/施工承認なし"
        },
        "vertices": [
          {
            "x": 0,
            "y": 0,
            "id": "v0"
          },
          {
            "x": 8,
            "y": 0,
            "id": "v1"
          },
          {
            "x": 8,
            "y": 12,
            "id": "v2"
          },
          {
            "x": 0,
            "y": 12,
            "id": "v3"
          }
        ],
        "edges": [
          {
            "id": "e0",
            "startVertexId": "v0",
            "endVertexId": "v1",
            "role": "party-wall",
            "owner": "tenant",
            "evidence": {
              "state": "reference",
              "label": "合成QA参照・実在施設/施工承認なし"
            }
          },
          {
            "id": "e1",
            "startVertexId": "v1",
            "endVertexId": "v2",
            "role": "party-wall",
            "owner": "tenant",
            "evidence": {
              "state": "reference",
              "label": "合成QA参照・実在施設/施工承認なし"
            }
          },
          {
            "id": "e2",
            "startVertexId": "v2",
            "endVertexId": "v3",
            "role": "mall-front",
            "owner": "tenant",
            "evidence": {
              "state": "reference",
              "label": "合成QA参照・実在施設/施工承認なし"
            }
          },
          {
            "id": "e3",
            "startVertexId": "v3",
            "endVertexId": "v0",
            "role": "party-wall",
            "owner": "tenant",
            "evidence": {
              "state": "reference",
              "label": "合成QA参照・実在施設/施工承認なし"
            }
          }
        ],
        "primaryFrontEdgeId": "e2",
        "commonAreas": [
          {
            "id": "common",
            "name": "合成共用通路",
            "polygon": [
              {
                "x": 0,
                "y": 12
              },
              {
                "x": 8,
                "y": 12
              },
              {
                "x": 8,
                "y": 16
              },
              {
                "x": 0,
                "y": 16
              }
            ],
            "evidence": {
              "state": "reference",
              "label": "合成QA参照・実在施設/施工承認なし"
            }
          }
        ],
        "fixedReferences": [],
        "heightLimits": [],
        "utilityHandoffs": []
      }
    },
    {
      "tag": "apparel",
      "source": "evidence/2026-12-25/apparel-room-east-trial-candidate/warning-actual-architecture-equipment-originals.zip",
      "entry": "warning-actual2d-v2/apparel-smalltop-checkout-before.json",
      "sourceSha256": "2290fdb865a681f8087359e0b59e6e83943ddd067daa6f8ae573131ab173c01b",
      "inputSha256": "70468e1e0cdf18ec328fb27d8855d754be0cdcef363319e46b23e7ece2e23940",
      "archiveSha256": "eff6688e59c857d5925728eff9fc43b2a956b245b3961e3f0beac7873ee6ac78",
      "fixtures": 17,
      "uniqueNames": 8,
      "project": "business-sample-apparel-smalltop-checkout",
      "level": "level_ground",
      "context": {
        "schemaVersion": 1,
        "coordinateUnit": "m",
        "mode": "commercial-tenant",
        "id": "audit-compact-apparel",
        "levelId": "level_ground",
        "facilityName": "合成QA施設・実在なし",
        "unitName": "アパレル・小天板レジ原寸配置検証案 ／ 参照検証区画",
        "evidence": {
          "state": "reference",
          "label": "合成QA参照・実在施設/施工承認なし"
        },
        "vertices": [
          {
            "x": 0,
            "y": 0,
            "id": "v0"
          },
          {
            "x": 10,
            "y": 0,
            "id": "v1"
          },
          {
            "x": 10,
            "y": 10,
            "id": "v2"
          },
          {
            "x": 0,
            "y": 10,
            "id": "v3"
          }
        ],
        "edges": [
          {
            "id": "e0",
            "startVertexId": "v0",
            "endVertexId": "v1",
            "role": "party-wall",
            "owner": "unknown",
            "evidence": {
              "state": "unknown"
            }
          },
          {
            "id": "e1",
            "startVertexId": "v1",
            "endVertexId": "v2",
            "role": "party-wall",
            "owner": "tenant",
            "evidence": {
              "state": "reference",
              "label": "合成QA参照・実在施設/施工承認なし"
            }
          },
          {
            "id": "e2",
            "startVertexId": "v2",
            "endVertexId": "v3",
            "role": "mall-front",
            "owner": "tenant",
            "evidence": {
              "state": "reference",
              "label": "合成QA参照・実在施設/施工承認なし"
            }
          },
          {
            "id": "e3",
            "startVertexId": "v3",
            "endVertexId": "v0",
            "role": "party-wall",
            "owner": "tenant",
            "evidence": {
              "state": "reference",
              "label": "合成QA参照・実在施設/施工承認なし"
            }
          }
        ],
        "primaryFrontEdgeId": "e2",
        "commonAreas": [
          {
            "id": "common",
            "name": "合成共用通路",
            "polygon": [
              {
                "x": 0,
                "y": 10
              },
              {
                "x": 10,
                "y": 10
              },
              {
                "x": 10,
                "y": 14
              },
              {
                "x": 0,
                "y": 14
              }
            ],
            "evidence": {
              "state": "unknown"
            }
          }
        ],
        "fixedReferences": [
          {
            "id": "beam",
            "name": "合成貸主固定物",
            "kind": "beam",
            "owner": "landlord",
            "polygon": [
              {
                "x": 0.4,
                "y": 0.35
              },
              {
                "x": 0.5,
                "y": 0.35
              },
              {
                "x": 0.5,
                "y": 0.5
              },
              {
                "x": 0.4,
                "y": 0.5
              }
            ],
            "bottomFlM": 2.0999,
            "topFlM": 2.5,
            "evidence": {
              "state": "reference",
              "label": "合成QA参照・実在施設/施工承認なし"
            }
          }
        ],
        "heightLimits": [
          {
            "id": "height",
            "name": "合成高さ参考制約",
            "polygon": [
              {
                "x": 0.3,
                "y": 0.3
              },
              {
                "x": 1.5,
                "y": 0.3
              },
              {
                "x": 1.5,
                "y": 0.75
              },
              {
                "x": 0.3,
                "y": 0.75
              }
            ],
            "maxFlM": 2.0999,
            "evidence": {
              "state": "reference",
              "label": "合成QA参照・実在施設/施工承認なし"
            }
          }
        ],
        "utilityHandoffs": []
      }
    }
  ],
  "invalidDuplicate": {
    "tag": "duplicate-id-rejection",
    "inputSha256": "103f0294557a93954b7d4d8ec519ffceadbd34063cf4a0abab9f6ca6d80a5111"
  },
  "expected": {
    "bakery": {
      "rows": 13,
      "conflicts": [],
      "review": 0,
      "reference": 13,
      "firstPageHidden": 6,
      "duplicateNameIds": [
        "fixture-bakery-equipment-line-cart1",
        "fixture-bakery-equipment-line-cart2"
      ],
      "selectId": "fixture-bakery-equipment-line-cart2",
      "uniqueId": "fixture-bakery-equipment-line-frbc"
    },
    "apparel": {
      "rows": 17,
      "conflicts": [
        "fixture-apparel-smalltop-checkout-stock",
        "fixture-apparel-smalltop-checkout-showcase",
        "fixture-apparel-smalltop-checkout-sign"
      ],
      "review": 14,
      "reference": 0,
      "selectId": "fixture-apparel-smalltop-checkout-showcase",
      "duplicateNameIds": [
        "fixture-apparel-smalltop-checkout-fit1",
        "fixture-apparel-smalltop-checkout-fit2"
      ],
      "stockId": "fixture-apparel-smalltop-checkout-stock",
      "showcaseId": "fixture-apparel-smalltop-checkout-showcase"
    }
  },
  "scopeCaveat": "Counts predicted from source geometry and reference contexts; actual A0 must prove them before B. No claim actual facility or required clearances/approval."
}
