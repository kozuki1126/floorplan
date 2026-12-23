import { describe, expect, it } from 'vitest';
import { parseLengthExpression } from './units';

describe('parseLengthExpression', () => {
  it('converts common architectural units to meters', () => {
    expect(parseLengthExpression('1200mm')).toBeCloseTo(1.2);
    expect(parseLengthExpression('90cm + 300mm')).toBeCloseTo(1.2);
  });

  it('supports safe arithmetic without eval', () => {
    expect(parseLengthExpression('(2.4m - 600mm) / 2')).toBeCloseTo(0.9);
    expect(parseLengthExpression('window.alert(1)')).toBeNull();
  });
});

