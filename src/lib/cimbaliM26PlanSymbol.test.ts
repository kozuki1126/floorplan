import {describe,it,expect} from 'vitest';
import {cimbaliM26PlanMarks} from './cimbaliM26PlanSymbol';
describe('Cimbali fixed portafilter reference plan',()=>{
 it('nominal body and static front projections remain inside fixed rectangle',()=>{
  const p=cimbaliM26PlanMarks(0,0,604,600);
  expect(p.body).toEqual({x:-302,y:-247,width:604,height:547});
  expect(p.handles).toHaveLength(2);expect(p.handles.every(h=>h.y===-300&&h.height===79.8)).toBe(true);
  expect(p.cupTable).toEqual({x:-256,y:-94,width:512,height:318});
  expect(p.cupRail).toHaveLength(2);
 });
});
