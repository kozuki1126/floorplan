import { describe, expect, it } from 'vitest';
import { annotationRectsOverlap, layoutOpeningAnnotations, type OpeningAnnotationSeed } from './annotationLayout2D';

function seed(id: string, x = 5): OpeningAnnotationSeed {
  return {
    id,
    anchor: { x, y: 4 },
    tangent: { x: 1, y: 0 },
    normal: { x: 0, y: 1 },
    preferredNormalSign: 1,
    widthPx: 54,
  };
}

describe('construction annotation layout', () => {
  it('packs coincident door marks without overlap at fit-view scale', () => {
    const placements = layoutOpeningAnnotations([seed('D-02'), seed('D-01')], 21);
    const first = placements.get('D-01');
    const second = placements.get('D-02');
    expect(first).toBeDefined();
    expect(second).toBeDefined();
    expect(annotationRectsOverlap(first!.bounds, second!.bounds, 4 / 21)).toBe(false);
    expect(second!.displaced).toBe(true);
  });

  it('moves a mark away from a selected-dimension strip and emits a leader', () => {
    const blocker = { x: 2, y: 4.3, width: 6, depth: 1.4 };
    const placement = layoutOpeningAnnotations([seed('D-01')], 21, [blocker]).get('D-01')!;
    expect(annotationRectsOverlap(placement.bounds, blocker, 4 / 21)).toBe(false);
    expect(placement.displaced).toBe(true);
    expect(placement.leaderEnd).not.toEqual(placement.leaderStart);
  });

  it('is stable when source entities arrive in a different order', () => {
    const forward = layoutOpeningAnnotations([seed('D-01'), seed('D-02', 5.2)], 28);
    const reverse = layoutOpeningAnnotations([seed('D-02', 5.2), seed('D-01')], 28);
    expect([...forward.entries()]).toEqual([...reverse.entries()]);
  });
});
