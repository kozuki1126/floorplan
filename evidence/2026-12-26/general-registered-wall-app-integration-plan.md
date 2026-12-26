{
  "title": "General registered wall reference: bounded public save action, static integration design (not implemented)",
  "baseline": "Latest SAR1019+pure general source2 (isolation 1021; temporary proof 1022 not app). 2 suites19/19 and actual raw generic H/reversed/vertical 120tris each, volume1.902m³, 180 manifold edges, all station rays pass; existing M12 readout normal retained.",
  "scope": "One explicitly selected current registered wall on supported tenant mall-front with known tenant/shared reference and explicit common area. No auto edge or common selection, no normal renderer/GLB/state/quantities. Unsupported standalone/interior/oblique/multi/unknown/invalid source HOLD; no upper included (reference scope excluded, not physical absence).",
  "paths": {
    "existingPure": [
      "src/lib/registeredWallDesignReference.ts",
      "src/lib/registeredWallDesignReference.test.ts"
    ],
    "new": [
      "src/lib/registeredWallDesignReferenceGlb.ts",
      "src/lib/registeredWallDesignReferenceGlb.test.ts",
      "src/components/RegisteredWallDesignReferenceDownload.tsx",
      "src/components/RegisteredWallDesignReferenceDownload.test.tsx"
    ],
    "changed": [
      "src/App.tsx one import and existing selectedShellDimensionAction fragment, no Inspector edit if current slot unchanged"
    ],
    "excluded": "Temporary proof test, normal renderer, ExportPanel, storage/types/history/ledger, all default geometry; no production sample addition."
  },
  "ui": {
    "mount": "Inside existing selectedShellDimensionAction slot after TenantShellDimensionReadout, exact plan-only active level tenant context, single selected wall only, no topology pending, unique wall in current level. Read-only/locked can download source-only, not permission. Opening selection host access can be later; do not auto map another wall in first UI. Standalone absent, tenant unsupported selected wall shows readable HOLD.",
    "presentation": "One native collapsed details ( existing panel-block/model-reference-details CSS), compact summary『登録壁3D（参考）』＋short『通常外観とは別』. On explicit expand, two labeled native selects (tenant edge, common area) blank defaults, no primary fallback even one option; concise status and W×t×H + opening count when ready. Secondary dark 44px Save『設計寸法GLB保存』, no repeated long text, tooltip/full details caveat『登録壁・負開口のみ／上部外皮・ファサード・施工・実通過幅は参照範囲外』. Unknown/no eligible choice disabled and short exact reason, user can inspect details. Focus native, keyboard Enter/Space/Escape drawer semantics preserved.",
    "freshness": "Scope current project/level/wall/interaction mode and exact source snapshot. Synchronous render-time reset/remount on source/selection change, clear on collapse/level/edge change, never revive prior choice on A→B→A. Only compute pure plan after expanded + two explicit selections. At save rerun source admission against current live ref, require same reviewed snapshot and choice; after awaited exporter verify generation/abort/current scope still same before download. Stale/error cancels, no data mutation, no partial or misleading file."
  },
  "exporter": {
    "design": "New isolated library direct Three GLTFExporter on one owned BufferGeometry/one material reconstructed from fresh pure plan (same actual raw proof contract); no requestGlb/modelRoot/normal staging/WebGL. Dynamic import from action if practical, no second canvas/context. Validate plan scope, role, face/index counts/world grid, Float32 source precision; root extras selected wall/edge/level IDs, source snapshot hash, dimensions/opening IDs and negative source rect, reference-only and upper scope excluded; do not embed full source project or unrelated private records. Finite binary GLB signature/length, no textures, verified expected geometry. Always dispose geometry/material, abort stale before/after, no normal source writes. Use existing downloadBlob only after explicit click with sanitized distinct filename registered-wall_<id>_<level>_design-reference.glb.",
    "tests": "Fake exporter unit for no allocation on invalid source, abort/error/stale no save/dispose exactly once, same fresh source deterministic payload. Actual production exporter raw GLB needs independent Python audit re-derived source station/FL/volume/manifold/rays, source opening IDs and material, exactly one reference role/no upper/facade/other geometry. Compare semantic geometry to existing generic raw proof; separate metadata hash contract may intentionally differ, not claim byte equivalence between proof and app helper unless measured."
  },
  "actualGate": {
    "source": "Synthetic complete importable FloorplanDocument with W4200 t200 H3000, two original source negative apertures, generic tenant lease/common within larger project footprint; horizontal and vertical/reversed variants. No production sample data new. Normal before/after/cross source JSON geometry exact; ordinary SVG/DXF/CSV/specCSV/A3 PDF/raw GLB desktop exact across old/new and after reference save; mobile normal JSON exact plus public UI/ordinary outputs as feasible predeclared; retain previous normal readout actual gate independent.",
    "interaction": "Fresh actual 1440/390/320. Native wall hit/keyboard selection, inspector correct, default collapsed and no auto source, blank edge/common, choose two explicit correct source IDs, ready W/t/H/aperture count, one valid reference download, no page error/no canvas creation during separate save. Wrong edge/common/unknown owner/unsupported interior/other floor/duplicate/mutation via actual control HOLD no download; radio/viewing & editing locked source read-only correct; dismiss/previous selection A→B→A no stale review. Accessible names and focus, button/select≥44px, contrast, short card/meaningful layout screenshot, other left/Inspector DOM stable outside named block.",
    "proof": "Raw GLB actual 1 mesh role, expected120tris for generic witness, signed1.902m³ (raw independent), all source aperture rays exact, no duplicate/internal faces, manifold180 edge incidences. No source normal render or full facade claim, no upper mesh by default. Full regressions only after source target+real UI; normal GPU performance/physical certification not claimed.",
    "rollback": "Any source hash/geometry/normal export/stale selection difference HOLD; no loosening. UI visual density increase without meaningful workflow HOLD/pivot. No broad normal renderer or full facade conflict resolution."
  },
  "sequence": [
    "Adopt pure source2 in isolated candidate when parent exact rebases, target/tsc only.",
    "Implement isolated GLB builder + unit tests and actual raw production helper proof, no UI yet if helper fails.",
    "Mount one compact collapsed selected-wall save disclosure using existing App slot, no Inspector change needed. Actual UI A/B + independent raw output/normal 7 outputs and source parity.",
    "Full regression and exact source adoption only after all gates. Optional preview/upper domain/generalized interior authority separate future."
  ],
  "status": "Design only; no code edits, source mutation, build or browser."
}