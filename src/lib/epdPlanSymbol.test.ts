import {describe,it,expect} from 'vitest';
import {epdPlanMarks} from './epdPlanSymbol';
describe('EPD0945C-M closed glass plan',()=>{
 it('six pane closed static projection and stage, no open swing/support claim',()=>{
  const g=epdPlanMarks(0,0,900,450);
  expect(g.stage).toEqual({x:-444,y:-219,width:888,height:423.8});
  expect(g.glass).toEqual([{x1:-450,y1:-222,x2:450,y2:-222},{x1:-447,y1:-219,x2:-447,y2:219},{x1:447,y1:-219,x2:447,y2:219},{x1:-7,y1:216,x2:444,y2:216},{x1:-444,y1:209,x2:7,y2:209}]);
  expect(g.lightBar).toEqual({x1:-423,y1:-179,x2:423,y2:-179});
 });
});
