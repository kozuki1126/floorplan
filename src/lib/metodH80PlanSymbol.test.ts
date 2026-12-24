import {describe,it,expect} from 'vitest';
import {metodH80PlanMarks} from './metodH80PlanSymbol';
describe('METOD H80-5 rear panel projection reference',()=>{
 it('does not extend the body or create rail/anchor marks',()=>{
  const g=metodH80PlanMarks(0,0,800,405);
  expect(g.rearPanel).toEqual({x1:-382,y1:199.5,x2:382,y2:199.5});
  expect(Object.keys(g)).toEqual(['rearPanel']);
 });
});
