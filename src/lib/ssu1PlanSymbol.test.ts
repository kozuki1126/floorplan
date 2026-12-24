import {describe,it,expect} from 'vitest';
import {ssu1PlanMarks} from './ssu1PlanSymbol';
describe('SS-U1 fixed20 plan',()=>{
 it('base and static screen projection are separate inside full conservative footprint',()=>{
  const {base,screen}=ssu1PlanMarks(0,0,237,200);
  expect(base.x).toBeCloseTo(-75,6);expect(base.width).toBeCloseTo(150,6);expect(base.y).toBe(-100);expect(base.height).toBe(200);
  expect(screen.x).toBeCloseTo(-97.13056,6);expect(screen.y).toBeCloseTo(-53.82526,6);expect(screen.width).toBeCloseTo(194.26112,6);expect(screen.height).toBeCloseTo(118.11772,6);
 });
});
