import { describe, expect, it } from 'vitest';
import type { Point, ProjectFootprintV4, StoreProject } from '../types';
import {
  footprintSetAreaV4,
  legacyShellPolygonFromFootprintV4,
  migrateLegacyProjectFootprintV4,
  normalizeFootprintModelV4,
  normalizeProjectFootprintV4,
  projectFootprintGeometryKeyV4,
  resolveFootprintSetV4,
  updateLegacyCompatibleBaseRingV4,
  upgradeProjectFootprintV4,
  validateFootprintModelV4,
} from './projectFootprintV4';

const rectangle = (x: number, y: number, width: number, depth: number): Point[] => [
  { x, y },
  { x: x + width, y },
  { x: x + width, y: y + depth },
  { x, y: y + depth },
];

const ring = (points: Point[]) => ({ points });
const region = (outer: Point[], holes: Point[][] = []) => ({
  outer: ring(outer),
  holes: holes.map(ring),
});
const set = (...regions: ReturnType<typeof region>[]) => ({ regions });
const rawModel = (
  base: ReturnType<typeof set>,
  levelOverrides: Array<{ levelId: string; footprint: ReturnType<typeof set> }> = [],
) => ({ schemaVersion: 4, coordinateUnit: 'm', base, levelOverrides });

function normalized(value: unknown, knownLevelIds?: string[]): ProjectFootprintV4 {
  const result = normalizeFootprintModelV4(value, { knownLevelIds });
  if (!result.ok) throw new Error(JSON.stringify(result.issues));
  return result.model;
}

function failureCodes(value: unknown, knownLevelIds?: string[]): string[] {
  const result = normalizeFootprintModelV4(value, { knownLevelIds });
  expect(result.ok).toBe(false);
  return result.ok ? [] : result.issues.map((issue) => issue.code);
}

function signedArea(points: Point[]): number {
  return points.reduce((sum, point, index) => {
    const next = points[(index + 1) % points.length];
    return sum + point.x * next.y - next.x * point.y;
  }, 0) / 2;
}

function project(overrides: Partial<StoreProject> = {}): StoreProject {
  return {
    id: 'project',
    name: 'Project',
    storeType: 'retail',
    frontage: 12,
    depth: 8,
    ceilingHeight: 3,
    floorElevation: 0,
    floorFinish: 'concrete',
    expectedCustomers: 100,
    staffCount: 4,
    budgetYen: 10_000_000,
    aisleWidth: 1.2,
    notes: 'keep me',
    ...overrides,
  };
}

