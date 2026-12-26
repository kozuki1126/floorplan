{
  "scope": "Next M5 roadmap independent tenant fitout output gap: facilities utility handoff and reference interfaces audit CSV; not construction, capacity calculation or permission.",
  "sourceReview": {
    "root": "/workspace/scratch/ccdb7c42ce26/m11-detail-lg90-v3-current",
    "roadmap": "TENANT_FACADE_ROADMAP_20261225.md M3–M5 equipment handoff and landlord coordination documents",
    "existing": "tenantLeaseReferenceSvg has source XY/FL/capacity and reference geometry; tenantServiceReferenceCoordinationV1 & UI has explicit stored source-target links, owners, evidence, stale/unknown/hold and independent return; no dedicated combined handoff/link export. Normal scope unchanged.",
    "hashes": {
      "roadmap": "26aa5e5a755774fc740f3c9e2201621caf7c02e32b0ad0ce7e47d542cdacbfcf",
      "leaseSvg": "6dc5af936f99defab9e14abee28770d4ef2d41301ad3f7b01a710df166a3d31f",
      "coordination": "5e8b75530fea047c9dfc3b917e968effdd0df5c0edfd4f4e206df471d9cd039b",
      "metadata": "491488b9ce86d4c81490c5846f3b0656404c6a5d252a5b88d9083fa126458d43",
      "panel": "6b1315e4a48b5e4152a7bd3a6a977a7d9c98505d75a7d264845b9f826e8341f7",
      "csvPrecedent": "f3c5b4419ca3855e544c64f3cf7c46b0d63126a479681382e9f30deb96b9f784"
    }
  },
  "proposal": {
    "output": "施設設備 引渡し・取り合い照合表CSV（参考）",
    "rows": [
      "source row for each current context utility including unlinked; all stored general-air-return source records with explicit out-of-scope state",
      "link row for every persisted link; preserve exact saved project/tenant/level/source/target IDs, declared owner, target host, evidence, fresh inspection result, issues and identity match. No automatic rebind, no duplicated capacity"
    ],
    "sourceFields": "Stable IDs, recorded coordinates signed XY and FL meters→mm 0.1 precision, explicit location unknown; capacity supplied source value/unit only, null unknown vs numerical 0, general return has no capacity field. Source owner unknown if utility schema does not provide it; link owner recorded and separate. Exact evidence label/documentRef/date, no external source retrieval. All source and link states are reference, stale, unknown, out-of-scope or hold.",
    "scope": "One current project and explicit active-level inspection; retained out-of-scope rows clearly marked rather than silently hidden. Missing tenant with stored links retains audit only, no source fallback. For standalone absent all, disabled/no file. Empty reference context header+explicit no records note, never implies no utilities exist.",
    "serialization": "UTF8 BOM, CRLF, quoted commas/newlines, formula safety on text, signed numbers preserved numerically, no totals or capacity allocation. Avoid raw fingerprint dump; explicit state and match flags, not authentication.",
    "ui": "One short action in existing collapsed service-reference panel, only on explicit export, read-only allowed, source fresh recheck. No new App/schema/renderer changes. Existing ordinary exports/price/geometry/JSON unaffected. Source validation parseTenantServiceReferenceMetadataV1 + exact inspectTenantServiceReferenceLinksV1; no gate change."
  },
  "testPlan": [
    "Use existing source test fixture water X1000/Y0/FL100mm with exact opening link; unlinked exhaust retained; independent return FL2500.1→existing GVFR; no exhaust alias.",
    "Explicit source capacity0 and null distinct, negative X -0.1 numeric, unknown position no fake FL0, owner/evidence unknown, all source text formula hardening.",
    "0.1mm endpoint move stale, target/owner/evidence mismatch, original exact link ID retained; foreign scope included out-of-scope; structural duplicate/malformed fail closed; standalone no references disabled.",
    "13+ links across pages/filter, every stored link emitted exactly once; source once despite multiple links; empty explicit report distinct unknown. No record writes/recapture/automatic connections.",
    "Actual 1440/320 public export, keyboard and 44px, current/out-of-scope reason matching UI, read-only export, SVG/DXF/PDF/ordinary CSV/JSON before-after/cross-build exact; no native GPU or physical compliance claim."
  ],
  "status": "Static next priority proposal only; no source modification or execution."
}
