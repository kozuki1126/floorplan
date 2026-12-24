import {expect,it} from 'vitest';
import {rftColdTablePlanMarks} from './rftColdTablePlanSymbol';
it('uses the separate 476mm full envelope / 450mm deck with 26mm excluded front strip and centered pull references',()=>{
 const {deck,handleStrip,handles}=rftColdTablePlanMarks(0,0,1200,476);
 expect(deck).toEqual({x:-600,y:-212,width:1200,height:450});expect(handleStrip).toEqual({x:-600,y:-238,width:1200,height:26});
 expect(deck.y+deck.height).toBe(238);expect(deck.y+deck.height/2).toBe(13);
 expect(handles).toEqual([{x1:-154.5,y1:-234,x2:-1.5,y2:-234},{x1:293.5,y1:-234,x2:446.5,y2:-234}]);
 const resized=rftColdTablePlanMarks(0,0,1300,600);
 expect(resized.deck.height/600).toBeCloseTo(450/476,10);expect(resized.handleStrip.height/600).toBeCloseTo(26/476,10);
});
