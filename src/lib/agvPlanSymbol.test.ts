import {describe,it,expect} from 'vitest';
import {agvPlanMarks} from './agvPlanSymbol';
describe('AGV-G390X closed body and half-mm handle reference',()=>{
 it('preserves exact 474.5 envelope and app front-mirrored left-door pull',()=>{
  const m=agvPlanMarks(0,0,423,474.5);
  expect(m.body).toEqual({x:-211.5,y:-222.75,width:423,height:460});
  expect(m.handleStrip).toEqual({x:-211.5,y:-237.25,width:423,height:14.5});
  expect(m.handle.x1).toBeCloseTo(186,9);expect(m.handle.x2).toBeCloseTo(202,9);
  expect(m.glass).toHaveLength(3);expect(m.mirror.y1).toBeCloseTo(210.25,9);
 });
});
