import {expect,it} from 'vitest';
import {mod2PlanMarks} from './mod2PlanSymbol';
it('empty closed hopper and tray projection stays inside fixed 215×405 region',()=>{
 const p=mod2PlanMarks(0,0,215,405);expect(p.hopper).toEqual({cx:0,cy:98.5,rx:95,ry:95});expect(p.tray).toEqual({cx:0,cy:-117.5,rx:80,ry:80});expect(p.bezel).toEqual({x:-55,y:-69,width:110,height:81});
});
