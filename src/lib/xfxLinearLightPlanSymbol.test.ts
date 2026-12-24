import {expect,it} from 'vitest';
import {xfxLinearLightPlanMarks} from './xfxLinearLightPlanSymbol';
it('centers only the 1210×76 approximate unenergized cover inside registered 1250×230',()=>{
 const {cover}=xfxLinearLightPlanMarks(0,0,1250,230);expect(cover).toEqual({x:-605,y:-38,width:1210,height:76});
 const other=xfxLinearLightPlanMarks(3,2,1.25,.23).cover;
 expect((other.x-3)*1000).toBeCloseTo(-605,8);expect((other.y-2)*1000).toBeCloseTo(-38,8);expect(other.width*1000).toBeCloseTo(1210,8);expect(other.height*1000).toBeCloseTo(76,8);
 const resized=xfxLinearLightPlanMarks(3,2,1.3,.3).cover;expect(resized.width/1.3).toBeCloseTo(1210/1250,8);expect(resized.height/.3).toBeCloseTo(76/230,8);
});
