import { describe, expect, it } from 'vitest';
import { createDefaultProject } from '../data/templates';
import type { StoreProject } from '../types';
import { computeMetrics } from './metrics';

describe('v4 footprint metrics', () => {
  const project: StoreProject = {
    ...createDefaultProject('retail'),
    footprint: {
      schemaVersion: 4,
      coordinateUnit: 'm',
      base: {
        id: 'set-base',
        regions: [{
          id: 'base-region',
          outer: { id: 'base-outer', points: [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 8 }, { x: 0, y: 8 }] },
          holes: [{ id: 'base-hole', points: [{ x: 3, y: 2 }, { x: 3, y: 5 }, { x: 6, y: 5 }, { x: 6, y: 2 }] }],
        }],
      },
      levelOverrides: [{
        id: 'upper-override',
        levelId: 'level-upper',
        footprint: {
          id: 'set-upper',
          regions: [{
            id: 'upper-region',
            outer: { id: 'upper-outer', points: [{ x: 1, y: 1 }, { x: 7, y: 1 }, { x: 7, y: 5 }, { x: 1, y: 5 }] },
            holes: [],
          }],
        },
      }],
    },
  };

  it('uses the selected level area and sums base plus override areas for the building', () => {
    expect(computeMetrics(project, [], [], 1, 'active-level', 'level-ground').area.total).toBe(71);
    expect(computeMetrics(project, [], [], 1, 'active-level', 'level-upper').area.total).toBe(24);
    expect(computeMetrics(project, [], [], 2, 'building').area.total).toBe(95);
  });
});
