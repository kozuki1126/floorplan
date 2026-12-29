import {describe,it,expect} from 'vitest';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {transformFloorPointKeyboardEditorV1,transformFloorPointKeyboardControlsV1} from './floorPointKeyboardAnchorPrivateBuildV1';
import {FLOOR_POINT_IME_FLAG_V1 as FLAG,resolveFloorPointImeBuildV1 as resolve,transformFloorPointImeAppV1 as app,transformFloorPointImeEditorV1 as editor,transformFloorPointImeControlsV1 as controls} from './floorPointImePrivateBuildV1';
const sha=(s:string)=>createHash('sha256').update(s,'utf8').digest('hex');
const load=(name:string)=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
describe('exact opt-in IME composition of keyboard modifier',()=>{
 it('disabled by default and requires both existing flags',()=>{
  expect(resolve({})).toBe(false);
  expect(()=>resolve({[FLAG]:'1'})).toThrow();
  expect(()=>resolve({[FLAG]:'1',VITE_FLOOR_POINT_PLACEMENT_PILOT:'1'})).toThrow();
  expect(()=>resolve({[FLAG]:'1',VITE_FLOOR_POINT_KEYBOARD_ANCHOR_V1:'1'})).toThrow();
  expect(resolve({[FLAG]:'1',VITE_FLOOR_POINT_PLACEMENT_PILOT:'1',VITE_FLOOR_POINT_KEYBOARD_ANCHOR_V1:'1'})).toBe(true);
  expect(()=>resolve({[FLAG]:'1',VITE_FLOOR_POINT_PLACEMENT_PILOT:'1',VITE_FLOOR_POINT_KEYBOARD_ANCHOR_V1:'1',VITE_HIBIKI_FULL_NATIVE_PDF_V2:'1'})).toThrow();
 });
 it('window capture guard precedes Escape/undo and preserves original draft cancellation for deliberate keys',()=>{
  const s=load('AppFloorPointPilot.tsx'),t=app(s,sha(s));
  expect(t).toContain("if(!floorPointDraftRef.current||floorPointImeCoordinateOwnsKeyV1(e,floorPointImeCoordinateTargetV1(e.target),floorPointImeTargetActiveV1(e.target)))return;if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();cancel();}");
  expect(t).toContain("else if((e.ctrlKey||e.metaKey)&&['z','y'].includes(e.key.toLowerCase()))cancel();");
  expect(()=>app(s+' ',sha(s+' '))).toThrow();
 });
 it('canvas guard precedes key handling; exact keyboard transformed source only',()=>{
  const s=load('components/Editor2DFloorPointPilot.tsx'),k=transformFloorPointKeyboardEditorV1(s,sha(s)),t=editor(k,sha(k));
  expect(t).toContain("if(floorPointImeOwnsKeyV1(event.nativeEvent,floorPointImeTargetActiveV1(event.target))){event.stopPropagation();return;}const key=event.key;");
  expect(t).toContain("if(key==='Enter'){if(floorPointDraftMayCommit(floorPointPilot))floorPointPilot.onConfirm();return;}");
  expect(()=>editor(s,sha(s))).toThrow();
 });
 it('controls keep composition native, block confirmation and retain explicit confirmation after end',()=>{
  const s=load('components/FloorPointPlacementPilotControls.tsx'),k=transformFloorPointKeyboardControlsV1(s,sha(s)),t=controls(k,sha(k));
  expect(t).toContain("if(floorPointImeOwnsKeyV1(event.nativeEvent,compositionRef.current!==null))return;if(event.key==='Escape')");
  expect(t).toContain("target.setAttribute('data-floor-point-ime-active','true');setCompositionActive(true);session.onNumericEdit();");
  expect(t).toContain("target.removeAttribute('data-floor-point-ime-active');if(compositionRef.current===target)");
  expect(t).toContain("const apply=()=>{if(compositionRef.current)return;");
  expect(t).toContain("disabled={compositionActive||!floorPointDraftMayCommit(session)||!exactShown}");
  expect(t).toContain("s=normalizeFloorPointImeNumericV1(s);");
  expect(()=>controls(s,sha(s))).toThrow();
 });
});
