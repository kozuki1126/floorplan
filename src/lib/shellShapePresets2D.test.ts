import { describe, expect, it } from 'vitest';
import { polygonArea } from './geometry';
import { createShellShapePreset2D, matchShellShapePreset2D, type ShellShapePreset2D } from './shellShapePresets2D';

describe('building shell shape presets', () => {
  it('keeps every complex preset simple-looking, positive and within authored extents', () => {
    const width = 12;
    const depth = 9;
    (['l', 'notch-right', 'notch-left', 'u', 'trapezoid'] as ShellShapePreset2D[]).forEach((shape) => {
      const polygon = createShellShapePreset2D(width, depth, shape)!;
      expect(polygon.length).toBeGreaterThanOrEqual(4);
      expect(polygonArea(polygon)).toBeGreaterThan(1);
      polygon.forEach((point) => {
        expect(point.x).toBeGreaterThanOrEqual(0);
        expect(point.x).toBeLessThanOrEqual(width);
        expect(point.y).toBeGreaterThanOrEqual(0);
        expect(point.y).toBeLessThanOrEqual(depth);
      });
    });
    expect(createShellShapePreset2D(width, depth, 'rect')).toBeUndefined();
  });

  it('creates a concave U and an oblique-sided trapezoid', () => {
    expect(createShellShapePreset2D(12, 9, 'u')).toHaveLength(8);
    const trapezoid = createShellShapePreset2D(12, 9, 'trapezoid')!;
    expect(trapezoid[0].x).toBeGreaterThan(0);
    expect(trapezoid[1].x).toBeLessThan(12);
    expect(trapezoid[2]).toEqual({ x: 12, y: 9 });
  });

  it('distinguishes untouched presets from a user-edited freeform shell', () => {
    const u = createShellShapePreset2D(12, 9, 'u')!;
    expect(matchShellShapePreset2D(12, 9)).toBe('rect');
    expect(matchShellShapePreset2D(12, 9, u)).toBe('u');
    expect(matchShellShapePreset2D(12, 9, u.map((point, index) => index === 3 ? { ...point, x: point.x - 0.2 } : point))).toBe('freeform');
  });
});
