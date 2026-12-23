import { describe, expect, it } from 'vitest';
import type { Point, StoreProject } from '../types';
import { footprintSetAreaV4, normalizeProjectFootprintV4, resolveFootprintSetV4 } from './projectFootprintV4';
import { authorFootprintRingForLevelV4, normalizeFootprintDraftPoints2D } from './footprintAuthoring2D';

const rectangle = (x: number, y: number, width: number, depth: number): Point[] => [
  { x, y }, { x: x + width, y }, { x: x + width, y: y + depth }, { x, y: y + depth },
];

function project(): StoreProject {
  return {
    id: 'authoring-project',
    name: 'Authoring',
    storeType: 'retail',
    frontage: 12,
    depth: 10,
    ceilingHeight: 3,
    shellPolygon: rectangle(0, 0, 12, 10),
  } as StoreProject;
}

describe('active-level footprint ring authoring', () => {
  it('creates a copy-on-write level override and leaves base geometry and IDs intact', () => {
    const before = normalizeProjectFootprintV4(project());
    expect(before.ok).toBe(true);
    if (!before.ok) return;
    const baseSnapshot = structuredClone(before.model.base);

    const authored = authorFootprintRingForLevelV4(
      { ...project(), footprint: before.model },
      'level_upper',
      'outer',
      rectangle(14, 0, 4, 5),
      { knownLevelIds: ['level_ground', 'level_upper'] },
    );

    expect(authored.ok).toBe(true);
    if (!authored.ok) return;
    expect(authored.model.base).toEqual(baseSnapshot);
    expect(authored.model.levelOverrides.map((item) => item.levelId)).toEqual(['level_upper']);
    const upper = resolveFootprintSetV4(authored.model, 'level_upper');
    expect(upper.regions).toHaveLength(2);
    expect(upper.regions[0].sourceRegionId).toBe(baseSnapshot.regions[0].id);
    expect(resolveFootprintSetV4(authored.model, 'level_ground')).toEqual(baseSnapshot);
  });

  it('authors a normalized courtyard hole into the unique containing region', () => {
    const authored = authorFootprintRingForLevelV4(
      project(),
      'level_ground',
      'hole',
      rectangle(3, 2, 4, 3),
      { knownLevelIds: ['level_ground'] },
    );

    expect(authored.ok).toBe(true);
    if (!authored.ok) return;
    const active = resolveFootprintSetV4(authored.model, 'level_ground');
    expect(active.regions).toHaveLength(1);
    expect(active.regions[0].holes).toHaveLength(1);
    expect(footprintSetAreaV4(active)).toBe(108);
    const hole = active.regions[0].holes[0].points;
    const doubleArea = hole.reduce((sum, point, index) => {
      const next = hole[(index + 1) % hole.length];
      return sum + point.x * next.y - next.x * point.y;
    }, 0);
    expect(doubleArea).toBeLessThan(0);
  });

  it('rejects outside, crossing and overlapping rings without returning a partial model', () => {
    const outside = authorFootprintRingForLevelV4(project(), 'level_ground', 'hole', rectangle(20, 20, 2, 2));
    expect(outside.ok).toBe(false);
    if (!outside.ok) expect(outside.reason).toBe('no-containing-region');

    const crossing = authorFootprintRingForLevelV4(project(), 'level_ground', 'outer', [
      { x: 14, y: 0 }, { x: 18, y: 4 }, { x: 14, y: 4 }, { x: 18, y: 0 },
    ]);
    expect(crossing.ok).toBe(false);
    if (!crossing.ok) expect(crossing.issues.some((issue) => issue.code === 'self-intersection')).toBe(true);

    const overlap = authorFootprintRingForLevelV4(project(), 'level_ground', 'outer', rectangle(10, 2, 4, 4));
    expect(overlap.ok).toBe(false);
    if (!overlap.ok) expect(overlap.issues.some((issue) => issue.code.startsWith('regions-'))).toBe(true);

    const nonFiniteHole = authorFootprintRingForLevelV4(project(), 'level_ground', 'hole', [
      { x: Number.NaN, y: 2 }, { x: 3, y: 2 }, { x: 3, y: 4 },
    ]);
    expect(nonFiniteHole.ok).toBe(false);
    if (!nonFiniteHole.ok) expect(nonFiniteHole.issues[0].code).toBe('non-finite-coordinate');
  });

  it('quantizes to millimetres and removes only closing/consecutive duplicate pointer samples', () => {
    expect(normalizeFootprintDraftPoints2D([
      { x: 1.00049, y: 2.00049 },
      { x: 1.0004, y: 2.0004 },
      { x: 4.0004, y: 2.0004 },
      { x: 1.00049, y: 2.00049 },
    ])).toEqual([
      { x: 1, y: 2 },
      { x: 4, y: 2 },
    ]);
  });
});
