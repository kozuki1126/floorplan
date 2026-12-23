import { describe, expect, it } from 'vitest';
import {
  findZonesOutsideShell2D,
  insertShellPolygonVertex2D,
  moveShellPolygonVertex2D,
  removeShellPolygonVertex2D,
  validateShellPolygonEdit2D,
} from './shellPolygonEditing2D';
import type { Zone } from '../types';

const bounds = { frontage: 12, depth: 10 };
const rectangle = [
  { x: 0, y: 0 }, { x: 12, y: 0 }, { x: 12, y: 10 }, { x: 0, y: 10 },
];

describe('shellPolygonEditing2D', () => {
  it('snaps free movement to the grid and nearby authored axes without mutating the source', () => {
    const original = rectangle.map((point) => ({ ...point }));
    const moved = moveShellPolygonVertex2D(rectangle, 2, { x: 8.06, y: 7.91 }, {
      ...bounds, gridStep: 0.1, alignmentTolerance: 0.12, constraint: 'free',
    });
    expect(moved[2]).toEqual({ x: 8.1, y: 7.9 });
    expect(rectangle).toEqual(original);

    const aligned = moveShellPolygonVertex2D(rectangle, 2, { x: 0.08, y: 7.91 }, {
      ...bounds, alignmentTolerance: 0.1, constraint: 'free',
    });
    expect(aligned[2]).toEqual({ x: 0, y: 7.91 });
  });

  it('supports orthogonal, parallel, and 15-degree architectural constraints', () => {
    const orthogonal = moveShellPolygonVertex2D(rectangle, 2, { x: 9.1, y: 8.4 }, {
      ...bounds, constraint: 'orthogonal',
    });
    expect(orthogonal[2].x === rectangle[1].x || orthogonal[2].y === rectangle[1].y
      || orthogonal[2].x === rectangle[3].x || orthogonal[2].y === rectangle[3].y).toBe(true);

    const slanted = [
      { x: 0, y: 0 }, { x: 5, y: 0 }, { x: 9, y: 4 }, { x: 5, y: 8 }, { x: 0, y: 8 },
    ];
    const parallel = moveShellPolygonVertex2D(slanted, 1, { x: 5.2, y: 2.4 }, {
      frontage: 12, depth: 10, constraint: 'parallel',
    });
    const incidentEdges = [
      { x: parallel[1].x - slanted[0].x, y: parallel[1].y - slanted[0].y },
      { x: parallel[1].x - slanted[2].x, y: parallel[1].y - slanted[2].y },
    ];
    const referenceEdges = [2, 3, 4].map((edgeIndex) => {
      const start = slanted[edgeIndex];
      const end = slanted[(edgeIndex + 1) % slanted.length];
      return { x: end.x - start.x, y: end.y - start.y };
    });
    expect(incidentEdges.some((incident) => referenceEdges.some((reference) => (
      Math.abs(incident.x * reference.y - incident.y * reference.x) < 0.02
    )))).toBe(true);

    const angled = moveShellPolygonVertex2D(rectangle, 2, { x: 9.2, y: 7.4 }, {
      ...bounds, constraint: 'angle-15',
    });
    const angleDegrees = [rectangle[1], rectangle[3]].map((anchor) => (
      Math.atan2(angled[2].y - anchor.y, angled[2].x - anchor.x) * 180 / Math.PI
    ));
    expect(angleDegrees.some((angle) => Math.abs(angle / 15 - Math.round(angle / 15)) < 0.01)).toBe(true);
  });

  it('inserts the closing-edge midpoint in ring order and refuses to delete below three points', () => {
    const inserted = insertShellPolygonVertex2D(rectangle, 3);
    expect(inserted?.vertexIndex).toBe(4);
    expect(inserted?.points[4]).toEqual({ x: 0, y: 5 });
    expect(removeShellPolygonVertex2D(inserted!.points, 4)).toEqual(rectangle);
    expect(removeShellPolygonVertex2D(rectangle.slice(0, 3), 1)).toBeNull();
  });

  it('fails closed for self intersections, collapsed edges, bounds escape, and winding flips', () => {
    expect(validateShellPolygonEdit2D([
      { x: 0, y: 0 }, { x: 10, y: 10 }, { x: 0, y: 10 }, { x: 10, y: 0 },
    ], bounds, rectangle)).toEqual({ valid: false, reason: 'self-intersection' });
    expect(validateShellPolygonEdit2D([
      { x: 0, y: 0 }, { x: 0.001, y: 0 }, { x: 12, y: 10 }, { x: 0, y: 10 },
    ], bounds, rectangle)).toEqual({ valid: false, reason: 'edge-too-short' });
    expect(validateShellPolygonEdit2D([
      { x: -0.1, y: 0 }, { x: 12, y: 0 }, { x: 12, y: 10 }, { x: 0, y: 10 },
    ], bounds, rectangle)).toEqual({ valid: false, reason: 'outside-project-bounds' });
    expect(validateShellPolygonEdit2D([...rectangle].reverse(), bounds, rectangle)).toEqual({ valid: false, reason: 'winding-flip' });
  });

  it('detects zones cut by a concave shell edit instead of silently orphaning them', () => {
    const zone: Zone = {
      id: 'upper-right-room', name: 'Upper right room', kind: 'custom', levelId: 'level_ground',
      x: 7, y: 1, width: 3, depth: 3, color: '#fff', locked: false, required: false, notes: '',
    };
    const concaveShell = [
      { x: 0, y: 0 }, { x: 6, y: 0 }, { x: 6, y: 5 },
      { x: 12, y: 5 }, { x: 12, y: 10 }, { x: 0, y: 10 },
    ];
    expect(findZonesOutsideShell2D(rectangle, [zone])).toEqual([]);
    expect(findZonesOutsideShell2D(concaveShell, [zone])).toEqual(['upper-right-room']);
  });
});
