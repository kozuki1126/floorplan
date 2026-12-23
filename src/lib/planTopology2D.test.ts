import { describe, expect, it } from 'vitest';
import type { Zone } from '../types';
import { buildPlanTopology2D, planTopologySpaceKey, quantizeZonePolygon2D } from './planTopology2D';

function polygonZone(
  id: string,
  kind: Zone['kind'],
  points: Array<{ x: number; y: number }>,
): Zone {
  const minX = Math.min(...points.map((point) => point.x));
  const minY = Math.min(...points.map((point) => point.y));
  const maxX = Math.max(...points.map((point) => point.x));
  const maxY = Math.max(...points.map((point) => point.y));
  return {
    id,
    name: id,
    kind,
    levelId: 'level_ground',
    x: minX,
    y: minY,
    width: maxX - minX,
    depth: maxY - minY,
    polygon: points.map((point) => ({ x: point.x - minX, y: point.y - minY })),
    color: '#999999',
    locked: false,
    required: false,
    notes: '',
  };
}

describe('planTopology2D', () => {
  it('canonicalizes global millimetres independently of ring start and winding', () => {
    const points = [{ x: 1.0004, y: 1 }, { x: 5, y: 1 }, { x: 4, y: 4 }, { x: 1, y: 4 }];
    const first = polygonZone('first', 'storage', points);
    const reordered = polygonZone('second', 'storage', [points[2], points[1], points[0], points[3]]);

    expect(quantizeZonePolygon2D(first)).toEqual(quantizeZonePolygon2D(reordered));
    expect(planTopologySpaceKey(first)).toBe(planTopologySpaceKey(reordered));
    expect(quantizeZonePolygon2D(first)[0]).toEqual({ xMm: 1_000, yMm: 1_000 });
    expect(buildPlanTopology2D([first])).toEqual(buildPlanTopology2D([reordered]));
  });

  it('splits a T-junction into atomic undirected boundaries with explicit side ownership', () => {
    const storage = polygonZone('storage', 'storage', [{ x: 0, y: 0 }, { x: 3, y: 0 }, { x: 3, y: 3 }, { x: 0, y: 3 }]);
    const staff = polygonZone('staff', 'staff', [{ x: 3, y: 0 }, { x: 6, y: 0 }, { x: 6, y: 3 }, { x: 3, y: 3 }]);
    const sales = polygonZone('sales', 'sales', [{ x: 0, y: 3 }, { x: 6, y: 3 }, { x: 6, y: 6 }, { x: 0, y: 6 }]);
    const topology = buildPlanTopology2D([sales, staff, storage]);
    const firstHorizontal = topology.boundaries.find((boundary) => boundary.start.xMm === 0
      && boundary.end.xMm === 3_000 && boundary.start.yMm === 3_000 && boundary.end.yMm === 3_000);
    const secondHorizontal = topology.boundaries.find((boundary) => boundary.start.xMm === 3_000
      && boundary.end.xMm === 6_000 && boundary.start.yMm === 3_000 && boundary.end.yMm === 3_000);
    const vertical = topology.boundaries.find((boundary) => boundary.start.xMm === 3_000
      && boundary.end.xMm === 3_000 && boundary.start.yMm === 0 && boundary.end.yMm === 3_000);

    expect(firstHorizontal?.owners).toHaveLength(2);
    expect(secondHorizontal?.owners).toHaveLength(2);
    expect(vertical?.owners).toHaveLength(2);
    expect(firstHorizontal?.negativeSpaceKeys).not.toEqual(firstHorizontal?.positiveSpaceKeys);
    expect(new Set(topology.boundaries.map((boundary) => boundary.key)).size).toBe(topology.boundaries.length);
    expect(buildPlanTopology2D([storage, sales, staff])).toEqual(topology);
  });

  it('keeps a shared slanted edge as one boundary', () => {
    const storage = polygonZone('storage', 'storage', [{ x: 1, y: 1 }, { x: 5, y: 1 }, { x: 4, y: 4 }, { x: 1, y: 4 }]);
    const sales = polygonZone('sales', 'sales', [{ x: 5, y: 1 }, { x: 8, y: 1 }, { x: 8, y: 4 }, { x: 4, y: 4 }]);
    const topology = buildPlanTopology2D([storage, sales]);
    const diagonal = topology.boundaries.filter((boundary) => boundary.start.xMm === 4_000
      && boundary.start.yMm === 4_000 && boundary.end.xMm === 5_000 && boundary.end.yMm === 1_000);

    expect(diagonal).toHaveLength(1);
    expect(diagonal[0].owners).toHaveLength(2);
    expect(diagonal[0].lengthMm).toBeCloseTo(Math.hypot(1_000, 3_000));
  });

  it('rejects crossing and overlapping non-adjacent ring edges while preserving a simple concavity', () => {
    const bowtie = polygonZone('bowtie', 'storage', [
      { x: 0, y: 0 }, { x: 4, y: 4 }, { x: 0, y: 4 }, { x: 4, y: 0 },
    ]);
    const overlap = polygonZone('overlap', 'staff', [
      { x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 4 }, { x: 0, y: 4 },
      { x: 0, y: 2 }, { x: 3, y: 2 }, { x: 3, y: 0 }, { x: 1, y: 0 },
      { x: 1, y: 1 }, { x: 0, y: 1 },
    ]);
    const concave = polygonZone('concave', 'sales', [
      { x: 10, y: 0 }, { x: 16, y: 0 }, { x: 16, y: 6 }, { x: 14, y: 6 },
      { x: 14, y: 2 }, { x: 12, y: 2 }, { x: 12, y: 6 }, { x: 10, y: 6 },
    ]);
    const topology = buildPlanTopology2D([concave, overlap, bowtie]);

    expect(topology.issues).toEqual([
      { zoneId: 'bowtie', levelId: 'level_ground', code: 'self-intersection' },
      { zoneId: 'overlap', levelId: 'level_ground', code: 'self-intersection' },
    ]);
    expect(topology.spaces).toHaveLength(1);
    expect(topology.spaces[0].key).toBe(planTopologySpaceKey(concave));
    expect(topology.boundaries).toHaveLength(8);
  });

  it('fails closed for non-quantizable coordinates instead of throwing in the spatial index', () => {
    const nonFinite = { ...polygonZone('non-finite', 'storage', [
      { x: 0, y: 0 }, { x: 2, y: 0 }, { x: 2, y: 2 }, { x: 0, y: 2 },
    ]), x: Number.NaN };
    const outOfRange = { ...polygonZone('out-of-range', 'staff', [
      { x: 0, y: 0 }, { x: 2, y: 0 }, { x: 2, y: 2 }, { x: 0, y: 2 },
    ]), x: 10_001 };

    expect(buildPlanTopology2D([outOfRange, nonFinite])).toMatchObject({
      spaces: [],
      boundaries: [],
      issues: [
        { zoneId: 'non-finite', levelId: 'level_ground', code: 'invalid-coordinate' },
        { zoneId: 'out-of-range', levelId: 'level_ground', code: 'invalid-coordinate' },
      ],
    });
  });

  it('rejects an authored edge that collapses under the one-millimetre topology contract', () => {
    const collapsed = polygonZone('collapsed-edge', 'storage', [
      { x: 0, y: 0 }, { x: 0.0004, y: 0 }, { x: 2, y: 0 }, { x: 2, y: 2 }, { x: 0, y: 2 },
    ]);
    const topology = buildPlanTopology2D([collapsed]);

    expect(topology.spaces).toEqual([]);
    expect(topology.boundaries).toEqual([]);
    expect(topology.issues).toEqual([
      { zoneId: 'collapsed-edge', levelId: 'level_ground', code: 'degenerate-ring' },
    ]);
  });

  it('uses the segment broadphase for a high-detail valid ring', () => {
    const vertexCount = 2_048;
    const detailed = polygonZone('detailed', 'sales', Array.from({ length: vertexCount }, (_, index) => {
      const angle = index * Math.PI * 2 / vertexCount;
      return { x: 20 + Math.cos(angle) * 10, y: 20 + Math.sin(angle) * 10 };
    }));
    const topology = buildPlanTopology2D([detailed]);

    expect(topology.issues).toEqual([]);
    expect(topology.spaces).toHaveLength(1);
    expect(topology.boundaries.length).toBeGreaterThan(1_000);
  });

  it('uses ownerless cutters to split a zone edge without emitting cutter geometry', () => {
    const storage = polygonZone('storage', 'storage', [
      { x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 2 }, { x: 0, y: 2 },
    ]);
    const topology = buildPlanTopology2D([storage], {
      cutters: [{ levelId: 'level_ground', start: { x: 0, y: 0 }, end: { x: 2, y: 0 } }],
    });
    const top = topology.boundaries.filter((boundary) => boundary.start.yMm === 0 && boundary.end.yMm === 0);

    expect(top.map((boundary) => [boundary.start.xMm, boundary.end.xMm])).toEqual([[0, 2_000], [2_000, 4_000]]);
    expect(topology.boundaries.every((boundary) => boundary.owners.length > 0)).toBe(true);
    expect(topology.issues).toEqual([]);
  });

  it('builds 5,000 separated authored edges without exhausting a linear candidate budget', () => {
    const localDecagon = Array.from({ length: 10 }, (_, index) => ({
      x: 1 + Math.cos(index * Math.PI / 5) * 0.8,
      y: 1 + Math.sin(index * Math.PI / 5) * 0.8,
    }));
    const zones = Array.from({ length: 500 }, (_, index) => {
      const column = index % 25;
      const row = Math.floor(index / 25);
      return polygonZone(`decagon-${index}`, 'storage', localDecagon.map((point) => ({
        x: point.x + column * 3,
        y: point.y + row * 3,
      })));
    });
    const startedAt = performance.now();
    const topology = buildPlanTopology2D(zones, { maxCandidatePairs: 20_000 });
    const elapsedMs = performance.now() - startedAt;

    expect(topology.issues).toEqual([]);
    expect(topology.spaces).toHaveLength(500);
    expect(topology.boundaries).toHaveLength(5_000);
    expect(elapsedMs).toBeLessThan(3_000);
  });

  it('fails closed at the default candidate limit before crossing stripes create huge boundaries', () => {
    const stripeCount = 500;
    const half = stripeCount / 2;
    const horizontal = Array.from({ length: half }, (_, index) => polygonZone(
      `horizontal-${index}`,
      'storage',
      [
        { x: 0, y: 1 + index * 0.3 }, { x: 100, y: 1 + index * 0.3 },
        { x: 100, y: 1.2 + index * 0.3 }, { x: 0, y: 1.2 + index * 0.3 },
      ],
    ));
    const vertical = Array.from({ length: half }, (_, index) => polygonZone(
      `vertical-${index}`,
      'staff',
      [
        { x: 1 + index * 0.3, y: 0 }, { x: 1.2 + index * 0.3, y: 0 },
        { x: 1.2 + index * 0.3, y: 100 }, { x: 1 + index * 0.3, y: 100 },
      ],
    ));
    const topology = buildPlanTopology2D([...horizontal, ...vertical]);

    expect(topology.spaces).toHaveLength(stripeCount);
    expect(topology.boundaries).toEqual([]);
    expect(topology.issues).toContainEqual({
      zoneId: '__plan-topology__',
      levelId: 'level_ground',
      code: 'complexity-limit',
    });
  });

  it('reports complexity limits independently for every affected level', () => {
    const first = { ...polygonZone('first', 'storage', [
      { x: 0, y: 0 }, { x: 2, y: 0 }, { x: 2, y: 2 }, { x: 0, y: 2 },
    ]), levelId: 'L1' };
    const second = { ...polygonZone('second', 'staff', [
      { x: 0, y: 0 }, { x: 2, y: 0 }, { x: 2, y: 2 }, { x: 0, y: 2 },
    ]), levelId: 'L2' };
    const topology = buildPlanTopology2D([second, first], { maxCandidatePairs: 0 });

    expect(topology.boundaries).toEqual([]);
    expect(topology.issues).toEqual([
      { zoneId: '__plan-topology__', levelId: 'L1', code: 'complexity-limit' },
      { zoneId: '__plan-topology__', levelId: 'L2', code: 'complexity-limit' },
    ]);
  });
});
