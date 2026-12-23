import { describe, expect, it } from 'vitest';
import type { Zone } from '../types';
import {
  insertZonePolygonVertex2D,
  moveZonePolygonVertex2D,
  removeZonePolygonVertex2D,
  zoneGlobalPolygon2D,
  zonePatchFromGlobalPolygon2D,
} from './zonePolygonEditing2D';

const zone: Zone = {
  id: 'polygon-zone', name: 'Polygon', kind: 'sales', levelId: 'level',
  x: 2, y: 3, width: 4, depth: 3,
  polygon: [{ x: 0, y: 0 }, { x: 4, y: 0.5 }, { x: 3.25, y: 3 }, { x: 0.5, y: 2.25 }],
  color: '#fff', locked: false, required: false, notes: '',
};

describe('zone polygon editing', () => {
  it('round-trips a local polygon through global coordinates and an exact rebased bounding box', () => {
    const global = zoneGlobalPolygon2D(zone);
    expect(global).toEqual([
      { x: 2, y: 3 }, { x: 6, y: 3.5 }, { x: 5.25, y: 6 }, { x: 2.5, y: 5.25 },
    ]);
    expect(zonePatchFromGlobalPolygon2D(global)).toEqual({
      x: 2, y: 3, width: 4, depth: 3, polygon: zone.polygon,
    });
  });

  it('moves and clamps one vertex without drifting the other global vertices', () => {
    const global = zoneGlobalPolygon2D(zone);
    const moved = moveZonePolygonVertex2D(global, 1, { x: 99, y: -4 }, { frontage: 12, depth: 10 });
    expect(moved[1]).toEqual({ x: 12, y: 0 });
    expect(moved.filter((_, index) => index !== 1)).toEqual(global.filter((_, index) => index !== 1));
    const patch = zonePatchFromGlobalPolygon2D(moved);
    expect(patch).toMatchObject({ x: 2, y: 0, width: 10, depth: 6 });
  });

  it('inserts the closing-edge midpoint in ring order and never deletes below three vertices', () => {
    const global = zoneGlobalPolygon2D(zone);
    const inserted = insertZonePolygonVertex2D(global, global.length - 1);
    expect(inserted?.vertexIndex).toBe(4);
    expect(inserted?.points[4]).toEqual({ x: 2.25, y: 4.125 });
    expect(removeZonePolygonVertex2D(inserted!.points, 4)).toEqual(global);
    expect(removeZonePolygonVertex2D(global.slice(0, 3), 1)).toBeNull();
  });
});
