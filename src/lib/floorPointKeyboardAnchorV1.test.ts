import {describe,it,expect,vi} from 'vitest';
import {floorPointVisibleCenterV1,floorPointKeyboardNudgeV1} from './floorPointKeyboardAnchorV1';
import {floorPointTicksFromNumeric} from './floorPointPlacementIntentV1';
describe('explicit viewport centre and keyboard draft acquisition',()=>{
 const r={left:100,top:200,width:320,height:180};
 const toMeters=vi.fn((x:number,y:number)=>({x:(x-100)/100,y:(y-200)/100}));
 const point=floorPointTicksFromNumeric(12345,23456)!;
 const key=(key:string,shiftKey=false)=>({key,shiftKey,ctrlKey:false,metaKey:false,altKey:false});
 it('uses the centre of the visible SVG, with existing snap acquisition semantics',()=>{
  expect(floorPointVisibleCenterV1(false,r,toMeters,null)).toEqual({xDeciMm:16000,yDeciMm:9000,snap:'point-0.1mm',gridDeciMm:null});expect(toMeters).toHaveBeenLastCalledWith(260,290);
  expect(floorPointVisibleCenterV1(false,r,toMeters,.25)).toEqual({xDeciMm:15000,yDeciMm:10000,snap:'grid',gridDeciMm:2500});
 });
 it('refuses dirty text, absent or invalid viewport, invalid coordinates/grid',()=>{
  toMeters.mockClear();expect(floorPointVisibleCenterV1(true,r,toMeters,null)).toBeNull();expect(floorPointVisibleCenterV1(false,null,toMeters,null)).toBeNull();
  expect(floorPointVisibleCenterV1(false,{...r,width:0},toMeters,null)).toBeNull();expect(floorPointVisibleCenterV1(false,{...r,left:NaN},toMeters,null)).toBeNull();expect(toMeters).not.toHaveBeenCalled();
  expect(floorPointVisibleCenterV1(false,r,()=>({x:NaN,y:0}),null)).toBeNull();expect(floorPointVisibleCenterV1(false,r,toMeters,.00001)).toBeNull();
 });
 it('moves exactly 10 mm or Shift 100 mm on the native 0.1 mm lattice, no rounding',()=>{
  expect(floorPointKeyboardNudgeV1(point,false,key('ArrowLeft'))).toEqual(floorPointTicksFromNumeric(12245,23456));
  expect(floorPointKeyboardNudgeV1(point,false,key('ArrowRight',true))).toEqual(floorPointTicksFromNumeric(13345,23456));
  expect(floorPointKeyboardNudgeV1(point,false,key('ArrowUp'))).toEqual(floorPointTicksFromNumeric(12345,23356));
  expect(floorPointKeyboardNudgeV1(point,false,key('ArrowDown',true))).toEqual(floorPointTicksFromNumeric(12345,24456));
 });
 it('never invents a point, changes dirty text, wraps limits, or consumes modifier navigation',()=>{
  expect(floorPointKeyboardNudgeV1(null,false,key('ArrowRight'))).toBeNull();expect(floorPointKeyboardNudgeV1(point,true,key('ArrowRight'))).toBeNull();
  expect(floorPointKeyboardNudgeV1(point,false,key('Enter'))).toBeNull();expect(floorPointKeyboardNudgeV1(floorPointTicksFromNumeric(5000000,0),false,key('ArrowRight'))).toBeNull();
  for(const modifier of ['ctrlKey','metaKey','altKey'] as const)expect(floorPointKeyboardNudgeV1(point,false,{...key('ArrowRight'),[modifier]:true})).toBeNull();
 });
});
