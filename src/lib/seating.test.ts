import { describe, expect, it } from 'vitest';
import { createFixture } from '../data/fixtures';
import type { Zone } from '../types';
import { customerSeatCapacity, customerSeatFixtures, fixtureSeatCapacity } from './seating';

function area(id: string, kind: Zone['kind'], x: number): Zone {
  return {
    id, name: id, kind, levelId: 'level_ground', x, y: 0, width: 4, depth: 4,
    color: '#889999', locked: false, required: true, notes: '',
  };
}

describe('customer seating semantics', () => {
  it('counts seats only for non-demolition fixtures fully inside a dining zone', () => {
    const dining = area('dining', 'dining', 0);
    const kitchen = area('kitchen', 'kitchen', 4);
    const table = { ...createFixture('table4', 2, 2), id: 'dining_table' };
    const kitchenCounter = { ...createFixture('counter', 6, 2), id: 'kitchen_counter' };
    const demolishedSofa = { ...createFixture('sofa', 1, 3), id: 'old_sofa', phase: 'demolish' as const };

    expect(customerSeatFixtures([dining, kitchen], [table, kitchenCounter, demolishedSofa]).map((fixture) => fixture.id)).toEqual(['dining_table']);
    expect(customerSeatCapacity([dining, kitchen], [table, kitchenCounter, demolishedSofa])).toBe(4);
    expect(customerSeatCapacity([dining, kitchen], [kitchenCounter])).toBe(0);
  });

  it('derives capacity from usable physical dimensions instead of the kind label alone', () => {
    const dining = area('dining', 'dining', 0);
    const nominal = { ...createFixture('table4', 2, 2), id: 'nominal' };
    const oneSeat = { ...nominal, id: 'one-seat', width: 0.6, depth: 0.6 };
    const degenerate = { ...nominal, id: 'degenerate', width: 0.001, depth: 0.001, height: 0.001 };
    const sliver = { ...nominal, id: 'sliver', width: 0.05, depth: 4.8 };
    const ceilingTable = { ...nominal, id: 'ceiling-table', placementMode: 'ceiling' as const };

    expect(fixtureSeatCapacity(nominal)).toBe(4);
    expect(fixtureSeatCapacity(oneSeat)).toBe(1);
    expect(fixtureSeatCapacity(degenerate)).toBe(0);
    expect(fixtureSeatCapacity(sliver)).toBe(0);
    expect(fixtureSeatCapacity(ceilingTable)).toBe(0);
    expect(customerSeatFixtures([dining], [degenerate, sliver, ceilingTable])).toEqual([]);
    expect(customerSeatCapacity([dining], [degenerate, sliver, ceilingTable])).toBe(0);
  });
});
