import {expect,it} from 'vitest';
import {billyPlanMarks} from './billyPlanSymbol';
it('draws only rear orientation reference within nominal 800×280 covered top, not anchoring',()=>{
 expect(billyPlanMarks(0,0,800,280).back).toEqual({x1:-380,y1:132,x2:380,y2:132});
 expect(billyPlanMarks(0,0,1600,560).back).toEqual({x1:-760,y1:264,x2:760,y2:264});
});
