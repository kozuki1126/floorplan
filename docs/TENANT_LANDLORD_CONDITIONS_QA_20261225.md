# Commercial tenant: landlord condition reference lanes (2026-12-25)

## Scope
Future work, after M2.3 authoring and M2.4 concept geometry. Do not infer permission from the lease area or from a concept elevation. Never authorize construction, fire safety, egress, operations, or opening of a store by these reference records.

## Facility-specific examples, not defaults
- [Tokushima Station Clement Plaza, interior design guidance, PDF p.6](https://www.pref.tokushima.lg.jp/file/attachment/989005.pdf#page=6) documents a separate design-controlled region within the leased space, with frontage, material, signage and lighting review. Individual units have different criteria. Indexed official-source text confirmed 2026-12-25.
- [Kitakyushu Tanga A district store design guideline, Sep 2025, PDF p.21](https://ssl.city.kitakyushu.lg.jp/files/001166304.pdf#page=21) describes an operating-hours-limited common-area band for movable promotional objects while maintaining a distinct passage. Indexed official-source text confirmed 2026-12-25. Specific widths, rights and operating requirements must not be imported as universal assumptions.

## Proposed data and visual concepts
Maintain 3 independent reference layers:
1. The leased area (existing tenant boundary identity and source).
2. Design review bands inside leased area: polygon, purpose, applicable edge and tenant IDs, source/revision/evidence, state unknown/reference-only, not approval.
3. Common area use-reference bands: separate from lease area, purpose, allowed object category (movable promotion only in example), operating state, source/revision/evidence; unknown or stale must be held. No automated permission from a polygon or a status flag.

Use separate names, colors, source notes and stable IDs; constrain geometry to the corresponding valid lease/common region. Keep them out of occupied leased area, authoritative drawing geometry, installation approval, billed fit-out or automated placement until a lawful separate scope is established.

## Synthetic QA (not real facility specifications)
- Strict common-reference-only control: no common placement available, no source fallback; inside review band changes no lease area.
- Explicit reference movable-display band: operating and closed states differ; movable display may be evaluated for reference only. Permanent walls, lighting, construction and furniture never become authorized by the band. Preserve clearance and egress as separate unverified checks.
- Invalid/stale/foreign level or tenant, absent/mismatched source, intersecting invalid region: HOLD, no migration, rebind, or silent removal.
- Save/reload exact IDs and geometry; ordinary exports, pricing/BOM, standalone project controls unchanged.
- Use synthetic dimensions and source identity; formal facility approval and current document revision must be verified for any real project.

## 2026-12-27: source-recorded landlord fixed reference authoring (independent reference lane)
This is a narrow append-only authoring path for a documented column, shaft, beam, ceiling, partition or other fixed reference. It does not implement the proposed review/common-use bands above or change ordinary layout geometry. The user must explicitly record the landlord owner, a source label and source reference, and either a documented local-floor vertical interval or an explicitly unknown interval (both null). Ownership is source-asserted, not independently verified. A rectangular plan is validated against the active lease on the canonical 0.1 mm grid, including concave-boundary crossings; known FL bounds must fit the active level and be strictly ordered. Duplicate, foreign, invalid, locked, unknown-source or stale records cannot commit. The verified preview is rechecked against the exact current source on commit; existing context and linked references must remain unchanged. All references stay separate from physical obstacles, walls, ceilings, admission, occupied area, prices and quantities. No automatic object placement, constraint satisfaction, ownership determination, or installation approval is inferred.

The independent reference output distinguishes documented overlapping intervals, unknown intervals and vertically separated intervals; the 99.9 mm example uses synthetic inputs on 2F (local FL, not absolute datum). Actual floor changes, Undo/Redo, public close / change focus / reopen, and stale receipt rejection were exercised. A prior unsupported mobile focus shortcut failed and was preserved; the supported public route was separately retested. No prior source, output, receipt, or draft is revived on focus or level change. Existing standalone projects and ordinary drawings remain unchanged; independent reference output retains exact lineage.

Evidence scope: 2,709 historical checks across the earlier baseline, with its unsupported mobile route HOLD preserved separately. On base 07cf2589297b7d553d38a72449147d27b161c2c1, 3,471 fresh actual checks: 375 known desktop, 1,494 unknown/separated mobile, 765 genuine two-level across three viewport widths, and 837 locked/nonactive/standalone/unknown-context across three widths. The dependency bridge e32eb983dda22263fa93f47bd205ca525f72aa13 records the exact earlier and current scope: 24 key dependencies byte-identical and 18 unrelated AOP3 native-child differences. The historical checks are not represented as all freshly rerun on the current base. Actual workspace/browser results do not establish native GPU certification, real facility clearances, contractual permissions, statutory compliance, load, egress, fire safety, or formal JIS conformity.

The candidate adds six files and modifies two existing UI integration files, with no other source changes. Existing independent reference checks, scope guards and source identity remain mandatory. Future work: real facility documentation with permission and revision verification, explicit design-review/common-area bands as separate concepts, and a separately gated coordination workflow rather than treating references as physical or approved geometry.

Targeted verification: 17 files / 100 tests PASS; TypeScript and Vite build PASS, candidate index SHA-256 2725c7b20bdc58d6d76605c6ca2acd100c8229aea575c22a3924313aeda30f70. Full exclusive regression on the same candidate: 429 files / 4,440 tests PASS (367.63 seconds); documentation indexes 318, 0 broken. Original raw evidence restoration manifests, dependency bridge, supported mobile and multilevel runners and preserved HOLD receipt are under `evidence/tenant-landlord-fixed-20261227/`. Evidence-only MLS096 and MS15S records do not register fixtures or change the design data.
