import { describe, expect, it } from 'vitest';
import type { Fixture, StoreProject } from '../types';
import {
  convexPolygonIntersectionArea,
  convexPolygonsOverlap,
  findZoneLabelCenter,
  fixtureBounds,
  fixturePolygon,
  polygonDistance,
  polygonIntersectionArea,
  polygonIntersectsRect,
  orientedSegmentRect,
  overlapArea,
  legacyCompatibleProjectShell,
  pointInProjectFootprint,
  polygonInsideProjectFootprint,
  projectFootprintRegions,
  resolveProjectFootprintRegions2D,
  rectInsidePolygon,
  rectsOverlap,
  selectAdaptiveGridSteps,
  shellArea,
  snapValue,
} from './geometry';

function fixture(id: string, y: number): Fixture {
  return { id, name: id, kind: 'custom', levelId: 'level_ground', x: 0, y, width: 2, depth: 0.4, height: 0.8, rotation: 45, color: '#fff', locked: false };
}

describe('oriented fixture geometry', () => {
  it('does not report an AABB false-positive as a real collision', () => {
    const a = fixture('a', 0);
    const b = fixture('b', 0.8);
    expect(rectsOverlap(fixtureBounds(a), fixtureBounds(b))).toBe(true);
    expect(convexPolygonsOverlap(fixturePolygon(a), fixturePolygon(b))).toBe(false);
    expect(polygonDistance(fixturePolygon(a), fixturePolygon(b))).toBeGreaterThan(0);
  });

  it('calculates the true overlap area of rotated convex footprints', () => {
    const a = fixturePolygon({ ...fixture('a', 0), rotation: 0 });
    const b = fixturePolygon({ ...fixture('b', 0), x: 1, rotation: 0 });
    expect(convexPolygonIntersectionArea(a, b)).toBeCloseTo(0.4, 6);
    expect(convexPolygonIntersectionArea(a, fixturePolygon({ ...fixture('c', 0), x: 3, rotation: 30 }))).toBe(0);
  });

  it('does not select an empty corner of a rotated fixture AABB', () => {
    const polygon = fixturePolygon({ ...fixture('rotated', 0), depth: 0.8 });
    const bounds = fixtureBounds({ ...fixture('rotated', 0), depth: 0.8 });
    const corner = { x: bounds.x + 0.01, y: bounds.y + 0.01, width: 0.15, depth: 0.15 };
    expect(rectsOverlap(bounds, corner)).toBe(true);
    expect(polygonIntersectsRect(polygon, corner)).toBe(false);
    expect(polygonIntersectsRect(polygon, { x: 0.9, y: 0.3, width: 0.2, depth: 0.2 })).toBe(true);
  });
});

describe('polygon containment', () => {
  it('measures real concave intersection area and treats complementary triangle contact as zero', () => {
    const leftTriangle = [{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 0, y: 4 }];
    const rightTriangle = [{ x: 4, y: 0 }, { x: 4, y: 4 }, { x: 0, y: 4 }];
    const concave = [{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 1 }, { x: 1, y: 1 }, { x: 1, y: 4 }, { x: 0, y: 4 }];
    const square = [{ x: 0.5, y: 0.5 }, { x: 2, y: 0.5 }, { x: 2, y: 2 }, { x: 0.5, y: 2 }];

    expect(polygonIntersectionArea(leftTriangle, rightTriangle)).toBeCloseTo(0, 8);
    expect(polygonIntersectionArea(concave, square)).toBeCloseTo(1.25, 8);
  });

  it('rejects a rectangle whose edge exits a concave shell even when every corner is inside', () => {
    const cShape = [
      { x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 1 }, { x: 1, y: 1 },
      { x: 1, y: 3 }, { x: 4, y: 3 }, { x: 4, y: 4 }, { x: 0, y: 4 },
    ];
    expect(rectInsidePolygon({ x: 0.5, y: 0.5, width: 3, depth: 3 }, cShape, 0.001)).toBe(false);
    expect(rectInsidePolygon({ x: 0.1, y: 1.2, width: 0.6, depth: 1.6 }, cShape, 0.001)).toBe(true);
  });

  it('keeps invalid snap inputs finite instead of manufacturing NaN', () => {
    expect(snapValue(1.234, Number.NaN)).toBe(1.234);
    expect(snapValue(1.234, Number.POSITIVE_INFINITY)).toBe(1.234);
  });
});

describe('2D drafting helpers', () => {
  it('raises the grid step to cover large plans within the line budget', () => {
    const grid = selectAdaptiveGridSteps(120, 120, 400, 800);
    expect(grid.estimatedLineCount).toBeLessThanOrEqual(800);
    expect(Math.floor(120 / grid.minorStep) * grid.minorStep).toBeGreaterThanOrEqual(120 - grid.minorStep);
    expect(grid.majorStep).toBe(grid.minorStep * 5);
  });

  it('does not select an empty diagonal-wall AABB corner', () => {
    const wall = orientedSegmentRect({ x: 0, y: 0 }, { x: 10, y: 10 }, 0.2);
    expect(polygonIntersectsRect(wall, { x: 0, y: 9.5, width: 0.3, depth: 0.3 })).toBe(false);
    expect(polygonIntersectsRect(wall, { x: 4.9, y: 4.9, width: 0.2, depth: 0.2 })).toBe(true);
  });

  it('moves a zone label away from a central fixture when space is available', () => {
    const zone = { id: 'z', name: 'zone', kind: 'sales' as const, levelId: 'level_ground', x: 0, y: 0, width: 4, depth: 2, color: '#fff', locked: false, required: false, notes: '' };
    const blocker = { x: 1.4, y: 0.65, width: 1.2, depth: 0.7 };
    const point = findZoneLabelCenter(zone, [blocker], 1.2, 0.5);
    expect(overlapArea({ x: point.x - 0.6, y: point.y - 0.25, width: 1.2, depth: 0.5 }, blocker)).toBe(0);
  });
});

