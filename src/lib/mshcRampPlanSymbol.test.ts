import {expect,it} from 'vitest';
import {mshcRampPlanMarks} from './mshcRampPlanSymbol';
it('splits full nominal-example footprint into closed body D1000 and front ramp reference D300 without changing bounds',()=>{
 const exact=mshcRampPlanMarks(0,0,1350,1300);
 expect(exact.body).toEqual({x:-675,y:-350,width:1350,height:1000});expect(exact.ramp).toEqual({x:-675,y:-650,width:1350,height:300});
 expect(exact.bodyFront).toEqual({x1:-675,y1:-350,x2:675,y2:-350});
 const scale=mshcRampPlanMarks(2,3,1.35,1.3);expect((scale.body.y-3)*1000).toBeCloseTo(-350,8);expect(scale.body.height*1000).toBeCloseTo(1000,8);expect(scale.ramp.height*1000).toBeCloseTo(300,8);
 const resized=mshcRampPlanMarks(2,3,1.5,1.6);expect(resized.body.height/1.6).toBeCloseTo(1000/1300,8);expect(resized.ramp.height/1.6).toBeCloseTo(300/1300,8);
});
