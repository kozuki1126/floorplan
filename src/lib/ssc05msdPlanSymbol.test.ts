import {describe,it,expect} from 'vitest';
import {ssc05msdPlanMarks} from './ssc05msdPlanSymbol';
describe('SSC-05MSD fixed-component static plan',()=>{
 it('body offset and closed front/side references remain inside whole envelope',()=>{
  const p=ssc05msdPlanMarks(0,0,740,625);
  expect(p.body).toEqual({x:-370,y:-247.5,width:680,height:560});
  expect(p.handle).toEqual({x:56,y:-312.5,width:60,height:20.5});
  expect(p.sideValve.x).toBeCloseTo(310.2,9);expect(p.sideValve.x+p.sideValve.width).toBeCloseTo(370,9);
  expect(p.topCaps).toEqual([{cx:185,cy:272.5,rx:19,ry:19},{cx:260,cy:285,rx:8,ry:8}]);
 });
});
