import {describe,it,expect} from 'vitest';
import type {Zone} from '../types';
import {findZoneLabelCenter,type Rect} from './geometry';
import {clearZoneLabelRect2D,findClearZoneLabelPlacement2D,zoneLabelRect2D} from './zoneLabelPlacement2D';
const checkout:Zone={id:'z2',name:'レジ z2',kind:'checkout',levelId:'level_ground',color:'#aab',x:0,y:5.1,width:3.9,depth:1,locked:false,required:true,notes:''};
const blockers:Rect[]=[{x:.19,y:5.04,width:1.52,depth:.92},{x:1.49,y:5.04,width:1.52,depth:.92}];
describe('clear local editor-only zone label recovery',()=>{
 it('keeps a legal legacy candidate exactly with no edge search',()=>{
  const zone={...checkout,width:8,depth:4,x:0,y:0};const w=1.5,d=.7;
  const old=findZoneLabelCenter(zone,[],w,d);
  const result=findClearZoneLabelPlacement2D(zone,[],w,d,50,old)!;
  expect(result).toEqual({center:old,bounds:zoneLabelRect2D(old,w,d),search:'preferred'});
 });
 it('cannot fit actual full/name-only card, but recovers compact kind at a legal edge',()=>{
  const fullW=72.08/50,fullD=34.95/50;
  const preferred=findZoneLabelCenter(checkout,blockers,fullW,fullD);
  expect(clearZoneLabelRect2D(checkout,zoneLabelRect2D(preferred,fullW,fullD),blockers)).toBe(false);
  expect(findClearZoneLabelPlacement2D(checkout,blockers,fullW,fullD,50,preferred)).toBeNull();
  expect(findClearZoneLabelPlacement2D(checkout,blockers,51.4/50,22.85/50,50,preferred)).toBeNull();
  const compact=findClearZoneLabelPlacement2D(checkout,blockers,28.96/50,22.85/50,50,preferred)!;
  expect(compact.search).toBe('edge');expect(compact.bounds.x).toBeGreaterThanOrEqual(3.01);
  expect(compact.bounds.x+compact.bounds.width).toBeLessThanOrEqual(3.9);
  expect(clearZoneLabelRect2D(checkout,compact.bounds,blockers)).toBe(true);
  expect(findClearZoneLabelPlacement2D(checkout,blockers,28.96/50,22.85/50,50,preferred)).toEqual(compact);
 });
 it('returns null rather than paint any overlap when every location is blocked',()=>{
  const covered=[{...checkout,x:-1,y:4,width:8,depth:4}];
  expect(findClearZoneLabelPlacement2D(checkout,covered,.5,.5,50)).toBeNull();
 });
 it('does not invent legal locations in a concave notch, or ignore blockers outside a selected candidate-axis bound',()=>{
  const z:Zone={...checkout,x:0,y:0,width:4,depth:4,polygon:[{x:0,y:0},{x:4,y:0},{x:4,y:1},{x:1,y:1},{x:1,y:4},{x:0,y:4}]};
  const b:Array<Rect>=Array.from({length:40},(_,i)=>({x:i*.1,y:0,width:.1,depth:1}));
  const p=findClearZoneLabelPlacement2D(z,b,.5,.5,50,{x:2,y:2});
  expect(p).not.toBeNull();expect(clearZoneLabelRect2D(z,p!.bounds,b)).toBe(true);
  expect(p!.bounds.x+p!.bounds.width).toBeLessThanOrEqual(1.002);
 });
});
