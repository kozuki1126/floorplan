import {describe,it,expect} from 'vitest';
import {bw126PlanMarks} from './bw126PlanSymbol';
describe('BW-126 plan static reference',()=>{
 it('distinguishes nominal deck from independent flat deck, no enlarged footprint',()=>{
  const g=bw126PlanMarks(0,0,1200,600);
  expect(g.backguard).toEqual({x:-600,y:240,width:1200,height:60});
  expect(g.flatDeck).toEqual({x:-600,y:-295,width:1200,height:530});
  expect(g.flatDeck.y+g.flatDeck.height).toBe(235);
  expect(g.backguard.y-(g.flatDeck.y+g.flatDeck.height)).toBe(5);
 });
 it('uses authored envelope proportion for non-nominal schematic',()=>{
  const g=bw126PlanMarks(100,50,600,300);
  expect(g.backguard).toEqual({x:-200,y:170,width:600,height:30});
  expect(g.flatDeck).toEqual({x:-200,y:-97.5,width:600,height:265});
 });
});
