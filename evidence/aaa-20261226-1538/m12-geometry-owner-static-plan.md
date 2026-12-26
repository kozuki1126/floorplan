{
  "title": "M12-B canonical shell owner admission and independent geometry contract (STATIC only)",
  "base": "M12 readout merge 1013; prior normal t120/t300 GLB identical deficiency; readout not geometry correction",
  "sourceSemantics": {
    "known": "Wall.ts source owns its explicit centerline/thickness/height/baseOffset, phase/material; opening owns host negative aperture. TenantContext edge/landlord/shared is reference, not construction permission.",
    "unknown": "No source upper-shell physical wall/opening record; frontage conceptual height2600 cannot infer absent/solid FL2600–3500. Storey height3500 is renderer reference envelope only."
  },
  "admission": {
    "initial": "No persisted setting or default activation: explicit disposable source request for one registered-owner segment with upperPolicy retain-existing-generated-reference. Unknown/omitted source stays old default; explicit invalid request HOLD, no candidate partial fallback marketed as corrected.",
    "identity": [
      "projectId tenantId levelId tenantEdgeId and tenant endpoint IDs",
      "resolved footprintSetId regionId ringId canonical boundaryEdgeId+directed endpoint coordinates/station frame, not shellEdgeIndex alone",
      "layoutId entranceId wallId openingId materialId",
      "fresh exact immutable source snapshot of all relevant owner/geometry/material/edge/opening/cuts and policy; stale request rejected"
    ],
    "guards": [
      "Reuse M11 source-only frontage matching (not camera constraint), exact layout entrance rect and opaque coverage; known tenant/shared reference edge only, no permission claim.",
      "Candidate discovery may use existing classifier tolerance; canonical admission uses exact 0.1mm grid, unique axis-aligned edge and exact collinearity, not near-wall tolerance.",
      "Positive 0.1mm integer station, FL, thickness; half thickness and opening half-width must lie on 0.1mm grid initially or HOLD; no rounding source half grid.",
      "Single FL0 passage operation none, no door/sash/shutter, positive jambs/lintel, source material known, active level exact, existing/new not demolished.",
      "No overlapping or touching ambiguous authored owner, no unknown fixed/height/obstacle intersection, no ambiguous facade cut/other opening, no corner/complex/oblique/multiple/nonzero base initially; reject conservatively rather than silently retaining candidate geometry.",
      "No broad source data edits, BOM quantity, original normal exports, source/layout or default behavior changes."
    ]
  },
  "ownerDecision": {
    "domain": "Station FLo × normal grid boundaries: source Slo..Shi FL0..H replaces generated region over exact owned station/FL, excluding negative aperture. Original renderer exteriorAuthoredWallIds suppression remains for that wall but both original addShellEdgeWalls and addExteriorOpeningVerticalSolids prevent duplicate source volume. Other interior authored walls unchanged.",
    "upper": "B1 only: preserve intersection of existing generated envelope and Slo..Shi FLH..storeyHeight, t160 only where old domain material exists. Never construct synthetic fill over prior facade cuts or new source openings; role generated-envelope-reference, no wallId/physical approval claim. B2 explicit absence requires new facility evidence and explicit source contract, not inferred from wall height, not implemented.",
    "junction": "Station/FL/normal cell sweep; exposed grid faces only once across ownership/material seams. Split interface by adjacent depth extents, preserve intentional depth step, no hidden coplanar interiors or gap in same intended domain. Source and reference materials may partition exterior faces, combined manifold not every semantic submesh separately. Existing facade/cladding/corner and unrelated geometry untouched; conflict HOLD."
  },
  "firstOracle": {
    "exactInputs": "original A-t120-2160/B-t300-2160 archives exact fixture JSON SHA 347232a3… /46042292…",
    "canonicalFrame": "e2 directed (8,12)→(0,12); S1800–3800 corresponds x6.2→4.2; opening S2000–3600, FL0–2100; wall thickness t120/300; y12 ±60/150mm. Datum world FL1234.5; opening top3334.5; wall top3834.5; generated reference ceiling4734.5mm.",
    "positiveCells": [
      [
        1800,
        2000,
        0,
        2600
      ],
      [
        3600,
        3800,
        0,
        2600
      ],
      [
        2000,
        3600,
        2100,
        2600
      ]
    ],
    "sourceAreaM2": 1.84,
    "sourceVolumeM3": [
      0.2208,
      0.552
    ],
    "sourceLintelVolumeM3": [
      0.096,
      0.24
    ],
    "upperNominalVolumeM3": 0.288,
    "upperCaveat": "0.288 only when exact audited old generated upper domain is full 2.0×0.9×0.16; do not fill cut or claim physical volume.",
    "negativeVolumeM3": [
      0.4032,
      1.008
    ],
    "sourceAperture": "No emitted triangle crossing negative interior, independent geometry containment/facing checks; facade independent conflict HOLD."
  },
  "tests": {
    "pure": [
      "A/B exact scalar cells, world coordinates, t/height/FL, source material; signed geometry and stable IDs.",
      "Reversed source host endpoints with corrected offset and fresh explicit request gives same world source geometry; retained old selection stale HOLD.",
      "0.1mm source movement/thickness, half-grid odd ticks/HOLD, 0.1mm boundary touch vs overlap, unknown owner/duplicate ID or wrong level, stale layout/entrance/material/snapshot.",
      "Opening width/down/up invalid/outside or zero jamb, extra adjacent owner (ambiguous), duplicate passage, nonzero base, demolished, diagonal/L/hole/complex/unknown fixed/height/cut all HOLD.",
      "Standalone/default absent exact legacy build. Explicit B2/missing upperPolicy rejected, source and original 2D/normal exports unchanged."
    ],
    "independentRaw": [
      "Compare actual normal GLB baseline old A/B exact and candidate A/B only approved owned volume difference; raw world triangle extents at 0.1mm, area/volume via signed triangles, aperture negative volume; distinguish source role vs synthetic upper role/no wallId.",
      "No duplicate coplanar opposite faces area>0.05mm² or same-facing double, no internal surfaces, combined closed manifold for intended component, witness adjacent seams/step; do not demand individual semantic subset closed.",
      "Non-target nodes world bounds/indices/materials and unrelated assets/floor/adjacent shell/corner/facade exact. If prior domain cladding conflicts owner candidate HOLD, not remove unrelated mesh to pass.",
      "Use actual raw GLB source provenance IDs and independent CAD M11 exact; ordinary JSON/SVG/DXF/PDF unchanged. Normal render clip/cutaway/view/picking and existing strict proof3s/6/2, 96tri+2draw preliminary budget unmodified. No legal/structure/installation claims."
    ]
  },
  "nextOrder": "Pure planner only after approval; actual independent raw source-owner diagnostic before app renderer changes, then explicit opt-in normal trial, no default path activation until evidence. No source code/stages/refs touched in this review."
}