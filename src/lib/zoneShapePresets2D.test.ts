import { describe, expect, it } from 'vitest';
import { polygonArea } from './geometry';
import { createZoneShapePreset2D, type ZoneShapePreset2D } from './zoneShapePresets2D';

const SHAPES: ZoneShapePreset2D[] = ['l', 'notch-right', 'notch-left', 'u', 'trapezoid'];

describe('zone shape presets', () => {
  it('keeps every complex preset as a positive local polygon inside the zone bounds', () => {
    SHAPES.forEach((shape) => {
      const polygon = createZoneShapePreset2D(8, 6, shape);
      expect(polygon, shape).toBeDefined();
      expect(polygon!.length, shape).toBeGreaterThanOrEqual(4);
      expect(polygonArea(polygon!), shape).toBeGreaterThan(0);
      polygon!.forEach((point) => {
        expect(point.x, shape).toBeGreaterThanOrEqual(0);
        expect(point.x, shape).toBeLessThanOrEqual(8);
        expect(point.y, shape).toBeGreaterThanOrEqual(0);
        expect(point.y, shape).toBeLessThanOrEqual(6);
      });
    });
  });

  it('creates a genuine concave U rather than its bounding rectangle', () => {
    const polygon = createZoneShapePreset2D(8, 6, 'u')!;
    expect(polygon).toHaveLength(8);
    expect(polygonArea(polygon)).toBeLessThan(48);
    expect(polygonArea(polygon)).toBeGreaterThan(12);
  });

  it('creates a four-edge trapezoid with a shorter back edge', () => {
    const polygon = createZoneShapePreset2D(8, 6, 'trapezoid')!;
    expect(polygon).toHaveLength(4);
    expect(polygon[0].x).toBeGreaterThan(0);
    expect(polygon[1].x).toBeLessThan(8);
    expect(polygon[2]).toEqual({ x: 8, y: 6 });
    expect(polygon[3]).toEqual({ x: 0, y: 6 });
  });

  it('uses the existing implicit rectangle representation for rect', () => {
    expect(createZoneShapePreset2D(8, 6, 'rect')).toBeUndefined();
  });
});
