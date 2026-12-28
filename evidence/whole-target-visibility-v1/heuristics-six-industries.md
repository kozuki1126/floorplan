{
  "schemaVersion": 1,
  "scope": "prospective measured camera framing heuristics for fictional industry samples; not retroactive or quality certification",
  "sourceVisibilityEvidence": {
    "manifestGit": "cd17d03e55080c310a06def39c1db6824d5cecce",
    "actualArchiveGit": "6ea230e5d08c03f4c0f4c994550b6c81133aa7f0",
    "receiptSHA": "0335a5d408f2e40e8d81a2bc8e967244bfc2706e5c00f2bbd2d4c80fa844c41f",
    "v3CheckoutStillSHA": "c97e2285c87107bded012c5b5a86c4087a7c6494384b5ddb29d3837fa22f7786",
    "v3CheckoutVisibleViewportFraction": 0.06986111111111111,
    "v3CheckoutTargetFirstFraction": 0.9289012003693444
  },
  "universal": {
    "requireSourceNativeCanonicalRawAssetHashAndImportedFingerprint": true,
    "requireCameraPurposeBeforeProbe": true,
    "eyeHeightMm": "explicit per source plan; 1620 default only for historical eye-level samples",
    "eyeClearanceMm": 230,
    "nearProbeMm": 350,
    "requireCenterTarget": true,
    "targetRayMinimumOf5": 3,
    "requireTargetClipPlaneAllVertices": true,
    "maskGrid": [
      160,
      90
    ],
    "targetOnlySilhouetteDenominator": true,
    "externalOcclusionFromFullSceneFirstHit": true,
    "maskTiesOrInconsistent": "HOLD until clarified; do not merge with visible",
    "intrinsicDepthLayers": "reported separately; neither external occlusion nor physical self-collision",
    "context": "explicit named context/source IDs and intended view; no arbitrary auto-object visibility claims; no hidden source/wall change",
    "frontOrientation": "asset front axis from registered product evidence only; no inference from screen appearance",
    "physicalClearanceUnknown": true,
    "noMaterialTransmissionOrPixelVisibilityClaim": true
  },
  "prospectiveShotProfiles": [
    {
      "id": "equipment-hero",
      "intent": "whole independently verified fixture, service/product form legible",
      "minProjectedMargin": 0.04,
      "minConvexHullInFrameFraction": 1,
      "minTargetFirstFraction": 0.95,
      "minVisibleSilhouetteViewportFraction": 0.1,
      "minTargetOnlySilhouetteViewportFraction": 0.12,
      "frontFacingAngleDegreesMax": 45,
      "frontAngleOnlyIfExplicitlySourceBacked": true,
      "preferredLensMm": [
        24,
        45
      ],
      "wideLensUnder20": "distortion REVIEW separate, cannot automatically admit hero",
      "actualVisualRequired": true
    },
    {
      "id": "context-aisle",
      "intent": "aisle or service area with registered fixture anchor, room context intentional",
      "minProjectedMargin": 0.04,
      "minConvexHullInFrameFraction": 1,
      "minTargetFirstFraction": 0.9,
      "minVisibleSilhouetteViewportFraction": 0.025,
      "frontFacingAngleDegreesMax": null,
      "preferredLensMm": [
        24,
        35
      ],
      "actualVisualRequired": true
    },
    {
      "id": "intentional-detail",
      "intent": "specific product feature crop; separate feature identity/mesh provenance, not whole product shot",
      "wholeTargetMetrics": "report, not pass as whole target",
      "requireExplicitFeatureSourceAndComposition": true,
      "requireActualVisual": true
    },
    {
      "id": "tenant-facade-or-room",
      "intent": "architectural source envelope/facade/tenant context; not verified-fixture mask scope by default",
      "currentMaskSupport": "HOLD for non-fixture source target; independent role/provenance extension needed",
      "requiredBeforeEvaluation": [
        "exact tenant boundary/standalone envelope source identity",
        "frontage and intended facade geometry",
        "expected feature masks with explicit source ID"
      ],
      "actualVisualRequired": true
    }
  ],
  "industryPriority": [
    {
      "industry": "cafe",
      "hero": "registered pickup or display; no unplaced order counter as target",
      "context": "customer seating/serving route"
    },
    {
      "industry": "ramen",
      "hero": "registered kitchen equipment",
      "context": "service counter and dining lane; unknown placement separate"
    },
    {
      "industry": "bakery",
      "hero": "registered display/production window equipment",
      "context": "sales and production separation"
    },
    {
      "industry": "convenience",
      "hero": "registered checkout or chilled SKU",
      "context": "central aisle and surrounding merchandising"
    },
    {
      "industry": "apparel",
      "hero": "registered garment fixture only; empty stock status explicit",
      "context": "tenant entrance, fitting, aisle"
    },
    {
      "industry": "mini-super",
      "hero": "registered chilled/produce equipment",
      "context": "replenishment and shopper loop"
    }
  ],
  "noAutomaticQualityPass": true,
  "noNativeEdit": true,
  "noNewCameraOrRender": true,
  "rule": "All numerical gates are future creative planning criteria, not physical standards or retroactive V1–V3 decisions; actual render/critique mandatory and may remain HOLD despite geometry gate.",
  "rendererAdmission": false,
  "videoAdmission": false,
  "packageAdmission": false
}
