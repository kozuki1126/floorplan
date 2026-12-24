import {describe,it,expect} from 'vitest';
import {bsm126rPlanMarks} from './bsm126rPlanSymbol';
describe('BSM1-126R static plan view',()=>{
 it('correctly flips native X for front−Y plan; physical front-left bowl on local +X',()=>{
  const {backguard,bowl,drainboard,drainCenter}=bsm126rPlanMarks(0,0,1200,600);
  expect(backguard).toEqual({x:-600,y:240,width:1200,height:60});
  expect(bowl).toEqual({x:0,y:-260,width:560,height:460});
  expect(drainboard).toEqual({x:-560,y:-260,width:560,height:460});
  expect(drainCenter).toEqual({x:280,y:55});
 });
});
