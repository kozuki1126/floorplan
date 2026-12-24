import {describe,it,expect} from 'vitest';
import {frbcClosedPlanMarks} from './frbcClosedPlanSymbol';
describe('FRBC121EB closed static plan',()=>{
 it('retains front cap footprint; divider projection uses runtime flipped X',()=>{
  const {frontBand,divider}=frbcClosedPlanMarks(0,0,840,880);
  expect(frontBand.x).toBeCloseTo(-413,6);expect(frontBand.y).toBeCloseTo(-440,6);expect(frontBand.width).toBeCloseTo(826,6);expect(frontBand.height).toBeCloseTo(46,6);
  expect(divider.x1).toBeCloseTo(140,6);expect(divider.x2).toBeCloseTo(140,6);expect(divider.y1).toBeCloseTo(-440,6);expect(divider.y2).toBeCloseTo(-394,6);
 });
});
