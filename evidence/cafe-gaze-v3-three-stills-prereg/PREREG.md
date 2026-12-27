{
  "scope": "B-only fixed 3 still diagnostic prereg, exact historical W5 direct (original package raw mismatch HOLD) and V3 source gaze static PASS; no actual render yet",
  "sourceGit": "61c8581dd848ee0e3fbc5ae6fe11225b264b987b",
  "sourceSHA": "39be966ef18c3ebe91f951587aa167beac98f8568aff3220044d5f6f57a5e409",
  "V3StaticActualProof": "bf53210d0c9fc43bbde2f35b1e5ea3db50117bee",
  "rawSource": "6d1ad9558e4e65a6e37d961ac97c493c8fa5d6fc9d616aa4c6980f1711cd5d87",
  "nativeSource": "e95789f17a4b1c99762decba0dc460683cb89130fa88758569343e4a370fd2b7",
  "canonicalSource": "540e8848632bf3cd45e7df611b5dc7defd509e32ffb358ffab8bafac4586f098",
  "gazeSidecarSHA": "83992e1768da6ca3ffbfb8ca145bbc9fdd0b0ee8cd8d75d4f5f031014bde0595",
  "poseSetSHA": "d9d937e5342ff32f17db77073dba7977eb5b025366cd7d758c7b0cc960999c62",
  "importedFingerprint": "e855d206fc50213c43b87a2cda0c8df4c705c928c1ae28a6b450030ff1c6754b",
  "geometry": "30 exact native fixture IDs, 186954 imported triangles; no source mesh/material/transform/hide modifications; no W2/C1/CEIL or added source objects",
  "settings": {
    "renderer": "Blender4.3.2 Cycles CPU1 16spp 640x360 RGB8, seed17, adaptive/denoise OFF, AgX exposure0 gamma1, original source pose lens26mm sensor36mm clip50mm",
    "lighting": "one explicitly declared reference light preset from old documented W1/draft recipe, world neutral .65/.45, 3 unchanged area lights only 2600W/8m,1800W/9m,1100W/7m, no artificial ceiling/indoor fixture light rig; illustrative not installed photometry"
  },
  "frames": [
    {
      "index": 250,
      "role": "pickup worktable",
      "timeSeconds": "125/12",
      "staticFirstHit": "Batch_Satin_SUS430_worktop_reference, correct sourceId",
      "review": "actual source table shape and worktop/legs clear, complete visible outline and grounding, no nearby wall or clipped furniture dominating; projected geometry bbox is diagnostic only"
    },
    {
      "index": 281,
      "role": "transition between pickup/display",
      "timeSeconds": "281/24",
      "staticFirstHit": "厨房_kitchen_PortalJamb.001 (unclassified)",
      "review": "actual frame should retain useful visual context and not be dominated by obstructing portal/wall; no target-ID credit at this transition"
    },
    {
      "index": 305,
      "role": "display",
      "timeSeconds": "305/24",
      "staticFirstHit": "Rear_insulated_liner, correct fixture sourceId; front appearance unverified",
      "review": "actual source display outline/front or useful recognisable product cue, not merely rear liner/hidden fixture; if backside/occlusion dominates mark HOLD rather than claiming target visible"
    }
  ],
  "qualityGate": {
    "technical": "exact source/pose/lens/GLB/lighting/imported fingerprint before+after each, 3 original PNG RGB8 CRC/inflate validated, no additions except 3 reference lights+camera",
    "visual": "independent review at actual resolution and no crop: reject poorly readable intended fixture, target cut/mostly occluded, dominant obstructing wall at transition, near clipping, illegible materials/lighting or obvious source incompleteness. Pixel projection bbox/centre-ray role are diagnostics, not visual PASS. All3 independent visual review required before any clip; render completion alone PENDING. Original native ceiling/POS/site/real operations missing; diagnostic not AAA.",
    "video": "not produced; only if separate later decision after three review PASS, retain exact source and frame plan"
  },
  "command": "PYTHONDONTWRITEBYTECODE=1 blender -b -t 1 --python-exit-code 23 --python /tmp/W5-camera-static-lineage/gaze-v3-three-stills.py -- --lineage /tmp/W5-camera-static-lineage --math-dir /tmp/W5-camera-math-v1 --input-dir /tmp/W5b-recovered-inputs --w5-directory /tmp/W5b-PASSIVE-v3-320-B-mobile-stay-three-v8/B --candidate /tmp/W5-camera-static-lineage/cafe-gaze-installed-reference-v3.floorplan-walkthrough.json --out /tmp/W5-camera-static-lineage/gaze-v3-three-stills-actual",
  "rendererAdmission": false,
  "videoAdmission": false,
  "packageAdmission": false,
  "actualStatus": "NOT_RUN source-only; root grants CPU after competing lanes"
}