import {describe,it,expect} from 'vitest';
import {daikinClosedWallPlanMarks} from './daikinClosedWallPlanSymbol';
describe('Daikin static closed plan reference',()=>{
 it('retains 770×233 envelope and authored grille extents',()=>{
  const {fascia,grille}=daikinClosedWallPlanMarks(0,0,770,233);
  expect(fascia.x1).toBeCloseTo(-379,9);expect(fascia.x2).toBeCloseTo(379,9);expect(fascia.y1).toBeCloseTo(-68,9);expect(fascia.y2).toBeCloseTo(-68,9);
  expect(grille.x).toBeCloseTo(-355,9);expect(grille.y).toBeCloseTo(-23,9);expect(grille.width).toBeCloseTo(710,9);expect(grille.height).toBeCloseTo(136,9);
 });
});
