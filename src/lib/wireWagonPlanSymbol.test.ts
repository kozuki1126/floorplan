import {expect,it} from 'vitest';
import {wireWagonPlanMarks} from './wireWagonPlanSymbol';
it('wire wagon bottom shelf sparse schematic lies within fixed exterior',()=>{
 const p=wireWagonPlanMarks(0,0,600,450);
 expect(p.shelf).toEqual({x:-289.5,y:-215,width:579,height:430});
 expect(p.gridLines).toHaveLength(10);
 expect(p.gridLines.every(l=>[l.x1,l.x2].every(x=>Math.abs(x)<=289.5)&&[l.y1,l.y2].every(y=>Math.abs(y)<=215))).toBe(true);
});
