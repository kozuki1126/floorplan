import { describe, expect, it } from 'vitest';
import { createFixture, isTableOnlyFixture } from '../data/fixtures';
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


describe('explicit chair and table-only seating', () => {
  it('counts chairs once, excludes exact table-only SKU and replaces nearby implicit seats', () => {
    const dining=area('dining','dining',0);
    const exact={...createFixture('table4',2,2),assetPresetId:'ikea-sandsberg-09420394-black'};
    const generic=createFixture('table4',2,2);
    const chair=createFixture('chair',2,2.7);
    const distant=createFixture('chair',.5,.5);
    expect(isTableOnlyFixture(exact)).toBe(true);
    expect(fixtureSeatCapacity(exact)).toBe(0);
    expect(fixtureSeatCapacity(chair)).toBe(1);
    expect(fixtureSeatCapacity({...chair,width:.39,depth:.47,height:.77})).toBe(1);
    expect(customerSeatCapacity([dining],[exact,{...chair,width:.39,depth:.47,height:.77}])).toBe(1);
    expect(customerSeatCapacity([dining],[exact,chair,distant])).toBe(2);
    expect(customerSeatCapacity([dining],[generic])).toBe(4);
    expect(customerSeatCapacity([dining],[generic,chair])).toBe(4);
    expect(customerSeatCapacity([dining],[generic,chair,distant])).toBe(5);
    expect(customerSeatCapacity([dining],[exact,{...chair,phase:'demolish'}])).toBe(0);
    expect(customerSeatCapacity([dining],[{...generic,phase:'demolish'},chair])).toBe(1);
    expect(customerSeatCapacity([dining],[generic,{...chair,levelId:'other'}])).toBe(4);
  });
});

it('wall baby-seat family never contributes guest seats or replaces adjacent seats when spoofed',()=>{
 const dining=area('dining','dining',0);
 const generic=createFixture('table4',2,2),chair=createFixture('chair',2,2.7);
 const distant=createFixture('chair',.5,.5);
 const spoof={...generic,id:'not-a-dining-table',assetPresetId:'combiwith-bkw62k-open-reference',x:chair.x,y:chair.y};
 const sofa={...createFixture('sofa',1,1),id:'not-a-sofa',shapeKey:'baby-seat-wall-open-reference' as const};
 expect(fixtureSeatCapacity(spoof)).toBe(0);expect(fixtureSeatCapacity(sofa)).toBe(0);
 expect(customerSeatCapacity([dining],[generic,chair,distant,spoof,sofa])).toBe(customerSeatCapacity([dining],[generic,chair,distant]));
});
