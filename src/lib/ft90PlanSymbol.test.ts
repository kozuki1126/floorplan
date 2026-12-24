import {describe,it,expect} from 'vitest';
import {ft90PlanMarks} from './ft90PlanSymbol';
describe('FT-90SNJ plan closed reference',()=>{
 it('keeps full conservative enclosure and actual right-door pull mapped to app left',()=>{
  const p=ft90PlanMarks(0,0,900,626);
  expect(p.body).toEqual({x:-450,y:-287,width:900,height:600});
  expect(p.handleStrip).toEqual({x:-450,y:-313,width:900,height:26});
  expect(p.handle).toEqual({x1:-388,y1:-309,x2:-202,y2:-309});
 });
 it('scales schematic edited envelope without claim of exact dimensions',()=>{
  const p=ft90PlanMarks(10,20,450,313);
  expect(p.body).toEqual({x:-215,y:-123.5,width:450,height:300});
  expect(p.handleStrip).toEqual({x:-215,y:-136.5,width:450,height:13});
 });
});
