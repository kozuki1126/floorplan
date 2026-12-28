# P0 café checkout planning-only surface reference (proposal, no implementation/adoption)
Source-bound independent reference JSON: Git blob 3c28e694f55c81b6387435599f16c3dfc61007ac. Original native source e.g. /tmp/cafe-P0-service-redesign-source.floorplan.json SHA6d79768dc06785927d97f591312f07176808b032731319db66b648f87de9b244, canonical641ed633a374cdc409e2581ef3ec1819cd9811e68464cd37e5dd1c2f96a3826d. Exact ordinary offline P0 GLB e77fedb4… unchanged. Original31 fixtures, four unplaced gaps, zero ceiling. No fixture/support/price/canonical write, no video/render/installation claim.

## Why existing native placement fails closed
Registered BL005 checkout 61-830-18-1 explicitly returns null from fixtureSupportPlane and false from isValidFixtureSupport. This is intentional; staff FL900 and customer lip FL1100 are different physical reference planes. Height1100 in the outer fixture bbox is not a universal support. The actual raw authenticated top triangles show staff board x2972.2..4127.8, y3450..4028.8 FL900; customer top x2950..4150, y3850..4050 FL1100, underside1070. Exposed desk x2972.2..4127.8 and y3450..3850 is 1155.6×400 at FL900. Supplier main60kg/small10kg are published reference values only; installed load, fixation, cables, clearances/operation unknown. Source manufacturer data and model geometry are different classes. Do NOT loosen existing support rules to add eye-candy or infer a uniform top.

Registered QT-300 359×280×419 exact development reference (Near d3bf40dd… static OFF) fits the exposed desk arithmetically: center3550/3650, full x3370.5..3729.5, y3510..3790, FL900..1319, x margin398.3mm each, y margin60mm each. It is staff-facing; guest-view recognizability is unproven and currently no actual POS geometry is placed. Upper D200 fails QT-300 by80mm; whole projection matters, not base only. Other roles or devices are separate, no arbitrary rescale. Existing portal x2800..6065, counter x2950..4150, side residual150/1915mm only plan arithmetic; route projection adds zero floor footprint, not operation/access approval. Static 2-second original camera checks are not inherited for a new source or top geometry.

## V1 pure planning-sidecar contract
Start outside native project storage, standalone source-linked planning note; this keeps existing canonical source/export/history byte-exact. A later optional native metadata migration requires independent review.

```ts
type CheckoutSurfaceRoleV1 = 'staff-main-exposed' | 'customer-small-top';
type CheckoutSupportPlanningRefV1 = Readonly<{
 app: 'floorplan-checkout-support-planning-reference';
 version: 1;
 source: {projectId: string; documentVersion: 4; canonicalSha256: string; rawNativeSha256?: string};
 host: {fixtureId: string; levelId: string; exactPresetId: string; exactNearAssetSha256: string; authoredPoseAndDimensionsKey: string; sourceCatalogProofSha256: string};
 role: CheckoutSurfaceRoleV1;
 device: {exactPresetId: string; exactRevision: string; exactNearAssetSha256: string; nominalEnvelopeMm: [number, number, number]};
 poseLocalMm: {centerX: number; centerY: number; rotationDeg: number};
 state: 'planning-reference-only';
 limits: {load: 'unknown'; installation: 'unknown'; operation: 'unknown'; electrical: 'unknown'};
}>;
```

Plane geometry is not user-provided or inferred from generic height. Derive immutable role-specific local bounds and FL from the authenticated source witness; require exact BL005 SKU/type/shape/dimensions/asset/level, non-demolished unique floor host, no stale references. Respect authored host orientation: rotate local plane polygon and candidate device footprint using existing fixture math; no rounding/epsilon overhang correction, preserve 0.1mm input or source exact fractional evidence. Staff-main-exposed excludes portion under adjacent elevated lip; if a future explicit under-lip role is proposed, enforce source height and access separately (current not admitted). No physical load, electrical or operation assertion even if full projected polygon fits. Reject unknown device source/asset, non-surface role, adjusted dimensions, arbitrary scaling, wrong level, stale host/source/pose, overlap or overhang, unsupported placement. Flag zero-margin boundary distinctly, never treat as physical approval.

Pure inspector returns derived plane local/world polygons, reference FL, full-footprint margins, under-lip collision reason, stale reason and explicit nativeAdmission:false/support:false/fixtureCreated:false. It does NOT return an insertable Fixture, supportFixtureId, native GLB, price quantity or route certificate. Four old gaps and all ordinary outputs exact. The current candidate stores only source-bound reference pose, not native geometry.

## UI (separate proposed increment after pure module tests)
On selected checkout, concise optional "参考面" disclosure. Two role options with explicit FL900 / FL1100 and source/model dimensions, clear "載置未対応・荷重/施工未確認" label. Existing POS registered-model picker restricted to verified identity; show exact W×D×H, full footprint depth/margins as mm and invalid reason. No generic scale or height default. Dashed 2D planning overlay "検討用・未配置", separate from selected fixture, no snap/selection changes, no actual support/ordinary export/cost counts. "参考を保存" creates separate source-bound sidecar only; Cancel/no-op always preserves native document. No "配置" button or user impression of live POS operation. Mobile 320/390 44px, keyboard/AX labels, safety/uncertainty always visible, minimal text. Optional reference drawing/watermark or separate CG diagnostic view must be explicitly separate, source verified and independently reviewed; never masquerade as production geometry.

## Migration and possible later native contract
No automatic migration of existing fixtures or supports. Sidecar is opt-in; missing remains absent. If later integrating versioned optional metadata into native v4 storage, absent field must round-trip old native raw/canonical outputs unchanged; no auto fill on existing checkout, no new support IDs or fixture quantities, separate stale-source flags and explicit user action. Keep ordinary fixtureSupportPlane/isValidFixtureSupport fail-closed for BL005 until a distinct, tested role-aware native contract is admitted. Future native child support may require explicit unique role field/witness; no fallback to existing generic max height or supportFixtureId alone. Validate registered device identity, exact full projection against role-specific polygon, paired role height and collision checks, grounded unique chain, no arbitrary support load. Physical certification remains unknown; default old unsupported behavior unchanged. Any actual source design creation, UI integration, CG export, camera collision and visual audit are separate stages, not automatically approved by a reference note.

## Validation matrix
1. Exact BL005 source identity, raw asset revision/near SHA and measured staff/lip planes, independent source catalog values vs modeled geometry. Source owner/project/level/pose/dim changes cause stale; unrelated/no host returns null.
2. QT-300 whole envelope exact; proposed staff X/Y margins positive; lip D200 overhang80; SS-U1 D200 exact zero-margin not load approval; QT30H H142 under-lip not current role; unregistered S145/mPOP no admission.
3. Arbitrary host rotations 0/90/37.125, local-to-world and FL exact, same level only, no nonuniform scale, no overhang tolerance, no support ID injection, stale/cancel/discard/undo preserved.
4. Pure planning inspector no JSON/native/export/quantity/budget changes, sidecar raw+canonical source exact, no automatic placement. Empty/legacy file unchanged.
5. Later UI actual existing host selected, disclosure keyboard/touch 44px 320/390/1440, warnings and precision visible, native ordinary6 and CG artifact/raw exact absent proposed reference mode. Separate explicit CG/native admission only after new model/source/route visual and functional gates.
