import {expect,it} from 'vitest';
import {sarOpenGlassPlanMarks} from './sarOpenGlassPlanSymbol';
it('preserves full static 1170×870 footprint, inner 1090×697 and four open glass sides, with official caster centers',()=>{
 const {inner,glass,casters}=sarOpenGlassPlanMarks(0,0,1170,870);
 expect(inner).toEqual({x:-545,y:-348.5,width:1090,height:697});
 expect(glass).toEqual([{x1:-560,y1:-416,x2:560,y2:-416},{x1:-560,y1:416,x2:560,y2:416},{x1:-562.5,y1:-413.5,x2:-562.5,y2:413.5},{x1:562.5,y1:-413.5,x2:562.5,y2:413.5}]);
 expect(casters.map(c=>[c.cx,c.cy])).toEqual([[-446,-247],[-446,259],[446,-247],[446,259]]);
 expect(casters[2]!.cx-casters[0]!.cx).toBe(892);expect(casters[1]!.cy-casters[0]!.cy).toBe(506);
 expect(casters[0]!.cy+435).toBe(188);
 const resized=sarOpenGlassPlanMarks(0,0,2340,1740);expect(resized.inner.width).toBe(2180);expect(resized.inner.height).toBe(1394);
});
