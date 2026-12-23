import { describe, expect, it } from 'vitest';
import {
  buildSegmentSpatialIndex2D,
  type SegmentSpatialIndexSegment2D,
} from './segmentSpatialIndex2D';

function segment(
  start: [number, number],
  end: [number, number],
  levelId = 'level_ground',
): SegmentSpatialIndexSegment2D {
  return {
    levelId,
    start: { xMm: start[0], yMm: start[1] },
    end: { xMm: end[0], yMm: end[1] },
  };
}

function pairTokens(result: ReturnType<typeof buildSegmentSpatialIndex2D>): string[] {
  return result.pairs.map((pair) => `${pair.firstIndex}:${pair.secondIndex}`);
}

describe('segmentSpatialIndex2D', () => {
  it('does not nominate separated segments even when they occupy the same grid cell', () => {
    const result = buildSegmentSpatialIndex2D([
      segment([0, 0], [100, 0]),
      segment([500, 500], [600, 500]),
    ], { minCellSizeMm: 1_024, maxCellSizeMm: 1_024 });

    expect(result.pairs).toEqual([]);
    expect(result.levels[0]).toMatchObject({ gridCellCount: 1, localSegmentCount: 2, macroSegmentCount: 0 });
  });

  it('retains crossing, collinear overlap, endpoint and T-junction candidates', () => {
    const result = buildSegmentSpatialIndex2D([
      segment([0, 0], [4_000, 0]),
      segment([2_000, -1_000], [2_000, 1_000]),
      segment([3_000, 0], [5_000, 0]),
      segment([4_000, 0], [4_000, 2_000]),
      segment([20_000, 20_000], [21_000, 21_000]),
    ], { minCellSizeMm: 1_024, maxCellSizeMm: 1_024 });

    expect(pairTokens(result)).toEqual(expect.arrayContaining(['0:1', '0:2', '0:3', '2:3']));
    expect(pairTokens(result)).not.toContain('0:4');
    expect(new Set(result.pairs.map((pair) => pair.key)).size).toBe(result.pairs.length);
  });

  it('keeps identical geometry on different levels out of the same candidate set', () => {
    const result = buildSegmentSpatialIndex2D([
      segment([0, 0], [2_000, 0], 'L1'),
      segment([0, 0], [2_000, 0], 'L2'),
    ]);

    expect(result.pairs).toEqual([]);
    expect(result.levels.map((level) => level.levelId)).toEqual(['L1', 'L2']);
  });

  it('uses the bounds tree to retain macro-to-local and macro-to-macro candidates', () => {
    const result = buildSegmentSpatialIndex2D([
      segment([0, 0], [12_000, 0]),
      segment([6_000, -500], [6_000, 500]),
      segment([9_000, -8_000], [9_000, 8_000]),
      segment([20_000, -500], [20_000, 500]),
    ], {
      minCellSizeMm: 1_000,
      maxCellSizeMm: 1_000,
      maxCellsPerSegment: 2,
    });

    expect(result.levels[0]).toMatchObject({ macroSegmentCount: 2, localSegmentCount: 2 });
    expect(pairTokens(result)).toEqual(expect.arrayContaining(['0:1', '0:2']));
    expect(pairTokens(result)).not.toContain('0:3');
  });

  it('returns a deterministic issue instead of retaining more than the candidate-pair limit', () => {
    const inputs = [
      segment([0, 0], [2_000, 0]),
      segment([0, 0], [2_000, 0]),
      segment([0, 0], [2_000, 0]),
    ];
    const first = buildSegmentSpatialIndex2D(inputs, { candidatePairLimit: 2 });
    const second = buildSegmentSpatialIndex2D(inputs, { candidatePairLimit: 2 });

    expect(first.pairs).toHaveLength(2);
    expect(first.issue).toEqual({
      code: 'candidate-pair-limit',
      levelId: 'level_ground',
      limit: 2,
      observedAtLeast: 3,
    });
    expect(second).toEqual(first);
  });

  it('keeps a 5,000-segment non-overlapping plan near linear without a brittle microbenchmark', () => {
    const inputs = Array.from({ length: 5_000 }, (_, index) => {
      const x = (index % 100) * 2_000;
      const y = Math.floor(index / 100) * 2_000;
      return segment([x, y], [x + 600, y + 300]);
    });
    const startedAt = performance.now();
    const result = buildSegmentSpatialIndex2D(inputs);
    const elapsedMs = performance.now() - startedAt;

    expect(result.issue).toBeUndefined();
    expect(result.pairs.length).toBeLessThan(inputs.length);
    expect(result.levels[0]).toMatchObject({ segmentCount: 5_000, macroSegmentCount: 0 });
    expect(result.levels[0].gridEntryCount).toBeLessThan(inputs.length * 8);
    expect(elapsedMs).toBeLessThan(3_000);
  });
});
