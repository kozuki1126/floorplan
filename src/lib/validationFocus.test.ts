import { describe, expect, it } from 'vitest';
import type { Level, Obstacle, ValidationIssue, VerticalConnection, Wall, Zone } from '../types';
import {
  resolveValidationFocus,
  validationFocusExists,
  validationFocusSelection,
  validationIssueSourceSelection,
  validationIssueStableId,
  type ValidationFocusEntities,
} from './validationFocus';

const levels: Level[] = [
  { id: 'l1', name: '1F', elevation: 0, height: 3, locked: false },
  { id: 'l2', name: '2F', elevation: 3, height: 3, locked: false },
  { id: 'l3', name: '3F', elevation: 6, height: 3, locked: false },
];
const zone: Zone = {
  id: 'zone-a', name: '売場', kind: 'sales', levelId: 'l2', x: 1, y: 1, width: 2, depth: 2,
  color: '#cccccc', locked: false, required: true, notes: '',
};
const vertical: VerticalConnection = {
  id: 'ev-a', name: '中央EV', kind: 'elevator', fromLevelId: 'l1', toLevelId: 'l3',
  from: { x: 4, y: 4 }, to: { x: 4, y: 4 }, direction: 'both', accessible: true, locked: false,
};
const wall: Wall = {
  id: 'wall-a', name: '防火壁', levelId: 'l1', start: { x: 0, y: 0 }, end: { x: 3, y: 0 },
  thickness: 0.16, height: 3, baseOffset: 0, phase: 'new', locked: false,
};
const obstacle: Obstacle = {
  id: 'obstacle-a', name: '既存柱', kind: 'column', levelId: 'l3', x: 2, y: 2, width: 0.5, depth: 0.5, locked: false,
};

function entities(overrides: Partial<ValidationFocusEntities> = {}): ValidationFocusEntities {
  return {
    levels,
    verticalConnections: [vertical],
    zones: [zone],
    fixtures: [], obstacles: [obstacle], walls: [wall], openings: [], ceilings: [],
    ...overrides,
  };
}

describe('validation focus contract', () => {
  it('uses sourceSelection as source-truth over contradictory legacy target fields', () => {
    const issue: ValidationIssue = {
      diagnosticId: 'diag-source', severity: 'warn', message: '対象確認', levelId: 'l2',
      targetType: 'zone', targetId: 'wrong-zone',
      sourceSelection: { type: 'vertical-connection', id: vertical.id },
    };
    const focus = resolveValidationFocus(issue, entities(), 'l1');

    expect(validationIssueSourceSelection(issue)).toEqual({ type: 'vertical-connection', id: vertical.id, relatedIds: undefined });
    expect(focus).toMatchObject({ issueId: 'diag-source', levelId: 'l2', sourceLabel: '中央EV' });
    expect(validationFocusSelection(focus!)).toBeNull();
  });

  it('resolves a multi-storey connection to requested, current, then lowest served level', () => {
    const issue = (levelId?: string): ValidationIssue => ({
      severity: 'warn', message: 'EV確認', levelId,
      sourceSelection: { type: 'vertical-connection', id: vertical.id },
    });
    expect(resolveValidationFocus(issue('l3'), entities(), 'l1')?.levelId).toBe('l3');
    expect(resolveValidationFocus(issue(), entities(), 'l2')?.levelId).toBe('l2');
    expect(resolveValidationFocus(issue(), entities(), 'outside')?.levelId).toBe('l1');
  });

  it('keeps fallback ids deterministic across related-id reorder and maps legacy entities to their authored level', () => {
    const first: ValidationIssue = {
      severity: 'error', category: 'geometry', ruleId: 'test.rule', message: '重複', levelId: 'l2',
      sourceSelection: { type: 'vertical-connection', id: vertical.id, relatedIds: ['b', 'a'] },
    };
    const reordered: ValidationIssue = {
      ...first, sourceSelection: { type: 'vertical-connection', id: vertical.id, relatedIds: ['a', 'b'] },
    };
    const legacy: ValidationIssue = { severity: 'warn', message: 'ゾーン', targetType: 'zone', targetId: zone.id, levelId: 'l1' };

    expect(validationIssueStableId(first)).toBe(validationIssueStableId(reordered));
    expect(resolveValidationFocus(legacy, entities(), 'l1')).toMatchObject({
      levelId: 'l2', sourceSelection: { type: 'zone', id: zone.id }, sourceLabel: zone.name,
    });
  });

  it('fails closed when a target disappears and validates an existing transient focus', () => {
    const issue: ValidationIssue = {
      severity: 'warn', message: 'ゾーン', sourceSelection: { type: 'zone', id: zone.id },
    };
    const focus = resolveValidationFocus(issue, entities(), 'l2');
    expect(focus).not.toBeNull();
    expect(validationFocusExists(focus!, entities())).toBe(true);
    expect(validationFocusExists(focus!, entities({ zones: [] }))).toBe(false);
    expect(resolveValidationFocus(issue, entities({ zones: [] }), 'l2')).toBeNull();
  });

  it.each([
    ['zone', zone.id, 'l2', zone.name],
    ['wall', wall.id, 'l1', wall.name],
    ['obstacle', obstacle.id, 'l3', obstacle.name],
  ] as const)('maps %s source geometry to its authored floor and name', (type, id, levelId, name) => {
    const focus = resolveValidationFocus({
      severity: 'warn', message: '確認', levelId: 'stale-level', sourceSelection: { type, id },
    }, entities(), 'l1');
    expect(focus).toMatchObject({ levelId, sourceLabel: name, sourceSelection: { type, id } });
  });
});
