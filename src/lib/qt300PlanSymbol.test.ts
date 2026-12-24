import { describe,it,expect } from 'vitest';
import { qt300PlanMarks } from './qt300PlanSymbol';
describe('QT-300 plan reference',()=>{
  it('uses exact centered independent plan offsets within the registered envelope',()=>{
    expect(qt300PlanMarks(179.5,140,359,280)).toEqual({base:{x:47,y:9,width:265,height:271},screen:{x:0,y:0,width:359,height:118}});
    expect(qt300PlanMarks(359,280,718,560)).toEqual({base:{x:94,y:18,width:530,height:542},screen:{x:0,y:0,width:718,height:236}});
  });
});
