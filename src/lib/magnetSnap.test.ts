import { describe, expect, it } from 'vitest';
import type { StoreProject, Wall, Zone } from '../types';
import { magnetRangeForScale, snapRectPositionWithGuides, snapRectResizeWithGuides } from './magnetSnap';

const project: StoreProject = {
  id: 'project',
  name: 'test',
  storeType: 'retail',
  frontage: 10,
  depth: 8,
  shellPolygon: [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 8 }, { x: 0, y: 8 }],
  ceilingHeight: 3,
  floorElevation: 0,
  floorFinish: 'concrete',
  expectedCustomers: 0,
  staffCount: 0,
  budgetYen: 0,
  aisleWidth: 1.2,
  notes: '',
};

const target: Zone = {
  id: 'target',
  name: 'target',
  kind: 'sales',
  levelId: 'level_ground',
  x: 4,
  y: 3,
  width: 2,
  depth: 2,
  color: '#cccccc',
  locked: false,
  required: false,
  notes: '',
};

describe('magnetic alignment metadata', () => {
  it('returns deterministic smart guides for edge alignment', () => {
    const result = snapRectPositionWithGuides(
      { x: 0, y: 0, width: 2, depth: 1 },
      1.91,
      1.97,
      project,
      [target],
      [],
      [],
      0.5,
      { type: 'zone', id: 'moving' },
      0.12,
    );
    expect(result.x).toBe(2);
    expect(result.y).toBe(2);
    expect(result.guides).toEqual(expect.arrayContaining([
      expect.objectContaining({ axis: 'x', value: 4, sourceAnchor: 'end', targetType: 'zone', targetId: 'target' }),
      expect.objectContaining({ axis: 'y', value: 3, sourceAnchor: 'end', targetType: 'zone', targetId: 'target' }),
    ]));
  });

  it('honors a zoom-derived range and falls back to the grid outside it', () => {
    const result = snapRectPositionWithGuides(
      { x: 0, y: 0, width: 2, depth: 1 },
      1.94,
      1.94,
      project,
      [target],
      [],
      [],
      0.5,
      { type: 'zone', id: 'moving' },
      0.03,
    );
    expect(result).toMatchObject({ x: 2, y: 2, guides: [] });
  });

  it('reports the active edge guide while resizing', () => {
    const result = snapRectResizeWithGuides(
      { x: 1, y: 1, width: 2.92, depth: 1 },
      'e',
      project,
      [target],
      [],
      [],
      0.5,
      { type: 'zone', id: 'moving' },
      0.4,
      0.1,
    );
    expect(result.rect.width).toBe(3);
    expect(result.guides[0]).toMatchObject({ axis: 'x', value: 4, targetType: 'zone' });
  });

  it('keeps a screen-space capture radius at both zoom extremes', () => {
    expect(magnetRangeForScale(2) * 2).toBeCloseTo(9);
    expect(magnetRangeForScale(400) * 400).toBeCloseTo(9);
  });

  it('snaps to authored wall endpoints and reports their source', () => {
    const wall: Wall = {
      id: 'wall', name: 'wall', levelId: 'level', start: { x: 4, y: 1 }, end: { x: 4, y: 7 },
      thickness: 0.12, height: 2.7, baseOffset: 0, phase: 'new', locked: false,
    };
    const result = snapRectPositionWithGuides(
      { x: 0, y: 0, width: 1, depth: 1 },
      2.94,
      0.33,
      project,
      [],
      [],
      [],
      0.5,
      { type: 'zone', id: 'moving' },
      0.1,
      { walls: [wall] },
    );
    expect(result.x).toBe(3);
    expect(result.guides).toContainEqual(expect.objectContaining({ axis: 'x', value: 4, targetType: 'wall', targetId: 'wall' }));
  });

  it('uses the active-level v4 outer and hole rings instead of the legacy shell', () => {
    const complexProject: StoreProject = {
      ...project,
      frontage: 30,
      depth: 30,
      shellPolygon: [{ x: 0, y: 0 }, { x: 30, y: 0 }, { x: 30, y: 30 }, { x: 0, y: 30 }],
      footprint: {
        schemaVersion: 4,
        coordinateUnit: 'm',
        base: {
          id: 'base',
          regions: [{
            id: 'base-region',
            outer: { id: 'base-outer', points: [{ x: 0, y: 0 }, { x: 6, y: 0 }, { x: 6, y: 6 }, { x: 0, y: 6 }] },
            holes: [{ id: 'courtyard', points: [{ x: 2, y: 2 }, { x: 2, y: 4 }, { x: 4, y: 4 }, { x: 4, y: 2 }] }],
          }],
        },
        levelOverrides: [{
          id: 'upper-override',
          levelId: 'upper',
          footprint: {
            id: 'upper-set',
            regions: [{
              id: 'upper-region',
              sourceRegionId: 'base-region',
              outer: { id: 'upper-outer', points: [{ x: 10, y: 10 }, { x: 14, y: 10 }, { x: 14, y: 14 }, { x: 10, y: 14 }] },
              holes: [],
            }],
          },
        }],
      },
    };
    const upperMoving = { ...target, id: 'upper-moving', levelId: 'upper', x: 8.96, y: 11, width: 1, depth: 1 };
    const upperResult = snapRectPositionWithGuides(
      upperMoving,
      upperMoving.x,
      upperMoving.y,
      complexProject,
      [upperMoving],
      [],
      [],
      0.5,
      { type: 'zone', id: upperMoving.id },
      0.08,
    );
    expect(upperResult.x).toBe(9);
    expect(upperResult.guides).toContainEqual(expect.objectContaining({ axis: 'x', value: 10, targetType: 'shell' }));

    const baseMoving = { ...target, id: 'base-moving', levelId: 'level_ground', x: 0.96, y: 2.5, width: 1, depth: 1 };
    const courtyardResult = snapRectPositionWithGuides(
      baseMoving,
      baseMoving.x,
      baseMoving.y,
      complexProject,
      [baseMoving],
      [],
      [],
      0.5,
      { type: 'zone', id: baseMoving.id },
      0.08,
    );
    expect(courtyardResult.x).toBe(1);
    expect(courtyardResult.guides).toContainEqual(expect.objectContaining({ axis: 'x', value: 2, targetType: 'shell' }));
  });

  it('resolves equal-distance snap candidates independently of input ordering', () => {
    const wideProject: StoreProject = {
      ...project,
      frontage: 20,
      shellPolygon: [{ x: 0, y: 0 }, { x: 20, y: 0 }, { x: 20, y: 8 }, { x: 0, y: 8 }],
    };
    const left = { ...target, id: 'left', x: 4, y: 1, width: 0, depth: 0 };
    const right = { ...target, id: 'right', x: 6, y: 1, width: 0, depth: 0 };
    const moving = { ...target, id: 'moving', x: 5, y: 3, width: 0, depth: 0 };
    const snap = (zones: Zone[]) => snapRectPositionWithGuides(
      moving,
      moving.x,
      moving.y,
      wideProject,
      zones,
      [],
      [],
      0.5,
      { type: 'zone', id: moving.id },
      1.1,
    );

    const forward = snap([moving, left, right]);
    const reversed = snap([moving, right, left]);
    expect(reversed).toEqual(forward);
    expect(forward.x).toBe(4);
    expect(forward.guides).toContainEqual(expect.objectContaining({ axis: 'x', targetId: 'left', value: 4 }));
  });
});
