import { describe, expect, it } from 'vitest';
import { createDefaultProject } from '../data/templates';
import type { Level, VerticalConnection } from '../types';
import { makeDocument } from './storage';
import { updateLevelPreservingVerticalConnections } from './verticalConnections';

describe('vertical connection level-update guard', () => {
  it('rejects the same FL edit used by the UI before render-time document creation can throw', () => {
    const project = createDefaultProject('retail');
    const levels: Level[] = [
      { id: 'ground', name: '1階', elevation: 0, height: 3, locked: false },
      { id: 'upper', name: '2階', elevation: 3, height: 3, locked: false },
    ];
    const verticalConnections: VerticalConnection[] = [{
      id: 'main_stair', name: '主階段', kind: 'stair', fromLevelId: 'ground', toLevelId: 'upper',
      from: { x: 2, y: 2 }, to: { x: 2, y: 2 }, direction: 'both', accessible: false, locked: false,
    }];

    const rejected = updateLevelPreservingVerticalConnections(levels, verticalConnections, 'upper', { elevation: 0.1 });

    expect(rejected.accepted).toBe(false);
    expect(rejected.levels).toBe(levels);
    expect(rejected.levels.find((level) => level.id === 'upper')?.elevation).toBe(3);
    expect(() => makeDocument(project, [], [], [], { levels: rejected.levels, verticalConnections })).not.toThrow();
  });

  it('accepts an FL edit that preserves a meaningful rise', () => {
    const levels: Level[] = [
      { id: 'ground', name: '1階', elevation: 0, height: 3, locked: false },
      { id: 'upper', name: '2階', elevation: 3, height: 3, locked: false },
    ];
    const verticalConnections: VerticalConnection[] = [{
      id: 'main_elevator', name: 'EV', kind: 'elevator', fromLevelId: 'ground', toLevelId: 'upper',
      from: { x: 2, y: 2 }, to: { x: 2, y: 2 }, direction: 'both', accessible: true, locked: false,
    }];

    const accepted = updateLevelPreservingVerticalConnections(levels, verticalConnections, 'upper', { elevation: 3.5 });

    expect(accepted.accepted).toBe(true);
    expect(accepted.levels.find((level) => level.id === 'upper')?.elevation).toBe(3.5);
  });
});
