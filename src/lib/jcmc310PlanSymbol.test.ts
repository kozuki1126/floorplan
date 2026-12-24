import {expect,it} from 'vitest';
import {jcmc310PlanMarks} from './jcmc310PlanSymbol';
it('closed opaque lid and two rear hinge projections remain within fixed extent',()=>{
 const p=jcmc310PlanMarks(0,0,1104,743);
 expect(p.lid).toEqual({x:-552,y:-371.5,width:1104,height:703});
 expect(p.hinges).toHaveLength(2);expect(p.hinges.every(h=>h.y>=331.5&&h.y+h.height<=371.500001)).toBe(true);
});