describe('v4 project footprint resolution', () => {
  const complexProject: StoreProject = {
    id: 'project-complex',
    name: '複雑外形',
    storeType: 'retail',
    frontage: 18,
    depth: 10,
    ceilingHeight: 3.2,
    floorElevation: 0,
    floorFinish: 'concrete',
    expectedCustomers: 100,
    staffCount: 4,
    budgetYen: 1_000_000,
    aisleWidth: 1.2,
    notes: '',
    footprint: {
      schemaVersion: 4,
      coordinateUnit: 'm',
      base: {
        id: 'set-base',
        regions: [
          {
            id: 'region-main',
            outer: { id: 'outer-main', points: [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 8 }, { x: 0, y: 8 }] },
            holes: [{ id: 'courtyard', points: [{ x: 2, y: 2 }, { x: 2, y: 4 }, { x: 4, y: 4 }, { x: 4, y: 2 }] }],
          },
          {
            id: 'region-annex',
            outer: { id: 'outer-annex', points: [{ x: 12, y: 0 }, { x: 16, y: 0 }, { x: 16, y: 2 }, { x: 12, y: 2 }] },
            holes: [],
          },
        ],
      },
      levelOverrides: [{
        id: 'override-upper',
        levelId: 'level-upper',
        footprint: {
          id: 'set-upper',
          regions: [{
            id: 'region-upper',
            outer: { id: 'outer-upper', points: [{ x: 1, y: 1 }, { x: 7, y: 1 }, { x: 7, y: 5 }, { x: 1, y: 5 }] },
            holes: [],
          }],
        },
      }],
    },
  };

  it('keeps multiple regions and holes intact and calculates their net area', () => {
    const regions = projectFootprintRegions(complexProject, 'level-ground');
    expect(regions).toHaveLength(2);
    expect(regions[0].holes).toHaveLength(1);
    expect(shellArea(complexProject, 'level-ground')).toBe(84);
    expect(legacyCompatibleProjectShell(complexProject, 'level-ground')).toBeNull();
  });

  it('resolves a level override without mutating the base geometry', () => {
    expect(shellArea(complexProject, 'level-upper')).toBe(24);
    expect(legacyCompatibleProjectShell(complexProject, 'level-upper')).toEqual([
      { x: 1, y: 1 }, { x: 7, y: 1 }, { x: 7, y: 5 }, { x: 1, y: 5 },
    ]);
    expect(projectFootprintRegions(complexProject)).toHaveLength(2);
  });

  it('treats courtyards and the gap between buildings as outside', () => {
    expect(pointInProjectFootprint({ x: 1, y: 1 }, complexProject, 'level-ground')).toBe(true);
    expect(pointInProjectFootprint({ x: 3, y: 3 }, complexProject, 'level-ground')).toBe(false);
    expect(pointInProjectFootprint({ x: 11, y: 1 }, complexProject, 'level-ground')).toBe(false);
    expect(polygonInsideProjectFootprint([
      { x: 1, y: 1 }, { x: 5, y: 1 }, { x: 5, y: 3 }, { x: 1, y: 3 },
    ], complexProject, 'level-ground')).toBe(false);
    expect(polygonInsideProjectFootprint([
      { x: 12.2, y: 0.2 }, { x: 15.8, y: 0.2 }, { x: 15.8, y: 1.8 }, { x: 12.2, y: 1.8 },
    ], complexProject, 'level-ground')).toBe(true);
  });

  it('fails closed for a malformed authoritative bow-tie without falling back to shellPolygon', () => {
    const malformed: StoreProject = {
      ...complexProject,
      shellPolygon: [{ x: 0, y: 0 }, { x: 20, y: 0 }, { x: 20, y: 12 }, { x: 0, y: 12 }],
      footprint: {
        schemaVersion: 4,
        coordinateUnit: 'm',
        base: {
          id: 'invalid-set',
          regions: [{
            id: 'invalid-region',
            outer: { id: 'invalid-outer', points: [{ x: 0, y: 0 }, { x: 8, y: 8 }, { x: 0, y: 8 }, { x: 8, y: 0 }] },
            holes: [],
          }],
        },
        levelOverrides: [],
      },
    };
    const result = resolveProjectFootprintRegions2D(malformed, 'level-ground');
    expect(result).toMatchObject({ ok: false, source: 'v4' });
    if (result.ok) return;
    expect(result.issues.map((issue) => issue.code)).toContain('self-intersection');
    expect(projectFootprintRegions(malformed, 'level-ground')).toEqual([]);
    expect(shellArea(malformed, 'level-ground')).toBe(0);
  });
});
