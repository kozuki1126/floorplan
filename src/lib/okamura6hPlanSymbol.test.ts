import {describe,it,expect} from 'vitest';
import {okamura6hPlanMarks} from './okamura6hPlanSymbol';
describe('6H75LG standalone 1240 plan static reference',()=>{
 it('projects actual deck and four posts within standalone envelope',()=>{
  const g=okamura6hPlanMarks(0,0,1240,450);
  expect(g.deck).toEqual({x:-580,y:-225,width:1160,height:450});
  expect(g.posts).toEqual([{x:-620,y:-225,width:40,height:40},{x:-620,y:185,width:40,height:40},{x:580,y:-225,width:40,height:40},{x:580,y:185,width:40,height:40}]);
 });
 it('scales markers but does not authenticate edited envelope',()=>{
  const g=okamura6hPlanMarks(10,20,620,225);
  expect(g.deck).toEqual({x:-280,y:-92.5,width:580,height:225});
  expect(g.posts.every(p=>p.width===20&&p.height===20)).toBe(true);
 });
});
