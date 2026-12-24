import {describe,it,expect} from 'vitest';
import {tre3sPlanMarks} from './tre3sPlanSymbol';
describe('TRE triple sink independent static plan',()=>{
 it('three open bowl references and rear BG, no drain sizing implied',()=>{
  const {backguard,bowls,drains}=tre3sPlanMarks(0,0,1200,600);
  expect(backguard).toEqual({x:-600,y:240,width:1200,height:60});
  expect(bowls).toEqual([-380,0,380].map(c=>({x:c-173,y:-250,width:346,height:440})));
  expect(drains).toEqual([-380,0,380].map(c=>({x:c,y:15})));
 });
});
