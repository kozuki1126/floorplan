import {describe,expect,it} from 'vitest';
import type {Fixture,Wall} from '../types';
import {planWallFixturePlacement} from './fixturePlacement';
import {fixtureDrawingMount} from './fixtureDrawingMount';
describe('registered wall drawing references',()=>{
 it('reports same authored host and reference FL only after valid geometry',()=>{
  const f:Fixture={id:'f',name:'AC',levelId:'l',kind:'aircon',placementMode:'wall',width:.799,depth:.385,height:.295,x:1,y:1,rotation:0,color:'#eee',locked:false};
  const wall:Wall={id:'w',name:'北壁',levelId:'l',start:{x:0,y:0},end:{x:4,y:0},height:2.8,thickness:.12,baseOffset:0,locked:false,phase:'new'};
  const mounted=planWallFixturePlacement(f,wall,3,[])!;
  const m=fixtureDrawingMount(mounted,[mounted],[wall],[],3);
  expect(m.validWallHost).toBe(true);expect(m.referenceBaseMm).toBe(2485);expect(m.wallText).toContain('北壁 [w]');
  const invalid=fixtureDrawingMount(mounted,[mounted],[],[],3);
  expect(invalid.validWallHost).toBe(false);expect(invalid.referenceBaseMm).toBeNull();expect(invalid.wallText).toContain('要確認');
 });
});
