import {expect,it} from 'vitest';
import {mgtxNominalPlanMarks} from './mgtxNominalPlanSymbol';
it('uses nominal D600 and back 20mm, source X negated for front −Y plan, no front extension fabricated',()=>{
 const s=mgtxNominalPlanMarks(0,0,1200,600);
 expect(s.guard).toEqual({x:-600,y:280,width:1200,height:20});
 expect(s.large.map(p=>[p.cx,p.cy,p.rx,p.ry])).toEqual([[350,-80,82.5,82.5],[-150,-80,82.5,82.5]]);
 expect(s.small.map(p=>[p.cx,p.cy,p.rx,p.ry])).toEqual([[100,155,40,40],[-400,155,40,40]]);
 expect(s.legs).toEqual([{cx:-551,cy:-222},{cx:-551,cy:243},{cx:551,cy:-222},{cx:551,cy:243}]);
});
