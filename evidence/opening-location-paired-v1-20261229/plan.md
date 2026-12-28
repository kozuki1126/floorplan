{
  "terminal": "SOURCE_ONLY_SEALED_OPENING_LOCATION_PAIRED_DRAWING_SET_V1_PLAN",
  "baseSource": [
    1303,
    "ecec28f0e2c1d64754c45681f9ecbd621df65d0e9b81089af3ce5205056c9635"
  ],
  "actualArchiveGit": "9ebb51fa463099337e2a9b484338118db069e37e",
  "objective": "Explicit private opening-reference paired drawing set (not full JIS drawing set): preserve complete primary geometry/schedules and replace only invalid duplicate MARK overlay with visible cross-sheet reference. User must receive two linked sheets together or neither.",
  "sourceInspection": {
    "file": "src/lib/planSvg.ts",
    "sha256": "d2ade7002559d868cdf0dadd0c29d9aef5c7a0bed1fc540b40d96ebf6fd1da04",
    "ranges": [
      {
        "lines": "1293-1305",
        "finding": "ordinary buildPlanSvg and observer share same generator; do not add public suppress flag"
      },
      {
        "lines": "1681-1736",
        "finding": "ceiling blocker causes legacy fixed fallback. openingEntries is also part of source geometry and subsequent unrelated annotation blockers; do not recompute with blanket tag omission"
      },
      {
        "lines": "2108-2167",
        "finding": "passage visual annotation position depends on tag side and all tag boxes; first case only doors/windows, no passage or derived source"
      },
      {
        "lines": "2402,2478,2564",
        "finding": "tag boxes and old leaders are conservative blockers for later zone labels and rail repair. Preserve old placements byte-exact in first scoped set; no claim of optimized remaining labels"
      },
      {
        "lines": "2690-2721",
        "finding": "serialized leader and tag groups contiguous before overall dimensions; exact bytes can be replaced narrowly after strict source/structure check and O01 successfully generated."
      },
      {
        "lines": "2971-3148",
        "finding": "primary openingScheduleEntries and C01, vertical source remain entirely unchanged; cross-reference in title row, not omit opening schedule"
      },
      {
        "lines": "3316-3322",
        "finding": "title row anchor x1310,y892, font14, project title x90/y892 size24 for actual cases. New title reference must fit non-overlap with conservative width witness and actual Inkscape check; safety/count warnings remain exact."
      }
    ]
  },
  "actualBaseline": {
    "cases": [
      "FOS6",
      "Wallpair"
    ],
    "common": {
      "primarySheetNumber": "FP-01",
      "detailSheetNumber": "FP-01-O01",
      "scale": "1:50",
      "fixtureCount": 33,
      "openingCount": 5,
      "openingMarks": [
        "D01",
        "D02",
        "W01",
        "W02",
        "D03"
      ],
      "ceilingCount": 1,
      "zoneCount": 8,
      "legacyBoxesSame": [
        76,
        76,
        48,
        25
      ],
      "newMaxLeaderSVGUnits": 61.882505156501495,
      "primaryTitleAnchor": [
        1310,
        892
      ],
      "projectTitleAnchor": [
        90,
        892
      ]
    },
    "first1302FailureGit": "e927a21e6dae6934a1116c100a318f51581c307c",
    "detailActualScope": "All source walls/openings, opening rows, overall dimensions, scale bar exact, own source SHA; no actual primary produced. Two reference rasters identical, source SVG actual distinct."
  },
  "proposedArchitecture": [
    "Add new explicit private API buildOpeningLocationPairedDrawingSetV1(document,levelId), with no caller-supplied SVG, suppression flags or arbitrary IDs. Reuse exact V1 private detail and existing observePlanOpeningSchedule(document,{levelId,drawingScaleMode:'jis',respectLayerVisibility:false}). Build both from one canonical document capture. Reject any document shape change before/after awaited calls, unknown scope, derived opening, missing/duplicate/clamped host, passage-only semantics until separately proved, no actual proven tag overlap (ordinary nontrigger remains ordinary).",
    "Validate detail output bytes SHA, source SHA, level/project/revision, FP-01/FP-01-O01, 1:50 both, authored ID/mark/host/width/height/offset/sill/operation/variant/handing/direction/leaf count, exact same primary opening rows and source geometry. The existing detail module already checks all original source and collision, but independently compare its result to ordinary main observer; use identity/values not supplied strings.",
    "Primary is exact ordinary source output from same observer, not a recomputed hidden canvas. Match exactly one adjacent leader/tag wrapper pair and verify their full group grammar, no extra attributes or embedded unknown body, all n MARKs match exact source map, all legacy lead endpoints are finite, group bounds/old overlap recognized. Remove those two groups only; keep original wall/door/window symbols, all authored IDs, footprint, phase/fixtures/obstacles/ceiling hatching and source notes, zone/ceiling/opening tables and dimensions. Do not remove physical clearances or other markers. Preserve all original bytes outside explicitly whitelisted metadata/title/group replacements. Verify inverse by reproducing the original SVG exactly before returning. Group extraction should consume exact generated contiguous line grammar or balanced-tag scanner, never broad regex replacing arbitrary SVG.",
    "Primary visible title '図名 平面図（建具位置 FP-01-O01）'; keep original number/scale/mm, project name, date/schema, existing safety/count notes. Render measured width of both existing title and added title against actual reserved lane; reject long uncertain project names instead of truncating, do not reduce font. Consider a separate title-band note only if proven safe; no arbitrary fixed top-left fallback. Detail title and source note become '建具位置図／本図 FP-01 と併用（施工・申請用途不可）' while preserving exact 5 markers and all geometry. Keep reference sheet layout duplicated table for first atomic integration; refine after source set gate.",
    "Output manifest includes source canonical SHA/level/project/revision, original main SHA, subtype opening-marker-layout-recovery only, exact pair numbers, ordered per-opening source IDs+MARK, each final SVG SHA+bytes, source/metadata inverse check, two-file completion only. No cyclic SVG cross hashes; use shared source digest and sheet numbers inside both, final digest manifest outside. No ZIP/PDF download or UI activation now. Return files only as a pair, no partial success result or fallback export. `pairComplete:true`, `wholeDrawingSetCertified:false`, `physicalAdmission:false`, no JIS claim; avoid generic `drawingSetComplete:true` meaning all drawing requirements.",
    "All normal buildPlanSvg/ordinary SVG PNG PDF DXF ZIP and native App untouched. Source-only unit tests in private staged source; source adoption after separate actual two cases and ordinary control evidence. No runtime exposure yet."
  ],
  "uxNextAfterPair": [
    "Only after whole linked pair proof, refine O01 right-side panel: isolate structural opening schedule into a source-native full-width table inside existing right panel, preserve existing main zone, ceiling/phase and other source rows; show columns MARK / 名称 / 種別・開閉 / W×H mm / 壁端位置 mm / SL mm, avoid repeating irrelevant zone table and vertical-empty status. Preserve opening source values, original labels, host/source ID in manifest; human readable localized labels distinct from exact source codes. No new mark/geometry or source mutation. Existing 14px minimum and actual measured row widths/descenders, unused space can be used for larger legible rows not shrunk text. Fail closed if no room; no silent clipping.",
    "Main user-facing future control single optional action '建具位置図付き（2枚）' plus compact warning '建具MARKが収まらないため位置図を併用' with no accidental ordinary replacement; downloads only after both admitted, explicit review labels. Existing dense schedule continuation and this paired opening geometry are separate outputs and should eventually compose by sealed source set, no general JIS claim."
  ],
  "acceptance": {
    "unit": [
      "exact source CEIL1 5 marks and original overlapping group case",
      "ordinary no collision returns explicit not-needed/no pair, ordinary bytes unchanged",
      "missing, duplicate, derived, passage, clamped, title width or source change fail without either SVG",
      "exact inverse non-target bytes and both cross-ref/source IDs; no hash cycle; source snapshot remains untouched"
    ],
    "actual": [
      "FOS6 and Wallpair pinned native and old raw inputs. Pair main opening geometry/fixture+zone+ceiling+all other XML byte exact outside approved substitutions; no old MARK/leader groups, main visible O01 crossref; detail five distinct nonoverlap boxes, max leader <240 SVG units and source authored IDs exact, all main opening/zone/ceiling/source rows exact.",
      "A0 current ordinary, B pair, A1 ordinary fresh; direct exact old 5 outputs + original source each case, full source inventory before/after, source parser no writes. ordinary PDF/ZIP unsupported in this offline actual, separate controls before public integration.",
      "Independent comparator checks whitelisted transform exact inverse, verifies final digest for both outputs and source metadata independently; no partial output on invalid source. Inkscape actual raster 1680x1188 main and O01 with same scale/geometry; visible title reference, no overlap, readable all source warnings. Separately note possible inherited ceiling/zone annotation/hatch crowding, not general professional approval."
    ]
  },
  "execution": {
    "sourceOnly": true,
    "heavy": false,
    "rootOnlyActual": true,
    "noOrdinaryMutation": true,
    "adoption": false
  }
}
