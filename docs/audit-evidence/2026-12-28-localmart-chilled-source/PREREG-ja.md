{
  "terminal": "LOCALMART_COLD_GRAPHIC_B32_STATIC_EXECUTABLE_READY_NO_ACTUAL",
  "sourceInitialConceptGit": "51d2e50bd063b1cc992392f33d1183e6208b9691",
  "sourceInitialWallFaceHOLD": {
    "generatorGit": "9f4febe89c5c7febc572d2444117b2271662d8dc",
    "failure": "assumed wall interior y4.725; actual first raw wall hit y4.7200000018, retained"
  },
  "sourceWallV2": {
    "generatorGit": "84a11de98dc10b55b051c8087b874fa36549ddc6",
    "proofGit": "ed5c76eb37a00431050e43759cb21f55d15b3a09",
    "wallSurfaceWitnesses": 33,
    "clearCameraRays": 9,
    "fullGraphicM2": 0.6524
  },
  "accepted32Baseline": {
    "receiptSHA": "adeb91a64ef6bc6da6f4cd055a95493aca9ecbbaa547d376ffe65f0acf10cba9",
    "pngSHA": "e2fe9a6eb52cd3827de739049202d9757b72469c2f903b16a96c21cbbc308c2e",
    "decodedSHA": "d8cced5e7696440a9e35c37f4ba4669a46f16372b9761d175581cf0bf135da7c",
    "originalCameraAuditHoldArchiveGit": "00b5a3f0808436fc275e0ab04aada9ce65b9cc3e",
    "correctedCameraLocalReceiptGit": "0144f166d2cdb6f4e6a1c7a5bf7d2533f8272b55",
    "choice": "B32 same exact prior accepted local composition baseline for ~87s/arm; leave improved B96 and prior OIDN HOLD separate, no comparison mixing."
  },
  "restore": {
    "/tmp/localmart-cold-graphic-manifest-v1.json": "ad0ab00e44c487888c7e730197dcdbde77cc18b9",
    "/tmp/localmart-cold-graphic-render-v1.py": "9d1cbd7fef6c70548e13363aeb43fd5b5cab8693",
    "/tmp/localmart-cold-graphic-audit-v1.py": "4eb7cd172e6365c2a8fc071451d57e4ea7cdbbd5"
  },
  "dependencyRestoreIfAbsent": {
    "/tmp/localmart-close-cold-camera-v2.json": "b4a0781bf70f3391519b6526dee8a89cdb8aa451",
    "/tmp/localmart-close-cold-plan-v2.json": "d31d9f3cacda198e69eac1da5ec40a42c6cbe2a1",
    "/tmp/localmart-cold-stock-manifest-v2.json": "35bab94ec7faffe59e5ca324d2dd72908e29de70",
    "/tmp/render_industry_source_stills_hibiki.py": "53f75f56426af856d0b5cef5b1c366eb8d67c73d"
  },
  "run": "timeout 330s blender -b -t 1 --python /tmp/localmart-cold-graphic-render-v1.py -- --native /tmp/localmart-xfx12-industry-1255.floorplan.json --canonical /tmp/localmart-xfx12-raw-v2/canonical-source.json --glb /tmp/localmart-xfx12-raw-v2/offline-diagnostic.glb --raw-receipt /tmp/localmart-xfx12-raw-v2/receipt.json --plan /tmp/localmart-close-cold-plan-v2.json --expected-plan-sha 86347214e2bc8f44fc7d87aca33e82a44f63b0a771bbdf0c2022914d730f3bd6 --independent-raw-receipt /tmp/localmart-xfx12-off-raw-v2-compare.json --camera-receipt /tmp/localmart-close-cold-camera-v2.json --stock-manifest /tmp/localmart-cold-stock-manifest-v2.json --graphic-manifest /tmp/localmart-cold-graphic-manifest-v1.json --out /tmp/localmart-cold-graphic-actual-v1",
  "audit": "python /tmp/localmart-cold-graphic-audit-v1.py /tmp/localmart-cold-graphic-actual-v1 /tmp/localmart-cold-graphic-manifest-v1.json /tmp/localmart-cold-graphic-actual-v1-audit.json",
  "pureStaticGeometry": {
    "cells": 134,
    "triangles": 268,
    "roles": 3,
    "word": "CHILLED",
    "areaM2": 0.6523999999999998,
    "roleAreaM2": {
      "background": 0.5279247999999994,
      "text": 0.09227520000000036,
      "accent": 0.03220000000000006
    },
    "expectedTotalPixelMask": 16698,
    "expectedCorePixels": {
      "bg": 11492,
      "text": 1498,
      "accent": 694
    },
    "glyphCorePixels": [
      207,
      211,
      224,
      143,
      152,
      301,
      260
    ],
    "nonTargetActualRayCount": 17,
    "graphicTargetActualRayCount": 9
  },
  "scope": "Single coplanar nonphysical CG-only painted graphic in B, own vector lettering with exact existing fictional source frame/accent colors and zone translation. No logo/arrow/required safety signage/source physical mounting or installed SKU. A0/B/A1 all same source/stock/15 source linked actors/world/camera/32spp AngX/seed17. A0/A1 exact prior accepted RGB. First actual failure preserve. No broad mask/non-target image exact claim (indirect reflection possible); 17 non-target source+stock actual ray first hit identity and position/distance 20µm numerical gate, 9 graphic target B only and rollback exact. Local graphic projected coverage+contrast thresholds and candid human text/appearance review. No whole visual or physical admission."
}
