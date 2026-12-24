import {describe,it,expect} from 'vitest';
import {byfpPlanMarks} from './byfpPlanSymbol';
describe('BYFP56D underside plan',()=>{
 it('contains central independent intake and four outlet rectangles within visible footprint',()=>{
  const g=byfpPlanMarks(0,0,620,620);
  expect(g.intake).toEqual({x:-185,y:-185,width:370,height:370});
  expect(g.outlets).toEqual([{x:-180,y:-282,width:360,height:57},{x:-180,y:225,width:360,height:57},{x:-282,y:-180,width:57,height:360},{x:225,y:-180,width:57,height:360}]);
 });
});
