import type { FloorTrial } from './rcs612nTrialContract';
// Isolated Near-only planning candidate; Mid/Far are raw evidence, not app assets.
export const W900_TRIAL = {
  "key": "W900-P0-trial",
  "presetId": "storeexpress-61-829-91-1-white-flat-open-w900-h900-reference",
  "shapeKey": "checkout-w900-flat-open-isolated-reference",
  "maker": "ストア・エキスプレス",
  "model": "61-829-91-1",
  "sku": "61-829-91-1",
  "kind": "counter",
  "nominalMm": [
    900,
    600,
    900
  ],
  "closedModelMm": [
    900,
    600,
    900
  ],
  "realOccupiedMm": null,
  "sourceUrl": "https://www.store-express.com/shop/g/g61-829-91-1/",
  "priceSource": "https://www.store-express.com/shop/g/g61-829-91-1/",
  "referencePriceExTaxYen": 72000,
  "priceObservedJst": "2026-12-27",
  "sourceArchive": "cd5a0616e6ac6ef07772804967eb080c2303f0d7",
  "rawReceiptSha256": "51aea48e729b6b9f4f75fd19b666e9cd020c6ebb2ba86d952fcb741edd515e06",
  "layoutExample": "private-cafe-w900-static-fit-comparison-not-sample",
  "layoutStatus": "旧4 gap未充足。配置・予約静的比較のみ、営業・動線・視覚HOLD。",
  "revision": "0.1.0",
  "placement": "floor",
  "admissionScope": "isolated-near-only",
  "appearanceStatus": "illustrative-unverified",
  "installationStatus": "unverified",
  "evidenceStatus": "candidate-visual-HOLD-not-adopted",
  "lods": {
    "near": {
      "sha256": "78dcba9bfdc0c603bf49e4e40375a3125c77bd385e17c23f1905a2a48aa33710",
      "bytes": 100148,
      "roles": [
        {
          "name": "White_coated_wood",
          "role": "static-material-batch",
          "tri": 144,
          "rgb": [
            0.8100000023841858,
            0.8199999928474426,
            0.800000011920929
          ],
          "metal": 0.019999999552965164,
          "rough": 0.6000000238418579
        },
        {
          "name": "White_melamine",
          "role": "static-material-batch",
          "tri": 212,
          "rgb": [
            0.8799999952316284,
            0.8799999952316284,
            0.8500000238418579
          ],
          "metal": 0.019999999552965164,
          "rough": 0.3799999952316284
        },
        {
          "name": "Dark_static_markers",
          "role": "static-material-batch",
          "tri": 1256,
          "rgb": [
            0.017999999225139618,
            0.019999999552965164,
            0.01899999938905239
          ],
          "metal": 0.05000000074505806,
          "rough": 0.6499999761581421
        },
        {
          "name": "Satin_hardware",
          "role": "static-material-batch",
          "tri": 176,
          "rgb": [
            0.5,
            0.5199999809265137,
            0.5299999713897705
          ],
          "metal": 0.75,
          "rough": 0.3199999928474426
        },
        {
          "name": "White_adjuster",
          "role": "static-material-batch",
          "tri": 384,
          "rgb": [
            0.6499999761581421,
            0.6700000166893005,
            0.6299999952316284
          ],
          "metal": 0.029999999329447746,
          "rough": 0.5799999833106995
        }
      ],
      "triangles": 2172,
      "draws": 5
    },
    "mid": {
      "sha256": "32fa61e163d50e23e264ce435271d862e1f9fc9280bd79b56474557a98f65540",
      "bytes": 62296,
      "roles": [
        {
          "name": "White_coated_wood",
          "role": "static-material-batch",
          "tri": 144,
          "rgb": [
            0.8100000023841858,
            0.8199999928474426,
            0.800000011920929
          ],
          "metal": 0.019999999552965164,
          "rough": 0.6000000238418579
        },
        {
          "name": "White_melamine",
          "role": "static-material-batch",
          "tri": 120,
          "rgb": [
            0.8799999952316284,
            0.8799999952316284,
            0.8500000238418579
          ],
          "metal": 0.019999999552965164,
          "rough": 0.3799999952316284
        },
        {
          "name": "Dark_static_markers",
          "role": "static-material-batch",
          "tri": 656,
          "rgb": [
            0.017999999225139618,
            0.019999999552965164,
            0.01899999938905239
          ],
          "metal": 0.05000000074505806,
          "rough": 0.6499999761581421
        },
        {
          "name": "Satin_hardware",
          "role": "static-material-batch",
          "tri": 128,
          "rgb": [
            0.5,
            0.5199999809265137,
            0.5299999713897705
          ],
          "metal": 0.75,
          "rough": 0.3199999928474426
        },
        {
          "name": "White_adjuster",
          "role": "static-material-batch",
          "tri": 224,
          "rgb": [
            0.6499999761581421,
            0.6700000166893005,
            0.6299999952316284
          ],
          "metal": 0.029999999329447746,
          "rough": 0.5799999833106995
        }
      ],
      "triangles": 1272,
      "draws": 5
    },
    "far": {
      "sha256": "8b9d4d97d377c063804f5faf5e2577e43c193aca307a9c4d59af4301fcc8baf7",
      "bytes": 25632,
      "roles": [
        {
          "name": "White_coated_wood",
          "role": "static-material-batch",
          "tri": 144,
          "rgb": [
            0.8100000023841858,
            0.8199999928474426,
            0.800000011920929
          ],
          "metal": 0.019999999552965164,
          "rough": 0.6000000238418579
        },
        {
          "name": "White_melamine",
          "role": "static-material-batch",
          "tri": 84,
          "rgb": [
            0.8799999952316284,
            0.8799999952316284,
            0.8500000238418579
          ],
          "metal": 0.019999999552965164,
          "rough": 0.3799999952316284
        },
        {
          "name": "Dark_static_markers",
          "role": "static-material-batch",
          "tri": 64,
          "rgb": [
            0.017999999225139618,
            0.019999999552965164,
            0.01899999938905239
          ],
          "metal": 0.05000000074505806,
          "rough": 0.6499999761581421
        },
        {
          "name": "Satin_hardware",
          "role": "static-material-batch",
          "tri": 24,
          "rgb": [
            0.5,
            0.5199999809265137,
            0.5299999713897705
          ],
          "metal": 0.75,
          "rough": 0.3199999928474426
        },
        {
          "name": "White_adjuster",
          "role": "static-material-batch",
          "tri": 128,
          "rgb": [
            0.6499999761581421,
            0.6700000166893005,
            0.6299999952316284
          ],
          "metal": 0.029999999329447746,
          "rough": 0.5799999833106995
        }
      ],
      "triangles": 444,
      "draws": 5
    }
  }
} as const satisfies FloorTrial;
