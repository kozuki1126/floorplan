import { formatZoneDimensions } from './units';
import { describe, expect, it } from 'vitest';
import { parseLengthExpression, formatLengthInput } from './units';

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



describe('chosen length input unit',()=>{
  it('interprets bare values and arithmetic in millimetres without changing legacy metre semantics',()=>{
    expect(parseLengthExpression('799','mm')).toBeCloseTo(.799,10);
    expect(parseLengthExpression('799.5','mm')).toBeCloseTo(.7995,10);
    expect(parseLengthExpression('(800+200)/2','mm')).toBeCloseTo(.5,10);
    expect(parseLengthExpression('1.2m+250','mm')).toBeCloseTo(1.45,10);
    expect(parseLengthExpression('(2.4m-600mm)/2','mm')).toBeCloseTo(.9,10);
    expect(parseLengthExpression('２０㎜×３','mm')).toBeCloseTo(.06,10);
    expect(parseLengthExpression('2','m')).toBe(2);
    expect(parseLengthExpression('1/0','mm')).toBeNull();
  });
  it('round trips displayed sub-millimetre values in both modes',()=>{
    for(const unit of ['m','mm'] as const){
      const value=.7995;
      expect(parseLengthExpression(formatLengthInput(value,unit),unit)).toBeCloseTo(value,10);
    }
    expect(formatLengthInput(.7995,'mm')).toBe('799.5');
    expect(formatLengthInput(1.123,'m')).toBe('1.123');
  });
});

it('formats zone dimensions at authored input precision without trailing zeros or float noise',()=>{
  expect(formatZoneDimensions(7.6,2.75)).toBe('7.6×2.75m');
  expect(formatZoneDimensions(3,2.7501)).toBe('3×2.7501m');
  expect(formatZoneDimensions(0.1+0.2,1.0002)).toBe('0.3×1.0002m');
  expect(formatZoneDimensions(NaN,2)).toBe('—×2m');
});


describe('naked mm decimal exact direct-coordinate serialization',()=>{
  it.each([
    ['1660',1.66],['1650',1.65],['1660.1',1.6601],['-1660.1',-1.6601],
    ['+1660',1.66],['１，６６０',1.66],['１６６０．１',1.6601],
    ['0',0],['.1',.0001],['1660.',1.66],['1660.12345',1660.12345/1000],
    ['0.0001',.0001/1000]
  ] as const)('preserves naked %s mm exactly without rounding',(raw,expected)=>{
    expect(parseLengthExpression(raw,'mm')).toBe(expected);
    expect(JSON.stringify(parseLengthExpression(raw,'mm'))).toBe(JSON.stringify(expected));
  });
  it('keeps signed zero, invalid and non-finite input behavior',()=>{
    expect(Object.is(parseLengthExpression('-0','mm'),-0)).toBe(true);
    expect(parseLengthExpression('1.6.6','mm')).toBeNull();
    expect(parseLengthExpression('9'.repeat(400),'mm')).toBeNull();
    expect(parseLengthExpression('1/0','mm')).toBeNull();
  });
  it('does not change explicit-unit, general arithmetic or metre-mode paths',()=>{
    // Existing expression evaluator remains untouched, including its historical
    // numeric result. Do not treat expression rounding as part of this fix.
    expect(parseLengthExpression('1660mm','mm')).toBe(1660*.001);
    expect(parseLengthExpression('830+830','mm')).toBe(1660*.001);
    expect(parseLengthExpression('1.66m','mm')).toBe(1.66*1000*.001);
    expect(parseLengthExpression('1660','m')).toBe(1660);
    expect(parseLengthExpression('1660mm','m')).toBe(1660*.001);
    expect(parseLengthExpression('1/3','mm')).toBe((1/3)*.001);
    expect(parseLengthExpression('799.5','mm')).toBe(.7995);
  });
});
