import {expect,it} from 'vitest';
import {netBasketStandPlanMarks} from './netBasketStandPlanSymbol';
it('three identical co-spatial projections use one sparse grid and four stationary feet',()=>{
 const p=netBasketStandPlanMarks(0,0,320,345);
 expect(p.basket).toEqual({x:-145,y:-165,width:290,height:330});expect(p.gridLines).toHaveLength(7);expect(p.feet).toHaveLength(4);
 expect(p.feet.every(f=>f.x>=-160&&f.x+f.width<=160&&f.y>=-172.5&&f.y+f.height<=172.5)).toBe(true);
});
