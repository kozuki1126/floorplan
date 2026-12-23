import { describe, expect, it } from 'vitest';
import { createFixture } from '../data/fixtures';
import { createDefaultProject } from '../data/templates';
import type { Level, VerticalConnection, Zone } from '../types';
import { evaluateValidationRequest, type ValidationWorkerRequest } from './validation.worker';

describe('validation worker scope propagation', () => {
  it('does not reapply whole-building demand or required-zone rules to an active floor', () => {
    const project = createDefaultProject('convenience');
    const checkout: Zone = {
      id: 'worker_checkout', name: 'レジ', kind: 'checkout', levelId: 'level_ground',
      x: 1, y: 1, width: 3, depth: 2, color: '#668899', locked: false, required: true, notes: '',
    };
    const register = { ...createFixture('register', 2.5, 1.5), rotation: 180 };
    const request = (scopeKind: 'active-level' | 'building'): ValidationWorkerRequest => ({
      id: 1,
      project,
      zones: [checkout],
      fixtures: [register],
      obstacles: [],
      extras: {
        walls: [], openings: [], ceilings: [], fixtureTypes: [], materials: [],
        levels: [{ id: 'level_ground', name: '1階', elevation: 0, height: project.ceilingHeight, locked: false }],
        verticalConnections: [],
        scopeKind,
      },
    });
    const active = evaluateValidationRequest(request('active-level'));
    const building = evaluateValidationRequest(request('building'));

    expect(active.issues.some((issue) => issue.ruleId === 'equipment.checkout.capacity-shortfall')).toBe(false);
    expect(active.issues.some((issue) => issue.message.startsWith('必須ゾーン'))).toBe(false);
    expect(active.issues).toContainEqual(expect.objectContaining({ ruleId: 'scope.building-only' }));
    expect(building.issues).toContainEqual(expect.objectContaining({ severity: 'error', ruleId: 'equipment.checkout.capacity-shortfall' }));
    expect(building.issues.some((issue) => issue.message.startsWith('必須ゾーン'))).toBe(true);
  });

  it('preserves whole-building vertical footprint audit data for an active-level worker request', () => {
    const project = createDefaultProject('retail');
    const levels: Level[] = [
      { id: 'level_ground', name: '1階', elevation: 0, height: 3, locked: false },
      { id: 'level_upper', name: '2階', elevation: 3, height: 3, locked: false },
    ];
    const connection = (id: string): VerticalConnection => ({
      id, name: id, kind: 'elevator', fromLevelId: 'level_ground', toLevelId: 'level_upper',
      from: { x: 5, y: 5 }, to: { x: 5, y: 5 }, width: 2, depth: 2,
      elevatorSpecification: {
        shaftWidth: 2, shaftDepth: 2, carClearWidth: 1.4, carClearDepth: 1.4,
        doorClearWidth: 0.9, frontClearDepth: 1.5,
      },
      direction: 'both', accessible: true, locked: false,
    });
    const verticalConnections = [connection('ev_a'), connection('ev_b')];
    const request: ValidationWorkerRequest = {
      id: 2,
      project,
      zones: [],
      fixtures: [],
      obstacles: [],
      extras: {
        walls: [], openings: [], ceilings: [], fixtureTypes: [], materials: [],
        levels: [levels[0]],
        verticalConnections: [],
        verticalFootprintAuditSource: { levels, verticalConnections, levelId: 'level_ground' },
        scopeKind: 'active-level',
      },
    };

    const result = evaluateValidationRequest(request);
    expect(result.issues.filter((issue) => issue.ruleId === 'geometry.vertical.required-footprint-overlap')).toEqual([
      expect.objectContaining({ levelId: 'level_ground', targetId: 'ev_a' }),
    ]);
  });
});
