import {describe,expect,it} from 'vitest';
import type {Fixture} from '../types';
import {orderedPlanFixtures} from './fixturePlanPaintOrder';
const parent:Fixture={id:'parent',name:'作業台',kind:'counter',levelId:'level_ground',x:0,y:0,width:2,depth:2,height:.85,rotation:0,color:'#ccc',locked:false,phase:'new'};
const mid:Fixture={...parent,id:'mid',name:'台',placementMode:'surface',supportFixtureId:parent.id,x:.25,y:.25,width:1.5,depth:1.5,height:.2};
const child:Fixture={...mid,id:'child',kind:'custom',name:'機器',supportFixtureId:mid.id,x:.6,y:.5,width:.3,depth:.4,height:.4};
const ordinary:Fixture={...parent,id:'ordinary',kind:'chair',x:5,y:5};
describe('shared read-only 2D paint order',()=>{
 it('places valid grounded nested chains above original-order floor controls',()=>{
   const list=[child,mid,ordinary,parent];const before=JSON.stringify(list);
   const order=orderedPlanFixtures(list);expect(order.map(f=>f.id)).toEqual(['ordinary','parent','mid','child']);expect(JSON.stringify(list)).toBe(before);expect(order[3]).toBe(child);
 });
 it('retains missing/other-floor/cyclic/invalid and demolition support at depth zero',()=>{
   const missing={...child,id:'missing',supportFixtureId:'unknown'};
   const off={...child,id:'off',supportFixtureId:parent.id,levelId:'level_upper'};
   const overhang={...child,id:'overhang',supportFixtureId:parent.id,x:4};
   const retired={...parent,id:'retired',phase:'demolish' as const};
   const retiredChild={...child,id:'retiredChild',supportFixtureId:retired.id};
   const cycleA={...mid,id:'cycleA',supportFixtureId:'cycleB'},cycleB={...mid,id:'cycleB',supportFixtureId:'cycleA'};
   const list=[missing,off,overhang,retiredChild,cycleA,ordinary,cycleB,parent,retired];expect(orderedPlanFixtures(list)).toEqual(list);
 });
});
