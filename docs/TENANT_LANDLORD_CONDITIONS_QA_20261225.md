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
