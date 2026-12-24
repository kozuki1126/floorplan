import {expect,it} from 'vitest';
import {bkw62kPlanMarks} from './bkw62kPlanSymbol';
it('open static guard projection, no overlapping closure or anchor mark',()=>{
 const p=bkw62kPlanMarks(0,0,286,280);
 expect(p.back).toEqual({x:-112,y:96,width:224,height:44});
 expect(p.seat).toEqual({x:-106,y:-105,width:212,height:213});
 expect(p.guardLines).toHaveLength(10);
 expect(p.guardLines[0]!.y1).toBe(82);expect(p.guardLines.at(-1)!.y2).toBe(82);
 expect(p.guardLines.every(l=>[l.x1,l.x2].every(x=>Math.abs(x)<=143)&&[l.y1,l.y2].every(y=>Math.abs(y)<=140))).toBe(true);
});
