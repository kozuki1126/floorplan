import {expect,it} from 'vitest';
import {qt30hPlanMarks} from './qt30hPlanSymbol';
it('uses whole 295×265 registered footprint with independent screen projection centered 3mm rearward',()=>{
 const a=qt30hPlanMarks(0,0,295,265).screen;
 expect(a.width).toBeCloseTo(245.872,6);expect(a.height).toBeCloseTo(175.37862583,6);
 expect(a.x+a.width/2).toBeCloseTo(0,6);expect(a.y+a.height/2).toBeCloseTo(3,6);
 const b=qt30hPlanMarks(0,0,590,530).screen;expect(b.width).toBeCloseTo(491.744,6);expect(b.height).toBeCloseTo(350.75725166,6);
});