describe('project footprint v4', () => {
  it('migrates the legacy frontage/depth rectangle without changing legacy project fields', () => {
    const source = project();
    const migrated = migrateLegacyProjectFootprintV4(source);
    expect(migrated.ok).toBe(true);
    if (!migrated.ok) return;

    expect(migrated.model.schemaVersion).toBe(4);
    expect(migrated.model.coordinateUnit).toBe('m');
    expect(migrated.model.base.regions).toHaveLength(1);
    expect(migrated.model.base.regions[0].holes).toEqual([]);
    expect(footprintSetAreaV4(migrated.model.base)).toBe(96);
    expect(signedArea(migrated.model.base.regions[0].outer.points)).toBeGreaterThan(0);

    const upgraded = upgradeProjectFootprintV4(source);
    expect(upgraded.ok).toBe(true);
    if (!upgraded.ok) return;
    expect(upgraded.source).toBe('legacy-shell');
    expect(upgraded.project.notes).toBe('keep me');
    expect(source.footprint).toBeUndefined();
    expect(upgraded.project.footprint).toEqual(migrated.model);
  });

  it('migrates a legacy concave shell and canonicalizes closing point, collinear vertices, start and winding', () => {
    const a = [
      { x: 0, y: 0 }, { x: 4, y: 0 }, { x: 8, y: 0 }, { x: 8, y: 8 },
      { x: 4, y: 4 }, { x: 0, y: 8 }, { x: 0, y: 0 },
    ];
    const canonical = migrateLegacyProjectFootprintV4(project({ shellPolygon: a }));
    const reordered = migrateLegacyProjectFootprintV4(project({ shellPolygon: [...a.slice(1, -1)].reverse().concat(a[0]) }));
    expect(canonical.ok).toBe(true);
    expect(reordered.ok).toBe(true);
    if (!canonical.ok || !reordered.ok) return;
    expect(canonical.model).toEqual(reordered.model);
    expect(canonical.model.base.regions[0].outer.points).toHaveLength(5);
  });

  it('supports multiple outer regions, courtyards and deterministic per-level overrides', () => {
    const model = normalized(rawModel(
      set(
        region(rectangle(0, 0, 20, 12), [rectangle(4, 3, 5, 4)]),
        region(rectangle(24, 0, 6, 8)),
      ),
      [
        { levelId: 'roof', footprint: set(region(rectangle(2, 2, 8, 5))) },
        { levelId: 'upper', footprint: set(region(rectangle(1, 1, 15, 9), [rectangle(5, 4, 3, 2)])) },
      ],
    ), ['ground', 'upper', 'roof']);

    expect(model.base.regions).toHaveLength(2);
    expect(model.levelOverrides.map((override) => override.levelId)).toEqual(['roof', 'upper']);
    expect(resolveFootprintSetV4(model, 'ground')).toBe(model.base);
    expect(resolveFootprintSetV4(model, 'upper')).toBe(model.levelOverrides[1].footprint);
    expect(footprintSetAreaV4(model.base)).toBe(268);
    expect(footprintSetAreaV4(resolveFootprintSetV4(model, 'upper'))).toBe(129);
    expect(legacyShellPolygonFromFootprintV4(model)).toBeNull();
    expect(legacyShellPolygonFromFootprintV4(model, 'roof')).toEqual(rectangle(2, 2, 8, 5));
    expect(validateFootprintModelV4(model, { knownLevelIds: ['ground', 'upper', 'roof'] })).toEqual([]);
  });

  it('preserves explicit base-region lineage for level overrides and rejects unknown lineage', () => {
    const baseOnly = normalized(rawModel(set(
      region(rectangle(0, 0, 12, 9)),
      region(rectangle(14, 1, 4, 6)),
    )));
    const withUpper = structuredClone(baseOnly);
    withUpper.levelOverrides = [{
      id: 'override-upper',
      levelId: 'upper',
      footprint: {
        id: 'set-upper',
        regions: [{
          id: 'region-upper-main',
          sourceRegionId: baseOnly.base.regions[0].id,
          outer: { id: 'ring-upper-main', points: rectangle(1, 1, 10, 7) },
          holes: [],
        }],
      },
    }];
    const result = normalizeFootprintModelV4(withUpper, { knownLevelIds: ['ground', 'upper'] });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.model.levelOverrides[0].footprint.regions[0].sourceRegionId).toBe(baseOnly.base.regions[0].id);
    expect(validateFootprintModelV4(result.model, { knownLevelIds: ['ground', 'upper'] })).toEqual([]);

    const unknown = structuredClone(withUpper);
    unknown.levelOverrides[0].footprint.regions[0].sourceRegionId = 'missing-base-region';
    expect(failureCodes(unknown, ['ground', 'upper'])).toContain('unknown-source-region-id');

    const invalidBase = structuredClone(baseOnly);
    invalidBase.base.regions[0].sourceRegionId = baseOnly.base.regions[1].id;
    const invalidBaseResult = normalizeFootprintModelV4(invalidBase);
    expect(invalidBaseResult.ok).toBe(false);
    if (!invalidBaseResult.ok) {
      expect(invalidBaseResult.issues).toContainEqual(expect.objectContaining({
        code: 'invalid-source-region-id',
        path: 'footprint.base.regions[0].sourceRegionId',
      }));
    }
  });

  it('keeps legacy overrides without lineage valid and treats lineage as ID-stable non-geometry metadata', () => {
    const withoutLineage = normalized(rawModel(
      set(region(rectangle(0, 0, 12, 9))),
      [{ levelId: 'upper', footprint: set(region(rectangle(1, 1, 10, 7))) }],
    ), ['ground', 'upper']);
    expect(validateFootprintModelV4(withoutLineage, { knownLevelIds: ['ground', 'upper'] })).toEqual([]);

    const lineageInput = structuredClone(withoutLineage);
    lineageInput.levelOverrides[0].footprint.regions[0].sourceRegionId = withoutLineage.base.regions[0].id;
    const withLineage = normalized(lineageInput, ['ground', 'upper']);
    expect(withLineage.levelOverrides[0].footprint.regions[0].sourceRegionId).toBe(withoutLineage.base.regions[0].id);

    const persistentIds = (model: ProjectFootprintV4) => ({
      baseSet: model.base.id,
      baseRegion: model.base.regions[0].id,
      override: model.levelOverrides[0].id,
      overrideSet: model.levelOverrides[0].footprint.id,
      overrideRegion: model.levelOverrides[0].footprint.regions[0].id,
      overrideOuter: model.levelOverrides[0].footprint.regions[0].outer.id,
    });
    expect(persistentIds(withLineage)).toEqual(persistentIds(withoutLineage));
    expect(projectFootprintGeometryKeyV4(withLineage)).toEqual(projectFootprintGeometryKeyV4(withoutLineage));
  });

  it('generates identical geometry and IDs regardless of ring, hole, region or override ordering', () => {
    const firstOuter = rectangle(0, 0, 10, 10);
    const firstHoles = [rectangle(1, 1, 2, 2), rectangle(6, 6, 2, 2)];
    const secondOuter = rectangle(14, 0, 4, 4);
    const forward = rawModel(
      set(region(firstOuter, firstHoles), region(secondOuter)),
      [
        { levelId: 'B', footprint: set(region(rectangle(20, 0, 3, 3))) },
        { levelId: 'A', footprint: set(region(rectangle(0, 20, 3, 3))) },
      ],
    );
    const reverseRing = (points: Point[]) => [points[2], points[1], points[0], points[3]];
    const reordered = rawModel(
      set(region(reverseRing(secondOuter)), region(reverseRing(firstOuter), [...firstHoles].reverse().map(reverseRing))),
      [
        { levelId: 'A', footprint: set(region(reverseRing(rectangle(0, 20, 3, 3)))) },
        { levelId: 'B', footprint: set(region(reverseRing(rectangle(20, 0, 3, 3)))) },
      ],
    );

    expect(normalized(forward, ['A', 'B'])).toEqual(normalized(reordered, ['A', 'B']));
  });

  it('normalizes outer/hole winding but reports wrong winding on an already-authored v4 model', () => {
    const model = normalized(rawModel(set(region(rectangle(0, 0, 10, 10), [rectangle(2, 2, 2, 2)]))));
    expect(signedArea(model.base.regions[0].outer.points)).toBeGreaterThan(0);
    expect(signedArea(model.base.regions[0].holes[0].points)).toBeLessThan(0);
    expect(validateFootprintModelV4(model)).toEqual([]);

    const wrongOuter = structuredClone(model);
    wrongOuter.base.regions[0].outer.points.reverse();
    expect(validateFootprintModelV4(wrongOuter).map((issue) => issue.code)).toContain('wrong-winding');
    const wrongHole = structuredClone(model);
    wrongHole.base.regions[0].holes[0].points.reverse();
    expect(validateFootprintModelV4(wrongHole).map((issue) => issue.code)).toContain('wrong-winding');
  });

  it('rejects self-crossing, repeated, quantization-collapsed, backtracking and degenerate rings', () => {
    expect(failureCodes(rawModel(set(region([
      { x: 0, y: 0 }, { x: 4, y: 4 }, { x: 0, y: 4 }, { x: 4, y: 0 },
    ]))))).toContain('self-intersection');
    expect(failureCodes(rawModel(set(region([
      { x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 4 }, { x: 0, y: 0 }, { x: 0, y: 4 },
    ]))))).toContain('duplicate-vertex');
    expect(failureCodes(rawModel(set(region([
      { x: 0, y: 0 }, { x: 0.0004, y: 0.0004 }, { x: 2, y: 0 }, { x: 0, y: 2 },
    ]))))).toContain('duplicate-vertex');
    expect(failureCodes(rawModel(set(region([
      { x: 0, y: 0 }, { x: 4, y: 0 }, { x: 2, y: 0 }, { x: 2, y: 2 }, { x: 0, y: 2 },
    ]))))).toContain('self-intersection');
    expect(failureCodes(rawModel(set(region([
      { x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 },
    ]))))).toContain('degenerate-ring');
  });

  it('rejects holes outside, crossing or touching the outer boundary', () => {
    expect(failureCodes(rawModel(set(region(rectangle(0, 0, 10, 10), [rectangle(12, 2, 2, 2)]))))).toContain('hole-outside-outer');
    expect(failureCodes(rawModel(set(region(rectangle(0, 0, 10, 10), [rectangle(9, 2, 2, 2)]))))).toContain('hole-intersects-outer');
    expect(failureCodes(rawModel(set(region(rectangle(0, 0, 10, 10), [rectangle(0, 2, 2, 2)]))))).toContain('hole-intersects-outer');
  });

  it('rejects holes that overlap, touch, or nest', () => {
    const outer = rectangle(0, 0, 20, 20);
    expect(failureCodes(rawModel(set(region(outer, [rectangle(2, 2, 6, 6), rectangle(6, 6, 6, 6)]))))).toContain('holes-intersect');
    expect(failureCodes(rawModel(set(region(outer, [rectangle(2, 2, 4, 4), rectangle(6, 2, 4, 4)]))))).toContain('holes-intersect');
    expect(failureCodes(rawModel(set(region(outer, [rectangle(2, 2, 10, 10), rectangle(4, 4, 2, 2)]))))).toContain('holes-intersect');
  });

  it('rejects outer regions that overlap, cross, contain, or touch', () => {
    expect(failureCodes(rawModel(set(region(rectangle(0, 0, 8, 8)), region(rectangle(6, 6, 4, 4)))))).toContain('regions-intersect');
    expect(failureCodes(rawModel(set(region(rectangle(0, 0, 8, 8)), region(rectangle(2, 2, 2, 2)))))).toContain('regions-overlap');
    expect(failureCodes(rawModel(set(region(rectangle(0, 0, 8, 8)), region(rectangle(8, 2, 2, 2)))))).toContain('regions-intersect');
  });

  it('allows a detached pavilion strictly inside another region courtyard', () => {
    const model = normalized(rawModel(set(
      region(rectangle(0, 0, 20, 20), [rectangle(4, 4, 12, 12)]),
      region(rectangle(7, 7, 3, 3)),
    )));
    expect(model.base.regions).toHaveLength(2);
    expect(footprintSetAreaV4(model.base)).toBe(265);
  });

  it('fails closed for blank, duplicate and unknown level overrides', () => {
    const one = set(region(rectangle(0, 0, 2, 2)));
    expect(failureCodes(rawModel(one, [{ levelId: ' ', footprint: one }]), ['A'])).toContain('invalid-level-id');
    expect(failureCodes(rawModel(one, [
      { levelId: 'A', footprint: one }, { levelId: 'A', footprint: one },
    ]), ['A'])).toContain('duplicate-level-override');
    expect(failureCodes(rawModel(one, [{ levelId: 'B', footprint: one }]), ['A'])).toContain('unknown-level-id');
  });

  it('fails closed for malformed schema, non-finite/out-of-range coordinates and complexity overflow', () => {
    expect(failureCodes({ schemaVersion: 3, coordinateUnit: 'mm', base: set(region(rectangle(0, 0, 2, 2))), levelOverrides: [] }))
      .toEqual(expect.arrayContaining(['invalid-schema-version', 'invalid-coordinate-unit']));
    expect(failureCodes(rawModel(set(region([
      { x: 0, y: 0 }, { x: Number.NaN, y: 0 }, { x: 0, y: 2 },
    ]))))).toContain('non-finite-coordinate');
    expect(failureCodes(rawModel(set(region([
      { x: 0, y: 0 }, { x: 10_001, y: 0 }, { x: 0, y: 2 },
    ]))))).toContain('coordinate-out-of-range');
    const excessive = Array.from({ length: 10_002 }, (_, index) => ({
      x: Math.cos(index * Math.PI * 2 / 10_002),
      y: Math.sin(index * Math.PI * 2 / 10_002),
    }));
    expect(failureCodes(rawModel(set(region(excessive))))).toContain('complexity-limit');
  });

  it('validates required unique IDs while normalization deterministically supplies missing IDs', () => {
    const raw = rawModel(set(region(rectangle(0, 0, 4, 4))));
    const model = normalized(raw);
    expect(validateFootprintModelV4(model)).toEqual([]);
    const duplicate = structuredClone(model);
    duplicate.base.regions[0].id = duplicate.base.id;
    expect(validateFootprintModelV4(duplicate).map((issue) => issue.code)).toContain('duplicate-id');
    expect(failureCodes(duplicate)).toContain('duplicate-id');
    const blank = structuredClone(model);
    blank.base.regions[0].outer.id = ' ';
    expect(validateFootprintModelV4(blank).map((issue) => issue.code)).toContain('invalid-id');
    expect(failureCodes(blank)).toContain('invalid-id');
  });

  it('preserves supplied persistent IDs through vertex edits and separates canonical geometry identity', () => {
    const before = normalized(rawModel(
      set(region(rectangle(0, 0, 8, 6), [rectangle(2, 2, 2, 2)])),
      [{ levelId: 'upper', footprint: set(region(rectangle(1, 1, 4, 3))) }],
    ));
    const editedInput = structuredClone(before);
    editedInput.base.regions[0].outer.points[1].x = 9;
    const after = normalized(editedInput);

    const ids = (model: ProjectFootprintV4) => ({
      base: model.base.id,
      region: model.base.regions[0].id,
      outer: model.base.regions[0].outer.id,
      hole: model.base.regions[0].holes[0].id,
      override: model.levelOverrides[0].id,
      overrideSet: model.levelOverrides[0].footprint.id,
      overrideRegion: model.levelOverrides[0].footprint.regions[0].id,
      overrideOuter: model.levelOverrides[0].footprint.regions[0].outer.id,
    });
    expect(ids(after)).toEqual(ids(before));

    const beforeKey = projectFootprintGeometryKeyV4(before);
    const afterKey = projectFootprintGeometryKeyV4(after);
    expect(beforeKey.ok).toBe(true);
    expect(afterKey.ok).toBe(true);
    if (!beforeKey.ok || !afterKey.ok) return;
    expect(afterKey.key).not.toBe(beforeKey.key);
  });

  it('updates a legacy-compatible base ring without changing persistent IDs or mutating the input', () => {
    const original = upgradeProjectFootprintV4(project());
    expect(original.ok).toBe(true);
    if (!original.ok) return;
    const before = structuredClone(original.project);
    const changed = [
      { x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 8 },
      { x: 6, y: 8 }, { x: 6, y: 6 }, { x: 0, y: 6 },
    ];
    const updated = updateLegacyCompatibleBaseRingV4(original.project, changed);
    expect(updated.ok).toBe(true);
    if (!updated.ok) return;

    expect(updated.project.shellPolygon).toEqual(changed);
    expect(updated.project.footprint).toEqual(updated.model);
    expect(updated.model.base.id).toBe(before.footprint!.base.id);
    expect(updated.model.base.regions[0].id).toBe(before.footprint!.base.regions[0].id);
    expect(updated.model.base.regions[0].outer.id).toBe(before.footprint!.base.regions[0].outer.id);
    expect(original.project).toEqual(before);
  });

  it('fails closed when a legacy ring edit would erase regions, holes, overrides, or invalid geometry', () => {
    const one = rectangle(0, 0, 12, 8);
    const complexModels = [
      normalized(rawModel(set(region(one), region(rectangle(20, 0, 2, 2))))),
      normalized(rawModel(set(region(one, [rectangle(2, 2, 2, 2)])))),
      normalized(rawModel(set(region(one)), [{ levelId: 'upper', footprint: set(region(rectangle(1, 1, 4, 4))) }])),
    ];
    complexModels.forEach((footprint) => {
      const result = updateLegacyCompatibleBaseRingV4(project({ footprint }), rectangle(0, 0, 10, 6));
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.reason).toBe('complex-footprint');
        expect(result.issues.map((issue) => issue.code)).toContain('legacy-update-unsupported');
      }
    });

    const simple = project({ footprint: normalized(rawModel(set(region(one)))) });
    const bowtie = updateLegacyCompatibleBaseRingV4(simple, [
      { x: 0, y: 0 }, { x: 10, y: 8 }, { x: 0, y: 8 }, { x: 10, y: 0 },
    ]);
    expect(bowtie.ok).toBe(false);
    if (!bowtie.ok) expect(bowtie.reason).toBe('invalid-ring');
    const outside = updateLegacyCompatibleBaseRingV4(simple, [
      { x: 0, y: 0 }, { x: 13, y: 0 }, { x: 0, y: 8 },
    ]);
    expect(outside.ok).toBe(false);
  });

  it('uses v4 as authoritative when present and never falls back from an invalid v4 payload', () => {
    const embedded = normalized(rawModel(set(region(rectangle(1, 1, 3, 3)))));
    const current = normalizeProjectFootprintV4(project({
      shellPolygon: rectangle(0, 0, 12, 8),
      footprint: embedded,
    }));
    expect(current.ok).toBe(true);
    if (!current.ok) return;
    expect(current.source).toBe('v4');
    expect(current.model).toEqual(embedded);

    const invalid = normalizeProjectFootprintV4(project({
      shellPolygon: rectangle(0, 0, 12, 8),
      footprint: { ...embedded, schemaVersion: 3 } as unknown as ProjectFootprintV4,
    }));
    expect(invalid.ok).toBe(false);
  });

  it('returns a defensive legacy projection only for one hole-free region', () => {
    const model = normalized(rawModel(
      set(region(rectangle(0, 0, 4, 3))),
      [{ levelId: 'upper', footprint: set(region(rectangle(1, 1, 2, 1), [rectangle(1.2, 1.2, 0.4, 0.4)])) }],
    ));
    const projected = legacyShellPolygonFromFootprintV4(model);
    expect(projected).toEqual(rectangle(0, 0, 4, 3));
    projected![0].x = 999;
    expect(model.base.regions[0].outer.points[0].x).toBe(0);
    expect(legacyShellPolygonFromFootprintV4(model, 'upper')).toBeNull();
  });

  it('rejects invalid legacy shells instead of silently replacing them with a rectangle', () => {
    const bowtie = project({ shellPolygon: [
      { x: 0, y: 0 }, { x: 8, y: 8 }, { x: 0, y: 8 }, { x: 8, y: 0 },
    ] });
    const migrated = migrateLegacyProjectFootprintV4(bowtie);
    expect(migrated.ok).toBe(false);
    if (migrated.ok) return;
    expect(migrated.issues.map((issue) => issue.code)).toContain('self-intersection');
    const outside = migrateLegacyProjectFootprintV4(project({ shellPolygon: [
      { x: 0, y: 0 }, { x: 13, y: 0 }, { x: 0, y: 8 },
    ] }));
    expect(outside.ok).toBe(false);
    if (!outside.ok) expect(outside.issues.map((issue) => issue.code)).toContain('coordinate-out-of-range');
  });
});
