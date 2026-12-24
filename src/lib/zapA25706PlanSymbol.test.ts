import {describe,it,expect} from 'vitest';
import {zapA25706PlanMarks} from './zapA25706PlanSymbol';
describe('A25706 single-starter plan',()=>{
 it('contains only base, blank rail, rear posts and mesh projection',()=>{
  const m=zapA25706PlanMarks(0,0,925,515);
  expect(m.stage).toEqual({x:-437.5,y:-237.5,width:875,height:450});
  expect(m.priceRail).toEqual({x:-450,y:-257.5,width:900,height:20});
  expect(m.posts).toEqual([{x:-462.5,y:212.5,width:25,height:45},{x:437.5,y:212.5,width:25,height:45}]);
  expect(m.mesh.x1).toBeCloseTo(-437.2,9);expect(m.mesh.x2).toBeCloseTo(437.2,9);expect(m.mesh.y1).toBeCloseTo(234.55,9);
 });
});
