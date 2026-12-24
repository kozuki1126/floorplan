import {describe,it,expect} from 'vitest';
import {fosSinglePlanMarks} from './fosSinglePlanSymbol';
describe('FOS single-sided plan',()=>{
 it('base stage projects 50mm beyond upper pair, no double-sided shelf',()=>{
  const {base,upper,posts,back}=fosSinglePlanMarks(0,0,900,470);
  expect(base).toEqual({x:-440,y:-235,width:880,height:410});
  expect(upper).toEqual({x:-437.5,y:-185,width:875,height:360});
  expect(posts).toHaveLength(2);expect(posts[0]!.x).toBeCloseTo(-450,6);expect(posts[1]!.x).toBeCloseTo(425,6);expect(posts[0]!.height).toBeCloseTo(60.4,6);
  expect(back.y1).toBeCloseTo(174.8,6);expect(back.x1).toBeCloseTo(-425,6);expect(back.x2).toBeCloseTo(425,6);
 });
});
