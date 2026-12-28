{
  "terminal": "OIDN_251_BUILTIN_BEAUTY_PLUS_NORMAL_WITHOUT_ALBEDO_UNSUPPORTED_SOURCE_VERIFIED",
  "installedBinary": {
    "path": "/tmp/oidn-v2.5.1-isolated/unpacked/oidn-2.5.1.x86_64.linux/bin/oidnDenoise",
    "sha256": "1cb3a28ebc99b90d7548b0b8b16f70c163cb59abe8582458a254aa303338269c",
    "actualPriorRunVersion": "2.5.1 CPU RT",
    "priorOfficialRunLogSHA": "2965c58190329ed63d5d0161be1ee87838e807d93e12914f2587572760c582ad",
    "installedReadmeSHA": "410e567b58c1b7e097e88e5a8a6d8fb57049fd02ee7ef937860b456219230cc8"
  },
  "primaryExactTag": {
    "modelSelector": "https://raw.githubusercontent.com/RenderKit/oidn/v2.5.1/core/unet_filter.cpp#L381-L446",
    "rtWeights": "https://raw.githubusercontent.com/RenderKit/oidn/v2.5.1/core/rt_filter.cpp#L3-L55",
    "api": "https://raw.githubusercontent.com/RenderKit/oidn/v2.5.1/doc/api.md#L1160-L1203",
    "blenderInputOptions": "https://raw.githubusercontent.com/blender/blender/v4.3.2/intern/cycles/blender/addon/properties.py#L276-L280"
  },
  "supportedBuiltInBeautyInputs": [
    "color alone",
    "color plus albedo",
    "color plus albedo plus normal"
  ],
  "unsupportedBuiltInBeautyNormalNoAlbedo": true,
  "normalOnlyAuxiliaryModelNotBeautyGuidance": true,
  "customWeightsOutOfScopeNotProvided": true,
  "reason": "With color present, normal and no albedo matches no builtin model selection branch, therefore weightsBlob absent and exact tagged implementation raises unsupported combination of input features. No CLI trial or filter was executed.",
  "sourceGuideFullB64": {
    "rangeReceiptSHA": "ad435f243dac7271d33e8d60d0150dd95a28880f93c6a45e03a94f86e479a93b",
    "observedPriorAlbedoInvalid696": true,
    "priorNormalRangeReceiptPass": true,
    "priorBeautyRangeReceiptPass": true,
    "rawBeautyNormalFilesNotPresentLocally": true,
    "noIndependentFullNewRangeVerificationClaim": true
  },
  "routeDecision": "No beauty+normal guidance experiment; no fake albedo/clamp/prefilter invalid data. Separate source-bound sample-offset architecture and conditional CPU sample-guiding noise experiment.",
  "sampleOffsetPlanGit": "813383e81c4007d3657f540805950b872b9b9a3a",
  "conditionalGuidingPlanGit": "8c85fe54ac7c058ee9eab47440f82762e7c28437",
  "newActualExecution": false,
  "productionAdmission": false
}
