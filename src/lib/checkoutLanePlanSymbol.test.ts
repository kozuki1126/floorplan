import {expect,it} from 'vitest';
import {checkoutLanePlanMarks} from './checkoutLanePlanSymbol';
it('centers the exact 480×170 tower with monitor front along local negative Y, scales schematic consistently',()=>{
 const mm=checkoutLanePlanMarks(1000,500,1700,450),m=checkoutLanePlanMarks(1,.5,1.7,.45);
 expect(mm.tower).toEqual({x:760,y:415,width:480,height:170});expect(mm.monitorFront).toEqual({x1:760,y1:415,x2:1240,y2:415});
 for(const k of ['x','y','width','height'] as const)expect(m.tower[k]*1000).toBeCloseTo(mm.tower[k],8);
 const resized=checkoutLanePlanMarks(1000,500,2000,600);expect(resized.tower.width/2000).toBeCloseTo(480/1700,8);expect(resized.tower.height/600).toBeCloseTo(170/450,8);
});
