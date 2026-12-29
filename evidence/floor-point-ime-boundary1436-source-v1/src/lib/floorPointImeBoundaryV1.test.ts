import {describe,it,expect} from 'vitest';
import {floorPointImeOwnsKeyV1,normalizeFloorPointImeNumericV1} from './floorPointImeBoundaryV1';
import {parseFloorPointMmText} from '../components/FloorPointPlacementPilotControls';
describe('IME coordinate boundary helpers, not live browser events',()=>{
 it('native composing, legacy 229 and active coordinate composition all retain key ownership',()=>{
  expect(floorPointImeOwnsKeyV1({isComposing:true})).toBe(true);
  expect(floorPointImeOwnsKeyV1({isComposing:false,keyCode:229})).toBe(true);
  expect(floorPointImeOwnsKeyV1({isComposing:false,keyCode:13},true)).toBe(true);
  expect(floorPointImeOwnsKeyV1({isComposing:false,keyCode:27},true)).toBe(true);
  expect(floorPointImeOwnsKeyV1({isComposing:false,keyCode:9},true)).toBe(true);
 });
 it('deliberate keys after end of composition are not swallowed by an arbitrary delay',()=>{
  for(const keyCode of [13,27,9,90,89])expect(floorPointImeOwnsKeyV1({isComposing:false,keyCode},false)).toBe(false);
 });
 it('explicit fullwidth digits, decimal dot and minus stay exact under existing parser',()=>{
  expect(parseFloorPointMmText(normalizeFloorPointImeNumericV1('２２６０．１'))).toBe(22601);
  expect(parseFloorPointMmText(normalizeFloorPointImeNumericV1('－０．１'))).toBe(-1);
  expect(parseFloorPointMmText(normalizeFloorPointImeNumericV1('５０００００．０'))).toBe(5000000);
 });
 it('never folds compatibility digits or silently rounds an invalid precision',()=>{
  for(const s of ['①','²','１，２','１．２５','５０００００．１','１ｅ３','１２・３','−１．２','１．','１．２３'])expect(parseFloorPointMmText(normalizeFloorPointImeNumericV1(s))).toBeNull();
 });
});
