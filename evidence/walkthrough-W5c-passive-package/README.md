{
  "scope": "W5c separate future production package passive CG policy (not part of W5b adoption, no source change)",
  "why": "Current adopted passive source can create physically useful non-emissive white registered ceiling CG while preserving original ordinary/CG data. W5b only two legacy policies to preserve semantic accuracy. W5c explicitly joins passive option with camera plan; no renderer/video/audio automation.",
  "userWorkflow": [
    "Export tab > 動画制作パック > 天井: 含む（登録のみ）/省略（断面表現）/標準白天井・補助発光なし（試作）. Third option explicit, not default; only supported if source has at least one registered mat_ceiling_white ceiling with corresponding category ceiling definition. If conditions unavailable, disable option and short reason, don't auto-fallback or write project.",
    "Same accepted sidecar current source/owner/replacement epoch, selected policy generation, same fresh same-session CG request. Third option maps exactly {ceilingPolicy:'include-registered',ceilingSurfacePolicy:'passive-registered-white'}; no silently dropping field and no external arbitrary GLB.",
    "W5c package third mode manifest use discriminated version2 (or explicit published v2 contract after review), exact fields `cg.ceilingPolicy`, `cg.ceilingSurfacePolicy`, `cg.passiveCeiling` source-proven ordered changed/untouched IDs. Existing two v1 packages remain byte-exact, four paths, timestamp UTC epoch, no new ordinary outputs."
  ],
  "parser": [
    "W5b v1 raw parser rejects any passiveCeiling key; W5c version2 admits only own well-formed passive metadata: policy exact, changed IDs from source ceilings with materialId mat_ceiling_white + matching definition id/category, at least1, unique/order exact; untouched IDs every other registered ceiling, no overlap/missing/foreign, included=registered. Refuse wrong policy, no metadata, malformed IDs/counts, unknown or omitted surface policy, targetless, stale/native lock mismatch before producer.",
    "Fresh producer already marks exact registered white ceiling mesh/material provenance, suppresses only known viewport-emission value and refuses unknown/authored texture/shared owner. Package parser doesn't claim physical material fidelity itself; use independent raw GLB audit same scene geometry/BIN, only permitted emissive material and metadata change; same exact GLB direct vs packaged.",
    "Native source canonical identity binds actual registered ceiling document, never reuse original no-ceiling sidecar's source. Build dedicated reviewed plan bound to current passive fixture native document, validate all shots against level/geometry, import via public sidecar control."
  ],
  "exactEvidence": {
    "sourceActualSaved": "/tmp/cg-passive-ceiling-MUGI-v2-actual/B/before.json",
    "sourceSHA": "be91ffd6192d4b83e041db03e19695dab963005b0f04e47198fd5d896b1d9793",
    "fixtureSourceCount": "40 per prior passive raw",
    "ceilingId": "ceiling-fictional-cafe-morning-light-reference-v1",
    "ceilingMaterial": "mat_ceiling_white category ceiling",
    "legacyGLB": "6782ae7ed6a2d078a909d5c4643b121db113d3b051bd04253dc61006e9e5a663",
    "passiveGLB": "1593ccd952fce728b85a55b1a26e87dd313da276b97ef4587b5687a7375e6ffc",
    "sameBin": "5e76d271f20519f28ea2beec3370c5797085bcf832c620b53180aba720f20508",
    "priorReceipt": "/tmp/cg-passive-ceiling-MUGI-v2-actual/terminal-path-corrected.json",
    "qualification": "Historical actual only, fresh current rerun required."
  },
  "tests": [
    "Pure: exact v1 legacy unchanged with previous date/time and source/receipt tests; v2 valid one and multi-ceiling mixed material changed/untouched; no target, missing definition, category mismatch, omit+passive invalid, missing/wrong/malformed passivemetadata, duplicate/foreign/order/partition/empty IDs invalid before save; stale source, same-ID replacement, lock, tab, policy generation invalidation and exact receipt retained.",
    "SSR UI: option appears with real target, disabled explanatory reason without target, no extra visual text when ready, selected policy exact canonical request, label/44px/320/390/1440; no automatic render.",
    "Actual A0/B/A1: same source registered fixture one white ceiling, fresh source-linked plan; ordinary raw8 + normal GLB + direct legacy include/omit/passive comparisons; B third package exact raw passive GLB same-policy direct, sidecar source+manifest SHA, repeat ZIP byte-identical and date; legacy v1 package byte unchanged; targetless source actual option disabled/no producer, stale/owner/replacement/lock and actual tab-away independent, viewer current export-only; no design history writes.",
    "Cross-check raw passive vs legacy exact geometry BIN, known ceiling node material emitter removed only, fixture identities preserved, no external URI. If registered mixed ceiling actual case available, include unaffected nonwhite result; no fake renderer/native quality claim. Separate visual lane E24 guide and Blender render may consume verified v2 product later."
  ]
}
