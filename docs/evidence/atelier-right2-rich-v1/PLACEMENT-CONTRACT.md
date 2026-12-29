# ATELIER CG-only merchandising host/placement contract proposal (source-only)
## Why this is a distinct task
Current C2 actual 8-frame diagnostic: native right2 fixture exists and is visible (191–231 primary owner pixels per frame) but bare; no missing fixture or source link. U4 actual right2 863px. Native left3/windowdisplay/CM-691 OFF/checkout camera scope zero does not prove absence. First candidate is two distinct unbranded textile shells on native right2, recipe a2a47f730c0257b397bfa59abdcea2bd1d176a3c, current source right1 archive c21876d71c2888581793737bfdabc25f9be5db1a. It must not duplicate right2 or silently add stock. Current projected U4 jacket/coat full; C2 clipped, separate camera option. Central blank wall landlord boundary cannot be decorated as a physical assumption; left tenant partition identity previously localized but small unreadable title HOLD. Sampling96 noise HOLD retained; do not mix sampling/light/material changes into merchandise A/B.

## Proposed optional presentation sidecar — NOT implemented
```
PresentationDressingV1 {
 schemaVersion: 1,
 designSnapshotSHA256, rawGeometrySHA256, presentationRecipeSHA256,
 entries: [{
   id, visualHostFixtureId, hostAssetPresetId, hostGeometryFingerprint,
   attachmentRole: "visualRailHanger",
   hostLocalAnchorMm: [x,y,z], hostLocalPose: { rotationDeg, offsetMm },
   recipeObjectIds, recipeSHA256, supportWitnessRef,
   status: "draft"|"verified-static"|"stale"|"hold",
   scope: "cg-only", contributesNativeInventory: false,
   quantityForStock: 0, priceContributionYen: 0,
   realInstallationVerified: false
 }]
}
```
Canonical meters/fixture IDs unchanged; sidecar is opt-in for visual presentation package only. Host rail is not a native tabletop support surface and must not be added as a false generic structural load-bearing policy. Geometric support witnesses are CG-only, not actual fastening/load/egress or compliance. Host deletion, pose/layout/asset/LOD changes, source snapshot/hash mismatch invalidates the verifiable recipe immediately; show stale warning and require static recheck, never silently follow an unverified transformation. No quote/BOM, inventory, native placement count, DXF/PDF/GLB/normal ZIP modification. Explicit CG-only presentation package may include recipe + exact source chain; operation outside standard package remains explicit.

## Professional UI interaction and incremental engineering
1. Select existing fixture in design view; switch to presentation mode and display compact host/source status (e.g. 右2ラック・演出のみ). Show distinct visually bare vs off-camera vs genuinely missing.
2. Pick optional fictional presentation item in a compact visual catalog; no automatic native add. Ghost preview appears on specific source rail, dimension/offset shown only on demand. Drag along explicitly measured rail interval, not arbitrary floor guessing.
3. Preview geometric support/overlap and source eligibility; confirm once, no stock/cost contribution, no unverified physical safe label. If support unknown, hold draft and preserve design.
4. Render/walkthrough uses accepted snapshot-sidecar only; invalidated entry visibly marked and excluded rather than showing stale assets. Design export remains raw exact. User may explicitly convert to native real fixture only after SKU/specification/registration/dimension/load requirements separately passed.
5. Reuse all existing placement interaction patterns (hit test, selection, ghost, keyboard move/cancel, undo for sidecar) but never overload current native surface support or asset registry.
6. Metrics: user can select existing bare fixture → choose CG dressing → ghost → confirm with no unexpected native record; number of click/keyboard paths, 320/390/1440 layout, screen-reader semantics and reachability, stale SHA/Undo behavior. Keep warnings visible but collapsed advanced details.

## Planned source/test gates (not implemented)
- Pure validator: exact source/geometry/recipe hash; source fixture/preset exists; unsupported/ambiguous anchor holds; finite local pose, duplicate ID/entry reject; stale after host or snapshot change; no native mutation and zero cost/stock authority.
- Static geometry: eight right2 support rays exact owner, hook-host near rail only, cross garment zero, old 8842 clothing pixels maintained U4, non-new owner unchanged, C2 physical path still clear; source recipe and model fingerprint per entry.
- UI tests: select host, ghost preview without native change, cancel zero writes, commit only sidecar, undo/redo exact sidecar bytes, stale deletion/host reassignment disables render, keyboard/touch/44px and narrow layout no hidden warnings.
- Export integration opt-in: ordinary eight native outputs byte exact A0/B/A1, preserve native cost/item counts; presentation package exact source/sidecar manifest only. App/browse real runtime gate mandatory before adoption.
- Actual U4 visual A/B/A1 separate source capture, same camera and image settings, exact native/CG prior source; compare new region and non-target controls. Whole visual and actual installation remain held even if local CG test passes.
