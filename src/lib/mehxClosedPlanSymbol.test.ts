import {describe,it,expect} from 'vitest';
import {mehxClosedPlanMarks} from './mehxClosedPlanSymbol';
describe('MEHX closed plan body/handle reference; no support',()=>{
 it('separates nominal 600 mm and closed32 mm projection with runtime X flip',()=>{
   const {body,handleStrip,handles}=mehxClosedPlanMarks(0,0,1200,632);
   expect(body).toEqual({x:-600,y:-284,width:1200,height:600});
   expect(handleStrip).toEqual({x:-600,y:-316,width:1200,height:32});
   expect(handles).toEqual([{x1:198,y1:-316,x2:212,y2:-316},{x1:101,y1:-316,x2:115,y2:-316}]);
 });
 it('scales schematic safely to edited display envelope without adding dimensions',()=>{
   const {body,handleStrip,handles}=mehxClosedPlanMarks(100,200,600,316);
   expect(body).toEqual({x:-200,y:58,width:600,height:300});
   expect(handleStrip).toEqual({x:-200,y:42,width:600,height:16});
   expect(handles).toEqual([{x1:199,y1:42,x2:206,y2:42},{x1:150.5,y1:42,x2:157.5,y2:42}]);
 });
});
